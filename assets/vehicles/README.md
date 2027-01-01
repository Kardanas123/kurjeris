# Automobilio paruošimas žaidimui

Čia laikomi redaguojami modeliai, jų generavimo scenarijai ir šaltinių aprašai. Nuo modelio paruošimo iki bandymo žaidime pradėk šiame faile.

| Automobilis | Modelio ir garso dokumentacija |
| --- | --- |
| Vėtra GT | [Modelis, eksportas ir garsas](vetra/README.md) |
| Šilas R | [Modelis ir eksportas](silas/README.md) · [Garso šaltiniai ir eksportas](silas/audio/README.md) |
| X2 | [Modelis ir eksportas](x2/README.md) · [V8 ir turbinų garsai](x2/audio/README.md) |

Žaidimas įkelia eksportuotus GLB failus iš `public/game/models/`, o WAV įkelia iš `public/game/sounds/`. Žaidimo automobilių parametrai skaitomi iš [vehicle-data.js](../../public/game/vehicles/vehicle-data.js), o važiavimą skaičiuoja [physics.js](../../public/game/vehicles/physics.js).

Variklio įrašų paruošimas, sūkių susiejimas ir garso bandymai aprašyti atskirai. [Automobilių garso taisyklės](audio.md)

## Ką pateikti AI

Pateik žaidimui eksportuotą GLB, pavadinimą, klasę, masę kilogramais, galią kilovatais ir varomą ašį. Jei žinai greičio ribą, ratų bazę, svorio pasiskirstymą, pavarų santykius ar rankinio tipą, pridėk ir juos. AI parengia JSON, patikrina modelį, įrašo automobilį į sąrašą ir palygina bandymus. Vairuojant parametrus skaičiuoja bendras žaidimo kodas.

Jei automobiliui reikia savito garso, pateik turimus įrašus, variklio tipą, laisvos eigos ir ribotuvo sūkius, jei juos žinai. [Ko reikia garsui](audio.md#ką-pateikti)

| Laukas | Reikšmė |
| --- | --- |
| `id`, `name`, `description` | Unikalus ID, rodomas pavadinimas ir trumpas aprašas. Praleidus paskutinius du naudojami ID ir klasė. |
| `modelRef` | GLB failo vardas kataloge `public/game/models/`. Pirmi keturi seni modeliai turi vidines `builtin:` nuorodas. |
| `class` | `compact`, `sedan`, `sports`, `muscle`, `drift`, `SUV`, `van` arba `truck`. |
| `massKg`, `powerKW`, `drivetrain` | Teigiama masė, galia nuo nulio, `FWD`, `RWD` arba `AWD`. |
| `lengthM`, `widthM`, `wheelbaseM`, `trackWidthM`, `wheelRadiusM` | Kėbulo ilgis ir plotis be veidrodėlių naudojami inercijai bei kliūčių patikrai. Ratų geometriją galima nuskaityti iš GLB. |
| `frontWeightFraction`, `comHeightM`, `driveBiasFront` | Statinės apkrovos priekyje dalis (0–1), masės centro aukštis metrais, AWD priekiui tenkanti traukos dalis (numatyta 0,5). |
| `topSpeedKmh`, `launchForce`, `CdA`, `Crr` | Minkšta greičio riba, starto jėga N, aerodinaminis plotas m², riedėjimo koeficientas. |
| `maxDriveForce` | Pasirenkama didžiausia traukos jėga niutonais automobiliams su pavarų santykiais. Taikoma prieš perjungimo metu sumažinant trauką. |
| `gearRatios`, `finalDrive`, `reverseRatio`, `torqueNm` | Mažėjantys pavarų santykiai, pagrindinė ir atbulinė pavara, momentas Nm. Jei pateiktos pavaros ir nežinomas momentas, pradinis įvertis gaunamas pagal galią ties 85 % ribinių sūkių. |
| `idleRPM`, `redlineRPM`, `shiftUp`, `shiftDown`, `shiftDelay` | Sūkiai per minutę ir perjungimo trukmė sekundėmis. |
| `peakMu`, `slidingMu`, `rearPeakMu`, `rearSlidingMu`, `peakSlipDeg`, `falloffDeg` | Priekinių ir galinių padangų sukibimas bei slydimo kreivės kampai laipsniais. |
| `brakeDecelG`, `brakeBiasFront`, `handBrake`, `handBrakeDrive`, `handBrakeRamp` | Stabdymo tikslas g vienetais, priekinio stabdymo dalis, rankinio lėtėjimo parametras m/s², likusi traukos dalis, įjungimo laiko konstanta sekundėmis. |

## Kaip pridėti automobilį

Pavyzdys naudoja esamą „Vėtros“ failą bandymui. Išsaugok kaip `/tmp/auto.json`.

```json
{
  "version": 1,
  "id": "bandymas",
  "name": "Bandomasis kupė",
  "modelRef": "Vetra.glb",
  "class": "sports",
  "massKg": 1450,
  "powerKW": 250,
  "drivetrain": "RWD",
  "topSpeedKmh": 245,
  "overrides": {"steeringLockDeg": 35}
}
```

1. Naudok projekto GLB eksporto formatą su viena medžiaga, įterptomis tekstūromis, `Body` ir `Wheel_FL/FR/RL/RR`. Vienetas – metras, priekis +X, aukštis +Y. Žymekliai yra ratų stebulių centruose. [Eksportas](vetra/export_game.py)
2. Iš projekto šaknies vykdyk `node scripts/vehicle.cjs /tmp/auto.json > /tmp/auto-result.json`. Rezultate yra papildytas aprašas `definition`, patikrinta konfigūracija `config` ir matavimai `result`. Leistinas ratų geometrijos skirtumas yra 2 cm. Jei patikra sustoja dėl neatitikimo, sutikrink modelio mastelį ir duomenis.
3. Peržiūrėk `config.provenance`. `input` reiškia pateiktą reikšmę, `preset` – prielaidą pagal šabloną, `derived` – skaičiavimo rezultatą, `override` – ranka pasirinkto derinimo prioritetą. Pakartotiniam skaičiavimui naudok `definition` su išsaugotais `overrides`. Ištrynus konkrečią išimtį vėl įsigalioja pateikta arba numatytoji reikšmė.
4. Įrašyk rezultato `definition` į **`vehicleDefinitions` sąrašo galą**. Indeksas yra tinklo ID. Serveris ir naršyklė skaito tą patį sąrašą. Paleisk serverį iš naujo ir atnaujink naršyklę. Telefono garažas automatiškai prideda naują GLB. Jei paruoštas individualus garsas, susiek jį su automobilio ID garso kode. [Automobilių sąrašas](../../public/game/vehicles/vehicle-data.js), [Garso taisyklės](audio.md#susiejimas-su-žaidimu)
5. Vykdyk `node scripts/vehicle.cjs` ir `npm test`. Žaidime atverk `/?physics=1`. Geltonas taškas žymi masės centrą, žalios linijos – ašių jėgas. Stebėk dangą, apkrovas ir kiek procentų prieinamo sukibimo išnaudota.

## Kaip veikia fizika

- Visi žaidėjo automobiliai naudoja tą patį 120 Hz žingsnį. Koordinatės pritaikytos projekto krypčiai, teigiamas posūkis į dešinę. Vidiniai matavimo vienetai yra m, s, kg, W, N, Nm ir radianai. Versija 1 apima schemą, šablonus ir skaičiavimo taisykles. Keičiant numatytąsias reikšmes reikia išsaugoti ankstesnės versijos profilį. [Fizika](../../public/game/vehicles/physics.js)
- Kai pavarų sąrašo nėra, trauką riboja starto jėga ir galia, padalyta iš greičio. „Vėtros“ penkios garso pavaros veikia atskirai. Kai pateiktos pavaros, kaip „Šilui“, jėgą lemia momentas, perdavimas, naudingumo koeficientas ir rato spindulys. Greičio ribotuvas palaipsniui mažina trauką. Įsibėgėjimo laikas yra bandymo rezultatas.
- Statinė priekinė apkrova lygi masei, padaugintai iš 9,81 ir priekinės svorio dalies. Greitėjant į galą persiskirsto apkrova `masė × filtruotas pagreitis × masės centro aukštis / ratų bazė`. Kiekvienoje ašyje išilginės ir šoninės jėgų vektoriaus ilgį riboja apkrova, padangos ir danga. Žaidimo sukibimo daugiklis 1,65 padeda išlaikyti trumpą stabdymo kelią mieste.
- Danga vertinama atskirai po ašimis. Miesto žemėlapis skiria kelią ir gruntą, orai keičia kelio šlapumą. Gruntui taikomas žolės profilis su mažesniu sukibimu ir didesniu riedėjimo pasipriešinimu. Galimą pasiekti greitį lemia automobilio trauka, pasipriešinimas ir jo greičio ribotuvas. Žvyro ir ledo profilius galima perduoti bandymuose. Modelis plokštuminis su nuolydžio įtaka. Ratų prasisukimas yra įvertis. Diferencialas, pakaba ir ratų kampinė inercija atskirai nesimuliuojami.
- Žaidėjo kėbulo ilgis ir plotis iš konfigūracijos naudojami tikrinant kliūtis, susidūrimus su eismu ir teleportavimo vietą. Serveris tuos pačius matmenis ir automobilių mases naudoja žaidėjų susidūrimams.
- `assists: false` išjungia papildomą sukimosi korekciją ir stabdymo jėgos perskirstymą. Prieš ir po derinimo patikrink tą patį manevrą. Vairo kampą greitkelyje nustato ir `steerSpeedHigh`. Kasdienio važiavimo atskaitai naudok „Šilą“ ir „Vėtrą“.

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
- Stabdyk nuo 50 km/h ant sauso ir šlapio asfalto bei ant žolės. Žvyro ir ledo profilius tikrink simuliacijoje. Užrašyk sustojimo kelią ir patikrink, ar automobilis sustoja prieš įjungdamas atbulinę eigą.
- Tą patį posūkį įveik laikydamas gazą, jį atleisdamas ir trumpai patraukdamas rankinį. Patikrink, kaip prasideda slydimas ir kaip automobilis atgauna sukibimą.
- Išbandyk rankinį stovint, riedant pirmyn ir atgal, su gazu ir su `S` arba `↓`. Atlik krypties keitimą nuo važiavimo pirmyn iki atbulinės eigos. Stebėk, ar automobilis pirmiau sustoja, kuri ašis skleidžia dūmus ir ar ratai vizualiai rieda atgal.
- Pravažiuok siaurą vietą ir pasistatyk atbulomis. Patikrink, ar kontaktas su kliūtimi atitinka matomą automobilio gabaritą.
- Paklausyk variklio nuo laisvos eigos iki aukštų sūkių. Patikrink perjungimus, skydelį ir, jei taikoma, peržiūrėk automobilį iš kito žaidėjo perspektyvos.

### Automobilių atskaitos matavimai

Simuliacijos rezultatai ant lygaus sauso asfalto. Šoninį poslinkį matuojame per pusę sekundės, nuo 150 km/h laikant gazą ir pilnai sukant vairą. Tuos pačius bandymus galima pakartoti iš projekto šaknies komanda `node scripts/vehicle.cjs`. [Bandymų scenarijus](../../scripts/vehicle.cjs)

| Automobilis | 0–100 km/h | 100–0 km/h | Šoninis poslinkis |
| --- | ---: | ---: | ---: |
| Vėtra GT | 4,79 s | 20,74 m | 1,67 m |
| Šilas R | 4,07 s | 19,85 m | 1,58 m |
| X2 | 2,71 s | 20,91 m | 1,32 m |

## Kur ieškoti kode

- Garažo pasirinkimas ir ratų animacija. [garage.js](../../public/game/vehicles/garage.js)
- Dangos sukibimas, vairas, stabdymas ir kliūčių patikra. [physics.js](../../public/game/vehicles/physics.js)
- „Vėtros“ garso pavaros ir sūkiai. [vetra.js](../../public/game/audio/vetra.js)
- „Šilo“ garsas. [silas.js](../../public/game/audio/silas.js)
- Padangų dūmai, ratų riedėjimas ir animacija. [response.js](../../public/game/emergency/response.js), [engine.js](../../public/game/core/engine.js)
- Skydelis ir variklio garso parinkimas. [street-scene.js](../../public/game/city/street-scene.js), [drive-audio.js](../../public/game/audio/drive-audio.js)
