import {esc,options,edit,api} from './ui.js'
import {selectLots,layout,render,filename} from './catalogue-layout.js'

const stocks={EE:'Склад в Эстонии',AT:'Склад в Австрии',order:'Предзаказ'}
const types={sapphire:'Сапфир',spinel:'Шпинель',emerald:'Изумруд',amethyst:'Аметист',aqua:'Аквамарин',other:'Другое'}
const css=document.createElement('link')
css.rel='stylesheet'
css.href='/admin/catalogue.css'
document.head.append(css)
const tab=document.createElement('button')
tab.dataset.page='pdf'
tab.textContent='PDF-каталог'
document.querySelector('nav [data-page=settings]').before(tab)
const root=document.createElement('section')
root.id='pdf'
root.hidden=true
document.querySelector('main').append(root)
root.innerHTML=`
<div class="row title"><h1>PDF-каталог <small id="pdfCount"></small></h1>
<div class="row"><button id="pdfReload">Обновить лоты</button><button id="pdfSave" class="primary" disabled>Скачать PDF</button></div></div>
<div role="status" id="pdfStatus" aria-live="polite"></div>
<div class="pdfGrid">
<fieldset id="pdfControls">
<div class="box pad"><div class="row"><h2>Оформление</h2><button class="textBtn" id="pdfReset">Новая подборка</button></div>
<div class="two">
<label>Язык каталога<select id="pdfLang"><option value="ru">Русский</option><option value="et">Eesti</option><option value="en">English</option></select></label>
<label>Формат A4<select id="pdfSize"><option value="auto">До 3 лотов на листе</option><option value="one">По одному на листе</option></select></label>
<label>Цены<select id="pdfPrice"><option value="current">Как на сайте</option><option value="request">Все по запросу</option><option value="hide">Без цен</option></select></label>
<label>Фотографии<select id="pdfQuality"><option value="email">Для почты</option><option value="print">Высокое качество</option></select></label>
<label>Получатель<input id="pdfFor" autocomplete="off" maxlength="84" placeholder="Имя или компания"></label>
<label>Заголовок<input id="pdfTitle" autocomplete="off" maxlength="76" placeholder="Автоматически"></label>
</div>
<small>Имя появится на каждой странице. Оставьте поле пустым для общей рассылки. Сайт не отправляет письма и не сохраняет имя в CRM.</small>
</div>
<div class="box pad"><h2>Товары</h2>
<p>В PDF попадут отмеченные лоты из текущей выборки. Скрытые товары исключены.</p>
<div class="two">
<select id="pdfStock" aria-label="Наличие">${options({'':'Все склады и предзаказ',...stocks})}</select>
<select id="pdfType" aria-label="Вид камня">${options({'':'Все камни',...types})}</select>
</div>
<input id="pdfQuery" type="search" placeholder="Артикул или название" aria-label="Поиск в подборке">
<div class="row pdfBatch"><label class="inline"><input type="checkbox" id="pdfAll"> Все по фильтру</label><small id="pdfSelected"></small></div>
<div id="pdfRows"></div></div></fieldset>
<div class="pdfProof box"><div class="row"><h2>Предпросмотр</h2>
<div class="row"><button id="pdfPrev" aria-label="Предыдущая страница">‹</button><span id="pdfPage"></span><button id="pdfNext" aria-label="Следующая страница">›</button></div></div>
<div id="pdfSheet"></div>
<small>Выберите один лот для отдельной карточки. Кнопка «Настроить» меняет фото и описание только в PDF.</small>
</div></div>`
const el=id=>root.querySelector('#pdf'+id)
let rows=[],snapshot=null,picked=null,plan=null,page=0,busy=false,ready=false
let covers=Object.create(null),notes=Object.create(null)
const index=()=>['et','en','ru'].indexOf(el('Lang').value)
function message(text='',error=false){
 el('Status').classList.toggle('urgent',error)
 el('Status').textContent=text
}
function lock(active){
 busy=active
 el('Controls').disabled=el('Reload').disabled=active
 el('Save').disabled=busy||!ready||!plan
}
function localPhoto(path){
 if(!/^\/(g\/\d+-\d+\.jpg|media\/[a-f0-9-]{36}\.(jpg|webp|png))$/.test(path))throw Error('Недопустимый путь к фото')
 return path
}
function filtered(){
 const q=el('Query').value.trim().toLowerCase()
 return selectLots(rows,{stock:el('Stock').value,type:el('Type').value}).filter(x=>[x.sku,...x.names].join(' ').toLowerCase().includes(q))
}
function showPage(){
 const total=plan?.pages.length||0
 page=Math.max(0,Math.min(page,total-1))
 el('Prev').disabled=!page
 el('Next').disabled=page+1>=total
 el('Page').textContent=total?(page+1)+' / '+total:'—'
 if(!total){el('Sheet').textContent=ready?'Проверьте выбор лотов и настройки.':'Загрузите актуальные лоты.';return}
 const items=plan.pages[page].map(i=>{
  const {x,y,w,h,color}=i
  if(i.kind==='fill')return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#${color}"/>`
  if(i.kind==='path')return `<polyline points="${i.points.join(' ')}" stroke="#${color}" stroke-width="${i.stroke}" fill="none"/>`
  if(i.kind==='image')return `<image href="${localPhoto(i.path)}" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid slice"/>`
  if(i.kind==='text')return `<text x="${x}" y="${y}" textLength="${w}" lengthAdjust="spacingAndGlyphs" fill="#${color}" font-size="${i.size}" font-family="${i.face?'Georgia,serif':'Arial,sans-serif'}">${esc(i.value)}</text>`
  return ''
 })
 el('Sheet').innerHTML=`<svg viewBox="0 0 595 842" role="img" aria-label="Страница ${page+1}">${items.join('')}</svg>`
}
function refresh(redraw=true){
 const lang=el('Lang').value, visible=filtered(), chosen=visible.filter(x=>!picked||picked.has(x.sku))
 const select=el('All')
 select.checked=!!visible.length&&chosen.length===visible.length
 select.indeterminate=!!chosen.length&&!select.checked
 select.disabled=!visible.length
 el('Selected').textContent='Выбрано '+chosen.length+' из '+visible.length
 if(redraw)el('Rows').innerHTML=visible.map(x=>{
  const id=esc(x.sku),name=esc(x.names[index()])
  const cost=x.price==null?'По запросу':esc(x.price)+' €'
  const custom=covers[x.sku]||notes[lang]?.[x.sku]!==undefined
  return `<div class="pdfItem"><label><input type="checkbox" data-id="${id}" ${!picked||picked.has(x.sku)?'checked':''}>
  <img alt="" loading="lazy" src="${localPhoto(covers[x.sku]||x.photos[0])}"><span><strong>${name}</strong><small>${id} · ${esc(stocks[x.stock])} · ${cost}</small></span></label>
  <button data-config="${id}">${custom?'Изменено':'Настроить'}</button></div>`
 }).join('')||'<p>По этим фильтрам товаров нет.</p>'
 plan=null
 message()
 try{
  if(ready)plan=layout(chosen,{lang,prices:el('Price').value,recipient:el('For').value,title:el('Title').value,single:el('Size').value==='one',covers,edits:notes[lang]})
 }catch(e){message(e.message,true)}
 el('Count').textContent=plan?'Лотов · '+chosen.length+'   /   Страниц · '+plan.pages.length:''
 showPage()
 lock(busy)
}
async function sync(){
 const fresh=selectLots((await api('state')).lots)
 const key=JSON.stringify(fresh),changed=snapshot!==null&&snapshot!==key
 if(changed){
  for(const x of rows){
   const now=fresh.find(y=>y.sku===x.sku)
   if(!now||JSON.stringify(now)!==JSON.stringify(x)){
    delete covers[x.sku]
    for(const item of Object.values(notes))delete item[x.sku]
    if(!now)picked?.delete(x.sku)
   }
  }
 }
 rows=fresh;snapshot=key;ready=true
 return changed
}
async function reload(){
 if(busy)return
 lock(true);message('Обновляю товары…')
 try{
  const changed=await sync()
  refresh()
  if(changed&&plan)message('Лоты обновились. Проверьте фото, цены и наличие в новой подборке.')
 }catch(e){ready=false;plan=null;showPage();message(e.message,true)}
 finally{lock(false)}
}
function customize(sku){
 const x=rows.find(x=>x.sku===sku),lang=el('Lang').value
 if(!x)return
 const body=x.notes?.[index()]||''
 const modal=edit('Карточка '+sku,`<p>На витрине ничего не изменится. Описание действует только для выбранного языка до сброса подборки.</p>
 <h3>Главное фото</h3><div class="pdfPics">${x.photos.map((src,i)=>`<label><input type="radio" name="pdfpic" value="${i}" ${(covers[sku]||x.photos[0])===src?'checked':''}><img src="${localPhoto(src)}" alt="Фото ${i+1}"></label>`).join('')}</div>
 <label>Описание · ${lang.toUpperCase()}<textarea rows="5" id="pdfNote" maxlength="1800">${esc(notes[lang]?.[sku]??body)}</textarea></label>
 <div class="row pdfBatch"><button id="pdfDefault">Вернуть с сайта</button><button class="primary" id="pdfApply">Применить</button></div>`)
 const apply=reset=>{
  notes[lang]??=Object.create(null)
  const val=modal.querySelector('#pdfNote').value
  if(reset||val===body)delete notes[lang][sku];else notes[lang][sku]=val
  const pic=Number(modal.querySelector('[name=pdfpic]:checked').value)
  if(reset||!pic)delete covers[sku];else covers[sku]=x.photos[pic]
  modal.close();refresh()
  const at=plan?.pages.findIndex(p=>p.some(i=>i.kind==='text'&&i.value===sku))
  if(at>=0){page=at;showPage()}
 }
 modal.querySelector('#pdfDefault').onclick=()=>apply(true)
 modal.querySelector('#pdfApply').onclick=()=>apply(false)
}
async function encode(path,points){
 const img=new Image()
 img.src=localPhoto(path)
 try{await img.decode()}catch{throw Error('Фото не загрузилось. Проверьте '+path)}
 const high=el('Quality').value==='print'
 const canvas=document.createElement('canvas')
 const w=img.naturalWidth,h=img.naturalHeight
 const scale=Math.min(1,points*(high?4.1:2.7)/Math.min(w,h),4096/Math.max(w,h))
 canvas.width=Math.max(1,Math.round(w*scale));canvas.height=Math.max(1,Math.round(h*scale))
 const ctx=canvas.getContext('2d')
 ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height)
 ctx.imageSmoothingQuality='high'
 ctx.drawImage(img,0,0,canvas.width,canvas.height)
 const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',high?.92:.82))
 if(!blob)throw Error('Не удалось сжать '+path)
 return {data:new Uint8Array(await blob.arrayBuffer()),width:canvas.width,height:canvas.height}
}
async function save(){
 if(busy||!plan||!ready)return
 lock(true)
 const check=async()=>{
  if(!await sync())return true
  refresh()
  if(plan)message('Каталог изменился. Проверьте обновлённые страницы и нажмите «Скачать PDF» ещё раз.',true)
  return false
 }
 try{
  message('Проверяю цены и наличие…')
  if(!await check())return
  refresh(false)
  if(!plan)return
  const pdf=await render(plan,encode,(i,n)=>message('Готовлю фотографии · '+i+' / '+n))
  if(!await check())return
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([pdf],{type:'application/pdf'}))
  a.download=filename(plan)
  document.body.append(a);a.click();a.remove()
  setTimeout(()=>URL.revokeObjectURL(a.href),60000)
  message('Готово · '+a.download+' · '+(pdf.length/1e6).toLocaleString('ru',{maximumFractionDigits:2})+' МБ')
 }catch(e){message('PDF не скачан. '+e.message,true)}
 finally{lock(false)}
}
el('Rows').onchange=e=>{
 const id=e.target.dataset.id
 if(!id)return
 picked??=new Set(rows.map(x=>x.sku))
 if(e.target.checked)picked.add(id);else picked.delete(id)
 refresh(false)
}
el('Rows').onclick=e=>{if(e.target.dataset.config)customize(e.target.dataset.config)}
el('All').onchange=()=>{
 picked??=new Set(rows.map(x=>x.sku))
 for(const x of filtered())if(el('All').checked)picked.add(x.sku);else picked.delete(x.sku)
 if(picked.size===rows.length)picked=null
 refresh()
}
for(const id of ['Lang','Stock','Type','Size','Price','Quality','Query','Title','For']){
 el(id).oninput=()=>{page=0;refresh(!['Title','For','Price','Quality','Size'].includes(id))}
}
el('Reset').onclick=()=>{
 for(const id of ['Query','Title','For','Type','Stock'])el(id).value=''
 for(const id of ['Price','Quality','Size'])el(id).selectedIndex=0
 covers=Object.create(null);notes=Object.create(null);picked=null;page=0;refresh()
}
el('Prev').onclick=()=>{page--;showPage()}
el('Next').onclick=()=>{page++;showPage()}
el('Reload').onclick=reload
el('Save').onclick=save
tab.addEventListener('click',reload)
