export const regions={
 et:['et-EE','Safiirid, spinellid ja teised vääriskivid Eestis','Tutvu kivide fotode, kaalu ja sertifikaatidega. Eestis asuvaid kive saab vaadata kokkuleppel.','Hind päringul','Laos Eestis','Laos Austrias','Ettetellimisel','Küsi kivi kohta'],
 en:['en','Sapphires, spinels and loose gemstones','Compare photos, weights and reports. Ask about viewing a stone in Estonia or sourcing a specific gem in Sri Lanka.','Price on request','In stock in Estonia','In stock in Austria','Pre-order','Enquire about this stone'],
 ru:['ru','Сапфиры, шпинели и другие драгоценные камни в Эстонии','Сравните фотографии, вес и заключения по камням. Договоритесь о просмотре в Эстонии или запросите подбор на Шри-Ланке.','Цена по запросу','В наличии в Эстонии','В наличии в Австрии','Под заказ','Узнать о камне'],
 lv:['lv-LV','Safīri, spineļi un citi dārgakmeņi','Salīdziniet akmeņu fotoattēlus, svaru un sertifikātus. Norādiet akmens kodu, lai precizētu cenu un piegādes iespējas uz Latviju.','Cena pēc pieprasījuma','Pieejams Igaunijā','Pieejams Austrijā','Pēc pasūtījuma','Jautāt par akmeni'],
 lt:['lt-LT','Safyrai, špineliai ir kiti brangakmeniai','Palyginkite akmenų nuotraukas, svorį ir sertifikatus. Nurodykite akmens kodą ir teiraukitės kainos bei pristatymo į Lietuvą galimybių.','Kaina pagal užklausą','Yra Estijoje','Yra Austrijoje','Pagal užsakymą','Teirautis apie akmenį'],
 de:['de-AT','Saphire, Spinelle und lose Edelsteine für Österreich','Vergleichen Sie Fotos, Karatgewicht und Befunde. Fragen Sie mit der Steinnummer nach Preis und Versandmöglichkeiten nach Österreich.','Preis auf Anfrage','In Estland verfügbar','In Österreich verfügbar','Auf Bestellung','Stein anfragen']
}
export const homePath=k=>k==='et'?'/':k==='de'?'/de-at/':'/'+k+'/'
export const stonePath=(k,x)=>homePath(k)+'gem/'+x.sku
const translations={
 'Blue sapphire':'Zils safīrs|Mėlynas safyras|Blauer Saphir',
 'Vivid pink spinel':'Koši rozā spinelis|Ryškiai rožinis špinelis|Leuchtend rosa Spinell',
 'Green sapphire':'Zaļš safīrs|Žalias safyras|Grüner Saphir',
 'Pinkish-purple spinel':'Sārti violets spinelis|Rausvai violetinis špinelis|Rosavioletter Spinell',
 'Pinkish-purple sapphire':'Sārti violets safīrs|Rausvai violetinis safyras|Rosavioletter Saphir',
 Aquamarine:'Akvamarīns|Akvamarinas|Aquamarin',
 'Blue sapphire pair':'Zilu safīru pāris|Mėlynų safyrų pora|Blaues Saphirpaar',
 Emerald:'Smaragds|Smaragdas|Smaragd',
 'Blue spinel':'Zils spinelis|Mėlynas špinelis|Blauer Spinell',
 Amethyst:'Ametists|Ametistas|Amethyst',
 'Dark blue sapphire':'Tumši zils safīrs|Tamsiai mėlynas safyras|Dunkelblauer Saphir',
 'Violet spinel':'Violets spinelis|Violetinis špinelis|Violetter Spinell',
 'Reddish-purple spinel':'Sarkanīgi violets spinelis|Rausvai purpurinis špinelis|Rotvioletter Spinell',
 'Sapphire parcel':'Safīru komplekts|Safyrų rinkinys|Saphir-Konvolut',
 'Aquamarine parcel':'Akvamarīnu komplekts|Akvamarinų rinkinys|Aquamarin-Konvolut',
 'Blue stone':'Zils akmens|Mėlynas akmuo|Blauer Stein',
 'Golden-toned stone':'Zeltainas krāsas akmens|Aukso atspalvio akmuo|Goldfarbener Stein'
}
export function stoneName(k,x){
 const i=Object.keys(regions).indexOf(k)
 return x.names[i]||translations[x.names[1]]?.split('|')[i-3]||x.names[1]
}
const noteTranslations=new Map([
["Oval, 6.59 × 4.89 × 3.85 mm. The report notes no indications of heating.",["Ovāls, 6,59 × 4,89 × 3,85 mm. Atzinumā nav konstatētas karsēšanas pazīmes.","Ovalas, 6,59 × 4,89 × 3,85 mm. Išvadoje nenurodyta kaitinimo požymių.","Oval, 6,59 × 4,89 × 3,85 mm. Laut Befund keine Hinweise auf Erhitzung."]],
["Mixed brilliant cushion with raspberry flashes. 6.74 × 6.09 × 4.61 mm.",["Spilvenveida slīpējums ar aveņkrāsas atspīdumiem. 6,74 × 6,09 × 4,61 mm.","Pagalvėlės formos, aviečių spalvos blyksniai. 6,74 × 6,09 × 4,61 mm.","Kissenschliff mit himbeerfarbenen Reflexen. 6,74 × 6,09 × 4,61 mm."]],
["Softly rounded edges and olive-green facets.",["Noapaļotas malas un olīvzaļas šķautnes.","Užapvalinti kraštai ir alyvuogių žalumo briaunos.","Sanft gerundete Kanten und olivgrüne Facetten."]],
["Oval, 8.7 × 6.9 × 3.9 mm. No indications of heating in the report.",["Ovāls, 8,7 × 6,9 × 3,9 mm. Atzinumā nav konstatētas karsēšanas pazīmes.","Ovalas, 8,7 × 6,9 × 3,9 mm. Išvadoje nenurodyta kaitinimo požymių.","Oval, 8,7 × 6,9 × 3,9 mm. Laut Befund keine Hinweise auf Erhitzung."]],
["Seller-stated weight. Weight, treatment and report match need confirmation.",["Pārdevēja norādītais svars. Jāpārbauda svars, apstrāde un atbilstība atzinumam.","Pardavėjo nurodytas svoris. Reikia patikrinti svorį, apdorojimą ir atitiktį išvadai.","Gewicht laut Verkäufer. Gewicht, Behandlung und Zuordnung des Befunds sind zu prüfen."]],
["Pale natural aquamarine with a rectangular cut.",["Gaišs dabisks akvamarīns, taisnstūra slīpējums.","Šviesus natūralus stačiakampio formos akvamarinas.","Heller natürlicher Aquamarin im Rechteckschliff."]],
["Round brilliant cuts, 0.55 and 0.60 ct. Weight is for the pair.",["Apaļš briljanta slīpējums, 0,55 un 0,60 ct. Norādīts pāra kopējais svars.","Apvalus briliantinis šlifavimas, 0,55 ir 0,60 ct. Nurodytas bendras poros svoris.","Runder Brillantschliff, 0,55 und 0,60 ct. Gewichtsangabe für das Paar."]],
["Deep green. Glass-filled fractures.",["Tumši zaļš. Plaisas aizpildītas ar stiklu.","Sodriai žalias. Įtrūkimai užpildyti stiklu.","Tiefgrün. Risse mit Glas gefüllt."]],
["Natural blue spinel with darker facets.",["Dabisks zils spinelis ar tumšākām šķautnēm.","Natūralus mėlynas špinelis su tamsesnėmis briaunomis.","Natürlicher blauer Spinell mit dunkleren Facetten."]],
["Pear shape with concave facets. Weight as reported.",["Bumbierveida ar ieliektām šķautnēm. Svars pēc sniegtās informācijas.","Kriaušės formos, įgaubtos briaunos. Svoris pagal pateiktus duomenis.","Tropfenform mit konkaven Facetten. Gewicht laut Angabe."]],
["Heat-treated natural sapphire.",["Termiski apstrādāts dabisks safīrs.","Termiškai apdorotas natūralus safyras.","Erhitzter natürlicher Saphir."]],
["Oval stone with an even violet colour.",["Ovāls akmens ar vienmērīgu violetu krāsu.","Tolygios violetinės spalvos ovalus akmuo.","Ovaler Stein mit gleichmäßiger violetter Farbe."]],
["Natural spinel in a deep plum shade.",["Dabisks spinelis piesātinātā plūmju krāsā.","Natūralus sodrios slyvų spalvos špinelis.","Natürlicher Spinell in tiefem Pflaumenviolett."]],
["Deep purple with flashes of red.",["Tumši violets ar sarkaniem atspīdumiem.","Sodriai violetinis su raudonais blyksniais.","Tiefviolett mit roten Reflexen."]],
["Round natural blue spinel.",["Apaļš dabisks zils spinelis.","Apvalus natūralus mėlynas špinelis.","Runder natürlicher blauer Spinell."]],
["Natural amethyst with a vivid purple hue.",["Dabisks ametists spilgti violetā tonī.","Ryškiai violetinis natūralus ametistas.","Natürlicher Amethyst in kräftigem Violett."]],
["Around 0.3 ct each. Described as unheated by the seller. Selection to be confirmed.",["Apmēram 0,3 ct katrs. Pēc pārdevēja teiktā nav karsēti. Izvēle jāapstiprina.","Apie 0,3 ct kiekvienas. Pardavėjo teigimu, nekaitinti. Atranką reikia patvirtinti.","Je ca. 0,3 ct. Laut Verkäufer unerhitzt. Auswahl noch zu bestätigen."]],
["Greenish-blue oval aquamarines. Total weight as reported.",["Zaļgani zili ovāli akvamarīni. Kopējais svars pēc sniegtās informācijas.","Žalsvai mėlyni ovalūs akvamarinai. Bendras svoris pagal pateiktus duomenis.","Grünlich blaue, ovale Aquamarine. Gesamtgewicht laut Angabe."]],
["Identity and weight pending.",["Akmens veids un svars jāprecizē.","Akmens rūšis ir svoris tikslinami.","Steinart und Gewicht noch zu bestimmen."]],
["Rectangular cut. Identity and weight pending.",["Taisnstūra slīpējums. Akmens veids un svars jāprecizē.","Stačiakampio formos. Akmens rūšis ir svoris tikslinami.","Rechteckschliff. Steinart und Gewicht noch zu bestimmen."]]
])
export function stoneNotes(k,x){
 const i=Object.keys(regions).indexOf(k)
 return x.notes[i]??noteTranslations.get(x.notes[1])?.[i-3]??x.notes[1]
}
