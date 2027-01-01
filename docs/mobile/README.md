# „Kurjeris“ · Galutinis mobiliosios sąsajos planas

Pirmiausia tvarkome vairavimo ekraną. Žaidėjas turi matyti kelią, kitą posūkį ir greitį, vienu metu vairuoti ir spausti pedalą. Sukant įrenginį valdymo pusės išlieka tos pačios.

[Esamas vaizdas 844 × 390](before.png) rodo dvi problemas. Mažasis žemėlapis dengia vairavimo mygtukus, o žaidėjo informacija užstoja greitį. Pozicijas atskirai nustato keli CSS failai. Vien 540 px pločio riba neatskiria žemo telefono nuo planšetės.

## Kas lieka vairavimo ekrane

Žemėlapis, kitas manevras, greitis, pavara, vairavimo valdikliai, garso signalas, virtualaus telefono mygtukas ir trumpi įspėjimai. Naują pasiūlymą parodo trumpas pranešimas ir skaičius ant telefono ikonos. Paspaudus pranešimą atsidaro pasiūlymas. Automatiškai telefono neatveriame.

## Virtualus telefonas

Visuose įrenginiuose naudojame tas pačias programėles ir piktogramas. Kompiuteryje paliekame klavišą `P` ir esamas sparčiąsias komandas. Atskiro ☰ meniu atsisakome.

| Programėlė | Pirmos versijos funkcijos |
| --- | --- |
| Kurjeris | Pasiūlymai, aktyvus užsakymas, paėmimas, pristatymas ir atšaukimas |
| Žemėlapis | Miesto planas ir aktyvus maršrutas |
| Piniginė | Esamas balansas |
| Radijas | Įjungimas, išjungimas, garsumas |
| Automobilis | Automobilių tinklelis su modeliu, pavadinimu ir techniniais duomenimis; bakstelėjus automobilis pasirenkamas. Pradinis automobilis žymimas „Pagrindinis“, dabartinis – „Dabartinis“. |
| Profilis | Žaidėjo vardas, prisijungusiųjų skaičius ir atsijungimas |
| Orai | Miesto laikas ir orai |
| Nustatymai | Valdymas, grafika, garsas, visas ekranas, diagnostika ir šaltinių informacija |

Išsaugome esamas prieigos teises. Operacijų istoriją, išsamią statistiką ir naujas radijo stotis paliekame vėlesniam etapui. Žemėlapio autorystės nuoroda lieka matoma.

## Nustatymai → Valdymas → Vairavimo būdas

| Pasirinkimas | Ką mato ir daro žaidėjas |
| --- | --- |
| **Mygtukai** (numatytasis) | Kairėje spaudžia vairavimo rodykles, dešinėje valdo pedalus. |
| **Įrenginio pakreipimas** | Laiko telefoną arba planšetę kaip vairą. Kairį kraštą nuleidus automobilis suka kairėn, dešinį – dešinėn. Kuo didesnis kampas, tuo didesnis posūkis. |

Abiem režimais lieka akceleratorius, stabdis su atbuline eiga, rankinis stabdis, posūkių signalai ir garso signalas. Fizinės klaviatūros A/D arba rodyklės turi pirmenybę, kol spaudžiamos. Pedalai reaguoja tik į mygtukus arba klaviatūrą.

### Pakreipimo įjungimas

1. Paspaudus „Įjungti pakreipimą“ patikriname jutiklio palaikymą. Produkcijoje naudojame HTTPS. Jei naršyklė turi [requestPermission()](https://developer.mozilla.org/en-US/docs/Web/API/DeviceOrientationEvent/requestPermission_static), leidimo prašome tiesiogiai šiuo paspaudimu. Kol nėra tinkamų duomenų, rodyklės lieka veikti.
2. Rodome „Laikyk įrenginį patogiai ir spausk „Nustatyti centrą““. Žaidėjas mato vairo padėties juostą ir gali išbandyti abi kryptis nejudindamas automobilio. Kol atvertas kalibravimas, jutiklis veikia tik peržiūroje.
3. Siūlome tris jautrumo lygius. Pradinės bandymo reikšmės pilnam posūkiui yra 40°, 30° ir 20°. Numatytasis lygis vidutinis. Pirmi 3° į abi puses ignoruojami, kad rankų virpesiai nekeistų krypties. Toliau posūkis didėja tolygiai.
4. Paspaudus „Taikyti“ vairavimo rodykles pakeičia kompaktiškas vairo indikatorius su galimybe vienu paspaudimu grįžti prie mygtukų. Pasirinkimą ir jautrumą saugome šiame įrenginyje. Kitą sesiją pakreipimą aktyvuojame tik gavę duomenis ir patvirtinę centrą.
5. Pasikeitus ekrano orientacijai atleidžiame valdiklius, grąžiname vairą į centrą ir rodome rodykles, kol žaidėjas patvirtins naują centrą. Atskirai įvertiname abi gulsčias padėtis ir natūralią planšetės orientaciją. Vien lango dydžio pakeitimas neturi iš naujo paleisti kalibravimo.
6. Negavus leidimo, dingus duomenims ar nesant jutiklio, iškart panaikiname jutiklio įtaką ir rodome „Pakreipimas nepasiekiamas. Vairuok mygtukais.“ Grįžus iš fono neatkuriame paskutinio posūkio.

## Keturi išdėstymai

Ankstesniuose maketuose dar matomas ☰ mygtukas. Galutinėje versijoje jo vietą paliekame laisvą. Maketai rodo mygtukų režimą.

Maketai sukurti vietinėje žaidimo scenoje. Posūkis ir užsakymo duomenys iliustraciniai. Matmenys nurodyti CSS pikseliais.

| Peržiūra | Navigacija ir greitis | Valdymas ir užsakymai |
| --- | --- | --- |
| [Telefonas stačiai · 390 × 844](phone.jpg) | Žemėlapis kairėje, greitis po juo, posūkis šalia. | Vairavimas ir pedalai apatiniuose kampuose. Užsakymų sąrašas atsiveria iš apačios. |
| [Telefonas gulsčiai · 844 × 390](phone-wide.jpg) | Žemas navigacijos blokas kairėje, greitis po meniu dešinėje. | Apačios vidurys laisvas. Užsakymai atsidaro dešinėje per visą saugų aukštį. |
| [Planšetė stačiai · 768 × 1024](tablet.jpg) | Didesnis žemėlapis, po posūkiu matomas užsakymo etapas ir atstumas. | Didesni mygtukai prie kraštų. Užsakymai atsidaro dešinėje. |
| [Planšetė gulsčiai · 1024 × 768](tablet-wide.jpg) | Užsakymo etapas viršuje dešinėje, greitis po automobiliu, jei pakanka vietos. | Vairavimo grupės lieka pasiekiamos nykščiais. Užsakymo informacija gali likti atverta virš pedalų. |

## Darbų seka

1. **Pašalinti persidengimus.** Sujungti liečiamojo ekrano išdėstymo taisykles į `public/game/controls/touch.css`. Suderinti su `city-status.css`, `panels.css` ir `status.css`. Įtraukas dėl išpjovų ir gestų taikyti vieną kartą. Naudoti esamą `.touch29`, dinaminį aukštį ir orientaciją. Pradinis planšetės kriterijus – bent 700 px pločio ir 600 px aukščio. Jei trūksta vietos, naudoti kompaktišką variantą. Pelės ir klaviatūros vaizdą palikti kaip yra.
2. **Sutvarkyti valdymą.** `touch.js` išlaikyti kelių pirštų valdymą ir mygtukų atleidimą pasukus ekraną. Taikiniai bent 48 × 48 px, tarpai nuo 8 px, vairas ir pedalai 54–88 px. Rodyti aktyvų posūkį ir nuspaustą pedalą. Patikrinti, ar 320 px pločio ekrane reikia atitolinti kamerą, kad automobilis sukdamasis nekliūtų už mygtukų.
3. **Sutrumpinti būsenos skydelį.** `hud.js` ir `dashboard.js` palikti greitį, pavarą ir svarbius įspėjimus. Į virtualaus telefono programėles perkelti aukščiau išvardytas funkcijas. Naudoti esamus veiksmus ir bendrus nustatymus. FPS ir versiją rodyti diagnostikoje. Paspaudus žemėlapį atverti miesto planą. Garso signalą dėti virš posūkių, žemuose ekranuose šalia jų. Maketuose jo dar nėra.
4. **Rodyti navigaciją užvėrus žaidimo telefoną.** `orders.js` naudoti esamą `navigation.guidance(pos)` ir atnaujinti nuorodą nepriklausomai nuo telefono matomumo. Be užsakymo rodyti dabartinę gatvę. Atvykus rodyti paėmimo arba perdavimo veiksmą. Ilgus gatvių pavadinimus trumpinti išsaugant kryptį ir atstumą.
5. **Pridėti pakreipimą.** Atskirame modulyje perskaičiuoti jutiklio duomenis pagal ekrano pasukimą, atimti centrą, pašalinti virpesius ir apriboti rezultatą nuo −1 iki +1. Šią reikšmę perduoti į `physics.js` kintamąjį `turn`, išlaikant esamą vairo reakciją pagal greitį. `touch.js` ir `engine.js` suderinti įvesties atleidimą, įskaitant telefono, žemėlapio ir apžvalgos režimus. Jutiklio klausytis tik naudojant pakreipimą arba kalibruojant.
6. **Patikrinti kitus ekranus.** `phone.css`, `orders.css` ir `join.css` patikrinti prisijungimą su ekrano klaviatūra, užsakymo priėmimą, atšaukimą, nustatymus ir žemėlapį. Atvėrus valdymą dengiantį langą atleisti nuspaustus mygtukus, blokuoti prisilietimus po langu ir palikti pasiekiamą uždarymą. Sukant išsaugoti užsakymą ir atverto lango būseną.

## Kaip patikrinsime

- Automatizuotai patikrinti centrą, abi kryptis, jautrumą, didžiausią kampą, netinkamus duomenis, klaviatūros pirmenybę ir jutiklio nutrūkimą.
- Kiekvienu iš keturių išdėstymų išbandyti abu vairavimo būdus. Gulsčią įrenginį išbandyti abiem kryptimis. Patikrinti leidimo atmetimą, perjungimą važiuojant ir grįžimą į žaidimą užvėrus telefoną. Atvėrus nustatymus įrenginio judesiai neturi sukti automobilio.

- „Chromium“ maketuose patikrinti keturi lentelės dydžiai ir 320 × 568 bei 568 × 320. Žemėlapio, kortelių ir mygtukų ribos nesikerta. Tai statinė patikra.
- Įdiegus pakartoti tikrame „Android“ ir „iOS“ įrenginyje su naršyklės juostomis ir per visą ekraną. Patikrinti ilgą gatvės pavadinimą, įjungtą radiją, ekrano išpjovą, ryšio praradimą ir visą pristatymo eigą.
- Laikyti pedalą, vairuoti, pasukti įrenginį ir grįžti iš fono. Nė vienas mygtukas neturi likti nuspaustas. Po pasukimo automobilis, kitas manevras ir greitis turi likti matomi.
