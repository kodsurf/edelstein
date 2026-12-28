import fs from 'node:fs'
import {gzipSync} from 'node:zlib'
const read=p=>fs.readFileSync(p,'utf8')
const admin=Object.fromEntries(fs.readdirSync('admin').filter(f=>/\.(css|html|js)$/.test(f)).map(f=>['/admin/'+f,read('admin/'+f)]))
const seed=read('data/catalog.json')
const gz=gzipSync(fs.existsSync('private/edelstein_market_raw.jsonl')?fs.readFileSync('private/edelstein_market_raw.jsonl'):'',{level:9}).toString('base64')
const worker=[read('public/regions.js'),read('server/seo.js').replace(/^import .*$/m,''),read('server/app.js').replace(/^import .*$/m,''),'const pages='+JSON.stringify(admin)+',seed='+seed+',snapshot='+JSON.stringify(gz),read('server/worker.js')].join('\n')
fs.mkdirSync('dist/server',{recursive:true})
fs.mkdirSync('dist/.openai',{recursive:true})
fs.rmSync('dist/client/index.html',{force:true}) // The worker serves live catalogue HTML.
fs.cpSync('public','dist/client',{recursive:true})
fs.copyFileSync('.openai/hosting.json','dist/.openai/hosting.json')
fs.writeFileSync('dist/server/index.js',worker)
console.log('Worker',worker.length,'bytes')
