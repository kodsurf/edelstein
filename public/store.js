import {regions,homePath,stonePath,stoneName,stoneNotes} from './regions.js'
import {extend} from './locale.js'
const $=s=>document.querySelector(s),root=$('#app'),dialog=$('#modal')
const esc=s=>String(s??'').replace(/[&<>"']/g,v=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[v]))
const langs=Object.keys(regions)
const lang=langs.find(k=>homePath(k)===location.pathname)||'et'
const t=(...texts)=>texts[langs.indexOf(lang)]
const name=x=>esc(stoneName(lang,x)),note=x=>esc(stoneNotes(lang,x))
const lex={
 collection:['Kollektsioon','Collection','Коллекция'],source:['Kivi tellimine','Personal sourcing','Подбор камня'],contact:['Kontakt','Contact','Контакты'],
 fav:['Lemmikud','Favourites','Избранное'],all:['Kõik','All stones','Все камни'],EE:['Laos Eestis','In stock in Estonia','На складе в Эстонии'],AT:['Laos Austrias','In stock in Austria','На складе в Австрии'],order:['Ettetellimisel','Pre-order','На предзаказ'],
 title:['Värvilised','Coloured','Драгоценные'],subtitle:['vääriskivid','gemstones','камни'],eyebrow:['Edelstein   /   Erakollektsioon','Edelstein   /   Private collection','Edelstein   /   Частная коллекция'],
 intro:['Vali safiir, spinell või mõni teine kivi kollektsioonist. Soovi korral otsin sulle sobiva kivi otse Sri Lanka kaevandustest.','Choose a sapphire, spinel or another gem from the collection. For something specific, I can source a stone for you at the mines in Sri Lanka.','Выберите сапфир, шпинель или другой камень из коллекции. Если нужен особый оттенок или огранка, я подберу камень на месте добычи в Шри-Ланке.'],
 browse:['Vaata kollektsiooni','Explore the collection','Смотреть коллекцию'],unknown:['Kaal täpsustamisel','Weight pending','Вес уточняется'],ask:['Hind päringu alusel','Price on request','Цена по запросу'],send:['Saada päring','Send enquiry','Отправить запрос'],
 types:['Kõik kivitüübid','All gem types','Все виды камней'],sapphire:['Safiirid','Sapphires','Сапфиры'],spinel:['Spinellid','Spinels','Шпинель'],aqua:['Akvamariinid','Aquamarines','Аквамарины'],amethyst:['Ametüstid','Amethysts','Аметисты'],emerald:['Smaragdid','Emeralds','Изумруды'],other:['Muud','Other','Другие'],
 custom:['Sinu soovide järgi','A stone chosen for you','Камень по вашим пожеланиям'],trip:['Käin Sri Lankal kaevandustes ja valin kive otse kohapeal. Kirjuta, millist tooni, lihvi ja kaalu otsid ning milline on sinu eelarve. Saadan sulle valiku koos fotode ja hindadega.','On my trips to Sri Lanka I visit the mines and select stones directly at the source. Tell me your preferred colour, cut, weight and budget. I’ll send you photos and prices of suitable stones.','В поездках на Шри-Ланку я бываю на местах добычи и лично отбираю камни. Расскажите, какой оттенок, огранку и вес вы ищете, укажите бюджет. Я подберу варианты и пришлю фотографии с ценами.'],
 plan:['Kirjelda oma soovi','Describe your stone','Описать пожелания'],noat:['Praegu pole Austrias kive laos. Võta ühendust, et arutada tellimist.','There are no stones in stock in Austria at the moment. Contact me to discuss sourcing.','Сейчас на складе в Австрии нет камней. Можно обсудить индивидуальный подбор.'],
 empty:['Valikule vastavaid kive ei leitud.','No stones match your selection.','По этим условиям камней нет.'],reset:['Lähtesta filtrid','Clear filters','Сбросить фильтры'],
 search:['Nimi või kood','Name or reference','Название или артикул'],info:['Soovin selle kivi kohta lisateavet','I’d like more information about this stone','Хочу уточнить детали по камню'],
 visit:['Vaatamine kokkuleppel','Viewings by appointment','Просмотр по договорённости'],calls:['Kõned Eestis','Calls in Estonia','Звонки в Эстонии'],form:['Küsi kivi kohta','Enquire about this stone','Уточнить по камню'],close:['Sulge','Close','Закрыть'],
 message:['Soov, eelarve ja küsimused','Preferences, budget and questions','Пожелания, бюджет и вопросы'],who:['Nimi','Name','Имя'],how:['Telefon või e-post','Phone or email','Телефон или почта'],success:['Aitäh! Sain sinu päringu kätte.','Thank you. I’ve received your enquiry.','Спасибо! Я получил ваш запрос.'],fail:['Päringu saatmine ebaõnnestus. Kirjuta WhatsAppis.','Could not send your enquiry. Please contact me on WhatsApp.','Не удалось отправить запрос. Напишите мне в WhatsApp.'],
 consent:['Kasutan su kontaktandmeid päringule vastamiseks.','I’ll use your contact details to reply to this enquiry.','Я использую ваши контакты, чтобы ответить на запрос.'],
 orderInfo:['Ettetellimisel. Täpsustame saadavuse ja hinna enne ostu.','Pre-order. I’ll confirm availability and price before purchase.','Предзаказ. До покупки я уточню наличие и цену.'],
}
extend(lex)
lex.intro.splice(0,3,'Vali kivi meie kollektsioonist või kirjelda, millist vääriskivi otsid.','Choose from our private collection or tell us what you are looking for.','Выберите камень из нашей личной коллекции или расскажите, какой камень вы ищете.')
lex.trip=['Kirjelda soovitud värvi, lihvi, kaalu ja eelarvet. Kui kivi on mõeldud olemasolevasse ehtesse, lisa ka mõõdud.','Tell us your preferred colour, cut, carat weight and budget. For an existing setting, include its dimensions.','Укажите оттенок, огранку, вес и бюджет. Если камень нужен для готовой оправы, добавьте размеры в миллиметрах.','Norādiet toni, slīpējumu, svaru un budžetu. Ja ietvars jau ir, pievienojiet tā izmērus.','Nurodykite atspalvį, šlifavimą, svorį ir biudžetą. Jei jau turite apsodą, pridėkite jo matmenis.','Nennen Sie uns Farbe, Schliff, Karatgewicht und Budget. Für eine vorhandene Fassung geben Sie bitte auch die Maße an.']
const L=k=>t(...lex[k])
const wa=msg=>'https://wa.me/37253323429?text='+encodeURIComponent(msg||L('custom'))
const svg=(path,size=20)=>`<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round">${path}</svg>`
const heart=svg('<path d="M20.8 5.6c-2.3-2.5-6.2-2-8.8.9-2.6-2.9-6.5-3.4-8.8-.9C-1 10.4 5.7 16.4 12 21c6.3-4.6 13-10.6 8.8-15.4Z"/>',22)
const callIcon=svg('<path d="M5 3h4l2 5-3 2a16 16 0 0 0 6 6l2-3 5 2v4a2 2 0 0 1-2 2A18 18 0 0 1 3 5a2 2 0 0 1 2-2Z"/>')
const mailIcon=svg('<rect x="2" y="4" width="20" height="16" rx="3"/><path d="m3 6 9 7 9-7"/>')
const instaIcon=svg('<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r=".7"/>')
const messageIcon=svg('<path d="M20.5 12A8.5 8.5 0 0 1 8 19.5L3 21l1.5-4.8A8.5 8.5 0 1 1 20.5 12Z"/><path d="M8 8c1 5 3 7 8 8l.7-2-2.6-1.3-1.2.9-2.5-2.5.9-1.2L10 7.3Z"/>')
const magnify=svg('<circle cx="10" cy="10" r="6.7"/><path d="m15 15 6 6"/>')
const logo=`<a class="logo" href="#"><img src="/favicon.svg" width="30" height="34" alt="">EDELSTEIN</a>`
let lots=[],slide=0,stock='all',type='',query='',favsOnly=false
const favs=new Set(JSON.parse(localStorage.getItem('edel.fav')||'[]'))
const weight=x=>x.weight?(x.approx?'≈ ':'')+x.weight.toLocaleString(lang,{minimumFractionDigits:2,maximumFractionDigits:3})+' ct':L('unknown')
const price=x=>x.price==null?L('ask'):x.price.toLocaleString(lang,{style:'currency',currency:'EUR',minimumFractionDigits:0,maximumFractionDigits:2})
const favourite=x=>`<button aria-label="${L('fav')} ${x.sku}" class="heart" data-fav="${x.sku}" aria-pressed="${favs.has(x.sku)}">${heart}</button>`
const close=()=>`<button class="close" aria-label="${L('close')}" data-close>×</button>`
const custom=()=>`<div class="personal"><div class="eyebrow">Sri Lanka</div><h2>${L('custom')}</h2><p>${L('trip')}</p><button class="action" data-request="">${L('plan')}</button></div>`
const story=document.querySelector('#about')?.outerHTML||''
const aboutLabel=document.querySelector('#about .eyebrow')?.textContent
const menu=document.querySelector('.collections')?.outerHTML
let collectionRevision=document.documentElement.dataset.collections
function paint(){
 document.documentElement.lang=regions[lang][0]

 root.innerHTML=`<header><div class="wrap bar">${logo}<nav>${menu||('<a href="#collection">'+L('collection')+'</a>')}<a href="#sourcing">${L('source')}</a><a href="#contact">${L('contact')}</a></nav>
 <div class="tools"><button id="saved" aria-pressed="${favsOnly}" aria-label="${L('fav')}">${heart}<small>${favs.size||''}</small></button><select id="lang" aria-label="Language">${langs.map(k=>`<option ${k===lang?'selected':''} value="${k}">${k.toUpperCase()}</option>`).join('')}</select><a class="whats" href="${wa()}" aria-label="WhatsApp">${messageIcon}<span>WhatsApp</span></a></div></div></header>
 <section class="hero"><div class="showcase"></div><div class="wrap"><div class="copy"><div class="eyebrow">${L('eyebrow')}</div><h1>${L('title')}<br><em>${L('subtitle')}</em></h1><p>${L('intro')}</p><a href="#collection" class="action">${L('browse')}</a></div></div></section>
 <main class="wrap" id="collection"><div class="row heading"><h2>${L(favsOnly?'fav':'collection')} <sup id="count"></sup></h2><div class="controls"><label>${magnify}<input type="search" id="query" placeholder="${L('search')}" value="${esc(query)}"></label><select id="type" aria-label="${L('types')}">${['','sapphire','spinel','emerald','amethyst','aqua','other'].map(k=>`<option value="${k}" ${type===k?'selected':''}>${L(k||'types')}</option>`).join('')}</select></div></div>
 <div id="stocks"></div><div id="results"></div></main>
 <section id="sourcing"><div class="wrap pair"><div class="feature"></div>${custom()}</div></section>
 ${story}<footer id="contact"><div class="wrap"><div class="row">${logo}<span>${L('visit')}</span></div><div class="links"><a href="#about">${aboutLabel}</a><a href="${wa()}"><span class="channel">${messageIcon}WhatsApp</span> <b>+372 53323429</b></a><a href="tel:+37256111664"><span class="channel">${callIcon}${L('calls')}</span> <b>+372 56111664</b></a><a href="mailto:evgeni.edelstein@gmail.com"><span class="channel">${mailIcon}E-mail</span> <b>evgeni.edelstein@gmail.com</b></a><a href="https://instagram.com/edelstein_srilanka"><span class="channel">${instaIcon}Instagram</span> <b>@edelstein_srilanka</b></a></div></div></footer>`
 $('#lang').onchange=e=>location.assign(homePath(e.target.value)+location.search)
 $('#query').oninput=e=>{query=e.target.value;grid()}
 $('#type').onchange=e=>{type=e.target.value;grid()}
 $('#saved').onclick=()=>{favsOnly=!favsOnly;stock='all';type=query='';paint();$('#collection').scrollIntoView()}
 hero();grid()
 const featured=lots.find(x=>x.sku==='GEM-020')||lots[1]||lots[0]
 if(featured)$('.feature').innerHTML=`<button data-sku="${featured.sku}"><img loading="lazy" src="${featured.photos[0]}" alt="${name(featured)}"></button>`
}
function hero(){
 const parts=[lots.find(x=>x.sku==='GEM-013'),...lots.filter(x=>x.sku!=='GEM-013')].filter(Boolean).slice(0,4)
 const x=parts[slide%parts.length]
 $('.showcase').innerHTML=x?`<button class="macro" data-sku="${x.sku}"><img fetchpriority="high" alt="${name(x)}" src="${x.photos[0]}"></button><div class="caption"><button data-sku="${x.sku}">${name(x)} <span>·</span> ${weight(x)}</button><div class="dots">${parts.map((g,i)=>`<button data-slide="${i}" aria-label="${name(g)}" aria-pressed="${x===g}"></button>`).join('')}</div></div>`:''
}
function grid(){
 const matched=lots.filter(x=>(!favsOnly||favs.has(x.sku))&&(!type||x.type===type)&&[x.sku,stoneName(lang,x),...x.names].join(' ').toLowerCase().includes(query.trim().toLowerCase()))
 const sel=matched.filter(x=>stock==='all'||x.stock===stock)
 $('#count').textContent=sel.length
 $('#stocks').innerHTML=['all','EE','AT','order'].map(k=>`<button data-stock="${k}" aria-pressed="${stock===k}">${L(k)} <small>${k==='all'?matched.length:matched.filter(x=>x.stock===k).length}</small></button>`).join('')
 $('#results').innerHTML=(stock==='order'&&!favsOnly?custom():'')+(sel.length?`<div class="grid">${sel.map(x=>`<article><a class="card" href="${stonePath(lang,x)}"><div class="picture"><img loading="lazy" src="${x.photos[0]}" alt="${name(x)}"></div><div class="meta">${L(x.stock)}<span>${x.sku}</span></div><h3>${name(x)}</h3><div class="row"><span>${weight(x)}</span><b>${price(x)}</b></div></a>${favourite(x)}</article>`).join('')}</div>`:stock==='order'&&!favsOnly&&!query&&!type?'':`<div class="empty"><p>${stock==='AT'&&!lots.some(x=>x.stock==='AT')?L('noat'):L('empty')}</p><button class="underline" data-reset>${L('reset')}</button></div>`)
 $('#saved small').textContent=favs.size||''
 const source=document.querySelector('nav a[href="#sourcing"],nav a[data-source]');source.dataset.source='';source.href=$('#results .personal')?'#results':'#sourcing'
}
function show(content){
 dialog.innerHTML=close()+content
 if(!dialog.open)dialog.showModal()
 dialog.scrollTop=0
}
function detail(x){
 const text=L('info')+' · '+x.sku+' · '+stoneName(lang,x)+' · '+weight(x)
 show(`<div class="detail"><div><a id="view" href="${x.photos[0]}" target="_blank" rel="noopener"><img id="large" src="${x.photos[0]}" alt="${name(x)}"></a><div class="thumbs">${x.video?`<button data-video="${x.video}" aria-label="Video">▶</button>`:''}${x.photos.map((p,i)=>`<button data-pic="${p}" aria-pressed="${!i}"><img src="${p}" alt="${i+1}"></button>`).join('')}</div></div><div class="description"><a class="eyebrow underline" href="${stonePath(lang,x)}">${x.sku} ↗</a><h2>${name(x)}</h2><h3>${weight(x)}</h3><p>${note(x)}</p>${x.cert?`<p class="cert">${esc(x.cert)}</p>`:''}<p>${L(x.stock==='order'?'orderInfo':x.stock)}</p><h3>${price(x)}</h3><div class="buttons"><button class="action" data-request="${x.sku}">${L('form')}</button>${favourite(x)}</div><p><a class="underline" href="${wa(text)}"><span class="channel">${messageIcon}WhatsApp</span></a> &nbsp; <a class="underline" href="mailto:evgeni.edelstein@gmail.com?subject=Edelstein%20${x.sku}&body=${encodeURIComponent(text)}"><span class="channel">${mailIcon}E-mail</span></a></p></div></div>`)
}
function enquire(sku){
 show(`<form id="ask"><div class="eyebrow">Edelstein ${sku}</div><h2>${sku?L('form'):L('custom')}</h2>
 <label>${L('who')}<input name="name" maxlength="120" required autocomplete="name"></label><label>${L('how')}<input name="contact" maxlength="200" required></label>
 <label>${L('message')}<textarea name="request" rows="4" maxlength="3000" required>${sku?L('info')+' '+sku:''}</textarea></label><input name="website" hidden tabindex="-1" autocomplete="off"><small>${L('consent')}</small><p role="alert"></p><button class="action">${L('send')}</button></form>`)
 $('#ask').onsubmit=async e=>{
 e.preventDefault();const form=e.target,btn=form.querySelector('button');btn.disabled=true
 try{const r=await fetch('/api/enquiry',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...Object.fromEntries(new FormData(form)),sku})})
 if(!r.ok)throw Error()
 if(dialog.open&&form.isConnected)show(`<div class="thanks"><h2>${L('success')}</h2><button class="action" data-close>${L('close')}</button></div>`)
 }catch{form.querySelector('[role=alert]').textContent=L('fail');btn.disabled=false}
 }
}
dialog.addEventListener('close',()=>dialog.replaceChildren())
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b){if(e.target===dialog)dialog.close();return}
 const d=b.dataset
 if('close' in d)dialog.close()
 if('request' in d)enquire(d.request)
 if('reset'in d){type=query='';stock='all';favsOnly=false;paint()}
 if(d.sku)detail(lots.find(x=>x.sku===d.sku))
 if(d.video){$('#view').hidden=true;$('#movie')?.remove();$('#view').insertAdjacentHTML('afterend',`<video id="movie" src="${d.video}" autoplay muted controls playsinline></video>`);dialog.querySelectorAll('.thumbs button').forEach(x=>x.setAttribute('aria-pressed',x===b))}
 if(d.pic){$('#movie')?.remove();$('#view').hidden=false;$('.thumbs [data-video]')?.setAttribute('aria-pressed','false');$('#large').src=$('#view').href=d.pic;dialog.querySelectorAll('[data-pic]').forEach(x=>x.setAttribute('aria-pressed',x===b))}
 if(d.stock){stock=d.stock;grid()}
 if('slide'in d){slide=+d.slide;hero()}
 if(d.fav){if(!favs.delete(d.fav))favs.add(d.fav);localStorage.setItem('edel.fav',JSON.stringify([...favs]));b.setAttribute('aria-pressed',favs.has(d.fav));grid()}
})
async function refresh(){
 const r=await fetch('/api/catalog');if(!r.ok)throw Error()
 const fresh=await r.json()
 if(collectionRevision&&r.headers.get('X-Collections')&&r.headers.get('X-Collections')!==collectionRevision){location.reload();return}
 const preview=new URLSearchParams(location.search).get('preview')
 const theme=['emerald','sage','sapphire','wine','graphite'].includes(preview)?preview:r.headers.get('X-Store-Theme')
 document.documentElement.dataset.theme=theme||'emerald'
 document.querySelector('meta[name="theme-color"]').content=getComputedStyle(document.documentElement).getPropertyValue('--blue').trim()
 if(!root.querySelector("#lang")||JSON.stringify(fresh)!==JSON.stringify(lots)){lots=fresh;paint()}
}
refresh().then(()=>{
 const sku=new URLSearchParams(location.search).get('ask')
 if(sku&&lots.some(x=>x.sku===sku))enquire(sku)
}).catch(console.error)
window.addEventListener('focus',()=>{if(!dialog.open)refresh().catch(()=>{})})
