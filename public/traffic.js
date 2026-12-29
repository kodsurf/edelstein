
(()=>{
 document.addEventListener('click',e=>{
   for(const menu of document.querySelectorAll('details.collections[open]'))if(!menu.contains(e.target))menu.open=false
 })
 document.addEventListener('keydown',e=>{if(e.key==='Escape')document.querySelectorAll('details.collections[open]').forEach(m=>m.open=false)})
 const query=new URLSearchParams(location.search)
 if(query.has('preview')||navigator.globalPrivacyControl||navigator.doNotTrack==='1')return
 const item=location.pathname.split('/gem/')[1]||''
 function count(event,sku='',source=''){
   fetch('/api/traffic',{method:'POST',credentials:'omit',referrerPolicy:'no-referrer',keepalive:true,headers:{'Content-Type':'application/json'},body:JSON.stringify({event,sku,source})}).catch(()=>{})
 }
 const ref=document.referrer?new URL(document.referrer).hostname:''
 const tag=(query.get('utm_source')||'').toLowerCase()
 const source=['instagram','facebook','whatsapp','email','google'].includes(tag)?tag:
   !ref?'direct':ref===location.hostname?'internal':/(^|\.)google\.[a-z.]+$/.test(ref)?'google':
   ['instagram','facebook','whatsapp'].find(x=>ref===x+'.com'||ref.endsWith('.'+x+'.com'))||'other'
 count('page',item,source)
 document.addEventListener('play',e=>{
   if(e.target.tagName==='VIDEO')count('video',e.target.closest('.detail')?.querySelector('[data-request]')?.dataset.request||item)
 },true)

 document.addEventListener('click',e=>{
   const b=e.target.closest('a,button')
   if(!b)return
   const sku=b.closest('.timepiece')?.id||b.closest('.detail')?.querySelector('[data-request]')?.dataset.request||item
   if(b.dataset.fav&&b.getAttribute('aria-pressed')==='false')count('save',b.dataset.fav)
   if(b.dataset.sku)count('detail',b.dataset.sku)
   if(b.dataset.pic||b.id==='view'||b.matches('.watchMedia a,.stonePage a[href^="/g/"],.stonePage a[href^="/media/"]'))count('photo',sku)

   if(b.protocol==='tel:')count('phone',sku)
   if(b.protocol==='mailto:')count('email',sku)
   if(b.hostname==='wa.me')count('whatsapp',sku)
   if(b.hostname==='instagram.com')count('instagram',sku)
 },true)
})()
