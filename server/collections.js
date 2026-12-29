import {regions,homePath} from '../public/regions.js'

const labels={
 et:['Kollektsioonid','Vääriskivid','Käekellad','Portselan','Küsi kella kohta','Kollektsioon on ettevalmistamisel.','Küsi hinda','Kellade käiku ja hooldusajalugu ei ole kontrollitud.'],
 en:['Collections','Gemstones','Watches','Porcelain','Enquire about this watch','This collection is being prepared.','Price on request','Timekeeping and service history have not been verified.'],
 ru:['Коллекции','Камни','Часы','Фарфор','Спросить о часах','Коллекция готовится к публикации.','Цена по запросу','Точность хода и история обслуживания не проверены.'],
 lv:['Kolekcijas','Dārgakmeņi','Pulksteņi','Porcelāns','Jautāt par pulksteni','Kolekcija tiek gatavota.','Cena pēc pieprasījuma','Gaitas precizitāte un apkopes vēsture nav pārbaudīta.'],
 lt:['Kolekcijos','Brangakmeniai','Laikrodžiai','Porcelianas','Teirautis apie laikrodį','Kolekcija ruošiama.','Kaina pagal užklausą','Eigos tikslumas ir priežiūros istorija nepatikrinti.'],
 de:['Kollektionen','Edelsteine','Uhren','Porzellan','Uhr anfragen','Diese Kollektion ist in Vorbereitung.','Preis auf Anfrage','Ganggenauigkeit und Wartungshistorie sind ungeprüft.']
}
const watches=[
 ['W-01','Poljot de Luxe',[63,61],[
 'Šampanjatoonides sihverplaat, kiilukujulised tähised ja kaks rihmavarianti. Märgistus „23 jewels · Shockproof”.',
 'Champagne sunburst dial with tapered markers. Shown on brown and dark straps. Marked “23 jewels · Shockproof”.',
 'Радиальная шлифовка циферблата цвета шампанского и узкие клиновидные метки. На фото два варианта ремешка. Маркировка «23 jewels · Shockproof».',
 'Šampanieša krāsas ciparnīca ar ķīļveida atzīmēm. Attēlos divas siksniņas. Marķējums “23 jewels · Shockproof”.',
 'Šampano spalvos ciferblatas su smailėjančiomis žymomis. Nuotraukose du dirželiai. Žyma „23 jewels · Shockproof“.',
 'Champagnerfarbenes Zifferblatt mit Sonnenschliff und Keilindizes. Mit zwei Bandvarianten abgebildet. Aufdruck „23 jewels · Shockproof“.']],
 ['W-02','Poljot de Luxe',[62],[
 'Hõbedane sihverplaat, piklikud numbrid 12 ja 6 ning must rihm. Märgistus „23 jewels · Shockproof”.',
 'Silver-tone sunburst dial with elongated 12 and 6 numerals and a black strap. Marked “23 jewels · Shockproof”.',
 'Серебристый циферблат с лучистой отделкой, вытянутые цифры 12 и 6, чёрный ремешок. Маркировка «23 jewels · Shockproof».',
 'Sudrabota ciparnīca ar iegareniem cipariem 12 un 6 un melnu siksniņu. Marķējums “23 jewels · Shockproof”.',
 'Sidabro spalvos ciferblatas su pailgais skaitmenimis 12 ir 6. Juodas dirželis. Žyma „23 jewels · Shockproof“.',
 'Silberfarbenes Zifferblatt mit Sonnenschliff, schlanken Ziffern bei 12 und 6 und schwarzem Band. Aufdruck „23 jewels · Shockproof“.']],
 ['W-03','Raketa',[65,64],[
 'Tekstuuriga hõbedane sihverplaat, mustad araabia numbrid ja perforeeritud helepruun rihm. Märgistus „Made in USSR”.',
 'Textured silver-tone dial with black Arabic numerals and a perforated tan strap. Marked “Made in USSR”.',
 'Зернистый серебристый циферблат с чёрными арабскими цифрами и светло-коричневый ремешок с перфорацией. Маркировка «Made in USSR».',
 'Sudrabota teksturēta ciparnīca, melni arābu cipari un perforēta gaišbrūna siksniņa. Marķējums “Made in USSR”.',
 'Tekstūrinis sidabro spalvos ciferblatas, juodi arabiški skaitmenys ir perforuotas šviesiai rudas dirželis. Žyma „Made in USSR“.',
 'Strukturiertes silberfarbenes Zifferblatt mit schwarzen arabischen Ziffern und perforiertem hellbraunem Band. Aufdruck „Made in USSR“.']],
 ['W-04','Emporio Armani · AR60052',[68,66],[
 'Sinine avatud sihverplaat, terasest käevõru ja läbipaistev tagakaas. Rootoril „Japan · 21 jewels”.',
 'Blue openworked dial, steel bracelet and exhibition back. The automatic rotor reads “Japan · 21 jewels”.',
 'Синий ажурный циферблат, стальной браслет и прозрачная задняя крышка. На роторе автоподзавода видна маркировка «Japan · 21 jewels».',
 'Zila ažūra ciparnīca, tērauda aproce un caurspīdīgs aizmugures vāks. Uz rotora “Japan · 21 jewels”.',
 'Mėlynas ažūrinis ciferblatas, plieninė apyrankė ir skaidrus galinis dangtelis. Ant rotoriaus „Japan · 21 jewels“.',
 'Blaues durchbrochenes Zifferblatt, Stahlband und Sichtboden. Auf dem Automatikrotor steht „Japan · 21 jewels“.']]
]
export async function collections(db){
 return await db.get('settings','collections')||{watches:true,porcelain:false,prices:[125,115,79,149],revision:0}
}
export function sectionLinks(k,c){
 return ['watches','porcelain'].filter(key=>c[key]).map(key=>homePath(k)+key+'/')
}
export function collectionMenu(k,c){
 const [title,gems,w,p]=labels[k],home=homePath(k)
 if(!c.watches&&!c.porcelain)return ''
 return `<details class="collections"><summary>${title}</summary><div><a href="${home}#collection">${gems}</a>${c.watches?`<a href="${home}watches/">${w}</a>`:''}${c.porcelain?`<a href="${home}porcelain/">${p}</a>`:''}</div></details>`
}
export async function collectionPage(k,key,c,db){
 if(!c[key])return null
 const [,gems,w,p,ask,soon,quote,condition]=labels[k],title=key==='watches'?w:p
 const theme=(await db.get('settings','theme'))?.name||'emerald'
 const link=l=>homePath(l)+key+'/'
 const cards=watches.map(([id,name,pics,notes],i)=>{
   const message=encodeURIComponent(ask+' · '+id+' · '+name)
   return `<article class="timepiece" id="${id}">
   <div class="watchMedia">${pics.map((n,j)=>`<a href="/watch-${n}.webp" target="_blank" rel="noopener"><img width="1280" height="1280" ${i||j?'loading="lazy"':''} src="/watch-${n}.webp" alt="${name} · ${id} / ${j+1}"></a>`).join('')}</div>
   <div class="watchCopy"><div class="eyebrow">${id}</div><h2>${name}</h2><p>${notes[Object.keys(labels).indexOf(k)]}</p>
   <strong>${c.prices[i]==null?quote:c.prices[i].toLocaleString(regions[k][0],{style:'currency',currency:'EUR',minimumFractionDigits:0})}</strong>
   <div class="buttons"><a class="action" href="https://wa.me/37253323429?text=${message}"><span class="channel"><svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"><path d="M20.5 12A8.5 8.5 0 0 1 8 19.5L3 21l1.5-4.8A8.5 8.5 0 1 1 20.5 12Z"/><path d="M8 8c1 5 3 7 8 8l.7-2-2.6-1.3-1.2.9-2.5-2.5.9-1.2L10 7.3Z"/></svg>WhatsApp · ${ask}</span></a><a class="underline" href="mailto:evgeni.edelstein@gmail.com?subject=${message}"><span class="channel"><svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"><rect x="2" y="4" width="20" height="16" rx="3"/><path d="m3 6 9 7 9-7"/></svg>E-mail</span></a></div></div></article>`
 }).join('')
 return new Response(`<!doctype html><html lang="${regions[k][0]}" data-theme="${theme}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
 <link rel="alternate" hreflang="x-default" href="https://edelstein-gems.ee${link('en')}"><title>${title} | Edelstein</title><link rel="canonical" href="https://edelstein-gems.ee${link(k)}">
 ${Object.keys(labels).map(l=>`<link rel="alternate" hreflang="${regions[l][0]}" href="https://edelstein-gems.ee${link(l)}">`).join('')}
 ${key==='porcelain'?'<meta name="robots" content="noindex">':''}<link rel="stylesheet" href="/style.css"><link rel="icon" href="/favicon.svg"><script defer src="/traffic.js"></script></head><body>
 <header><div class="wrap seoBar"><a class="logo" href="${homePath(k)}">EDELSTEIN</a>${collectionMenu(k,c)}${languageMenu(k,link)}</div></header>
 <main class="wrap gallery"><a href="${homePath(k)}#collection">← ${gems}</a><h1>${title}</h1><p>${key==='watches'?condition:soon}</p>${key==='watches'?cards:''}</main></body></html>`,{headers:{'Content-Type':'text/html;charset=utf-8'}})
}

export function languageMenu(k,link){
 const names={et:'Eesti',en:'English',ru:'Русский',de:'Deutsch',lv:'Latviešu',lt:'Lietuvių'}
 return `<details class="collections languages"><summary aria-label="Language · ${names[k]}">${k.toUpperCase()}</summary><div>${Object.keys(labels).map(l=>`<a lang="${regions[l][0]}" href="${link(l)}" ${l===k?'aria-current="page"':''}>${names[l]}</a>`).join('')}</div></details>`
}
