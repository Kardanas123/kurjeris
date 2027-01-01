# Naujo automobilio paruošimas žaidimui

Kai 3D modelis paruoštas, užpildyk automobilio kortelę. Pradėk nuo vieno sakinio apie tai, ką žaidėjas pajus vairuodamas. Palygink su artimiausiu garažo automobiliu ir įvardyk vieną pranašumą bei vieną kompromisą. Tada šį skirtumą paversk konkrečiu bandymu.

## Automobilio kortelė

| Sritis | Ką nuspręsti |
| --- | --- |
| Paskirtis | Kur automobilis turėtų būti geriausias – ankštame mieste, greituose posūkiuose, ant žvyro ar kitur? Kuris esamas automobilis yra atskaitos taškas? |
| Fiziniai duomenys | Masė (kg), galia (kW), varomi ratai (FWD, RWD arba AWD), ratų bazė ir rato spindulys (m), didžiausio greičio riba (km/h). Fizikos kode greitis nurodomas m/s, o galia – W. |
| Pagreitis ir pavaros | Kaip pajuda iš vietos, kurioje greičio zonoje traukia stipriausiai ir kada praranda sukibimą? Pasirink supaprastintą trauką pagal jėgą ir galią arba pavaras, kurios veikia trauką. Jei pavaros veikia trauką, įrašyk sukimo momentą (Nm), pavarų ir pagrindinės pavaros perdavimo skaičius, perjungimo sūkius ir ribotuvą. |
| Vairas ir sukibimas | Kaip staigiai reaguoja į vairą parkuojantis ir lekiant? Kas posūkyje nutinka nuspaudus gazą, jį atleidus ir patraukus rankinį? Kiek stipriai žaidimas padeda grįžti į trajektoriją? |
| Stabdžiai ir danga | Kokio tipo rankinis ir kurią ašį jis stabdo? Ar AWD transmisija nuspaudus rankinį gali atjungti galinę pavarą? Kaip keičiasi stabdymas ir valdymas ant šlapio asfalto bei žvyro? |
| Garsas ir skydelis | Ką girdime laisva eiga, startuojant, perjungiant pavarą ir atleidus gazą? Ar RPM ir pavara ateina iš fizikos, ar skaičiuojami garsui? Ką rodo skydelis? Jei kiti žaidėjai mato automobilį, patikrink ir kaip jis skamba pravažiuodamas pro šalį. |
| Elgsena žaidime | Kur automobilis pasiekiamas – garaže, per iškvietimą ar eisme? Patikrink ratų riedėjimą ir posūkį, modelio atitikimą susidūrimų riboms bei vaizdą kitiems žaidėjams, jei jis naudojamas kelių žaidėjų režime. |

## Atskaitos taškai garaže

| Automobilis | Dabartinė fizika | Ką palyginti |
| --- | --- | --- |
| **Vėtra GT** | AWD, 1 260 kg, 205 kW. Trauką skaičiuoja bendroji fizika pagal jėgą ir galią. Pavaros ir sūkiai atskirai skaičiuojami garsui. | Startą visu gazu ir išvažiavimą iš greito posūkio. |
| **Šilas R** | FWD, 980 kg, apie 169 kW. Pavaros, sūkiai ir momentas dalyvauja skaičiuojant trauką. Vairo stabilizavimo pagalba stipresnė. | Krypties keitimą ankštoje vietoje ir trajektoriją tame pačiame posūkyje su gazu bei jį atleidus. |

Pavyzdžiui, kuriant galiniais ratais varomą kupė, galima siekti, kad jis iki 50 km/h startuotų lėčiau už „Vėtrą“, o posūkyje nuspaudus gazą lengviau pasuktų galą ir leistų suvaldyti slydimą. Pirmą savybę galima pamatuoti, antrą – pakartoti tame pačiame posūkyje nuo to paties greičio.

## Bendros taisyklės

1. Pradėk nuo bendros automobilio fizikos ir artimiausio garažo automobilio parametrų. Keisk tuos parametrus, kurių reikia kortelėje aprašytam elgesiui. Atskirą skaičiavimą pridėk, kai kortelėje numatytos savybės esamais parametrais pasiekti nepavyksta.
2. Prieš derindamas užrašyk bandymo sąlygas ir laukiamą rezultatą. Greitėjimui mieste paprastai pakanka 0–50 km/h, sportiniam automobiliui pridėk 0–100 km/h arba pagreitėjimą važiuojant. Palyginimui naudok tą pačią atkarpą, dangą, pradinį greitį ir valdymą.
3. Suderink rato spindulį su riedėjimo animacija ir, jei sūkiai skaičiuojami iš ratų greičio, su transmisijos skaičiavimu. Jei fizika turi pavarą ir RPM, naudok juos kaip garso ir skydelio atskaitą.

## Rankinis, atbulinė eiga ir padangų dūmai

Visiems automobiliams užrašyk varomą ašį, rankinio tipą ir, jei žinoma, transmisijos reakciją į rankinį. Kai turim tik FWD, RWD arba AWD, taikomos žemiau esančios numatytosios žaidimo taisyklės. Jei žinoma konkreti AWD sistema, aprašyk, kiek traukos ji palieka stabdant galą ir kaip greitai įsijungia rankinis. Atskirai užrašyk, jei automobilis gali atjungti tik galinę pavarą ar elektroniniu rankiniu stabdo visus keturis ratus.

| Įvestis arba būsena | FWD, pvz. „Šilas“ | RWD | AWD pagal nutylėjimą |
| --- | --- | --- | --- |
| Riedant atleistas gazas ir laikomas rankinis (`Space`) | Stabdoma galinė ašis. Dūmai sklinda nuo galinių ratų, kai jie tempiami keliu. | Tas pats. | Tas pats. |
| Rankinis ir gazas (`W` arba `↑`) | Priekiniai ratai traukia, galiniai stabdomi. Jei priekiniai ratai prasisuka, dūmai gali sklisti ir iš priekio. | Žaidime tuo metu pavara traukos neperduoda. | Žaidime tuo metu pavara traukos neperduoda. |
| Rankinis ir atbulinė eiga (`S` arba `↓`) | Jei automobilis dar važiuoja pirmyn, pirmiausia sustoja. Tada priekiniai ratai gali traukti automobilį atbulomis, kol galiniai stabdomi. Riedėjimo animacija sukasi atgal. | Žaidime rankinis užblokuoja variklio trauką atbulomis. | Žaidime rankinis užblokuoja variklio trauką atbulomis. |
| Abu pedalai be rankinio, automobiliui beveik stovint | Variklis prasukinėja priekinius ratus, dūmai kyla priekyje. | Prasisuka galiniai ratai ir dūmai kyla gale. | Prasisuka abi ašys ir dūmai kyla nuo visų ratų. |

„Vėtra GT“ turi atskirą AWD derinimą. Laikant pilnai įjungtą rankinį, fizika palieka apie pusę apskaičiuotos varomosios jėgos ir toliau stabdo galinę ašį. Abiem važiavimo kryptimis judesys priklauso nuo to, ar likusios traukos pakanka stabdymo pasipriešinimui įveikti. Rankinio slėgis ir galinės ašies slydimas didėja palaipsniui, o atleidus rankinį galas palaipsniui atgauna sukibimą.

Laikant abu pedalus kartu su rankiniu, pirmenybė teikiama stabdymui. Vien rankinis stovint dūmų nesukuria. Modeliuose su atskirais ratais rankinis sustabdo galinių ratų riedėjimo animaciją. Atleidus rankinį ir riedant tiesiai dūmai nebeskleidžiami. Jei galas dar slysta, trumpą laiką dūmai gali toliau sklisti nuo galinių ratų. Dūmų vieta skaičiuojama iš automobilio ratų bazės ir aktyvios ašies.

## Bandomasis važiavimas

- Startuok lygioje vietoje ir įkalnėje. Užrašyk laiką iki pasirinkto greičio.
- Stabdyk nuo 50 km/h ant sauso ir šlapio asfalto, taip pat ant žvyro. Užrašyk sustojimo kelią ir patikrink, ar automobilis sustoja prieš įjungdamas atbulinę eigą.
- Tą patį posūkį įveik laikydamas gazą, jį atleisdamas ir trumpai patraukdamas rankinį. Patikrink, kaip prasideda slydimas ir kaip automobilis atgauna sukibimą.
- Išbandyk rankinį stovint, riedant pirmyn ir atgal, su gazu ir su `S` arba `↓`. Atlik krypties keitimą nuo važiavimo pirmyn iki atbulinės eigos. Stebėk, ar automobilis pirmiau sustoja, kuri ašis skleidžia dūmus ir ar ratai vizualiai rieda atgal.
- Pravažiuok siaurą vietą ir pasistatyk atbulomis. Patikrink, ar kontaktas su kliūtimi atitinka matomą automobilio gabaritą.
- Paklausyk variklio nuo laisvos eigos iki aukštų sūkių. Patikrink perjungimus, skydelį ir, jei taikoma, peržiūrėk automobilį iš kito žaidėjo perspektyvos.

Kortelėje prie kiekvieno automobilio įrašyk galutinius parametrus ir bandymų rezultatus. Jei dar neapsispręsta dėl savybės, įrašyk, kokiu bandymu bus priimtas sprendimas.

## Kur ieškoti kode

- Garažo automobiliai, jų parametrai ir ratų animacija – [garage33.js](../public/game/garage33.js).
- Bendra fizika, dangos sukibimas, vairas, stabdymas ir kliūčių patikra – [physics.js](../public/game/physics.js). Dabartinė kontakto su kliūtimis patikra naudoja bendrus atstumus nuo automobilio centro. Jei naujo automobilio gabaritai smarkiai skiriasi, patikrink tuos atstumus žaidime.
- „Vėtros“ garso pavaros ir RPM – [vetra.js](../public/game/vetra.js). „Šilo“ parametrai, transmisija ir garsas – [silas.js](../public/game/silas.js).
- Padangų dūmų padėtis ir animacija – [response297.js](../public/game/response297.js). Riedėjimo kryptis ir ratų animacija – [engine.js](../public/game/engine.js).
- Skydelis ir variklio garso parinkimas – [city331.js](../public/game/city331.js), [driveAudio.js](../public/game/driveAudio.js).
