// Worker entry point. The build supplies serve(), combine(), seed and pages.
export default {
 async fetch(request,env){
  const url=new URL(request.url),sql=env.DB,bucket=env.BUCKET
  if(!storefrontPath(url.pathname)&&!/^\/(admin|api|media)(\/|$)/.test(url.pathname))return env.ASSETS.fetch(request)
  const select='SELECT value,rev FROM edelstein_records WHERE kind=?'
  const decode=row=>row?{...JSON.parse(row.value),revision:row.rev}:undefined
  const marketKey='edelstein/market.jsonl',backupKey='edelstein/previous.jsonl'
  const fromSeed=()=>new Response(Uint8Array.from(atob(snapshot),c=>c.charCodeAt(0))).body.pipeThrough(new DecompressionStream('gzip'))
  const db={
   country:request.cf?.country,ip:request.headers.get('cf-connecting-ip')||'anonymous',
   owner:!!env.ADMIN_EMAIL&&request.headers.get('oai-authenticated-user-email')?.toLowerCase()===env.ADMIN_EMAIL.toLowerCase(),
   initial:env.INITIAL_PASSWORD, setup:!env.INITIAL_PASSWORD,
   get:async(k,id)=>decode(await sql.prepare(select+' AND id=?').bind(k,id).first()),
   list:async k=>(await sql.prepare(select).bind(k).all()).results.map(decode),
   async save(k,id,v,rev){
    const q=rev===0?sql.prepare('INSERT OR IGNORE INTO edelstein_records(kind,id,value) VALUES (?,?,?)').bind(k,id,JSON.stringify(v)):
     sql.prepare('UPDATE edelstein_records SET value=?, rev=rev+1 WHERE kind=? AND id=? AND rev=?').bind(JSON.stringify(v),k,id,rev)
    if(!(await q.run()).meta.changes)deny(409,'Обновите данные и повторите')
   },
   catalog:async()=>combine(seed,await db.list('lot')),
   asset(p){if(pages[p])return new Response(pages[p],{headers:{'Content-Type':(p.endsWith('.js')?'text/javascript':p.endsWith('.css')?'text/css':'text/html')+'; charset=utf-8'}})},
   hasPhoto:p=>p.startsWith('/g/')?seed.some(x=>x.photos.includes(p)):bucket.head('edelstein'+p),
   async media(name){
    const value=await bucket.get('edelstein/media/'+name)
    if(value)return new Response(value.body,{headers:{'Content-Type':'image/'+(name.endsWith('.jpg')?'jpeg':name.split('.').at(-1))}})
   },
   writeMedia:(name,img)=>bucket.put('edelstein/media/'+name,img),
   async market(previous=false){
    const entry=await bucket.get(previous?backupKey:marketKey)
    if(!entry)return null
    return new Response(entry.body,{headers:{'Content-Type':'application/x-ndjson; charset=utf-8'}})
   },
   async writeMarket(bytes){
    const old=await db.market()
    if(old)await bucket.put(backupKey,await old.arrayBuffer())
    await bucket.put(marketKey,bytes)
   }
  }
  return serve(request,db)
 }
}
