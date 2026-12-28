import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {localStore} from '../server/local.js'
import {serve} from '../server/app.js'
import {layout,render,filename} from '../admin/catalogue-layout.js'
const rows=JSON.parse(fs.readFileSync('data/catalog.json'))
const text=p=>p.pages.flat().filter(i=>i.kind==='text').map(i=>i.value).join('\n')
const photos=p=>p.pages.flat().filter(i=>i.kind==='image')
test('Page breaks and fonts work for all three languages, including individual profiles',()=>{
 for(const lang of ['ru','en','et']){
  for(let n=1;n<=rows.length;n++){
   const p=layout(rows.slice(0,n),{lang,recipient:'Müller & Pärt / Ольга',date:'2026-12-28'})
   assert.equal(p.pages.length,Math.ceil(n/3))
   assert.equal(p.lots.length,n)
   for(const x of p.lots)assert.equal(p.pages.flat().filter(a=>a.value===x.sku).length,1)
   for(const page of p.pages)assert.ok(page.some(x=>x.value?.includes('Müller & Pärt / Ольга')))
   if(n===4)assert.deepEqual(p.pages.map(a=>a.filter(x=>x.kind==='image').length),[2,2])
  }
  const detailed=layout(rows,{lang,single:true})
  assert.equal(detailed.pages.length,rows.length)
  assert.ok(photos(detailed).length>=rows.length)
 }
})
test('Publication, filter, prices, per-client notes and custom photo',()=>{
 const x={...rows[0],price:511.5,stock:'AT'}
 const lots=[x,{...rows[1],listed:false,stock:'AT'},rows[2]]
 const opts={lang:'ru',stock:'AT',recipient:'Анна',edits:{[x.sku]:'Тестовый текст'},covers:{[x.sku]:x.photos[1]}}
 const plan=layout(lots,opts)
 assert.deepEqual(plan.lots,[x])
 assert.match(text(plan),/511,5 €/);assert.match(text(plan),/На складе в Австрии/)
 assert.match(text(plan),/Тестовый текст/);assert.match(text(plan),/Подборка для Анна/)
 assert.equal(photos(plan)[0].path,x.photos[1])
 assert.doesNotMatch(text(layout(lots,{...opts,prices:'hide'})),/€|Цена по запросу/)
 assert.match(text(layout(lots,{...opts,prices:'request'})),/Цена по запросу/)
 assert.doesNotMatch(text(layout(rows)),/Тестовый текст|Анна/)
 assert.throws(()=>layout(lots,{skus:[rows[1].sku]}))
 assert.throws(()=>layout(lots,{title:'X'.repeat(500)}))
 assert.throws(()=>layout(lots,{edits:{[x.sku]:'Test '.repeat(500)}}))
 assert.throws(()=>layout([{...x,photos:[]}]))
 assert.doesNotMatch(filename(plan),/Анна/)
})
test('Produces navigable PDF with correct cross references, Unicode mapping and per-lot WhatsApp links',async()=>{
 const plan=layout(rows,{lang:'et'})
 const visited=[]
 const pdf=await render(plan,async path=>({data:fs.readFileSync('public'+path),width:100,height:100}),(i,n)=>visited.push([i,n]))
 assert.deepEqual(visited.at(-1),[rows.length,rows.length])
 const raw=Buffer.from(pdf).toString('latin1')
 assert.ok(raw.startsWith('%PDF-1.7'))
 const offset=Number(raw.match(/startxref\n(\d+)\n%%EOF/)[1])
 const refs=raw.slice(offset).split('\n')
 assert.equal(refs[0],'xref')
 for(let i=1;i<Number(refs[1].split(' ')[1]);i++)assert.ok(raw.startsWith(i+' 0 obj',Number(refs[i+2].slice(0,10))))
 assert.ok(raw.includes('/ToUnicode'))
 const urls=[...raw.matchAll(/\/URI <([a-f0-9]+)>/g)].map(m=>Buffer.from(m[1],'hex').toString())
 for(const lot of rows)assert.ok(urls.some(url=>url.startsWith('https://wa.me/37253323429?text=')&&url.includes(lot.sku)))
 assert.ok(urls.includes('tel:+37256111664'))
 await assert.rejects(render(plan,async()=>({})))
})
test('Admin assets require login. Current edits, new items and hidden lots are reflected',async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'pdf-test-'))
 t.after(()=>fs.rmSync(dir,{recursive:true,force:true}))
 const db=localStore(dir),origin='http://127.0.0.1:4173'
 let cookie=''
 const req=async(url,params)=>{
  const res=await serve(new Request(origin+url,{method:params?'POST':'GET',body:params?JSON.stringify(params):undefined,headers:{origin,cookie,'Content-Type':'application/json'}}),db)
  if(res.headers.has('Set-Cookie'))cookie=res.headers.get('Set-Cookie').split(';')[0]
  return res
 }
 const assets=fs.readdirSync('admin').filter(f=>f.startsWith('catalogue')).map(f=>'/admin/'+f)
 for(const url of assets)assert.equal((await req(url)).status,401)
 assert.equal((await req('/api/admin/login',{user:'admin',password:'admin'})).status,200)
 for(const url of assets)assert.equal((await req(url)).status,200)
 assert.match(await (await req('/admin/panel.js')).text(),/import ['"].\/catalogue-panel.js['"]/)
 const state=async()=>(await (await req('/api/admin/state')).json()).lots
 const first=(await state())[0]
 assert.equal((await req('/api/admin/lot',{...first,price:460,stock:'order'})).status,200)
 const p=layout(await state(),{lang:'en',skus:[first.sku]})
 assert.match(text(p),/Pre-order/);assert.match(text(p),/460 €/)
 const updated=(await state()).find(x=>x.sku===first.sku)
 assert.equal((await req('/api/admin/lot',{...updated,listed:false})).status,200)
 assert.throws(()=>layout(db.catalog(),{skus:[first.sku]}))
 assert.equal((await req('/api/admin/lot',{...first,sku:'GEM-999',revision:0})).status,200)
 assert.match(text(layout(await state())),/GEM-999/)
})
