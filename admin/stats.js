export const analyticKeys={
 mineral:'Минерал',primary_color:'Основной цвет',treatment_class:'Обработка',band:'Вес, ct',market_country:'Рынок',marketplace:'Площадка',
 seller_country:'Страна продавца',sales_channel:'Канал',origin:'Происхождение',color_category:'Категория цвета',color:'Оттенок',certificate_class:'Сертификат',laboratory:'Лаборатория',stone_nature:'Природа камня',product_type:'Тип лота',cut:'Огранка',clarity:'Чистота',saturation:'Насыщенность',transparency:'Прозрачность',special_effect:'Эффект',verification:'Проверка',observed_date:'Дата наблюдения',exclusion_reason:'Причина исключения',status:'Статус',price_type:'Тип цены'
}
const range=[0,.5,1,1.5,2,3,5,10]
const types={single:'Один камень',parcel:'Набор',jewelry:'Украшение',specimen:'Образец',pair:'Пара',composite:'Составной',lot:'Лот',pearl:'Жемчуг',asking:'Предложение',sale:'Продажа',final_bid:'Финальная ставка'}
const countries={AT:'Австрия',DE:'Германия',EE:'Эстония',LT:'Литва',LV:'Латвия',GB:'Великобритания',PT:'Португалия',TH:'Таиланд',CH:'Швейцария'}
const clean=v=>v==null||v===''?'Не указано':String(v)
const positive=v=>typeof v==='number'&&Number.isFinite(v)&&v>0?v:null
export function normalize(raw){
 const d={raw,id:raw.id}
 for(const k in analyticKeys)d[k]=clean(raw[k])
 for(const k of ['market_country','seller_country'])d[k]=Object.hasOwn(countries,d[k])?countries[d[k]]:d[k]
 for(const k of ['product_type','price_type'])d[k]=Object.hasOwn(types,d[k])?types[d[k]]:d[k]
 d.weight=positive(raw.weight_ct)
 const i=range.findLastIndex(n=>n<=d.weight)
 d.band=!d.weight?'Не указано':i===range.length-1?'10+':range[i]+'–<'+range[i+1]
 d.total=positive(raw.price_eur)
 d.unit=d.total&&d.weight&&positive(raw.eur_per_ct)?d.total/d.weight:null
 d.scope=raw.statistical_eligible===true&&raw.source_url?'approved':raw.statistical_eligible===false?'excluded':'unknown'
 d.search=[raw.id,raw.title,raw.sku,raw.mineral,raw.color,raw.color_raw,raw.origin,raw.notes,raw.certificate,raw.laboratory,raw.seller_name,raw.marketplace].join(' ').toLowerCase()
 return d
}
export function parseData(bytes){
 const lines=new TextDecoder('utf-8',{fatal:true}).decode(bytes).split(/\r?\n/)
 const ids=new Set(),data=[]
 for(const [n,line] of lines.entries()){
   if(!line.trim())continue
   let r
   try{r=JSON.parse(line)}catch{throw Error('Строка '+(n+1)+' содержит ошибку JSON')}
   if(typeof r?.id!=='string'||!r.id.trim()||!('mineral' in r)||!('price_eur'in r))throw Error('Нет обязательных полей в строке '+(n+1))
   if(ids.has(r.id))throw Error('Повтор ID '+r.id+' в строке '+(n+1))
   ids.add(r.id);data.push(normalize(r))
 }
 if(!data.length)throw Error('В файле нет наблюдений')
 return data
}
export function diff(a,b){
 const old=new Map(a.map(x=>[x.id,x.raw]))
 let added=0,changed=0
 for(const row of b){
   if(!old.has(row.id))added++
   else if(JSON.stringify(row.raw)!==JSON.stringify(old.get(row.id)))changed++
 }
 return {added,changed,removed:a.length-b.length+added}
}
export function quantile(sorted,p){
 const a=(sorted.length-1)*p,i=Math.floor(a)
 return sorted[i]+(a-i)*(sorted[Math.ceil(a)]-sorted[i])
}
export function stats(rows,key){
 const a=rows.map(x=>x[key]).filter(x=>x>0).sort((a,b)=>a-b)
 if(!a.length)return {n:0}
 return {n:a.length,min:a[0],q1:quantile(a,.25),median:quantile(a,.5),q3:quantile(a,.75),max:a.at(-1),mean:a.reduce((s,x)=>s+x,0)/a.length,p10:quantile(a,.1),p90:quantile(a,.9)}
}
export function groups(rows,keys){
 const map=new Map()
 for(let x of rows){
  let values=keys.map(k=>x[k]),key=JSON.stringify(values)
  if(!map.has(key))map.set(key,{values,rows:[]})
  map.get(key).rows.push(x)
 }
 return [...map.values()].sort((a,b)=>b.rows.length-a.rows.length)
}
export function histogram(rows,key,log){
 if(!rows.length)return []
 const {min,max}=stats(rows,key),bins=max===min?1:Math.min(14,Math.max(4,Math.ceil(Math.sqrt(rows.length))))
 const start=log?Math.log(min):min,delta=((log?Math.log(max):max)-start)/bins
 const edge=i=>i===0?min:i===bins?max:log?Math.exp(start+i*delta):start+i*delta
 const parts=Array.from({length:bins},(_,i)=>({a:edge(i),b:edge(i+1),rows:[]}))
 for(const row of rows){
   const j=parts.findIndex(bin=>row[key]<bin.b)
   parts[j<0?bins-1:j].rows.push(row)
 }
 return parts
}
export function filterRows(data,filters){
 const {scope,status,query,from,to,low,high,key}=filters
 const selected=Object.keys(analyticKeys).filter(k=>filters[k])
 const q=query?.trim().toLowerCase()
 return data.filter(x=>(!scope||x.scope===scope)&&(!status||x.status===status)&&(!q||x.search.includes(q))&&
 (!from||x.weight>=+from&&x.weight)&&(!to||x.weight<+to&&x.weight)&&(!low||x[key]>=+low&&x[key])&&(!high||x[key]<=+high&&x[key])&&selected.every(k=>x[k]===filters[k]))
}
