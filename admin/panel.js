import {$,esc,fmt,options,api,alertUser,edit,submit,csv} from './ui.js'
import {market} from './market.js'
import './catalogue-panel.js'
const stock={EE:'Склад в Эстонии',AT:'Склад в Австрии',order:'На предзаказ'}
const type={sapphire:'Сапфир',spinel:'Шпинель',emerald:'Изумруд',amethyst:'Аметист',aqua:'Аквамарин',other:'Другие'}
const stages={new:'Новая',work:'В работе',offer:'Предложение',won:'Продано',closed:'Закрыта'}
let state,view='lots'
const day=()=>new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,10)
const filter=(id,label,items)=>`<select aria-label="${label}" id="${id}">${options({'':label,...items})}</select>`
const panel=(id,title,button,filters)=>`<div class="row title"><h1>${title} <small id="${id}N"></small></h1><button class="primary" id="add${id}">+ ${button}</button></div><div class="toolbar"><input type="search" placeholder="Поиск" aria-label="Поиск" id="${id}Q">${filters}</div><div class="box scroll" id="${id}List"></div>`
$('#lots').innerHTML=panel('lot','Лоты','Новый лот',filter('location','Все склады',stock)+filter('gem','Все камни',type)+filter('published','Видимость',{yes:'На витрине',no:'Скрытые'}))
$('#leads').innerHTML=panel('lead','Заявки и клиенты','Добавить клиента',filter('stage','Все этапы',stages)+'<label class="inline"><input type="checkbox" id="due"> Пора связаться</label><button id="sync">Обновить</button><button id="export">Скачать CSV</button>')
const showTab=page=>{
 view=page
 document.querySelectorAll('main>section').forEach(s=>s.hidden=s.id!==page)
 document.querySelectorAll('nav button').forEach(b=>b.setAttribute('aria-selected',b.dataset.page===page))
 if(page==='traffic')trafficReport().catch(e=>{$('#traffic').textContent=e.message})
 if(page==='market')market()
 if(page==='leads')reload().catch(e=>alertUser(e.message))
}
document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>showTab(b.dataset.page))
$('#out').onclick=async()=>{await api('logout',{});location.replace('/admin')}
$('#sync').onclick=()=>reload().catch(e=>alertUser(e.message))
async function reload(){
 state=await api('state')
 $('#reminder').innerHTML=state.needsChange?'<div>Действует начальный пароль. <button>Сменить логин или пароль</button></div>':''
 if(state.needsChange)$('#reminder button').onclick=()=>showTab('settings')
 $('#settings').innerHTML=`<h1>Аккаунт</h1><form class="box account" method="post"><label>Логин<input name="user" value="${esc(state.user)}" maxlength="80" required autocomplete="username"></label><label>Текущий пароль<input type="password" name="old" autocomplete="current-password" required></label><label>Новый пароль, минимум 12 символов<input type="password" minlength="12" name="password" autocomplete="new-password" required></label><label>Повторите пароль<input type="password" name="again" autocomplete="new-password" required></label><p role="alert"></p><button class="primary" type="submit">Сохранить и войти заново</button></form>`
 submit($('#settings form'),async data=>{if(data.again!==data.password)throw Error('Пароли не совпадают');await api('account',data);location.replace('/admin')})
 mountThemes()
 mountCollections()
 renderLots();renderLeads()
}
function mountThemes(){
 const colors={emerald:['Изумруд','#0c352d'],sage:['Шалфей','#344c40'],sapphire:['Сапфир','#0b192e'],wine:['Бордо','#462232'],graphite:['Графит','#25272b']}
 const form=document.createElement('form')
 form.className='box themes'
 form.innerHTML=`<h2>Цвет витрины</h2><div class="swatches">${Object.entries(colors).map(([key,[label,color]])=>
   `<label><input type="radio" name="tone" value="${key}"><span style="background:${color}">${label}</span></label>`).join('')}</div>
   <div class="row"><a target="_blank" rel="noopener">Посмотреть на сайте ↗</a><button class="primary">Применить для всех</button></div><p role="status"></p>`
 $('#settings').prepend(form)
 const tone=form.elements.tone,button=form.querySelector('button')
 function update(){
   form.querySelector('a').href='/?preview='+tone.value
   button.disabled=tone.value===state.theme.name
   form.querySelector('p').textContent='Сейчас на сайте — '+colors[state.theme.name][0]
 }
 tone.value=state.theme.name
 form.onchange=update
 form.onsubmit=async e=>{
   e.preventDefault()
   button.disabled=true
   try{
     state.theme=await api('theme',{name:tone.value,revision:state.theme.revision})
     alertUser('Цвет витрины сохранён')
   }catch(error){alertUser(error.message)}
   finally{update()}
 }
 update()
}
const matches=(x,q)=>JSON.stringify(x).toLowerCase().includes(q.value.trim().toLowerCase())
function renderLots(){
 const data=state.lots.filter(x=>matches([x.sku,x.names,x.cert,x.notes],$('#lotQ'))&&(!$('#location').value||x.stock===$('#location').value)&&(!$('#gem').value||x.type===$('#gem').value)&&(!$('#published').value||x.listed===($('#published').value==='yes')))
 $('#lotN').textContent=data.length+' / '+state.lots.length
 $('#lotList').innerHTML=`<table><thead><tr><th>Камень</th><th>Вес, ct</th><th>Цена лота</th><th>Наличие</th><th>Витрина</th><th></th></tr></thead><tbody>${data.map(x=>`<tr><td><div class="identity"><img src="${x.photos[0]}" alt=""><div><strong>${esc(x.names[2])}</strong><small>${x.sku}</small></div></div></td><td>${x.approx?'≈ ':''}${fmt(x.weight,3)}</td><td>${x.price===null?'По запросу':fmt(x.price)+' €'}</td><td><select aria-label="Наличие ${x.sku}" data-move="${x.sku}">${options(stock,x.stock)}</select></td><td>${x.listed?'На витрине':'Скрыт'}</td><td><button data-edit="${x.sku}">Изменить</button></td></tr>`).join('')}</tbody></table>${data.length?'':'<p class="pad">Нет подходящих лотов</p>'}`
}
$('#lotList').onclick=e=>{const k=e.target.dataset.edit;if(k)lotEditor(state.lots.find(x=>x.sku===k))}
$('#lotList').onchange=async e=>{
 const sku=e.target.dataset.move
 if(!sku)return
 e.target.disabled=true
 try{await api('lot',{...state.lots.find(x=>x.sku===sku),stock:e.target.value});await reload();alertUser(sku+' · Наличие обновлено')}catch(err){renderLots();alertUser(err.message)}
}
$('#addlot').onclick=()=>lotEditor()
function lotEditor(x){
 const photos=[...(x?.photos||[])]
 const next=Math.max(0,...state.lots.map(y=>Number(y.sku.split('-')[1])||0))+1
 const sku=x?.sku||'GEM-'+String(next).padStart(3,'0')
 const modal=edit(x?'Изменить '+sku:'Новый лот',`<form id="lotForm">
 <div class="two"><label>Артикул<input name="sku" pattern="[A-Z0-9][A-Z0-9\\-]{1,27}" value="${sku}" ${x?'readonly':''} required></label>
 <label>Вид камня<select name="type">${options(type,x?.type)}</select></label>
 <label>Где доступен<select name="stock">${options(stock,x?.stock)}</select></label>
 <label>Цена за лот, €<input name="price" type="number" min=".01" step=".01" value="${x?.price??''}" placeholder="Пусто — по запросу"></label>
 <label>Вес, ct<input name="weight" type="number" min=".001" step=".001" value="${x?.weight??''}" placeholder="Уточняется"></label>
 <label>Лаборатория / сертификат<input name="cert" value="${esc(x?.cert)}" maxlength="250"></label>
 <label class="inline"><input name="listed" type="checkbox" ${x?.listed!==false?'checked':''}> На витрине</label>
 <label class="inline"><input name="approx" type="checkbox" ${x?.approx?'checked':''}> Примерный вес</label></div>
 <h3>Галерея</h3><small>Первое фото станет обложкой. Нажмите на снимок, чтобы выбрать его.</small><div class="gallery"></div>
 <label>Добавить фотографии · до 6 МБ каждая<input type="file" accept="image/jpeg,image/png,image/webp" id="images" multiple></label>
 ${[2,0,1].map(i=>`<h3>${['Eesti','English','Русский'][i]}</h3><label>Название<input name="n${i}" value="${esc(x?.names[i])}" maxlength="130" required></label><label>Описание<textarea name="d${i}" rows="3" maxlength="2500">${esc(x?.notes[i])}</textarea></label>`).join('')}
 <button type="submit" class="primary">Сохранить лот</button></form>`)
 const draw=()=>$('.gallery').innerHTML=photos.map((p,i)=>`<div><button type="button" data-cover="${i}" aria-label="Обложка ${i+1}"><img src="${p}" alt=""></button><button data-remove="${i}" aria-label="Убрать фото ${i+1}" type="button">×</button></div>`).join('')
 draw()
 $('.gallery').onclick=e=>{const d=e.target.closest('button')?.dataset;if(!d)return;if('cover'in d)photos.unshift(...photos.splice(+d.cover,1));else photos.splice(+d.remove,1);draw()}
 $('#images').onchange=async e=>{
   const btn=$('#lotForm [type=submit]'),input=e.target;btn.disabled=input.disabled=true
   try{for(const file of input.files){if(photos.length>=20)throw Error('Лимит 20 фотографий');photos.push((await api('photo',file)).path);draw()}}
   catch(err){modal.querySelector('.error').textContent=err.message;modal.querySelector('.error').scrollIntoView()}
   finally{btn.disabled=input.disabled=false;input.value=''}
 }
 submit($('#lotForm'),async d=>{
   const row={sku:d.sku,type:d.type,stock:d.stock,price:d.price?+d.price:null,weight:d.weight?+d.weight:null,cert:d.cert,listed:!!d.listed,approx:!!d.approx,photos,names:[d.n0,d.n1,d.n2],notes:[d.d0,d.d1,d.d2],revision:x?.revision||0,create:!x}
   await api('lot',row);modal.close();await reload();alertUser('Сохранено · '+row.sku)
 })
}
function filteredLeads(){
 return state.leads.filter(x=>matches(x,$('#leadQ'))&&(!$('#stage').value||x.stage===$('#stage').value)&&(!$('#due').checked||x.due&&x.due<=day()&&!['won','closed'].includes(x.stage))).sort((a,b)=>b.updated.localeCompare(a.updated))
}
function renderLeads(){
 const rows=filteredLeads()
 $('#leadN').textContent=rows.length+' / '+state.leads.length
 $('#leadList').innerHTML=rows.length?`<table><thead><tr><th>Клиент</th><th>Запрос</th><th>Этап</th><th>Связаться</th><th>Источник</th><th></th></tr></thead><tbody>${rows.map(x=>`<tr><td>${esc(x.name)}<small>${esc(x.contact)}</small></td><td class="wrap">${esc(x.request.slice(0,155))}<small>${esc(x.sku)}</small></td><td>${stages[x.stage]}</td><td class="${x.due&&x.due<=day()?'urgent':''}">${esc(x.due||'—')}</td><td>${esc(x.source)}<small>${esc(x.created.slice(0,10))}</small></td><td><button data-lead="${x.id}">Открыть</button></td></tr>`).join('')}</tbody></table>`:'<div class="pad"><h2>Нет заявок в этой выборке</h2><p>Здесь появятся запросы с витрины. Контакты из переписки можно добавить вручную.</p></div>'
}
$('#leadList').onclick=e=>{if(e.target.dataset.lead)leadEditor(state.leads.find(x=>x.id===e.target.dataset.lead))}
$('#addlead').onclick=()=>leadEditor()
$('#export').onclick=()=>csv('clients.csv',[['Имя','Контакт','Артикул','Запрос','Этап','Дата связи','Заметки','Источник','Создано'],...filteredLeads().map(x=>[x.name,x.contact,x.sku,x.request,stages[x.stage],x.due,x.note,x.source,x.created])])
function leadEditor(x){
 const modal=edit(x?'Карточка клиента':'Новый клиент',`<form id="leadForm"><div class="two">
 <label>Имя<input name="name" required maxlength="120" value="${esc(x?.name)}"></label><label>Контакт<input name="contact" required maxlength="200" value="${esc(x?.contact)}"></label>
 <label>Лот<select name="sku">${options({'':'Индивидуальный подбор',...Object.fromEntries(state.lots.map(r=>[r.sku,r.sku+' · '+r.names[2]]))},x?.sku)}</select></label>
 <label>Источник<input name="source" value="${esc(x?.source||'Вручную')}" maxlength="60"></label>
 <label>Этап<select name="stage">${options(stages,x?.stage)}</select></label><label>Связаться<input type="date" name="due" value="${esc(x?.due)}"></label></div>
 <label>Запрос<textarea name="request" rows="4" maxlength="3000" required>${esc(x?.request)}</textarea></label><label>Заметки и договорённости<textarea name="note" rows="4" maxlength="5000">${esc(x?.note)}</textarea></label><button class="primary" type="submit">Сохранить</button></form>`)
 submit($('#leadForm'),async d=>{await api('lead',{...x,...d,revision:x?.revision||0});modal.close();await reload();alertUser('Карточка сохранена')})
}
$('#lots .toolbar').oninput=renderLots
$('#leads .toolbar').oninput=renderLeads
reload().then(()=>showTab('lots')).catch(e=>alertUser(e.message))

function mountCollections(){
 const c=state.collections,form=document.createElement('form')
 form.className='box themes collectionSettings'
 form.innerHTML=`<h2>Коллекции</h2><p>Камни всегда доступны. Выключенные разделы исчезнут из меню и карты сайта. Их страницы перестанут открываться по ссылке.</p>
 ${[['watches','Часы'],['porcelain','Фарфор']].map(([key,label])=>`<div class="row"><label class="inline"><input type="checkbox" name="${key}" ${c[key]?'checked':''}> ${label}</label>${c[key]?`<a target="_blank" rel="noopener" href="/ru/${key}/">Открыть ↗</a>`:'Скрыто'}</div>`).join('')}
 <p>Фарфор пока без лотов. Если включить раздел, появится сообщение о подготовке коллекции.</p>
 <h3>Цены на часы, €</h3><p>Пустое поле означает «Цена по запросу».</p>
 ${['Poljot · шампань','Poljot · серебристый','Raketa','Emporio Armani AR60052'].map((name,i)=>`<label class="row">W-0${i+1} · ${name}<input type="number" step="1" min="1" max="1000000" value="${c.prices[i]??''}"></label>`).join('')}
 <button type="submit" class="primary">Сохранить коллекции</button>`
 $('#settings').prepend(form)
 form.onsubmit=async e=>{
   e.preventDefault()
   const button=form.querySelector('button')
   button.disabled=true
   try{
     const prices=Array.from(form.querySelectorAll('input[type=number]'),el=>el.value?el.valueAsNumber:null)
     state.collections=await api('collections',{revision:c.revision,watches:form.elements.watches.checked,porcelain:form.elements.porcelain.checked,prices})
     form.remove()
     mountCollections()
     alertUser('Настройки коллекций сохранены')
   }catch(err){alertUser(err.message)}
   finally{button.disabled=false}
 }
}

async function trafficReport(){
 const root=$('#traffic')
 root.innerHTML='<h1>Посещения и обращения</h1><p>Загрузка…</p>'
 const data=await api('traffic')
 root.innerHTML=`<div class="row title"><h1>Посещения и обращения</h1><select aria-label="Период" id="days"><option value="1">Сегодня</option><option value="7" selected>7 дней</option><option value="30">30 дней</option><option value="90">90 дней</option><option value="365">365 дней</option></select><button id="trafficCsv">Скачать CSV</button><button id="updateTraffic">Обновить</button></div><div id="report"></div>`
 const days=$('#days')
 days.value=trafficReport.range||'7'
 $('#updateTraffic').onclick=()=>trafficReport().catch(e=>alertUser(e.message))
 function draw(){
  trafficReport.range=days.value
  const start=new Date(Date.now()-(Number(days.value)-1)*86400000).toISOString().slice(0,10)
  const totals={},items={},sources={},countries={},steps={},sections={},languages={}
  const sum=(a,b)=>{for(const [k,v] of Object.entries(b))a[k]=(a[k]||0)+v}
  const rows=data.filter(d=>d.date>=start).sort((a,b)=>b.date.localeCompare(a.date))
  for(const d of rows){
   sum(totals,d.totals);sum(sources,d.sources);sum(countries,d.countries);sum(steps,d.steps||{});sum(sections,d.sections||{});sum(languages,d.languages||{})
   for(const [id,v] of Object.entries(d.items))sum(items[id]??={},v)
  }
  const clicks=v=>['whatsapp','email','instagram','phone'].reduce((n,k)=>n+(v[k]||0),0)
  const actions={page:'Страница',detail:'Быстрый просмотр',watch:'Просмотр часов',save:'В избранное',unsave:'Из избранного',photo:'Фото',video:'Видео',form:'К форме',lead:'Заявка',phone:'Телефон',whatsapp:'WhatsApp',email:'Почта',instagram:'Instagram',filter:'Фильтр камней',stock:'Фильтр наличия',search:'Поиск',saved:'Список избранного',language:'Смена языка',gallery:'Слайдер',collection:'К коллекции',contact:'К контактам',about:'О нас',sourcing:'Подбор камня'}
  const names={home:'Главная',gem:'Карточки камней',watches:'Часы',porcelain:'Фарфор',et:'Eesti',ru:'Русский',en:'English',lv:'Latviešu',lt:'Lietuvių',de:'Deutsch',direct:'Прямые / неизвестно',internal:'Внутренние переходы',google:'Google',instagram:'Instagram',email:'Почта',other:'Другие сайты',facebook:'Facebook',whatsapp:'WhatsApp',phone:'Телефон',XX:'Не определена'}
  const regions=new Intl.DisplayNames(['ru'],{type:'region'})
  const list=(title,obj)=>`<div class="box"><h2>${title}</h2>${Object.entries(obj).sort((a,b)=>b[1]-a[1]).map(([k,v])=>`<div class="metric"><span>${esc(names[k]||actions[k]||(/^[A-Z]{2}$/.test(k)?regions.of(k):k))}</span><b>${v}</b></div>`).join('')||'Нет данных'}</div>`
  const table=(title,header,body)=>`<h2>${title}</h2><div class="box scroll"><table><thead><tr>${header.map(h=>'<th>'+h+'</th>').join('')}</tr></thead><tbody>${body.map(r=>'<tr>'+r.map(v=>'<td>'+esc(v)+'</td>').join('')+'</tr>').join('')}</tbody></table></div>`
  const cards={'Просмотры страниц':totals.page,'В избранное':totals.save,'Клики по контактам':clicks(totals),'Заявки с сайта':totals.lead}
  const opens=v=>(v.page||0)+(v.detail||0)+(v.watch||0)
  const lots=Object.entries(items).sort((a,b)=>opens(b[1])-opens(a[1]))
  const label=id=>id+' '+(state?.lots.find(x=>x.sku===id)?.names[2]||({'W-01':'Poljot de Luxe','W-02':'Poljot de Luxe','W-03':'Raketa','W-04':'Emporio Armani'})[id]||'')
  const headings=['Лот','Просмотры','Фото','Видео','В избранное','Убрали','К форме','WhatsApp','Почта','Телефон','Заявки']
  const values=(id,v)=>[label(id),opens(v),...[ 'photo','video','save','unsave','form','whatsapp','email','phone','lead'].map(k=>v[k]||0)]
  const daily=rows.flatMap(d=>Object.entries(d.items).map(([id,v])=>[d.date,...values(id,v)]))
  $('#trafficCsv').onclick=()=>csv('edelstein-'+start+'.csv',[['Дата UTC',...headings],...daily])
  $('#trafficCsv').disabled=!daily.length
  const paths=Object.entries(steps).sort((a,b)=>b[1]-a[1]).slice(0,12).map(([path,n])=>[...path.split('>').map(k=>actions[k]),n])

  $('#report').innerHTML=`<div class="metrics">${Object.entries(cards).map(([k,v])=>`<div class="box">${k}<strong>${v||0}</strong></div>`).join('')}</div>
  <p>Дни по UTC. Учитываются повторные просмотры. Без идентификации посетителей. Клик по контакту не подтверждает отправку сообщения.</p>
  ${!rows.length?'<p>За этот период событий пока нет.</p>':''}
  ${lots.length?table('Интерес к лотам',headings,lots.map(([id,v])=>values(id,v)))+'<p>Для камней учитываются открытия карточек и быстрые просмотры. Для часов — видимость от 40% карточки в течение секунды, один раз за загрузку.</p>':''}
  <div class="breakdowns">${list('Действия',totals)}${list('Разделы',sections)}${list('Языки',languages)}</div>
  ${paths.length?table('Последовательные действия на одной странице',['Сначала','Затем','Раз'],paths):''}
  ${daily.length?'<details><summary>История по лотам и дням</summary>'+table('Детализация',['Дата',...headings],daily)+'</details>':''}
  <div class="breakdowns">${list('Источники просмотров',sources)}${list('Страны просмотров',countries)}${list('Клики по каналам',Object.fromEntries(['whatsapp','phone','email','instagram'].map(k=>[k,totals[k]||0])))}</div>
  ${rows.length?table('По дням',['Дата','Просмотры','Контакты','Заявки'],rows.map(d=>[d.date,d.totals.page||0,clicks(d.totals),d.totals.lead||0])):''}`
 }
 days.onchange=draw;draw()
}
