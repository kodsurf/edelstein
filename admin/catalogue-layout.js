import {width,produce} from './catalogue-pdf.js'

const languages=['et','en','ru']
const copy={
 name:['Vääriskivide valik','Gemstone selection','Коллекция камней'],
 one:['Kivi kirjeldus','Gemstone profile','Карточка камня'],
 for:['Valik kliendile','Selected for','Подборка для'],
 request:['Hind päringu alusel','Price on request','Цена по запросу'],
 ee:['Laos Eestis','In stock in Estonia','На складе в Эстонии'],
 at:['Laos Austrias','In stock in Austria','На складе в Австрии'],
 order:['Ettetellimisel','Pre-order','На предзаказ'],
 unknown:['Kaal täpsustamisel','Weight pending','Вес уточняется'],
 view:['Küsi WhatsAppis','Ask on WhatsApp','Уточнить в WhatsApp'],
 ask:['Tere! Mind huvitab','Hello, I’m interested in','Здравствуйте! Меня интересует'],
 phone:['Kõned Eestis','Calls in Estonia','Звонки в Эстонии'],
 site:['Veebikataloog','Online collection','Каталог на сайте'],
 sourcing:['Otsin teile sobiva kivi otse Sri Lanka kaevandustest.','I can source a stone to your specifications at the mines in Sri Lanka.','Могу подобрать камень по вашим пожеланиям на месте добычи в Шри-Ланке.'],
 date:['et-EE','en-GB','ru-RU']
}
export const web='https://edelstein-gems-ee.pairedcat8192.chatgpt.site/'
const navy='102440',gold='DDB87E',ink='102440',muted='475B70',ochre='86602E',pale='D3DBE2',white='FFFFFF'
const neat=v=>String(v??'').normalize('NFC').replace(/[\u00a0\u202f\s]+/gu,' ').replace(/[\u200b-\u200f\ufeff]/g,'').trim()
export function selectLots(lots,opts={}){
 const skus=new Set(opts.skus)
 return lots.filter(x=>x.listed===true&&(!opts.stock||x.stock===opts.stock)&&(!opts.type||x.type===opts.type)&&(!opts.skus||skus.has(x.sku)))
}
export function localISO(d=new Date()){
 return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')
}
export function filename(plan){
 const id=plan.lots.length===1?plan.lots[0].sku.replace(/[^a-z0-9_-]/gi,'_'):'Collection'
 return 'Edelstein_'+id+'_'+plan.lang.toUpperCase()+'_'+plan.date+'.pdf'
}
function lines(text,w,size,face){
 const result=[]
 let line=''
 for(const word of neat(text).split(' ')){
  let next=(line?line+' ':'')+word
  if(width(next,size,face)<=w){line=next;continue}
  if(line)result.push(line)
  line=''
  for(const c of word){
   if(width(line+c,size,face)>w){result.push(line);line=''}
   line+=c
  }
 }
 if(line)result.push(line)
 return result
}
function fit(value,max,desired,min,face,spacing=0){
 let size=desired
 while(size>min&&width(value,size,face,spacing)>max)size-=.25
 if(width(value,size,face,spacing)>max)throw Error('Слишком длинная надпись. Сократите текст для PDF.')
 return size
}
function makePage(){
 const items=[]
 const fill=(x,y,w,h,color)=>items.push({kind:'fill',x,y,w,h,color})
 const line=(points,color,stroke=.6)=>items.push({kind:'path',points,color,stroke})
 const image=(x,y,w,h,path)=>items.push({kind:'image',x,y,w,h,path})
 const link=(x,y,w,h,url)=>items.push({kind:'link',x,y,w,h,url})
 const text=(x,y,str,size,color=ink,face=0,space=0,align='left')=>{
  const value=neat(str)
  if(!value)return
  const w=width(value,size,face,space)
  if(align==='right')x-=w
  if(align==='center')x-=w/2
  if(x<-.1||x+w>595.1||y<0||y>842)throw Error('Текст выходит за границы листа. Проверьте подписи.')
  items.push({kind:'text',x,y,value,size,color,face,space,w})
 }
 const logo=(x,y,z)=>{
  const draw=ps=>line(ps.map(([a,b])=>[x+a*z,y+b*z]),gold,.86)
  draw([[20,1],[38,14],[32,33],[20,43],[8,33],[2,14],[20,1],[9,17],[20,43],[31,17],[20,1]])
  draw([[2,14],[9,17],[20,10],[31,17],[38,14]])
  draw([[20,1],[20,10],[14,26],[20,43],[26,26],[20,10]])
  draw([[8,33],[14,26],[9,17]]);draw([[32,33],[26,26],[31,17]])
 }
 return {items,fill,line,text,image,link,logo}
}
function decorations(p,ctx,index,total){
 const {text,fill,line,logo,link}=p
 const {L,recipient,date,title,website}=ctx
 fill(0,0,595,111,navy)
 const facet='334863'
 for(const path of [[[353,0],[424,49],[387,111]],[[400,0],[424,49],[478,111]],[[501,0],[424,49],[574,0]],[[424,49],[595,88]],[[534,111],[563,63],[595,15]],[[534,111],[489,70],[478,111]],[[563,63],[489,70],[501,0]]])line(path,facet,.45)
 logo(31,16,.64)
 text(68,37,'EDELSTEIN',17,white,1,3.2)
 text(562,36,date,10.5,white,0,.45,'right')
 const sub=recipient?L('for')+' '+recipient:''
 const main=title||L(ctx.single?'one':'name')
 text(32,sub?74:86,main,fit(main,523,30,16,1),white,1)
 if(sub)text(33,96,sub,fit(sub,523,12,9,0,.2),gold,0,.2)
 fill(33,109,61,2,gold)
 line([[33,730],[562,730]],pale,.75)
 text(33,752,L('sourcing'),fit(L('sourcing'),529,12.8,10,1),muted,1)
 fill(0,769,595,73,navy)
 const contact=(x,k,value,url,w)=>{
  text(x,791,k,8.5,gold,0,.4)
  text(x,810,value,10.1,white)
  link(x,778,w,39,url)
 }
 contact(33,'WhatsApp','+372 53323429','https://wa.me/37253323429',103)
 contact(153,L('phone'),'+372 56111664','tel:+37256111664',103)
 contact(270,'E-mail','evgeni.edelstein@gmail.com','mailto:evgeni.edelstein@gmail.com',136)
 contact(420,L('site'),'Edelstein',website,85)
 text(562,810,(index+1)+' / '+total,10.6,white,0,.2,'right')
}
function product(p,ctx,x,count,idx){
 const {image,link,text,line}=p,{langIndex,L,prices,edits}=ctx
 const one=count===1,two=count===2
 const y=(one?132:two?152:130)+idx*(two?291:202)
 const size=one?327:two?223:176
 const left=one?33:33+size+22,right=562,w=right-left
 const start=one?y+size+18:y+3,end=one?714:y+size
 const paths=[...new Set(x.photos||[])]
 if(!paths.length)throw Error('Нет фотографии')
 const hero=ctx.covers[x.sku]||paths[0]
 if(!paths.includes(hero))throw Error('Выбранное фото изменилось')
 const mode=one&&paths.length>=3
 if(mode){
  image(33,y,327,327,hero)
  const rest=paths.filter(f=>f!==hero)
  image(370,y,192,158,rest[0]);image(370,y+168,192,159,rest[1])
 }else image(one?(595-size)/2:33,y,size,size,hero)
 if(idx)line([[33,y-(two?34:13)],[562,y-(two?34:13)]],pale,.72)
 const rawName=neat(x.names?.[langIndex])
 const prefix=neat(x.sku)
 const status=L(({EE:'ee',AT:'at',order:'order'})[x.stock])
 if(!rawName||!prefix||!status)throw Error('Проверьте название, артикул и наличие')
 const weight=x.weight>0?(x.approx?'≈ ':'')+neat(Number(x.weight).toLocaleString(L('date'),{minimumFractionDigits:2,maximumFractionDigits:3}))+' ct':L('unknown')
 const price=prices==='request'||x.price==null?L('request'):neat(Number(x.price).toLocaleString(L('date'),{maximumFractionDigits:2}))+' €'
 const dest='https://wa.me/37253323429?text='+encodeURIComponent(L('ask')+' '+prefix+' · '+rawName)
 text(left,start+10,prefix,fit(prefix,w-142,10,8,0,.8),ochre,0,.8)
 text(right,start+10,status,10,muted,0,0,'right')
 const body=neat(edits[x.sku]??x.notes?.[langIndex])
 const cert=neat(x.cert)
 let font=one?28:two?23:21,heading
 do{heading=lines(rawName,w,font,1);if(heading.length<=2)break;font-=.5}while(font>=15)
 if(heading.length>2)throw Error('Слишком длинное название')
 let baseline=start+font+13
 for(const item of heading){text(left,baseline,item,font,ink,1);baseline+=font*1.04}
 baseline+=one?0:2
 text(left,baseline,weight,one?16:13,ochre,0)
 const floor=end-36
 let bodySize=one?12.5:two?11.5:10.75,info,report,top
 for(;bodySize>=9;bodySize-=.25){
  top=baseline+bodySize+6
  info=lines(body,w,bodySize,0)
  report=lines(cert,w,bodySize-.5,0)
  if(top+(info.length+report.length-1)*bodySize*1.27+(report.length?4:0)<=floor)break
 }
 if(bodySize<9)throw Error('Описание слишком длинное. Сократите его в настройках PDF или выберите режим «По одному».')
 for(const item of info){text(left,top,item,bodySize,muted);top+=bodySize*1.27}
 top+=4
 for(const item of report){text(left,top,item,bodySize-.5,ink);top+=bodySize*1.27}
 line([[left,end-25],[right,end-25]],pale,.54)
 if(prices!=='hide')text(left,end-6,price,fit(price,w-139,one?16:13,9,1),ink,1)
 const call=L('view')
 text(right,end-7,call,10,ochre,0,0,'right')
 line([[right-width(call,10,0),end-4],[right,end-4]],gold,.65)
 link(left,end-25,w,25,dest)
}
export function layout(lots,opts={}){
 const lang=opts.lang||'en',langIndex=languages.indexOf(lang)
 if(langIndex<0)throw Error('Неизвестный язык')
 const selected=selectLots(lots,opts)
 if(!selected.length)throw Error('Выберите хотя бы один опубликованный лот')
 if(new Set(selected.map(x=>x.sku)).size!==selected.length)throw Error('Повтор артикула')
 const date=opts.date||localISO(),d=new Date(date+'T12:00:00Z')
 const L=k=>copy[k]?.[langIndex]
 const ctx={L,langIndex,recipient:neat(opts.recipient),title:neat(opts.title),
  single:selected.length===1,date:d.toLocaleDateString(L('date'),{year:'numeric',month:'short',day:'numeric',timeZone:'UTC'}),
  prices:opts.prices||'current',covers:opts.covers||{},edits:opts.edits||{},website:web}
 if(!['current','hide','request'].includes(ctx.prices))throw Error('Выберите режим цены')
 const groups=[]
 const capacity=opts.single?1:3
 for(let i=0;i<selected.length;){
  const count=(capacity===3&&selected.length-i===4)?2:capacity
  groups.push(selected.slice(i,i+count));i+=count
 }
 const pages=groups.map((group,i)=>{
  const p=makePage()
  decorations(p,ctx,i,groups.length)
  group.forEach((x,j)=>{
   try{product(p,ctx,x,group.length,j)}catch(e){throw Error(x.sku+' · '+e.message)}
  })
  return p.items
 })
 return {pages,lang,lots:selected,date}
}
export async function render(plan,load,progress=()=>{}){
 const photos=new Map(),sizes=new Map()
 for(const page of plan.pages)for(const i of page)if(i.kind==='image')sizes.set(i.path,Math.max(sizes.get(i.path)||0,i.w,i.h))
 for(const [path,points] of sizes){
  progress(photos.size+1,sizes.size)
  const img=await load(path,points)
  if(!img?.width||!img.height||img.data?.[0]!==255||img.data[1]!==216)throw Error('Не удалось обработать фото '+path)
  photos.set(path,img)
 }
 return produce(plan.pages,photos,plan.lang)
}
