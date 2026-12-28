import {$,esc,fmt,options,api,alertUser,edit,csv} from './ui.js'
import {analyticKeys as dims,parseData,diff,stats,groups,histogram,filterRows} from './stats.js'
const area=$('#market'),counts={min:'Минимум',q1:'Q1',median:'Медиана',mean:'Средняя',q3:'Q3',max:'Максимум'}
const scopes={approved:'Основная выборка',excluded:'Исключённые',unknown:'Без допуска', '':'Все записи'}
const sha=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('')
let data,hash,key='unit',unit='€/ct',rows=[],priced=[],raw=[],page=0,focus=null,loading=false
let currentGroups,binList,profileList,groupLimit=20
const initial={scope:'approved',status:'Предложение',key:'unit',query:'',group:'mineral',second:'',third:'',scale:'log',sort:'low',order:'n'}
const breaks=f=>[f.group,f.second,f.third].filter((v,i,a)=>v&&a.indexOf(v)===i)
const read=()=>Object.fromEntries(new FormData($('#filters')))
const select=(k,title,items,sel)=>`<label>${title}<select name="${k}">${options(items,sel)}</select></label>`
const input=(k,title,values)=>`<label>${title}<input name="${k}" type="number" min="0" step="any" value="${esc(values[k])}"></label>`
const nfmt=n=>fmt(n,0)
const summaryStats=s=>Object.keys(counts).map(k=>`<td>${fmt(s[k])}</td>`).join('')
const labels=()=>Object.values(counts).map(v=>'<th>'+v+'</th>').join('')
const warn=n=>n<5?'<span class="urgent" title="Меньше пяти наблюдений"> *</span>':''
const labelRow=x=>[x.mineral,x.primary_color,x.treatment_class,x.raw.weight_ct?fmt(x.weight,3)+' ct':'',x.marketplace].filter(Boolean).join(' · ')
const fromIndex=id=>data.find(r=>String(r.id)===id)
function mount(prev){
 const defaults={...initial,...prev}
 const dates=data.map(x=>x.raw.observed_date).filter(Boolean).sort()
 const keys=Object.keys(dims)
 const dim=k=>{
  const items=groups(data,[k]).map(g=>[g.values[0],g.values[0]+' ('+g.rows.length+')'])
  if(k!=='mineral')items.sort((a,b)=>a[0].localeCompare(b[0],'ru',{numeric:true}))
  const values=Object.fromEntries([['','Все'],...items])
  if(defaults[k]&&!Object.hasOwn(values,defaults[k]))defaults[k]=''
  return select(k,dims[k],values,defaults[k])
 }
 const primary=keys.slice(0,6)
 area.innerHTML=`<div class="row title"><h1>Аналитика рынка</h1><div class="toolbar"><button id="previous">Вернуть предыдущую</button><label class="primary fileButton">Загрузить JSONL<input id="file" type="file" accept=".jsonl,.ndjson,.txt,application/x-ndjson"></label></div></div>
 <p class="snapshot">${nfmt(data.length)} записей · ${groups(data,['mineral']).length} категорий · ${groups(data,['marketplace']).length} источника · Наблюдения ${esc(dates[0])} — ${esc(dates.at(-1))} · Снимок ${hash.slice(0,8)}</p>
 <form id="filters"><div class="box pad filters"><div class="shortcuts"><strong>Быстрый выбор</strong><button type="button" data-preset="blue">Синие сапфиры</button><button type="button" data-preset="yellow">Жёлтые сапфиры</button><button type="button" data-preset="spinel">Синяя шпинель</button><button type="button" data-preset="pink">Розовая шпинель</button></div><div class="fields">
 ${select('scope','Допуск к статистике',scopes,defaults.scope)}${dim('status')}${select('key','Показывать',{'unit':'€ за карат','total':'€ за лот'},defaults.key)}
 <label class="wide">Поиск по описанию, ID, лаборатории<input type="search" name="query" value="${esc(defaults.query)}" placeholder="Например, Royal Blue"></label>
 <button type="button" id="clear">Сбросить</button>${primary.map(dim).join('')}</div>
 <details><summary>Расширенные фильтры и границы цены</summary><div class="fields">
 ${['Вес от, ct','Вес до, ct (не вкл.)','Цена от','Цена до'].map((s,i)=>input(['from','to','low','high'][i],s,defaults)).join('')}
 ${keys.filter(k=>k!=='status'&&!primary.includes(k)).map(dim).join('')}</div></details></div>
 <div id="summary"></div><div id="statsWrap">
 <div class="charts"><div class="box pad"><div class="row"><h2>Распределение цен</h2>${select('scale','Шкала цены',{log:'Логарифмическая',linear:'Линейная'},defaults.scale)}</div><div id="dist"></div></div>
 <div class="box pad"><h2>Вес и цена</h2><p id="axes"></p><div id="plot"></div></div></div>
 <div class="box pad"><div class="row"><h2>Дешевле и дороже</h2><small>По цене в текущей выборке</small></div><div id="compare"></div></div>
 <div class="box pad"><div class="row"><h2>Сравнение групп</h2><div class="toolbar">
 ${select('group','Группировать',dims,defaults.group)}${select('second','Внутри группы',{'':'Без разбивки',...dims},defaults.second)}${select('third','Дополнительно',{'':'Без разбивки',...dims},defaults.third)}${select('order','Сортировать',{n:'По числу',median:'По медиане',max:'По максимуму',mean:'По средней',spread:'По разбросу'},defaults.order)}
 <button type="button" id="summaryCsv">CSV групп</button></div></div><div id="groups"></div></div></div>
 <div class="box pad" id="records"><div class="row"><h2>Наблюдения <small id="rawCount"></small></h2><div class="toolbar">${select('sort','Порядок',{low:'Сначала дешёвые',high:'Сначала дорогие',date:'Сначала новые',ct:'Сначала крупные'},defaults.sort)}<button type="button" id="rawCsv">Скачать CSV</button></div></div><div id="segment"></div><div id="raw"></div></div>
 </form><details class="box pad method"><summary>Как считаются показатели</summary>
 <p>Основная выборка включает записи с явным допуском statistical_eligible = true и ссылкой на источник. Поля без допуска не приравниваются к проверенным. Цена предложения, продажа и финальная ставка различаются по статусу исходной записи. «Все» объединяет статусы только по вашему выбору.</p>
 <p>Цена лота берётся из price_eur. Для €/ct требуется положительная цена, вес и заполненный положительный eur_per_ct. Пересчёт идёт по цене и весу без округления. Оценки экспертов, комиссии и доставка к цене не прибавляются. Записи без цены видны в таблице и не учитываются в расчёте.</p>
 <p>Q1, медиана и Q3 — 25-й, 50-й и 75-й процентили с линейной интерполяцией. Границы цен включены, верхняя граница веса исключена. Крайние цены сохранены. Цвет, документы и обработка указаны по источникам. Отсутствие данных об обработке не означает отсутствие нагрева.</p>
 <p>Доли описывают загруженную базу. Наблюдения одной площадки могут преобладать. Продажи и предложения не дают коэффициент ликвидности без сведений о непроданных лотах. Дата наблюдения может отличаться от даты продажи.</p></details>`
 $('#filters').onsubmit=e=>e.preventDefault()
 $('#filters').oninput=e=>{
   const name=e.target.name
   if(name==='key'){for(const k of ['low','high'])$('#filters').elements[k].value=''}
   if(name==='sort'){page=0;renderRecords();return}
   if(['group','second','third','order'].includes(name)){groupLimit=20;renderGroups();return}
   if(name==='scale'){charts();return}
   clearTimeout(mount.delay);if(e.target.tagName==='INPUT')mount.delay=setTimeout(update,185);else update()
 }
 $('#clear').onclick=()=>{clearTimeout(mount.delay);mount();window.scrollTo(0,0)}
 $('#file').onchange=async e=>{const file=e.target.files[0];e.target.value='';if(!file)return
  if(file.size>40*1024*1024)return alertUser('Файл больше 40 МБ')
  try{await preview(await file.arrayBuffer(),file.name)}catch(err){alertUser(err.message)}
 }
 $('#previous').onclick=async()=>{try{await preview(await api('market?version=previous'),'Предыдущая версия')}catch(e){alertUser(e.message)}}
 $('#summaryCsv').onclick=()=>{
   const f=read(),keys=breaks(f)
   csv('market-groups.csv',[[...keys.map(k=>dims[k]),'Единица','N',...Object.values(counts)],...currentGroups.map(g=>[...g.values,unit,g.s.n,...Object.keys(counts).map(k=>g.s[k])])])
 }
 $('#rawCsv').onclick=()=>csv('market.csv',[['ID',...Object.values(dims),'Вес','€/ct','€','URL'],...raw.map(r=>[r.id,...Object.keys(dims).map(k=>r[k]),r.weight,r.unit,r.total,r.raw.source_url])])
 update()
}
async function preview(bytes,name){
 const fresh=parseData(bytes),nextHash=await sha(bytes)
 if(nextHash===hash)return alertUser('Это уже загруженная версия')
 const d=diff(data,fresh)
 const modal=edit('Проверка файла',`<p>${esc(name)}</p><h3>${nfmt(data.length)} → ${nfmt(fresh.length)} записей</h3><p>Новых · ${nfmt(d.added)}<br>Изменено · ${nfmt(d.changed)}<br>Нет в новом файле · ${nfmt(d.removed)}</p>
 <p>Допущено к сравнению · ${nfmt(fresh.filter(r=>r.scope==='approved').length)}. Без цены за карат · ${nfmt(fresh.filter(r=>!r.unit).length)}.</p>
 <p>Это полная замена снимка на сайте. Загружайте всю базу. Текущая версия займёт место предыдущей. Файл в пространстве ChatGPT останется без изменений.</p>${d.removed?'<label class="inline"><input type="checkbox" id="accept"> В новом файле есть пропуски. Подтверждаю замену.</label>':''}
 <button class="primary" id="apply">Обновить статистику</button>`)
 $('#apply').onclick=async e=>{
   if($('#accept')&&!$('#accept').checked){modal.querySelector('.error').textContent='Подтвердите замену при пропусках';return}
   const btn=e.target;btn.disabled=true
   try{
    const result=await api('market',bytes,{'If-Match':hash,'Content-Type':'application/x-ndjson'})
    if(result.rows!==fresh.length)throw Error('Количество строк не совпало')
    data=fresh;hash=nextHash;const prefs=read();clearTimeout(mount.delay);mount(prefs);modal.close();alertUser('Статистика пересчитана')
   }catch(err){modal.querySelector('.error').textContent=err.message;btn.disabled=false}
 }
}
function update(){
 const f=read();key=f.key;unit=key==='unit'?'€/ct':'€'
 rows=filterRows(data,f);priced=rows.filter(x=>x[key]>0);focus=null;page=0;groupLimit=20
 const s=stats(priced,key),top=groups(priced,['marketplace'])[0],share=top?100*top.rows.length/s.n:0
 $('#summary').innerHTML=`<div class="metrics">${[['С ценой',nfmt(s.n)],...['median','mean','min','max'].map(k=>[counts[k]+' · '+unit,fmt(s[k])]),['Площадок',nfmt(groups(priced,['marketplace']).length)]].map(([k,v])=>`<div><small>${k}</small><strong>${v}</strong></div>`).join('')}</div>
 <p class="notice">${nfmt(rows.length)} из ${nfmt(data.length)} записей · Без цены в расчёте ${rows.length-s.n}. ${top?'На '+esc(top.values[0])+' приходится '+fmt(share,1)+'% цен. ':''}
 ${!s.n?'Нет данных для расчёта. Измените фильтры или единицу цены.':s.n<5?'<b>Малая выборка, меньше 5 цен.</b>':!f.mineral?'Для сравнения похожих камней выберите минерал, цвет, обработку и вес.':''} ${!f.status?'<b>Объединены разные статусы.</b>':''}${f.scope!=='approved'?' Вне основной выборки возможны несопоставимые лоты.':''}</p>`
 $('#statsWrap').hidden=!s.n
 if(s.n){charts();profiles(s);renderGroups()}else currentGroups=[]
 renderRecords()
}
function charts(){
 if(!priced.length)return
 const log=read().scale==='log'
 binList=histogram(priced,key,log)
 const high=Math.max(...binList.map(x=>x.rows.length)),s=stats(priced,key)
 $('#dist').innerHTML=`<p>Интервалы в ${unit}. Выберите столбец, чтобы увидеть лоты.</p><div class="histogram">${binList.map((b,i)=>`<button type="button" data-bin="${i}" style="--v:${100*b.rows.length/high}%" title="${fmt(b.a)} – ${fmt(b.b)} ${unit} · ${b.rows.length} шт." ${b.rows.length?'':'disabled'}><b>${b.rows.length}</b><i></i></button>`).join('')}</div><div class="row ticks"><span>${fmt(s.min)}</span><span>${fmt(log?Math.sqrt(s.min*s.max):(s.min+s.max)/2)}</span><span>${fmt(s.max)}</span></div><div id="range">P10 · ${fmt(s.p10)} &nbsp; Q1 · ${fmt(s.q1)} &nbsp; Q3 · ${fmt(s.q3)} &nbsp; P90 · ${fmt(s.p90)}</div>`
 const hint=$('#range'),standard=hint.innerText
 $('#dist').onmouseover=e=>{const b=binList[e.target.closest('button')?.dataset.bin];hint.textContent=b?fmt(b.a)+' – '+fmt(b.b)+' '+unit+' · '+b.rows.length+' шт. ('+fmt(100*b.rows.length/priced.length,1)+'%)':standard}
 $('#dist').onmouseleave=()=>hint.textContent=standard
 const points=priced.filter(x=>x.weight)
 $('#axes').textContent='По горизонтали — вес в ct (лог.), по вертикали — '+unit
 if(!points.length){$('#plot').textContent='Нет точных весов';return}
 $('#plot').innerHTML='<canvas width="1120" height="484" aria-label="Диаграмма веса и цены"></canvas><small id="point">Выберите точку для просмотра источника</small>'
 const c=$('#plot canvas'),ctx=c.getContext('2d');ctx.scale(2,2)
 const weights=stats(points,'weight'),cost=stats(points,key)
 const scale=(x,min,max,isLog)=>max===min?.5:isLog?Math.log(x/min)/Math.log(max/min):(x-min)/(max-min)
 const val=(s,p,isLog)=>isLog?s.min*(s.max/s.min)**p:s.min+(s.max-s.min)*p
 ctx.font='13px Segoe UI, sans-serif';ctx.fillStyle='#4c5a6e';ctx.strokeStyle='#e1e7ec'
 for(let i=0;i<=4;i++){
   const f=i/4,y=206-f*188,x=85+f*441
   ctx.beginPath();ctx.moveTo(85,y);ctx.lineTo(526,y);ctx.stroke()
   ctx.textAlign='right';ctx.fillText(fmt(val(cost,f,log),1),78,y+4,71)
   ctx.textAlign='center';ctx.fillText(fmt(val(weights,f,true),2),x,230,70)
 }
 const dots=points.map(r=>{
   let x=85+441*scale(r.weight,weights.min,weights.max,true),y=206-188*scale(r[key],cost.min,cost.max,log)
   ctx.beginPath();ctx.fillStyle=r[key]>=s.q3?'#ad7331a6':'#17578380';ctx.arc(x,y,3,0,Math.PI*2);ctx.fill()
   return {x,y,r}
 })
 const near=e=>{
  const box=c.getBoundingClientRect(),x=(e.clientX-box.left)/box.width*560,y=(e.clientY-box.top)/box.height*242
  let min=180,found
  for(const d of dots){let dist=(x-d.x)**2+(y-d.y)**2;if(dist<min){found=d.r;min=dist}}
  return found
 }
 c.onpointermove=e=>{let x=near(e);$('#point').textContent=x?labelRow(x)+' · '+fmt(x[key])+' '+unit:'Золотой цвет — верхняя четверть цен'}
 c.onclick=e=>{let x=near(e);if(x)inspect(x)}
}
function profiles(s){
 if(s.n<4||s.q1===s.q3){$('#compare').innerHTML='<p>Для разделения нужны как минимум четыре наблюдения и разные границы квартилей.</p>';return}
 profileList=[priced.filter(x=>x[key]<=s.q1),priced.filter(x=>x[key]>=s.q3)]
 $('#compare').innerHTML=`<p>Крайние четверти цен, включая совпадения на границах. Частые признаки показывают состав групп. Их влияние на цену требует отдельной проверки.</p>
 <div class="two">${profileList.map((list,i)=>`<div class="profile"><div class="row"><strong>${i?'От '+fmt(s.q3):'До '+fmt(s.q1)} ${unit}</strong><button type="button" data-profile="${i}">${list.length} лотов</button></div><p>Медиана ${fmt(stats(list,key).median)} ${unit} · Вес ${fmt(stats(list,'weight').median)} ct</p>
 ${['mineral','primary_color','treatment_class','certificate_class','origin','marketplace'].map(k=>{let top=groups(list,[k])[0];return `<div class="factor"><small>${dims[k]}</small><span>${esc(top.values[0])}</span><b>${fmt(100*top.rows.length/list.length,1)}%</b></div>`}).join('')}</div>`).join('')}</div>`
}
function renderGroups(){
 const f=read(),keys=breaks(f)
 currentGroups=groups(priced,keys).map(g=>({...g,s:stats(g.rows,key)}))
 const bounds=stats(priced,key)
 const pos=v=>bounds.max===bounds.min?50:100*Math.log(v/bounds.min)/Math.log(bounds.max/bounds.min)
 const box=s=>`<div class="miniRange" title="${fmt(s.min)} – ${fmt(s.max)} ${unit}"><i style="left:${pos(s.min)}%;width:${pos(s.max)-pos(s.min)}%"></i><b style="left:${pos(s.q1)}%;width:${pos(s.q3)-pos(s.q1)}%"></b><em style="left:${pos(s.median)}%"></em></div>`
 const by=g=>f.order==='spread'?g.s.max-g.s.min:g.s[f.order]
 currentGroups.sort((a,b)=>by(b)-by(a))
 $('#groups').innerHTML=`<p>${currentGroups.length} групп · ${unit}. Звёздочкой отмечены группы с N &lt; 5. На общей логарифмической шкале линия показывает минимум и максимум, полоса — Q1–Q3, штрих — медиану. Нажмите название, чтобы посмотреть лоты.</p><div class="scroll"><table class="numerical"><thead><tr><th>${keys.map(k=>dims[k]).join(' / ')}</th><th>N</th>${labels()}<th>Макс. / мин.</th><th>Разброс цен</th></tr></thead><tbody>${currentGroups.slice(0,groupLimit).map((g,i)=>`<tr><td><button type="button" class="textBtn" data-gr="${i}">${esc(g.values.join(' · '))}</button></td><td>${g.s.n}${warn(g.s.n)}</td>${summaryStats(g.s)}<td>× ${fmt(g.s.max/g.s.min,1)}</td><td>${box(g.s)}</td></tr>`).join('')}</tbody></table></div>${currentGroups.length>groupLimit?'<button type="button" id="expand">Ещё группы</button>':''}`
 if($('#expand'))$('#expand').onclick=()=>{groupLimit+=50;renderGroups()}
}
function renderRecords(){
 const order=read().sort
 raw=[...(focus?.rows||rows)].sort((a,b)=>order==='date'?String(b.raw.observed_date||'').localeCompare(a.raw.observed_date||''):order==='ct'?b.weight-a.weight:!a[key]&&!b[key]?0:!a[key]?1:!b[key]?-1:(order==='low'?1:-1)*(a[key]-b[key]))
 const pages=Math.max(1,Math.ceil(raw.length/25))
 $('#rawCount').textContent=nfmt(raw.length)
 $('#segment').innerHTML=focus?`<p>${esc(focus.label)} <button type="button" id="unfocus">Все наблюдения выборки</button></p>`:''
 $('#raw').innerHTML=`<div class="scroll"><table><thead><tr><th>Камень</th><th>Вес, ct</th><th>€/ct</th><th>Цена, €</th><th>Обработка</th><th>Источник / рынок</th><th>Статус</th></tr></thead><tbody>${raw.slice(25*page,25*page+25).map(x=>`<tr><td><button type="button" class="textBtn" data-id="${esc(x.id)}">${esc(x.mineral)} · ${esc(x.primary_color)}</button><small>${esc(x.id)}</small></td><td>${fmt(x.weight,3)}</td><td>${fmt(x.unit)}</td><td>${fmt(x.total)}</td><td>${esc(x.treatment_class)}</td><td>${esc(x.marketplace)}<small>${esc(x.market_country)}</small></td><td>${esc(x.status)}<small>${esc(x.raw.observed_date)}</small></td></tr>`).join('')}</tbody></table></div>
 <div class="row pages"><button type="button" id="prev" ${page===0?'disabled':''}>Назад</button>${page+1} / ${pages}<button type="button" id="next" ${page>=pages-1?'disabled':''}>Далее</button></div>`
}
function inspect(x){
 const url=String(x.raw.source_url||'')
 edit(x.mineral+' · '+x.id,`<p>${esc(x.raw.title||labelRow(x))}</p><h3>${fmt(x.unit)} €/ct · ${fmt(x.total)} € · ${fmt(x.weight,3)} ct</h3>
 ${validLink(url)?`<a class="primary" href="${esc(url)}" target="_blank" rel="noopener noreferrer">Открыть источник</a>`:'Источник не указан'}
 <dl>${Object.entries({...dims,certificate:'Номер документа',dimensions_mm:'Размеры',notes:'Примечания',bid_date:'Дата ставки',sale_date:'Дата сделки'}).map(([k,title])=>`<dt>${title}</dt><dd>${esc(x[k]??x.raw[k]??'—')}</dd>`).join('')}</dl><details><summary>Исходная запись</summary><pre>${esc(JSON.stringify(x.raw,null,2))}</pre></details>`)
}
function validLink(s){try{return ['https:','http:'].includes(new URL(s).protocol)}catch{return false}}
area.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return
 const d=b.dataset
 if(d.preset){
   const preset=d.preset
   mount({...initial,mineral: ['spinel','pink'].includes(preset)?'Шпинель':'Сапфир',primary_color:preset==='pink'?'Розовый':preset==='yellow'?'Жёлтый':'Синий',group:'market_country',second:'marketplace'})
   return
 }
 if('id'in d)return inspect(fromIndex(d.id))
 if('bin'in d){const x=binList[d.bin];focus={rows:x.rows,label:fmt(x.a)+' – '+fmt(x.b)+' '+unit}}
 else if('gr'in d){let x=currentGroups[d.gr];focus={rows:x.rows,label:x.values.join(' · ')}}
 else if('profile'in d)focus={rows:profileList[d.profile],label:+d.profile?'Верхняя четверть':'Нижняя четверть'}
 else if(b.id==='unfocus')focus=null
 else if(['prev','next'].includes(b.id)){page+=b.id==='prev'?-1:1;renderRecords();$('#records').scrollIntoView();return}
 else return
 page=0;renderRecords();$('#records').scrollIntoView()
})
export async function market(){
 if(data||loading)return
 loading=true
 try{
  area.innerHTML='<p>Читаю базу цен…</p>'
  const bytes=await api('market')
  hash=await sha(bytes);data=parseData(bytes);mount()
 }catch(e){data=null;area.innerHTML='<p role="alert">'+esc(e.message)+'</p><button id="retry">Повторить</button>';$('#retry').onclick=market
  if(e.status===404){
   area.innerHTML='<h2>Рыночная база</h2><p>В хранилище нет данных. Выберите файл JSONL для первого импорта.</p><input id="firstMarket" type="file" accept=".jsonl">'
   $('#firstMarket').onchange=async event=>{
    const file=event.target.files[0]
    if(!file)return
    try{
     const bytes=await file.arrayBuffer()
     const rows=parseData(bytes)
     if(!confirm('Загрузить записей: '+rows.length+'?'))return
     await api('market',bytes,{'Content-Type':'application/x-ndjson','If-Match':'empty'})
     await market()
    }catch(err){alertUser(err.message)}
   }
  }}
 finally{loading=false}
}
