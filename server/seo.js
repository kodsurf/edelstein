import {aboutSection} from './about.js'
import {languageMenu,collections,sectionLinks,collectionMenu,collectionPage} from './collections.js'
import {regions,homePath,stonePath,stoneName,stoneNotes} from '../public/regions.js'
const domain='https://edelstein-gems.ee'
const languages=Object.keys(regions)
const escapeHTML=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const reply=(body,type='text/html')=>new Response(body,{headers:{'Content-Type':type+'; charset=utf-8'}})
export function storefrontPath(p){
 return ['/watches/','/porcelain/','/', '/index.html','/robots.txt','/sitemap.xml'].includes(p)||/^\/(?:(?:en|ru|lt|lv|de-at)(?:\/|$)|gem\/)/.test(p)
}
export async function storefront(url,db){
 const path=url.pathname
 if(path==='/robots.txt')return reply('User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/admin/\n\nSitemap: '+domain+'/sitemap.xml\n','text/plain')
 if(path==='/index.html'||languages.some(k=>homePath(k)===path+'/'))
   return new Response(null,{status:301,headers:{Location:(path==='/index.html'?'/':path+'/')+url.search}})
 const sections=await collections(db)
 for(const k of languages)for(const key of ['watches','porcelain']){
   if(path===homePath(k)+key+'/')return collectionPage(k,key,sections,db)
 }
 const lots=(await db.catalog()).filter(x=>x.listed)
 if(path==='/sitemap.xml'){
   const entry=(path,photos=[])=>{
     const images=photos.map(p=>'<image:image><image:loc>'+escapeHTML(domain+p)+'</image:loc></image:image>').join('')
     return '<url><loc>'+escapeHTML(domain+path)+'</loc>'+images+'</url>'
   }
   const entries=languages.flatMap(k=>[
     entry(homePath(k)),
     ...sectionLinks(k,sections).filter(p=>!p.endsWith('/porcelain/')).map(p=>entry(p)),
     ...lots.map(x=>entry(stonePath(k,x),x.photos))
   ])
   return reply('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">'+entries.join('')+'</urlset>','application/xml')
 }
 const lang=languages.find(k=>path===homePath(k)||path.startsWith(homePath(k)+'gem/'))
 if(!lang)return null
 const item=lots.find(x=>stonePath(lang,x)===path)
 if(!item&&path!==homePath(lang))return null
 const [locale,heading,intro,ask,ee,at,order,action]=regions[lang]
 const stock=x=>({EE:ee,AT:at,order})[x.stock]
 const weight=x=>x.weight?(x.approx?'≈ ':'')+x.weight.toLocaleString(locale,{minimumFractionDigits:2,maximumFractionDigits:3})+' ct':''
 const price=x=>x.price==null?ask:x.price.toLocaleString(locale,{style:'currency',currency:'EUR'})
 const label=x=>[stoneName(lang,x),weight(x)].filter(Boolean).join(' · ')
 const link=k=>item?stonePath(k,item):homePath(k)
 const canonical=domain+path
 const title=(item?[label(item),stock(item),item.sku].join(' · '):heading)+' | Edelstein'
 const description=item?[label(item),stock(item),price(item),item.cert,stoneNotes(lang,item),item.sku].filter(Boolean).join(' · '):intro
 const image=(item||lots.find(x=>x.sku==='GEM-013')||lots[0])?.photos[0]
 const structured=item?{'@type':'Product',name:stoneName(lang,item),sku:item.sku,image:item.photos.map(p=>domain+p),description,url:canonical,
   ...(item.price>0?{offers:{'@type':'Offer',price:item.price,priceCurrency:'EUR',url:canonical,availability:'https://schema.org/'+(item.stock==='order'?'PreOrder':'InStock')}}:{})}
   :{'@type':'CollectionPage',name:heading,url:canonical,inLanguage:locale,isPartOf:{'@type':'WebSite','@id':domain+'/#website',name:'Edelstein',url:domain+'/'},mainEntity:{'@type':'ItemList',itemListElement:lots.map((x,i)=>({'@type':'ListItem',position:i+1,url:domain+stonePath(lang,x),name:label(x)}))}}
 const esc=escapeHTML
 const theme=(await db.get('settings','theme'))?.name||'emerald'
 const bar=`<header><div class="wrap seoBar"><a class="logo" href="${homePath(lang)}">EDELSTEIN</a>${collectionMenu(lang,sections)}${languageMenu(lang,link)}</div></header>`
 const body=item?`<main class="wrap stonePage"><div>${item.photos.map((p,i)=>`<a href="${p}"><img ${i?'loading="lazy"':''} src="${p}" alt="${esc(label(item))} · ${i+1}"></a>`).join('')}${item.video?`<video controls preload="none" src="${item.video}"></video>`:''}</div>
 <div><div class="eyebrow">${item.sku} · ${stock(item)}</div><h1>${esc(label(item))}</h1>
 <p lang="${['lv','lt','de'].includes(lang)&&stoneNotes(lang,item)===item.notes[1]?'en':lang}">${esc(stoneNotes(lang,item))}</p><p>${esc(item.cert)}</p><h2>${price(item)}</h2>
 <a class="action" href="${homePath(lang)}?ask=${item.sku}">${action}</a>
 <a href="https://wa.me/37253323429?text=${encodeURIComponent(action+' '+item.sku)}"><span class="channel"><svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"><path d="M20.5 12A8.5 8.5 0 0 1 8 19.5L3 21l1.5-4.8A8.5 8.5 0 1 1 20.5 12Z"/><path d="M8 8c1 5 3 7 8 8l.7-2-2.6-1.3-1.2.9-2.5-2.5.9-1.2L10 7.3Z"/></svg>WhatsApp</span></a>
 <a href="${homePath(lang)}#collection">← ${heading}</a></div></main>`:
 `<main class="wrap seoList"><h1>${heading}</h1><p>${intro}</p><div class="grid">${lots.map(x=>`<article><a class="card" href="${stonePath(lang,x)}"><div class="picture"><img loading="lazy" src="${x.photos[0]}" alt="${esc(stoneName(lang,x))}"></div><h3>${esc(label(x))}</h3>${stock(x)} · ${price(x)}</a></article>`).join('')}</div></main>`
 return reply(`<!doctype html><html lang="${locale}" data-collections="${sections.revision}" data-theme="${esc(theme)}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
 ${path==='/'?'<meta name="google-site-verification" content="uxbRlPAhJxvPyP3JRJchX8hwqtGUzjrBXNi8Mwm_2ao" />':''}
 <title>${esc(title)}</title><meta name="description" content="${esc(description)}"><meta name="theme-color" content="#0c352d">
 <link rel="canonical" href="${canonical}">${[...languages,'default'].map(k=>`<link rel="alternate" hreflang="${regions[k]?.[0]||'x-default'}" href="${domain+link(k==='default'?'en':k)}">`).join('')}
 <meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}"><meta property="og:url" content="${canonical}">
 ${image?`<meta property="og:image" content="${domain+image}"><link rel="preload" as="image" href="${image}">`:''}
 ${url.searchParams.has('preview')||url.searchParams.has('ask')?'<meta name="robots" content="noindex,follow">':'<meta name="robots" content="max-image-preview:large">'}
 <script type="application/ld+json">${JSON.stringify({'@context':'https://schema.org',...structured}).replaceAll('<','\\u003c')}</script>
 <link rel="icon" href="/favicon.svg"><link rel="stylesheet" href="/style.css"><script defer src="/traffic.js"></script></head><body><div id="app">${bar+body}${item?'':aboutSection(lang)}</div>
 ${item?'':'<dialog id="modal"></dialog><script type="module" src="/store.js"></script>'}</body></html>`)
}
