export const $=s=>document.querySelector(s)
export const esc=s=>String(s??'').replace(/[&<>"']/g,v=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[v]))
export const fmt=(v,k=2)=>Number.isFinite(v)?v.toLocaleString('ru',{maximumFractionDigits:k}):'—'
export const options=(obj,val)=>Object.entries(obj).map(([k,v])=>`<option value="${esc(k)}" ${k===val?'selected':''}>${esc(v)}</option>`).join('')
export function alertUser(msg){
 const bar=$('#toast');bar.textContent=msg;bar.hidden=false
 clearTimeout(alertUser.timer);alertUser.timer=setTimeout(()=>bar.hidden=true,5000)
}
export async function api(path,body,headers={}){
 const upload=body instanceof Blob||body instanceof ArrayBuffer
 const r=await fetch('/api/admin/'+path,body===undefined?{}:{method:'POST',headers:upload?headers:{'Content-Type':'application/json'},body:upload?body:JSON.stringify(body)})
 if(r.status===401){location.replace('/admin');throw Error('Войдите заново')}
 if(!r.ok){let info=await r.json().catch(()=>null);throw Object.assign(Error(info?.error||(r.status===404?'Предыдущей версии пока нет':'Ошибка запроса '+r.status)),{status:r.status})}
 return path.startsWith('market')&&body===undefined?r.arrayBuffer():r.json()
}
export function edit(title,html){
 const modal=$('#edit')
 modal.innerHTML=`<div class="modalHead row"><h2>${esc(title)}</h2><button aria-label="Закрыть" class="x">×</button></div><div class="inside">${html}<p class="error" role="alert"></p></div>`
 modal.querySelector('.x').onclick=()=>modal.close()
 if(!modal.open)modal.showModal()
 modal.scrollTop=0
 return modal
}
export function submit(form,fn){
 form.onsubmit=async e=>{
   e.preventDefault()
   const button=form.querySelector('[type=submit]'),err=(form.closest('.inside')||form).querySelector('[role=alert]')
   err.textContent=''
   try{const data=Object.fromEntries(new FormData(form));button.disabled=true;await fn(data)}
   catch(e){err.textContent=e.message;err.scrollIntoView({block:'nearest'})}
   finally{button.disabled=false}
 }
}
export function csv(filename,arr){
 const safe=x=>{let v=String(x??'');if(typeof x==='string'&&/^\s*[=+@-]/.test(v))v="'"+v;return '"'+v.replaceAll('"','""')+'"'}
 const url=URL.createObjectURL(new Blob(['\ufeff',arr.map(r=>r.map(safe).join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'}))
 const a=document.createElement('a');a.download=filename;a.href=url;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)
}
