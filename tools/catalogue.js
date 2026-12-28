/* Trusted local CLI: use current public records only. No AI, CRM, passwords or email delivery. */
import {filename,layout,render,web} from '../admin/catalogue-layout.js'
import {writeFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {parseArgs} from 'node:util'
const options=Object.fromEntries(['lang','recipient','prices','sku','stock','type','output','title','date'].map(k=>[k,{type:'string'}]))
const {values:v}=parseArgs({options:{...options,live:{type:'boolean'},single:{type:'boolean'},quality:{type:'boolean'}}})
const db=v.live?null:(await import('../server/local.js')).localStore()
async function online(path){
 if(!/^\/(api\/catalog|g\/\d+-\d+\.jpg|media\/[a-f0-9-]{36}\.(jpg|webp|png))$/.test(path))throw Error('Unknown public resource')
 const res=await fetch(new URL(path,web),{redirect:'error',signal:AbortSignal.timeout(30000),cache:'no-store'})
 if(!res.ok)throw Error('Cannot read '+path+' ('+res.status+')')
 return res
}
async function catalog(){
 const lots=v.live?await (await online('/api/catalog')).json():db.catalog()
 if(!Array.isArray(lots))throw Error('Unexpected catalog format')
 return lots.filter(x=>x.listed===true)
}
const initial=await catalog()
const selected=v.sku?.split(',').map(s=>s.trim())
const plan=layout(initial,{...v,skus:selected})
if(selected&&selected.some(id=>!plan.lots.some(x=>x.sku===id)))throw Error('Check SKUs. One or more are missing, filtered out or unpublished.')
let sharp
try{sharp=createRequire(import.meta.url)('sharp')}catch{}
function jpeg(bytes){
 if(bytes[0]===255&&bytes[1]===216){
  for(let i=2;i+9<bytes.length;){
   if(bytes[i]!==255)break
   if([192,193,194].includes(bytes[i+1])&&bytes[i+9]===3)return {data:bytes,height:bytes.readUInt16BE(i+5),width:bytes.readUInt16BE(i+7)}
   if(bytes[i+1]===218)break
   i+=2+bytes.readUInt16BE(i+2)
  }
 }
 throw Error('Use the admin PDF tab or install sharp to handle this image format.')
}
async function read(path,points){
 const response=v.live?await online(path):path.startsWith('/media/')?db.media(path.slice(7)):db.asset(path)
 if(!response?.ok)throw Error('Missing '+path)
 const raw=Buffer.from(await response.arrayBuffer())
 if(!sharp)return jpeg(raw)
 const length=Math.round(points*(v.quality?4.1:2.7))
 const {data,info}=await sharp(raw).rotate().flatten({background:'white'}).resize(length,length,{fit:'outside',withoutEnlargement:true}).jpeg({quality:v.quality?92:82,mozjpeg:true}).toBuffer({resolveWithObject:true})
 return {data,width:info.width,height:info.height}
}
const pdf=await render(plan,read)
if(JSON.stringify(await catalog())!==JSON.stringify(initial))throw Error('The catalog changed. Regenerate before attaching.')
const out=v.output||filename(plan)
if(!/\.pdf$/i.test(out))throw Error('Output must have the .pdf extension')
writeFileSync(out,pdf,{flag:'wx'})
console.log(JSON.stringify({file:out,lots:plan.lots.length,pages:plan.pages.length,bytes:pdf.length,compressed:!!sharp}))
