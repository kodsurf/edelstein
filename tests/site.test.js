import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import {createHash} from 'node:crypto'
import {serve} from '../server/app.js'
import {localStore} from '../server/local.js'
import {parseData,filterRows,stats,histogram,diff,groups} from '../admin/stats.js'
const origin='http://127.0.0.1:4173'
// Recommended launch prices, EUR per lot (28 December 2026).
const launchPrices={
  "GEM-013": 375,
  "GEM-020": 750,
  "GEM-014": 180,
  "GEM-015": 399,
  "GEM-019": 565,
  "GEM-011": 399,
  "GEM-018": 455,
  "GEM-009": 159,
  "GEM-008": 87,
  "GEM-006": 99,
  "GEM-010": 90,
  "GEM-004": 249,
  "GEM-007": 230,
  "GEM-017": 275,
  "GEM-016": 249
}
test('Localized sitemap, product visibility, metadata and HTML without JS',async t=>{
 const {request,db}=isolated(t)
 const sitemap=await (await request('/sitemap.xml')).text()
 const urls=Array.from(sitemap.matchAll(/<loc>(.*?)<\/loc>/g),m=>m[1])
 assert.equal(new Set(urls).size,132)
 const images=Array.from(sitemap.matchAll(/<image:loc>(.*?)<\/image:loc>/g),m=>m[1])
 assert.equal(images.length,116*6)
 assert.equal(new Set(images).size,116)
 for(const lot of db.catalog())for(const photo of lot.photos)assert.ok(images.includes('https://edelstein-gems.ee'+photo))
 assert.doesNotMatch(sitemap,/porcelain|admin|preview=|ask=/)
 for(const url of urls){
   const path=new URL(url).pathname
   const response=await request(path)
   assert.equal(response.status,200,path)
   const html=await response.text()
   assert.ok(html.includes('rel="canonical" href="'+url+'"'))
   assert.equal(html.match(/rel="alternate"/g).length,7)
   if(path.endsWith('/watches/')){assert.ok(!html.includes('id="about"'));continue}
   if(!path.includes('/gem/'))assert.match(html,/id="about"/)
   const schema=JSON.parse(html.match(/application\/ld\+json">(.*?)<\/script>/)[1])
   if(path==='/')assert.ok(html.split('</head>')[0].includes('<meta name="google-site-verification" content="uxbRlPAhJxvPyP3JRJchX8hwqtGUzjrBXNi8Mwm_2ao" />'))
   assert.equal(schema.url,url)
   assert.ok(!html.includes('undefined'))
   if(path.includes('/gem/')){
     assert.equal(schema['@type'],'Product')
     const expected=launchPrices[path.split('/').at(-1)] ?? null
     if(expected===null)assert.ok(!schema.offers)
     else {
       assert.equal(schema.offers.price,expected)
       assert.equal(schema.offers.priceCurrency,'EUR')
     }
   }else assert.equal(html.match(/class="card"/g).length,20)
 }
 const lot=db.catalog()[0]
 db.save('lot',lot.sku,{...lot,price:280},0)
 const product='/de-at/gem/'+lot.sku
 assert.match(await (await request(product)).text(),/"price":280/)
 db.save('lot',lot.sku,{...lot,listed:false},1)
 assert.equal((await request(product)).status,404)
 const reduced=await (await request('/sitemap.xml')).text()
 assert.ok(!reduced.includes(lot.sku))
 for(const p of lot.photos)assert.ok(!reduced.includes(p))
 assert.match(await (await request('/robots.txt')).text(),/Allow: \/\nDisallow: \/admin\nDisallow: \/api\/admin\/\n\nSitemap: https:\/\/edelstein-gems\.ee\/sitemap\.xml/)
 assert.match(await (await request('/?preview=sage')).text(),/noindex/)
})
const src=Buffer.from(Array.from({length:60},(_,i)=>JSON.stringify({
 id:'test-'+i,mineral:'Сапфир',primary_color:'Синий',weight_ct:1.2,price_eur:120+i,eur_per_ct:(120+i)/1.2,
 statistical_eligible:true,source_url:'https://example.org/'+i,status:'Предложение'
})).join('\n'))
const records=parseData(src)
const checksum=b=>createHash('sha256').update(b).digest('hex')
function isolated(t){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'edelstein-test-'))
 t.after(()=>fs.rmSync(dir,{recursive:true,force:true}))
 const db=localStore(dir)
 let cookie=''
 async function request(p,body,headers={}){
   const post=body!==undefined
   const req=new Request(origin+p,{method:post?'POST':'GET',headers:{origin,cookie,'Content-Type':'application/json',...headers},body:post?(body instanceof Uint8Array?body:JSON.stringify(body)):undefined})
   const response=await serve(req,db)
   if(response.headers.has('Set-Cookie'))cookie=response.headers.get('Set-Cookie').split(';')[0]
   return response
 }
 const login=async(user='admin',password='admin')=>request('/api/admin/login',{user,password})
 return {db,request,login,dir,getCookie:()=>cookie}
}
test('Public routes give all catalog pictures, translations and video and keep private data closed',async t=>{
 const {request}=isolated(t)
 const catalog=await (await request('/api/catalog')).json()
 assert.equal(catalog.length,20)
 assert.equal(catalog.flatMap(x=>x.photos).length,116)
 assert.equal(catalog.filter(x=>x.video).length,4)
 for(const x of catalog){
   assert.equal(x.names.length,3);assert.equal(x.notes.length,3)
   assert.equal(x.stock,'EE');assert.equal(x.price,launchPrices[x.sku]??null)
   for(const url of [...x.photos,x.video].filter(Boolean)){const r=await request(url);assert.equal(r.status,200);assert.ok((await r.arrayBuffer()).byteLength>1000)}
 }
 const html=await (await request('/')).text(),script=await (await request('/store.js')).text()
 assert.doesNotMatch(html+script,/\/admin|market_raw|Haldus|Manage/)
 assert.match(script,/tel:\+37256111664/);assert.match(script,/wa.me\/37253323429/)
 assert.doesNotMatch(script,/tel:\+37253323429/)
 for(const p of ['/admin/panel.js','/api/admin/market','/api/admin/state','/admin/panel.html','/admin/stats.js'])assert.equal((await request(p)).status,401)
 for(const p of ['/private/edelstein_market_raw.jsonl','/private/state.json','/data/catalog.json','/server/local.js'])assert.equal((await request(p)).status,404)
})
test('Login, change credentials, invalidate old cookie and logout',async t=>{
 const {request,login,getCookie}=isolated(t)
 assert.equal((await login('wrong','wrong')).status,401)
 const res=await login()
 assert.equal(res.status,200);assert.match(res.headers.get('Set-Cookie'),/HttpOnly/)
 const prev=getCookie()
 assert.match(await (await request('/admin')).text(),/Аналитика/)
 const pass=crypto.randomUUID()
 assert.equal((await request('/api/admin/account',{user:'new',old:'admin',password:pass})).status,200)
 assert.equal((await request('/api/admin/state',undefined,{cookie:prev})).status,401)
 assert.equal((await login()).status,401)
 assert.equal((await login('new',pass)).status,200)
 assert.equal((await request('/api/admin/logout',{})).status,200)
 assert.equal((await request('/api/admin/state')).status,401)
})
test('Authentication checks origin, owner and rate limit',async t=>{
 const {request,login,db}=isolated(t)
 assert.equal((await request('/api/admin/login',{user:'admin',password:'admin'},{origin:'https://example.org'})).status,403)
 db.owner=false;assert.equal((await login()).status,403);db.owner=true
 for(let i=0;i<12;i++)assert.equal((await login('test','test')).status,401)
 assert.equal((await login()).status,429)
})
test('Edit price and availability, persist across restarts, reject stale edits, unlist and restore',async t=>{
 const {request,login,dir}=isolated(t);await login()
 const read=async()=> (await (await request('/api/catalog')).json()).find(x=>x.sku==='GEM-013')
 let lot=await read()
 for(const [stock,price] of [['AT',380.25],['order',null],['EE',330]]){
   const r=await request('/api/admin/lot',{...lot,stock,price});assert.equal(r.status,200)
   assert.equal((await request('/api/admin/lot',lot)).status,409)
   lot=await read();assert.equal(lot.stock,stock);assert.equal(lot.price,price)
   assert.equal(localStore(dir).get('lot',lot.sku).price,price)
 }
 assert.equal((await request('/api/admin/lot',{...lot,listed:false})).status,200);assert.equal(await read(),undefined)
 assert.equal((await request('/api/admin/lot',{...lot,revision:lot.revision+1})).status,200)
 assert.equal((await read()).listed,true)
})
test('New lot, uploaded cover, non-image rejection',async t=>{
 const {request,login}=isolated(t);await login()
 const base=(await (await request('/api/catalog')).json())[0]
 const res=await request('/api/admin/photo',fs.readFileSync('public/g/13-0.jpg'))
 const {path}=await res.json()
 assert.equal((await request(path)).status,200)
 assert.equal((await request('/api/admin/photo',Buffer.from('file'))).status,400)
 assert.equal((await request('/api/admin/lot',{...base,photos:[path],sku:'GEM-021',create:true})).status,200)
 assert.equal((await (await request('/api/catalog')).json()).length,21)
})
test('Customer enquiry creates a CRM lead, notes and follow-up stay private',async t=>{
 const {request,login}=isolated(t)
 assert.equal((await request('/api/enquiry',{name:'Example',contact:'a@example.org',request:'sapphire',sku:'GEM-013',stage:'won'})).status,201)
 await login()
 const state=async()=> (await (await request('/api/admin/state')).json()).leads
 const [lead]=await state();assert.equal(lead.stage,'new')
 assert.equal((await request('/api/admin/lead',{...lead,note:'private',due:'2027-01-05',stage:'offer'})).status,200)
 assert.equal((await state())[0].stage,'offer')
 assert.doesNotMatch(await (await request('/api/catalog')).text(),/a@example.org|private/)
})
test('Import, comparison, invalid files, stale version and rollback with original bytes',async t=>{
 const {request,login,db}=isolated(t);await login()
 db.writeMarket(src)
 const url='/api/admin/market'
 const subset=Buffer.from(records.slice(0,50).map(x=>JSON.stringify(x.raw)).join('\n'))
 assert.deepEqual(diff(records,parseData(subset)),{added:0,changed:0,removed:records.length-50})
 for(const bad of ['{','{}','',...[JSON.stringify(records[0].raw)].map(v=>v+'\n'+v)]){
   assert.throws(()=>parseData(Buffer.from(bad)))
   assert.equal((await request(url,Buffer.from(bad))).status,400)
 }
 assert.equal((await request(url,subset,{'If-Match':'stale'})).status,409)
 assert.equal((await request(url,subset,{'If-Match':checksum(src)})).status,200)
 assert.equal(checksum(await (await request(url)).arrayBuffer().then(b=>new Uint8Array(b))),checksum(subset))
 const old=new Uint8Array(await (await request(url+'?version=previous')).arrayBuffer())
 assert.equal(checksum(old),checksum(src));assert.equal((await request(url,old,{'If-Match':checksum(subset)})).status,200)
 assert.equal(checksum(new Uint8Array(await (await request(url)).arrayBuffer())),checksum(src))
})
test('Price breakdown keeps extremes, ties, exact bins, offers and sales independent',()=>{
 const sample=[1,2,3,1000].map(unit=>({unit}))
 const stats1=stats(sample,'unit')
 assert.deepEqual([stats1.min,stats1.median,stats1.mean,stats1.max],[1,2.5,251.5,1000])
 for(const mode of [true,false])for(const set of [sample,[{unit:5},{unit:5}],records.filter(x=>x.unit>0)]){
  const parts=histogram(set,'unit',mode)
  assert.equal(parts.flatMap(g=>g.rows).length,set.length)
  assert.equal(new Set(parts.flatMap(g=>g.rows)).size,set.length)
 }
 const blue=filterRows(records,{scope:'approved',status:'Предложение',mineral:'Сапфир',primary_color:'Синий',from:1,to:2})
 assert.ok(blue.length>0);assert.ok(blue.every(x=>x.weight>=1&&x.weight<2&&x.status==='Предложение'))
 assert.equal(groups(blue,['market_country','marketplace']).reduce((n,g)=>n+g.rows.length,0),blue.length)
})

test('Worker build requires the configured owner and keeps uploaded snapshots private',async ()=>{
 const {default:worker}=await import('../dist/server/index.js')
 const state=new Map(),objects=new Map()
 const env={ADMIN_EMAIL:'owner@example.org',INITIAL_PASSWORD:crypto.randomUUID(),DB:{
  prepare(sql){return {bind(...args){return {
    first(){return state.get(args[0]+'/'+args[1])},
    all(){return {results:[...state].filter(([k])=>k.startsWith(args[0]+'/')).map(([,x])=>x)}},
    run(){const [k,id,value,rev]=sql.startsWith('INSERT')?args:[args[1],args[2],args[0],args[3]]
     if((state.get(k+'/'+id)?.rev||0)!==(rev||0))return {meta:{changes:0}}
     state.set(k+'/'+id,{value,rev:(rev||0)+1});return {meta:{changes:1}}}
   }}}}
 },BUCKET:{get:async k=>objects.has(k)?{body:objects.get(k)}:null,put:async(k,v)=>objects.set(k,v)}}
 const snapshotBytes=src
 assert.ok(!fs.readFileSync('server/build.js','utf8').includes('private/'))
 objects.set('edelstein/market.jsonl',snapshotBytes)
 const base='https://example.org'
 let cookie=''
 const call=async(path,body,owner=true)=>{
  const r=await worker.fetch(new Request(base+path,{method:body?'POST':'GET',headers:{origin:base,cookie,'content-type':'application/json','oai-authenticated-user-email':owner?env.ADMIN_EMAIL:'visitor@example.org'},body}),env)
  if(r.headers.has('set-cookie'))cookie=r.headers.get('set-cookie').split(';')[0]
  return r
 }
 const auth=JSON.stringify({user:'admin',password:env.INITIAL_PASSWORD})
 assert.match(await (await call('/de-at/gem/GEM-013')).text(),/Blauer Saphir/)
 assert.equal((await call('/')).status,200)
 assert.equal((await call('/api/admin/login',auth,false)).status,403)
 assert.equal((await call('/api/admin/market')).status,401)
 assert.match((await call('/api/admin/login',auth)).headers.get('Set-Cookie'),/Secure/)
 assert.equal((await call('/api/admin/market',undefined,false)).status,403)
 assert.equal((await (await call('/api/admin/state')).json()).lots.length,20)
 assert.equal(checksum(new Uint8Array(await (await call('/api/admin/market')).arrayBuffer())),checksum(snapshotBytes))
 assert.equal((await call('/api/admin/market',JSON.stringify(records[0].raw))).status,200)
 assert.equal(parseData(await (await call('/api/admin/market')).arrayBuffer()).length,1)
 assert.equal(checksum(new Uint8Array(await (await call('/api/admin/market?version=previous')).arrayBuffer())),checksum(snapshotBytes))
})

test('Only the owner can persist a validated storefront theme',async t=>{
 const {request,login}=isolated(t)
 const url='/api/admin/theme'
 assert.equal((await request('/api/catalog')).headers.get('X-Store-Theme'),'emerald')
 assert.equal((await request(url,{name:'wine',revision:0})).status,401)
 await login()
 assert.equal((await request(url,{name:'invalid',revision:0})).status,400)
 for(const [revision,name] of ['sage','sapphire','wine','graphite','emerald'].entries()){
   assert.equal((await request(url,{name,revision})).status,200)
   assert.equal((await request('/api/catalog')).headers.get('X-Store-Theme'),name)
   assert.equal((await request(url,{name,revision})).status,409)
 }
})

test('Collection visibility and prices are independent of gems',async t=>{
 const {request,login}=isolated(t)
 const path='/api/admin/collections',config={watches:false,porcelain:true,revision:0,prices:[null,115,79,149]}
 const catalog=await (await request('/api/catalog')).text()
 assert.equal((await request(path,config)).status,401)
 for(const prefix of ['/','/ru/','/en/','/lv/','/lt/','/de-at/']){
   const html=await (await request(prefix+'watches/')).text()
   assert.equal(html.match(/class="timepiece"/g).length,4)
   assert.equal((await request(prefix+'porcelain/')).status,404)
   for(const [,src] of html.matchAll(/src="(\/watch-\d+.webp)"/g))assert.equal((await request(src)).status,200)
 }
 await login()
 assert.equal((await request(path,{...config,prices:[]})).status,400)
 assert.equal((await request(path,config)).status,200)
 assert.equal((await request(path,config)).status,409)
 assert.equal((await request('/ru/watches/')).status,404)
 assert.equal((await request('/ru/porcelain/')).status,200)
 assert.doesNotMatch(await (await request('/sitemap.xml')).text(),/watches|porcelain/)
 assert.doesNotMatch(await (await request('/')).text(),/watches/)
 assert.equal((await request(path,{...config,revision:1,porcelain:false})).status,200)
 assert.doesNotMatch(await (await request('/')).text(),/class="collections"/)
 assert.equal((await request(path,{...config,revision:2,watches:true})).status,200)
 assert.match(await (await request('/ru/watches/')).text(),/Цена по запросу/)
 assert.equal(await (await request('/api/catalog')).text(),catalog)
})

test('Daily metrics are private, aggregated and exclude raw referral data',async t=>{
 const {request,login}=isolated(t)
 const hit=b=>request('/api/traffic',b)
 assert.equal((await request('/api/admin/traffic')).status,401)
 assert.equal((await hit({event:'lead'})).status,400)
 assert.equal((await hit({event:'page',source:'https://private.example'})).status,400)
 for(const event of ['page','page','whatsapp','save'])assert.equal((await hit({event,sku:'GEM-013',source:'instagram',url:'private.example'})).status,204)
 await login()
 const rows=await (await request('/api/admin/traffic')).json()
 assert.equal(rows.length,1)
 assert.equal(rows[0].items['GEM-013'].page,2)
 assert.equal(rows[0].sources.instagram,2)
 assert.equal(rows[0].totals.whatsapp,1)
 assert.equal((await hit({event:'search',previous:'private text'})).status,400)
 assert.equal((await hit({event:'page',section:'gem',language:'et',source:'direct',sku:'GEM-013'})).status,204)
 assert.equal((await hit({event:'form',previous:'page',sku:'GEM-013'})).status,204)
 const [report]=await (await request('/api/admin/traffic')).json()
 assert.equal(report.items['GEM-013'].form,1)
 assert.equal(report.steps['page>form'],1)
 assert.equal(report.languages.et,1)
 assert.equal(report.sections.gem,1)
 assert.ok(!JSON.stringify(rows).includes('private.example'))
 const watches=await (await request('/ru/watches/')).text()
 assert.match(watches,/class="collections languages"/)
 assert.match(watches,/href="\/de-at\/watches\/"/)
})
