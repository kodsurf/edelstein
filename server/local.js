import {createServer} from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {serve,combine} from './app.js'
const root=fileURLToPath(new URL('../',import.meta.url))
const seed=JSON.parse(fs.readFileSync(path.join(root,'data/catalog.json')))
const types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.jpg':'image/jpeg','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.mp4':'video/mp4','.jsonl':'application/x-ndjson; charset=utf-8'}
const file=p=>fs.existsSync(p)&&fs.statSync(p).isFile()?new Response(fs.readFileSync(p),{headers:{'Content-Type':types[path.extname(p)]}}):null
function atomic(p,bytes){
  const temp=p+'.'+crypto.randomUUID()
  fs.writeFileSync(temp,bytes,{mode:0o600,flag:'wx'})
  fs.renameSync(temp,p)
}
export function localStore(dir=path.join(root,'private')){
  fs.mkdirSync(path.join(dir,'media'),{recursive:true})
  const state=path.join(dir,'state.json'),market=path.join(dir,'edelstein_market_raw.jsonl'),prev=path.join(dir,'market.previous.jsonl')
  const read=()=>fs.existsSync(state)?JSON.parse(fs.readFileSync(state)):{}
  const db={
    ip:'loopback',owner:true,initial:'admin',
    get:(k,id)=>read()[k]?.[id],
    list:k=>Object.values(read()[k]||{}),
    save(k,id,v,rev){
      const s=read();s[k]??={}
      if((s[k][id]?.revision||0)!==rev)throw Object.assign(new Error('Данные изменились. Обновите страницу.'),{status:409})
      s[k][id]={...v,revision:rev+1}
      atomic(state,JSON.stringify(s))
    },
    catalog:()=>combine(seed,db.list('lot')),
    asset(p){
      if(p==='/')p='/index.html'
      if(!/^\/(admin\/[\w.-]+\.(js|css|html)|g\/\d+-\d+\.(jpg|mp4)|[\w-]+\.(css|html|svg|js|webp))$/.test(p))return null
      return file(path.join(root,p.startsWith('/admin/')?'':'public',p))
    },
    hasPhoto:p=>fs.existsSync(path.join(p.startsWith('/g/')?path.join(root,'public'):dir,p)),
    media:name=>file(path.join(dir,'media',name)),
    writeMedia:(name,img)=>atomic(path.join(dir,'media',name),img),
    market:(previous=false)=>file(previous?prev:market),
    writeMarket(bytes){
      if(fs.existsSync(market))atomic(prev,fs.readFileSync(market))
      atomic(market,bytes)
    }
  }
  return db
}
export function listen(port=4173,dir){
  const db=localStore(dir)
  const server=createServer(async (req,res)=>{
    try{
      const host=req.headers.host
      if(!['127.0.0.1:'+server.address().port,'localhost:'+server.address().port].includes(host)||!req.url.startsWith('/')||req.url.startsWith('//')){res.writeHead(403);res.end();return}
      const init={headers:req.headers,method:req.method}
      if(req.method==='POST'){init.body=req;init.duplex='half'}
      const request=new Request('http://'+host+req.url,init)
      const reply=await serve(request,db)
      res.writeHead(reply.status,Object.fromEntries(reply.headers))
      res.end(Buffer.from(await reply.arrayBuffer()))
    }catch(e){res.writeHead(500);res.end()}
  })
  return server.listen(port,'127.0.0.1',()=>console.log('Edelstein  http://127.0.0.1:'+server.address().port))
}
if(process.argv[1]===fileURLToPath(import.meta.url))listen(Number(process.env.PORT||4173))
