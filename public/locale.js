import {regions} from './regions.js'
export function extend(lex){
 const labels={
 collection:'Kolekcija|Kolekcija|Kollektion',
 source:'Piemeklēšana|Paieška pagal užsakymą|Steinsuche',
 contact:'Kontakti|Kontaktai|Kontakt',
 fav:'Izlase|Mėgstami|Favoriten',
 all:'Visi akmeņi|Visi akmenys|Alle Steine',
 title:'Krāsaini|Spalvoti|Farbige',
 subtitle:'dārgakmeņi|brangakmeniai|Edelsteine',
 eyebrow:'Edelstein / Privātkolekcija|Edelstein / Privati kolekcija|Edelstein / Privatsammlung',
 browse:'Skatīt kolekciju|Peržiūrėti kolekciją|Kollektion ansehen',
 unknown:'Svars jāprecizē|Svoris tikslinamas|Gewicht auf Anfrage',
 send:'Nosūtīt ziņu|Siųsti užklausą|Anfrage senden',
 types:'Visi veidi|Visos rūšys|Alle Steinarten',
 sapphire:'Safīri|Safyrai|Saphire',spinel:'Spineļi|Špineliai|Spinelle',aqua:'Akvamarīni|Akvamarinai|Aquamarine',
 amethyst:'Ametisti|Ametistai|Amethyste',emerald:'Smaragdi|Smaragdai|Smaragde',other:'Citi|Kiti|Sonstige',
 custom:'Akmens pēc jūsu vēlmēm|Akmuo pagal jūsų pageidavimus|Ihr Wunschstein',
 trip:'Šrilankā piemeklēju akmeņus tieši raktuvēs. Norādiet krāsu, slīpējumu, svaru un budžetu, un nosūtīšu fotoattēlus un cenas.|Šri Lankoje akmenis renkuosi tiesiai kasyklose. Nurodykite spalvą, šlifavimą, svorį ir biudžetą. Atsiųsiu nuotraukas ir kainas.|In Sri Lanka wähle ich Steine direkt an den Minen aus. Nennen Sie mir Farbe, Schliff, Gewicht und Budget. Ich schicke Ihnen Fotos und Preise.',
 plan:'Aprakstiet akmeni|Apibūdinkite akmenį|Wunsch beschreiben',
 noat:'Pašlaik Austrijā akmeņu nav. Jautājiet par pasūtīšanu.|Šiuo metu Austrijoje akmenų nėra. Teiraukitės dėl užsakymo.|Zurzeit sind keine Steine in Österreich lagernd. Fragen Sie nach einer Bestellung.',
 empty:'Nav atbilstošu akmeņu.|Tinkamų akmenų nerasta.|Keine passenden Steine gefunden.',
 reset:'Notīrīt filtrus|Išvalyti filtrus|Filter zurücksetzen',
 search:'Nosaukums vai kods|Pavadinimas arba kodas|Name oder Nummer',
 info:'Vēlos uzzināt vairāk par šo akmeni|Norėčiau daugiau sužinoti apie šį akmenį|Ich interessiere mich für diesen Stein',
 visit:'Apskate pēc vienošanās|Apžiūra susitarus|Besichtigung nach Vereinbarung',
 calls:'Zvani Igaunijā|Skambučiai Estijoje|Anrufe in Estland',
 close:'Aizvērt|Uždaryti|Schließen',message:'Vēlmes, budžets un jautājumi|Pageidavimai, biudžetas ir klausimai|Wünsche, Budget und Fragen',
 who:'Vārds|Vardas|Name',how:'Tālrunis vai e-pasts|Telefonas arba el. paštas|Telefon oder E-Mail',
 success:'Paldies! Ziņa saņemta.|Ačiū! Užklausa gauta.|Vielen Dank! Ihre Anfrage ist eingegangen.',
 fail:'Neizdevās nosūtīt. Rakstiet WhatsApp.|Nepavyko išsiųsti. Rašykite per WhatsApp.|Versand fehlgeschlagen. Bitte schreiben Sie mir per WhatsApp.',
 consent:'Izmantošu jūsu kontaktinformāciju, lai atbildētu uz jautājumu.|Jūsų kontaktus naudosiu atsakymui į užklausą.|Ihre Kontaktdaten verwende ich zur Beantwortung Ihrer Anfrage.',
 orderInfo:'Pēc pasūtījuma. Pirms pirkuma apstiprināšu cenu un pieejamību.|Pagal užsakymą. Prieš pirkimą patvirtinsiu kainą ir prieinamumą.|Auf Bestellung. Preis und Verfügbarkeit bestätige ich vor dem Kauf.'
 }
 for(const [key,values] of Object.entries(labels))lex[key].push(...values.split('|'))
 for(const [key,index] of Object.entries({intro:2,ask:3,EE:4,AT:5,order:6,form:7}))
   lex[key].push(...['lv','lt','de'].map(k=>regions[k][index]))
}
