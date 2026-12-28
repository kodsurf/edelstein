/* Optional offline browser edition. Run from the site root with sharp installed. */
import {readFileSync as read,writeFileSync as write} from 'node:fs'
import {Script} from 'node:vm'
import {createRequire} from 'node:module'
import {localStore} from '../server/local.js'
import {selectLots,localISO} from '../admin/catalogue-layout.js'
const sharp=createRequire(import.meta.url)('sharp')
const db=localStore()
const lots=selectLots(db.catalog()).map(x=>Object.fromEntries(['sku','names','notes','stock','type','listed','photos','price','cert','weight','approx'].map(k=>[k,x[k]])))
const images={}
for(const path of new Set(lots.flatMap(x=>x.photos))){
 const res=path.startsWith('/media/')?db.media(path.slice(7)):db.asset(path)
 if(!res?.ok)throw Error('Missing image '+path)
 const data=Buffer.from(await res.arrayBuffer())
 images[path]=(await sharp(data).rotate().flatten({background:'white'}).resize(1040,1040,{fit:'inside',withoutEnlargement:true}).jpeg({quality:85,mozjpeg:true}).toBuffer()).toString('base64')
}
const asset=file=>read('admin/'+file,'utf8')
const mod=file=>asset(file).replace(/^import .*$/gm,'').replace(/^export /gm,'')
const ui=mod('ui.js')
const code=[
 "'use strict';(function(){",
 mod('catalogue-fonts.js'),mod('catalogue-pdf.js'),mod('catalogue-layout.js'),
 ui.slice(0,ui.indexOf('async function api(')),ui.slice(ui.indexOf('function edit('),ui.indexOf('function submit(')),
 'const offlineLots='+JSON.stringify(lots)+', offlinePhotos='+JSON.stringify(images)+', urls=new Map()',
 'async function api(){return {lots:offlineLots}}',
 'function offlineUrl(path){if(!urls.has(path))urls.set(path,URL.createObjectURL(new Blob([bin(offlinePhotos[path])],{type:"image/jpeg"})));return urls.get(path)}',
 mod('catalogue-panel.js').replace(/const css=document.createElement[^]*?document.head.append\(css\)/,'')
  .replace('return path\n','return offlineUrl(path)\n')
  .replace("tab.addEventListener('click',reload)","tab.remove();root.hidden=false;el('Reload').remove();reload()")
  .replace("el('Reload').remove()","el('Reload').hidden=true")
  .replace('Вернуть с сайта','Вернуть исходное').replace('Как на сайте','Из снимка каталога').replace('Проверяю цены и наличие…','Проверяю подборку…'),
 '})();'
].join('\n')
if(!code.includes('return offlineUrl(path)')||code.includes('fetch('))throw Error('Offline bundle failed')
new Script(code)
const html=`<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src blob: data:; style-src 'unsafe-inline'; script-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
<title>Edelstein · PDF-каталог</title><style>${asset('base.css')}\n${asset('catalogue.css')}
header{justify-content:space-between;padding-block:16px;flex-wrap:wrap}header span:last-child{font-size:.9rem;color:#f2d9b8}</style></head><body>
<header><span class="brand">EDELSTEIN</span><nav hidden><button data-page="settings"></button></nav>
<span>Автономная версия · ${localISO()} · ${lots.length} лотов. Изменения на сайте сюда не загружаются.</span></header>
<main></main><dialog id="edit"></dialog><div id="toast" hidden role="status"></div>
<script>${code.replace(/<\/script/gi,'<\\/script')}</script></body></html>`
write(process.argv[2]||'Edelstein_PDF.html',html,{flag:'wx'})
console.log(lots.length,Object.keys(images).length,html.length)
