# Automobilių garso taisyklės

## Ką pateikti

- Nurodyk variklio tipą ir, jei žinai, laisvos eigos sūkius, ribotuvą bei pavarų santykius. Jei reikia savito garso, pateik laisvos eigos ir tolygaus greitėjimo įrašus. Gazo atleidimo, perjungimo ar išmetimo pokštelėjimo įrašai praverčia, kai juos turi.
- Naudok savo įrašus arba šaltinius, kurių naudojimo sąlygos leidžia juos apdoroti ir įtraukti į žaidimą. Prie modelio esančiame `audio/README.md` užrašyk šaltinį, autorių, naudojimo sąlygas ir atkūrimo komandą, jei yra eksporto scenarijus.
- Jei individualaus įrašo nėra, automobilį galima įtraukti su bendru žaidimo variklio garsu. [Garso parinkimas](../../public/game/audio/drive-audio.js)

## Įrašai ir eksportas

1. Redaguojamus įrašus ir eksporto scenarijų laikyk `assets/vehicles/<id>/audio/`. Žaidimui skirtus WAV eksportuok į `public/game/sounds/`. Naujam erdviniam variklio garsui naudok **mono PCM WAV, 48 kHz, 16 bitų**.
2. Jei turi įrašų per platų sūkių diapazoną, paruošk laisvos eigos ir kelių didėjančių sūkių ruožų kilpas. Failo varde ir grotuve nurodyk tuos pačius atskaitos sūkius, pvz. `<Modelis>-<rpm>.wav`. Trumpą pokštelėjimą laikyk atskiru WAV.
3. Iškirpk tylą bei pašalinius garsus. Suderink kilpų garso lygius, palik atsargos iki signalo perkrovos ir perklausyk kilpų siūles. Pereinant tarp dviejų kilpų jų toną derink prie tų pačių einamųjų sūkių ir tolygiai keisk jų garsumą.

## Susiejimas su žaidimu

- Individualų garsą susiek su automobilio ID ir išbandyk, kaip jis girdimas vairuojant bei automobiliui pravažiuojant pro šalį. Tam pačiam automobiliui skirk vieną aktyvų variklio profilį. Pravažiuojančioms mašinoms naudok bendrą erdvinio garso logiką, kuri atsižvelgia į kryptį ir atstumą. [drive-audio.js](../../public/game/audio/drive-audio.js)
- Jei fizika pateikia pavarą ir sūkius, vietiniam garsui naudok tuos rodmenis. Kito žaidėjo sūkius galima įvertinti iš jo greičio. Kai fizika atskirų pavarų neskaičiuoja, garso kodui galima naudoti atskirą sūkių ir pavarų įvertį.
- Padangų riedėjimas ir slydimas vairuotojo automobilyje skaičiuojami pagal greitį ir abiejų ašių dangą. Praradus sukibimą, prasisukant varomiems ratams ar tempiant užblokuotą galinę ašį, visiems automobiliams grojama ta pati cypimo WAV kilpa. Ant minkštos dangos dominuoja šnarėjimas. [Varikliai, padangos ir signalas](../../public/game/audio/drive-audio.js)
- Cypimo šaltinis sugeneruotas su „OpenAI Sound“. Komanda `python3 assets/vehicles/audio/export-tire-squeal.py` su „NumPy“ iškerpa ir sujungia 48 kHz mono kilpą. [Padangų cypimo šaltinis](audio/Tire-squeal.wav)
- Smūgio garsumas priklauso nuo smūgio stiprumo. Sienai, kelio objektui ir kitam automobiliui naudojami tos pačios sintezės variantai. [Smūgių garsas](../../public/game/traffic/lanes.js)

| Pavyzdys | Kaip sudėtas garsas |
| --- | --- |
| Šilas R | Septynios mono kilpos pagal sūkius ir atskiras pokštelėjimas. Vietinis garsas seka fizikos sūkius ir pavarą. Garažo aprašas nurodo K20, o garso šaltinis dokumentuotas kaip B18C. [Garso šaltiniai ir eksportas](silas/audio/README.md) |
| X2 | Šešios V8 kilpos, žemas išmetimo sluoksnis, turbinos kilpa ir vienas slėgio išleidimo garsas. [Įrašai ir eksportas](x2/audio/README.md) |
| Vėtra GT | Esama stereo išmetimo kilpa. Tono kaita ir penkios garso pavaros skaičiuojamos garso kode. [vetra.js](../../public/game/audio/vetra.js) |

## Išmetimo pokštelėjimai

„OpenAI Sound“ sugeneruotame šaltinyje yra keli atskiri sportinio išmetimo pokštelėjimai. Eksporto scenarijus iš jų paruošia 48 kHz, 16 bitų mono WAV pavaros perjungimui aukštyn, perjungimui žemyn, staigiam gazo atleidimui ir švelnesniam burbuliavimui. Trumpas perjungimo aukštyn garsas paimtas iš pirmo gazo atleidimo impulso. Tą patį rinkinį naudoja „Vėtra GT“ ir X2. [Šaltinis](audio/Exhaust-pops.wav)

```sh
python3 assets/vehicles/audio/export-exhaust-pops.py
```

## Patikra

Žaidime perklausyk laisvą eigą, įsibėgėjimą, pavarų perjungimą, gazo atleidimą ir sustojimą. Per pravažiavimą patikrink garso kryptį, tolygų nutolimą ir bendrą lygį šalia kitų automobilių. Pakeitęs garso failus arba sūkių skaičiavimą paleisk susijusius testus. Esami testai tikrina „Šilo“ WAV formatą, kilpų sūkius bei perėjimus ir „Vėtros“ garso pavarų logiką.

```sh
node --test test/vehicles/silas.test.cjs test/vehicles/vetra.test.cjs
```
