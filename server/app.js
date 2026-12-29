import {collections} from './collections.js'
import {storefrontPath,storefront} from './seo.js'
const encoder=new TextEncoder()
const hex=bytes=>Array.from(new Uint8Array(bytes),x=>x.toString(16).padStart(2,'0')).join('')
const random=()=>hex(crypto.getRandomValues(new Uint8Array(32)))
const digest=async key=>hex(await crypto.subtle.digest('SHA-256',encoder.encode(key)))
async function hash(password,salt){
  const key=await crypto.subtle.importKey('raw',encoder.encode(password),'PBKDF2',false,['deriveBits'])
  return hex(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:encoder.encode(salt),iterations:100000},key,256))
}
function equal(a,b){
  if(!a||!b||a.length!==b.length)return false
  let d=0
  for(let i=0;i<a.length;i++)d|=a.charCodeAt(i)^b.charCodeAt(i)
  return d===0
}
const deny=(status,error)=>{throw Object.assign(new Error(error),{status})}
const json=(obj,status=200,headers={})=>Response.json(obj,{status,headers})
function string(s,max=200,required=false){
  if(typeof s!=='string'||s.length>max||(required&&!s.trim()))deny(400,'Проверьте заполнение полей')
  return s.trim()
}
const num=(n,max)=>n===null?null:typeof n==='number'&&Number.isFinite(n)&&n>0&&n<=max?n:deny(400,'Нужна положительная величина')
const pick=(v,values)=>values.includes(v)?v:deny(400,'Недопустимый вариант')
function lot(body){
  const sku=string(body.sku,28,true)
  if(!/^[A-Z0-9][A-Z0-9-]{1,27}$/.test(sku))deny(400,'Некорректный артикул')
  const photos=body.photos
  if(!Array.isArray(photos)||!photos.length||photos.length>20||!photos.every(p=>typeof p==='string'&&/^\/(g\/\d+-\d+\.jpg|media\/[a-f0-9-]{36}\.(jpg|png|webp))$/.test(p)))deny(400,'Нужно от 1 до 20 фотографий')
  const translate=(data,max,required)=>[0,1,2].map(i=>string(data?.[i],max,required))
  return {sku,names:translate(body.names,130,true),notes:translate(body.notes,2500,false),cert:string(body.cert,250),photos,
    stock:pick(body.stock,['EE','AT','order']),type:pick(body.type,['sapphire','spinel','aqua','emerald','amethyst','other']),
    weight:num(body.weight,100000),approx:!!body.approx,listed:!!body.listed,price:body.price===null?null:Math.round(num(body.price,1e8)*100)/100||deny(400,'Минимальная цена 0,01 €')}
}
function lead(b,internal){
  const date=new Date().toISOString()
  const record={name:string(b.name,120,true),contact:string(b.contact,200,true),request:string(b.request,3000,true),sku:string(b.sku||'',28),updated:date}
  if(!internal)return {...record,created:date,id:crypto.randomUUID(),stage:'new',note:'',due:'',source:'Витрина'}
  return {...record,created:string(b.created||date,32),id:b.id||crypto.randomUUID(),stage:pick(b.stage,['new','work','offer','won','closed']),note:string(b.note,5000),due:string(b.due,10),source:string(b.source,60)}
}
async function bodyBytes(request,max){
  if(Number(request.headers.get('content-length'))>max)deny(413,'Слишком большой файл')
  const reader=request.body?.getReader()
  if(!reader)deny(400,'Нет данных')
  let n=0,parts=[]
  while(true){const {done,value}=await reader.read();if(done)break
    n+=value.length
    if(n>max){await reader.cancel();deny(413,'Слишком большой файл')}
    parts.push(value)
  }
  const bytes=new Uint8Array(n);let start=0
  for(let part of parts){bytes.set(part,start);start+=part.length}
  return bytes
}
async function payload(r){
  if(!r.headers.get('content-type')?.startsWith('application/json'))deny(415,'Ожидается JSON')
  const bytes=await bodyBytes(r,60000)
  try{const b=JSON.parse(new TextDecoder().decode(bytes));if(b&&typeof b==='object'&&!Array.isArray(b))return b}catch{}
  deny(400,'Некорректный формат')
}
const actions=['page','detail','save','photo','video','whatsapp','phone','email','instagram','unsave','form','search','filter','stock','saved','language','gallery','collection','sourcing','about','contact','watch']
const sections=['home','gem','watches','porcelain']
// One aggregate per UTC day. No raw URLs, IPs or visitor identifiers.
async function recordMetric(db,event,sku='',source='',context={}){
 const date=new Date().toISOString().slice(0,10)
 for(let attempt=0;attempt<6;attempt++){
   const {revision=0,...row}=await db.get('traffic',date)||{date,totals:{},items:{},sources:{},countries:{}}
   const bump=(obj,k)=>obj[k]=(obj[k]||0)+1
   bump(row.totals,event)
   if(context.previous)bump(row.steps??={},context.previous+'>'+event)
   if(context.section&&event==='page')bump(row.sections??={},context.section)
   if(context.language&&event==='page')bump(row.languages??={},context.language)
   if(sku)bump(row.items[sku]??={},event)
   if(event==='page'){
     bump(row.countries,/^[A-Z]{2}$/.test(db.country)?db.country:'XX')
     bump(row.sources,source)
   }
   try{await db.save('traffic',date,row,revision);return}
   catch(err){if(err.status!==409||attempt===5)throw err}
 }
}
async function route(request,db){
  const url=new URL(request.url),p=url.pathname,post=request.method==='POST'
  if(!post&&request.method!=='GET')deny(405,'Метод недоступен')
  if(post&&request.headers.get('origin')!==url.origin)deny(403,'Отправьте форму с сайта')
  if(!post&&/^\/media\/[a-f0-9-]{36}\.(jpg|png|webp)$/.test(p))return db.media(p.slice(7))
  if(!post&&storefrontPath(p))return storefront(url,db)
  const theme=async()=>await db.get('settings','theme')||{name:'emerald',revision:0}
  if(!post&&p==='/api/catalog'){
    const [lots,style,c]=await Promise.all([db.catalog(),theme(),collections(db)])
    return json(lots.filter(x=>x.listed),200,{'X-Store-Theme':style.name,'X-Collections':c.revision})
  }
  const now=Date.now()
  async function throttle(type,limit){
    const id=await digest(type+db.ip)
    const prev=await db.get('rate',id)
    const count=prev?.until>now?prev.count+1:1
    if(count>limit)deny(429,'Слишком много попыток. Повторите через 10 минут.')
    await db.save('rate',id,{count,until:count===1?now+600000:prev.until},prev?.revision||0)
  }
  if(post&&p==='/api/traffic'){
    if(Number(request.headers.get('content-length'))>512)deny(413,'Too large')
    const b=await payload(request)
    const event=pick(b?.event,actions)
    const previous=b.previous?pick(b.previous,actions):''
    const section=b.section?pick(b.section,sections):''
    const language=b.language?pick(b.language,['et','ru','en','lv','lt','de']):''
    const sku=string(b.sku??'',28)
    if(sku&&!/^[A-Z0-9][A-Z0-9-]{1,27}$/.test(sku))deny(400,'Invalid lot')
    if(sku&&!['W-01','W-02','W-03','W-04'].includes(sku)&&!(await db.catalog()).some(x=>x.listed&&x.sku===sku))deny(400,'Unknown lot')
    const source=event==='page'?pick(b.source,['direct','internal','google','instagram','email','other','facebook','whatsapp']):''
    await recordMetric(db,event,sku,source,{previous,section,language})
    return new Response(null,{status:204})
  }
  if(post&&p==='/api/enquiry'){
    const b=await payload(request)
    if(b.website)deny(400,'Некорректный запрос')
    const row=lead(b,false)
    if(row.sku&&!(await db.catalog()).some(x=>x.sku===row.sku&&x.listed))deny(400,'Лот недоступен')
    await throttle('crm',8)
    await db.save('lead',row.id,row,0)
    await recordMetric(db,'lead',row.sku).catch(()=>console.error('Could not count enquiry'))
    return json({ok:true},201)
  }
  const isAdmin=p==='/admin'||p==='/admin/'||p.startsWith('/admin/')||p.startsWith('/api/admin/')
  if(!isAdmin)return !post?db.asset(p):deny(404,'Не найдено')
  if(!db.owner){
    if(p==='/admin'||p==='/admin/')return new Response('<!doctype html><html lang="ru"><meta charset="utf-8"><title>Edelstein</title><a href="/signin-with-chatgpt?return_to=%2Fadmin" target="_top">Войти через ChatGPT как владелец</a></html>',{headers:{'Content-Type':'text/html;charset=utf-8'}})
    deny(403,'Доступ только для владельца')
  }
  const account=await db.get('auth','main')
  const sid=request.headers.get('Cookie')?.match(/(?:^|;\s*)edel_session=([a-f0-9]{64})(?:;|$)/)?.[1]
  const current=account&&sid&&account.expires>now&&equal(await digest(sid),account.session)
  const cookie=(v,t)=>'edel_session='+v+'; Path=/; SameSite=Strict; HttpOnly; Max-Age='+t+(url.protocol==='https:'?'; Secure':'')
  if(!post&&(p==='/admin'||p==='/admin/')){
    if(!account&&db.setup){
      const html=await db.asset('/admin/login.html').text()
      return new Response(html.replace('Вход в панель','Создайте логин и пароль').replace('current-password','new-password" minlength="12').replace('Пароль<input','Пароль от 12 символов<input').replace('>Войти<','>Создать и войти<'),{headers:{'Content-Type':'text/html;charset=utf-8','Cache-Control':'no-store'}})
    }
    return db.asset(current?'/admin/panel.html':'/admin/login.html')
  }
  if(!post&&['/admin/base.css','/admin/login.js'].includes(p))return db.asset(p)
  if(post&&p==='/api/admin/login'){
    const b=await payload(request)
    await throttle('login',12)
    const password=string(b.password,256,true)
    const user=string(b.user,80,true)
    let auth=account
    if(!auth){
      const salt=random()
      if(db.setup&&(password.length<12||password===user))deny(400,'Задайте пароль от 12 символов, отличный от логина')
      auth=db.setup?{user,salt,hash:await hash(password,salt),needsChange:false,revision:0}:{user:'admin',salt,hash:await hash(db.initial,salt),needsChange:true,revision:0}
    }
    const check=await hash(password,auth.salt)
    if(!equal(check,auth.hash)||user!==auth.user)deny(401,'Неверный логин или пароль')
    const token=random()
    await db.save('auth','main',{...auth,session:await digest(token),expires:now+28800000},auth.revision)
    return json({ok:true},200,{'Set-Cookie':cookie(token,28800)})
  }
  if(!current)deny(401,'Требуется авторизация')
  if(!post&&p.startsWith('/admin/'))return db.asset(p)
  if(post&&p==='/api/admin/logout'){
    await db.save('auth','main',{...account,session:null,expires:0},account.revision)
    return json({ok:true},200,{'Set-Cookie':cookie('',0)})
  }
  if(post&&p==='/api/admin/account'){
    const b=await payload(request)
    await throttle('account',10)
    if(!equal(await hash(string(b.old,256,true),account.salt),account.hash))deny(403,'Текущий пароль неверен')
    const user=string(b.user,80,true),password=string(b.password,256,true)
    if(password.length<12||password===user)deny(400,'Задайте пароль не короче 12 символов, отличный от логина')
    const salt=random()
    await db.save('auth','main',{user,salt,hash:await hash(password,salt),needsChange:false},account.revision)
    return json({ok:true},200,{'Set-Cookie':cookie('',0)})
  }
  if(!post&&p==='/api/admin/traffic'){
    const start=new Date(now-364*86400000).toISOString().slice(0,10)
    return json((await db.list('traffic')).filter(x=>x.date>=start))
  }
  if(!post&&p==='/api/admin/state')return json({user:account.user,needsChange:account.needsChange,theme:await theme(),collections:await collections(db),lots:await db.catalog(),leads:await db.list('lead')})
  if(post&&p==='/api/admin/collections'){
    const {watches,porcelain,prices,revision}=await payload(request)
    if(typeof watches!=='boolean'||typeof porcelain!=='boolean'||!Number.isSafeInteger(revision)||revision<0||
      !Array.isArray(prices)||prices.length!==4||!prices.every(n=>n===null||Number.isSafeInteger(n)&&n>0&&n<=1000000))deny(400,'Проверьте цены и настройки')
    await db.save('settings','collections',{watches,porcelain,prices},revision)
    return json({watches,porcelain,prices,revision:revision+1})
  }
  if(post&&p==='/api/admin/theme'){
    const b=await payload(request)
    const name=pick(b.name,['emerald','sage','sapphire','wine','graphite'])
    if(!Number.isSafeInteger(b.revision)||b.revision<0)deny(400,'Неверная версия')
    await db.save('settings','theme',{name},b.revision)
    return json({name,revision:b.revision+1})
  }
  if(post&&p==='/api/admin/photo'){
    const img=await bodyBytes(request,6*1024*1024)
    const head=hex(img.slice(0,12))
    const ext=head.startsWith('ffd8ff')?'jpg':head.startsWith('89504e470d0a1a0a')?'png':/^52494646.{8}57454250/.test(head)?'webp':null
    if(!ext)deny(400,'Изображение должно быть JPEG, PNG или WebP')
    const name=crypto.randomUUID()+'.'+ext
    await db.writeMedia(name,img)
    return json({path:'/media/'+name})
  }
  if(post&&(p==='/api/admin/lot'||p==='/api/admin/lead')){
    const b=await payload(request),isLot=p.endsWith('/lot')
    const record=isLot?lot(b):lead(b,true)
    const id=isLot?record.sku:record.id
    if(!isLot&&!/^[a-f0-9-]{36}$/.test(id))deny(400,'Неверный код')
    if(isLot){
      const original=(await db.catalog()).find(x=>x.sku===id)
      if(original?.video)record.video=original.video
      if(original&&b.create)deny(409,'Артикул уже существует')
      for(let path of record.photos)if(!await db.hasPhoto(path))deny(400,'Фото отсутствует')
    }
    if(!Number.isInteger(b.revision)||b.revision<0)deny(400,'Нет версии')
    await db.save(isLot?'lot':'lead',id,record,b.revision)
    return json({ok:true})
  }
  if(p==='/api/admin/market'){
    if(!post)return db.market(url.searchParams.get('version')==='previous')
    const bytes=await bodyBytes(request,40*1024*1024)
    const lines=new TextDecoder('utf-8',{fatal:true}).decode(bytes).split(/\r?\n/)
    const ids=new Set()
    for(const [index,line] of lines.entries()){
      if(!line.trim())continue
      let r
      try{r=JSON.parse(line)}catch{deny(400,'Ошибка JSON в строке '+(index+1))}
      if(typeof r?.id!=='string'||!r.id.trim()||ids.has(r.id)||!('mineral' in r)||!('price_eur' in r))deny(400,'Проверьте формат или повтор ID в строке '+(index+1))
      ids.add(r.id)
    }
    if(!ids.size)deny(400,'Пустой файл')
    const expected=request.headers.get('If-Match')
    if(expected){
      const active=await db.market()
      if(active&&expected!==hex(await crypto.subtle.digest('SHA-256',await active.arrayBuffer())))deny(409,'База уже обновлена. Перезагрузите аналитику.')
    }
    await db.writeMarket(bytes)
    return json({rows:ids.size})
  }
  deny(404,'Не найдено')
}
export function combine(seed,changes){
  const map=new Map(seed.map(x=>[x.sku,x]))
  for(const x of changes)map.set(x.sku,x)
  return Array.from(map.values())
}
export async function serve(r,db){
  let res
  try{res=await route(r,db)}catch(e){
    if(!e.status)console.error('Request failed',e.message)
    res=json({error:e.status?e.message:'Ошибка сервера'},e.status||500)
  }
  if(!res)res=new Response('Not found',{status:404})
  const h=res.headers
  h.set('X-Content-Type-Options','nosniff')
  h.set('Referrer-Policy','no-referrer')
  h.set('Cache-Control',new URL(r.url).pathname.startsWith('/g/')?'public, max-age=86400':'private, no-store')
  h.set('Content-Security-Policy',"default-src 'self'; img-src 'self' blob: data:; style-src 'self' 'unsafe-inline'; script-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'self' https://chatgpt.com")
  if(/^\/(?:api|admin)/.test(new URL(r.url).pathname))h.set('X-Robots-Tag','noindex, nofollow')
  return res
}
