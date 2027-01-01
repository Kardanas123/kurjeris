# „Kurjeris“ failų auditas

Pradinė būklė užfiksuota ties Git pakeitimu `e349fb8`. Tuo metu projekte buvo 342 versijuojami failai. Failų paskirtis tikrinta pagal kliento įkėlimo eilę, serverio maršrutus, importus, testus, generatorius, dokumentaciją ir Git istoriją. Su dinamiškai sudaromais keliais susiję failai vertinti pagal juos įkeliantį kodą.

Šiame audite išsaugoti iki pertvarkymo galioję keliai. Dabartinę struktūrą aprašo [AGENTS.md](../AGENTS.md) ir [architektūros dokumentacija](architecture.md).

## Pradinė patikra

- Su „Node.js“ 22.22.0 komanda `npm test` baigėsi sėkmingai. Praėjo visi 120 testų iš 27 testų failų. HTTP ir „WebSocket“ testams leista atidaryti vietinį prievadą.
- Visi vietiniai `game/` ir `data/` keliai, tiesiogiai nurodyti HTML elementuose, turi atitinkamus versijuojamus failus. 76 iš 79 kliento JS failų nurodyti puslapyje, o `Kniaudiskiu75.data.js` įkeliamas prireikus.
- Tarp versijuojamų failų nerasta baitų tikslumu identiškų kopijų.
- `argon2`, `pg` ir `ws` naudojami serveryje. `@electric-sql/pglite` naudojamas integraciniuose testuose.
- Naršyklėje žaidimas ir produkcinis diegimas šiame etape netikrinti.

## Failų grupės

| Vieta | Failai | Paskirtis |
| --- | ---: | --- |
| Šakninis katalogas | 31 | Serverio paleidimas, paskyros, pasaulis, eismas, tarnybos, susidūrimai, generatoriai ir trys testų failai |
| `public/` | 229 | Puslapis, radijas, du duomenų failai ir 225 žaidimo failai |
| `assets/` | 27 | Automobilių Blender failai, garso šaltiniai, eksporto scenarijai ir dokumentacija |
| `test/` | 24 | Vienetų ir integraciniai testai |
| `orders/` | 8 | Užsakymų konfigūracija, algoritmai, saugyklos ir sugeneruotos vietos |
| `docs/` | 7 | Automobilių dokumentacijos nuoroda ir mobiliojo išdėstymo medžiaga |
| `src/` | 5 | Ankstesnio miesto generatoriaus šaltiniai ir dokumentacija |
| `tools/` | 5 | Blender įrankiai bei Katedros ortofoto analizė |
| `scripts/` | 3 | Automobilių tikrinimas, miesto duomenų parsiuntimas ir ankstesnio miesto rinkinio generavimas |
| `sql/` | 3 | Paskyrų, balanso ir užsakymų migracijos |

## Valymo kandidatai

| Failas ar grupė | Sprendimas ir pagrindas |
| --- | --- |
| `public/game/people.js` | Šalinti. Senasis pėsčiųjų rinkinys iš įkėlimo eilės pašalintas pakeitime `d13f5fc`. Likusiame kode nerasta nuorodų į failą ar `peoplePalette`. Dabar naudojami GLB pėstieji. |
| `public/game/kit297.js` | Šalinti. Failo nėra įkėlimo eilėje, o `kit297` apibrėžtis minima tik pačiame faile. |
| `scripts/buildCity.js`, `src/city/`, `test/city53.test.cjs` | Vertinti kartu. Generatorius kuria `city53.js`, kuris buvo pašalintas pakeitime `30ca43c`. Testas vis dar tikrina dalį šių šaltinių ir OSM duomenų analizę. OSM atsisiuntimo scenarijų bei dabartinį `public/data/panevezys_city.json` saugoti. JSON naudojamas `BuildingsBuilder.js`. |
| `tools/city/apartments.py`, `tools/city/autoservisas.py` | Patikrinti, ar dar reikalingi šie eksporto būdai. Scenarijai kuria failus, pašalintus pakeitime `30ca43c`. Autoserviso scenarijus taip pat bando skaityti pašalintą `autoservisas.js`. Originalų `autoservisas.blend` išsaugoti. Aktyvi autoserviso dangų logika yra `roadLots.js` ir `streets.js`. |
| `public/data/katedros-ortofoto.json`, `tools/ortho/` | Eksperimentas. Žaidime nerasta šių duomenų įkėlimo. Serveris vis dar pateikia JSON adresu `/data/katedros-ortofoto.json`, o integracinis testas tikrina jo atsakymą. Prieš šalinant reikia nuspręsti dėl eksperimento ir jo HTTP adreso. |

Pirmieji du kandidatai kartu užima 174 544 baitus. Kitų grupių šalinimo pagrindas priklauso nuo to, ar dar reikalingi jų kūrimo ir testavimo būdai.

### Valymo rezultatas

- Pašalinti `people.js`, `kit297.js`, `buildCity.js`, buvusio generatoriaus `src/city/` failai ir `tools/city/apartments.py`. Iš seno miesto testo išimti du pašalintam atvaizdavimui skirti testai. OSM geometrijos analizės testas liko.
- Aktyvų `public/data/panevezys_city.json` atnaujina `node scripts/fetchPanevezysData.js`. Duomenys © „OpenStreetMap“ dalyviai, [ODbL 1.0](https://www.openstreetmap.org/copyright). Koordinatės matuojamos metrais į rytus ir pietus nuo 55,731° š. pl. ir 24,355° r. ilg.
- Autoserviso Blender šaltinis ir eksporto scenarijus išsaugoti. Scenarijus dangas skaito iš dabartinio `roadLots.js`. Katedros bandymo duomenys, įrankis ir HTTP adresas išsaugoti.
- Po valymo praėjo visi 118 likusių testų. Patikrintos 86 vietinės HTML nuorodos, Python scenarijaus sintaksė ir septyni dangų įrašai, kuriuos skaito Blender scenarijus. Visas Blender eksportas ir žaidimo vaizdas naršyklėje liko nepatikrinti.

## Priklausomybės, svarbios perkeliant failus

- **Paleidimas.** `npm start` ir `panevezys.service` naudoja šakninį `server.cjs`. Klientas įkelia scenarijus `public/index.html` nurodyta seka. Serveris turi konkrečių statinių kelių leidimo ir naršyklės podėlio versijavimo taisykles. Keičiant kelią reikia patikrinti abi puses.
- **Eismas ir užsakymai.** `build-roads.cjs` skaito kliento žemėlapio bei gatvių kodą ir generuoja `roads29.json` bei `bays334.js`. Eismo ir persekiojimo kodas naudoja patį generatoriaus modulį. `build-orders.cjs` iš `roads29.json` generuoja `orders/venues.json`. Užsakymų sistemai vykdymo metu reikia abiejų JSON failų.
- **Miestas.** `pnvz.js`, `pnvzCity.js` ir `BuildingsBuilder.js` įkelia pastatų bei žemėlapio dalis pagal sudaromus URL. `Kniaudiskiu75.data.js` naudojamas kaip atsarginis GLB įkėlimo būdas.
- **Modeliai ir garsai.** `vehicleData.js` nurodo garažo GLB failus ir yra naudojamas tiek kliente, tiek serveryje. Pėsčiųjų rinkinys ir atskiri GLB failai turi įkėlimo kelią. `silas.js` sudaro WAV failų vardus, o `dashboard.js` atidaro radiją per atskirą serverio maršrutą.
- **Diegimas.** Vietinis, kol kas neversijuojamas `deploy/kurjeris.sh` ima GitHub `main`, tikrina `server.cjs` ir `public/index.html` buvimą ir turi atskirą migracijų tvarką. Dabartinis scenarijus taip pat kuria kodo archyvą už projekto ribų. Tai esamo diegimo elgesys, kurį reikia turėti omenyje atskirai nuo sprendimo projekte nekaupti kopijų.

## Orientacija AI agentams

15 didelių kliento JS failų, įskaitant `textures/photos.js`, užima apie 24,2 MB. Juose daugiausia yra užkoduoti modeliai, garsai, tekstūros, žemėlapio duomenys ir „Three.js“ biblioteka. Būsimame `AGENTS.md` verta nukreipti agentą į atitinkamos sistemos kodą ir testus, o prie didelių failų nurodyti jų šaltinius bei naudojimo vietas.

Vietinius `node_modules/`, `.ortofoto/` ir `.env.vps` Git ignoruoja. Audite tikrintas jų vaidmuo pagal kelius ir dokumentaciją. Slaptų nustatymų turinys audito ataskaitoje nesaugomas.
