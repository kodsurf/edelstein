const aboutText={
 ru:['О нас','От личной коллекции до камня на заказ',
 'Edelstein вырос из нашей личной коллекции. Часть камней мы предлагаем к продаже в Эстонии, других странах Балтии и Австрии.',
 'Если вы ищете конкретный оттенок сапфира или пару шпинелей для серёг, расскажите нам о задумке. Мы регулярно ездим на Шри-Ланку и работаем с проверенными поставщиками в районах добычи. Подберём варианты под ваши требования и бюджет, покажем фотографии и цены. Когда вы выберете камень, согласуем, как его привезти и передать вам.',
 'Мы развиваем коллекцию и рассматриваем отправку по почте. Пока договариваемся о передаче каждого камня лично.'],
 et:['Meist','Isiklikust kollektsioonist sinu soovide järgi valitud kivini',
 'Edelstein sai alguse meie isiklikust vääriskivikogust. Osa kive pakume müügiks Eestis, mujal Baltikumis ja Austrias.',
 'Kas otsid kindlat tooni safiiri või kõrvarõngaste jaoks kahte sobivat spinelli? Käime regulaarselt Sri Lankal ja teeme kaevanduspiirkondades koostööd usaldusväärsete tarnijatega. Valime sinu soovide ja eelarve järgi sobivad kivid ning saadame fotod ja hinnad. Kui oled valiku teinud, lepime kokku kivi kohaletoomise ja üleandmise.',
 'Arendame oma tegevust ja kaalume tulevikus postiga saatmist. Praegu lepime iga üleandmise eraldi kokku.'],
 en:['About us','From our private collection to a stone selected for you',
 'Edelstein began with our own gemstone collection. We offer selected pieces for sale in Estonia, elsewhere in the Baltics and in Austria.',
 'Looking for a particular shade of sapphire or a matching pair of spinels for earrings? We regularly travel to Sri Lanka and work with trusted suppliers in the mining regions. We select stones to match your brief and budget, then send photos and prices. Once you choose a stone, we agree on how to bring it back and hand it over to you.',
 'As we grow, we are considering postal delivery. For now, we arrange each handover individually.'],
 lv:['Par mums','No privātās kolekcijas līdz jums piemeklētam akmenim',
 'Edelstein aizsākās ar mūsu privāto dārgakmeņu kolekciju. Daļu no tās piedāvājam iegādāties Igaunijā, pārējās Baltijas valstīs un Austrijā.',
 'Vai meklējat noteikta toņa safīru vai saskanīgu spineļu pāri auskariem? Mēs regulāri dodamies uz Šrilanku un sadarbojamies ar uzticamiem piegādātājiem ieguves vietās. Atlasām akmeņus atbilstoši jūsu vēlmēm un budžetam, nosūtām fotogrāfijas un cenas. Pēc izvēles vienojamies, kā akmeni atvest un nodot jums.',
 'Attīstot savu darbību, apsveram iespēju nākotnē sūtīt akmeņus pa pastu. Pašlaik par nodošanu vienojamies individuāli.'],
 lt:['Apie mus','Iš asmeninės kolekcijos arba pagal jūsų pageidavimus',
 'Edelstein pradėjome nuo savo brangakmenių kolekcijos. Dalį jos akmenų siūlome įsigyti Estijoje, kitose Baltijos šalyse ir Austrijoje.',
 'Ieškote konkretaus atspalvio safyro ar derančios špinelių poros auskarams? Reguliariai vykstame į Šri Lanką ir bendradarbiaujame su patikimais tiekėjais gavybos vietovėse. Pagal jūsų pageidavimus ir biudžetą atrenkame akmenis, atsiunčiame nuotraukas ir kainas. Išsirinkus akmenį, sutariame, kaip jį atvešime ir perduosime.',
 'Plečiame veiklą ir svarstome galimybę ateityje siųsti paštu. Kol kas dėl perdavimo tariamės individualiai.'],
 de:['Über uns','Aus unserer Privatsammlung oder für Sie ausgewählt',
 'Edelstein entstand aus unserer privaten Edelsteinsammlung. Ausgewählte Stücke bieten wir in Österreich, Estland und den übrigen baltischen Staaten zum Kauf an.',
 'Sie suchen einen Saphir in einem bestimmten Farbton oder zwei passende Spinelle für Ohrringe? Wir reisen regelmäßig nach Sri Lanka und arbeiten direkt in den Abbaugebieten mit bewährten Lieferanten zusammen. Wir wählen Steine nach Ihren Wünschen und Ihrem Budget aus und schicken Ihnen Fotos und Preise. Sobald Sie sich entschieden haben, vereinbaren wir den Transport und die Übergabe.',
 'Wir bauen unser Angebot aus und prüfen den Versand per Post. Derzeit vereinbaren wir jede Übergabe individuell.']
}
export function aboutSection(k){
 const [label,title,first,second,last]=aboutText[k]
 return `<section class="wrap story" id="about"><div><div class="eyebrow">${label}</div><h2>${title}</h2></div><div><p>${first}</p><p>${second}</p><p>${last}</p></div></section>`
}
