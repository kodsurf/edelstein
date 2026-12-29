
(()=>{
 document.addEventListener('click',e=>{
   for(const menu of document.querySelectorAll('details.collections[open]'))if(!menu.contains(e.target))menu.open=false
 })
 document.addEventListener('keydown',e=>{if(e.key==='Escape')document.querySelectorAll('details.collections[open]').forEach(m=>m.open=false)})
 const query=new URLSearchParams(location.search)
 if(query.has('preview')||navigator.globalPrivacyControl||navigator.doNotTrack==='1')return
 const item=location.pathname.split('/gem/')[1]||''
 const section=item?'gem':location.pathname.endsWith('/watches/')?'watches':location.pathname.endsWith('/porcelain/')?'porcelain':'home'
 const language=document.documentElement.lang.split('-')[0].toLowerCase()
 let previous=''
 function count(event,sku='',source=''){
   fetch('/api/traffic',{method:'POST',credentials:'omit',referrerPolicy:'no-referrer',keepalive:true,headers:{'Content-Type':'application/json'},body:JSON.stringify({event,sku,source,section,language,previous})}).catch(()=>{})
   previous=event
 }
 const ref=document.referrer?new URL(document.referrer).hostname:''
 const tag=(query.get('utm_source')||'').toLowerCase()
 const source=['instagram','facebook','whatsapp','email','google'].includes(tag)?tag:
   !ref?'direct':ref===location.hostname?'internal':/(^|\.)google\.[a-z.]+$/.test(ref)?'google':
   ['instagram','facebook','whatsapp'].find(x=>ref===x+'.com'||ref.endsWith('.'+x+'.com'))||'other'
 count('page',item,source)
 // Each watch shares a page. Count only cards visible for a full second.
 if(section==='watches'&&window.IntersectionObserver){
   const pending=new Map()
   const observer=new IntersectionObserver(entries=>{
     for(const {target,isIntersecting,intersectionRatio} of entries){
       clearTimeout(pending.get(target))
       if(isIntersecting&&intersectionRatio>=0.4)pending.set(target,setTimeout(()=>{
         if(!document.hidden){count('watch',target.id);observer.unobserve(target)}
       },1000))
     }
   },{threshold:[0,.4]})
   document.querySelectorAll('.timepiece').forEach(el=>observer.observe(el))
 }
 let searchTimer
 document.addEventListener('input',e=>{
   if(e.target.id!=='query')return
   clearTimeout(searchTimer)
   if(e.target.value.trim())searchTimer=setTimeout(()=>count('search'),900)
 },true)
 document.addEventListener('change',e=>{
   if(e.target.id==='type')count('filter')
   if(e.target.id==='lang')count('language')
 },true)
 document.addEventListener('play',e=>{
   if(e.target.tagName==='VIDEO')count('video',e.target.closest('.detail')?.querySelector('[data-request]')?.dataset.request||item)
 },true)

 document.addEventListener('click',e=>{
   const b=e.target.closest('a,button')
   if(!b)return
   const sku=b.closest('.timepiece')?.id||b.closest('.detail')?.querySelector('[data-request]')?.dataset.request||item
   if(b.dataset.fav)count(b.getAttribute('aria-pressed')==='false'?'save':'unsave',b.dataset.fav)
   if('request' in b.dataset)count('form',b.dataset.request)
   if(b.matches('.stonePage a[href*="?ask="]'))count('form',item)
   if(b.dataset.stock)count('stock')
   if(b.id==='saved')count('saved')
   if('slide' in b.dataset)count('gallery')
   if(b.closest('.languages'))count('language',sku)
   if(b.hash==='#collection')count('collection',sku)
   if(b.hash==='#contact')count('contact')
   if(b.hash==='#about')count('about')
   if(b.hash==='#sourcing'||'source' in b.dataset)count('sourcing')
   if(b.dataset.sku)count('detail',b.dataset.sku)
   if(b.dataset.pic||b.id==='view'||b.matches('.watchMedia a,.stonePage a[href^="/g/"],.stonePage a[href^="/media/"]'))count('photo',sku)

   if(b.protocol==='tel:')count('phone',sku)
   if(b.protocol==='mailto:')count('email',sku)
   if(b.hostname==='wa.me')count('whatsapp',sku)
   if(b.hostname==='instagram.com')count('instagram',sku)
 },true)
})()
