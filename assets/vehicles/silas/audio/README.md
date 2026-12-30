# Šilo R variklio garsas

`Silas-take.wav` – vienas sausas stendo įrašas: tuščioji eiga, žemųjų ir aukštųjų kumštelių (VTEC) pastovūs sūkių ruožai ir duslus išmetimo pokštelėjimas numetus akceleratorių.

`export.py` iš šio įrašo sudaro keturis žaidimo ciklus, kuriuos naudoja `public/game/silas.js`:

| Failas | Šaltinio ruožas | Paskirtis |
| --- | --- | --- |
| `Silas-idle.wav` | 0,28–1,05 s | tuščioji eiga |
| `Silas-low.wav` | 6,98–7,75 s | žemieji kumšteliai |
| `Silas-vtec.wav` | 13,64–15,65 s | aukštieji kumšteliai |
| `Silas-pop.wav` | 16,547–16,704 s | išmetimo pokštelėjimas |

## Apdorojimas

1. Visas įrašas sulėtinamas (varispeed ×25/23, apie −1,25 pustonio), todėl variklio tonas žemesnis; žaidime naudojami tie patys atskaitos sūkiai (`silasSampleRpm`), tad žemesnis skambesys galioja visame sūkių diapazone.
2. Kiekvienas ruožas kerpamas ciklu: pradžia ir pabaiga surandamos koreliacija (50 ms kryžminis perėjimas, ±80 ms paieška) ir sujungiamos kosinusine sankloda, todėl siūlė nematoma. Koreliacija atspausdinama generuojant; ji turi būti bent 0,55.
3. Švelnus nesimetrinis prisotinimas (soft clip) prideda išmetimo „growl“ žemųjų kumštelių ruože.
4. Dažnių korekcijos atliekamos periodiškai (apvaliuoju nulio fazės filtru), kad siūlė liktų tiksli iki pavyzdžio. Žemieji kumšteliai gauna daugiau 300–1500 Hz veržlumo, bet išlaiko 2,5–10 kHz išmetimo „tarškėjimą“ (N1 bakelio charakteris). Aukštieji kumšteliai kiek prislopinti (5–10 kHz apie −5 dB, 2,5–5 kHz apie −4 dB) ir jų RMS nenormalizuojamas garsiau už žemuosius – VTEC girdisi kaip tembro pokytis, o ne garsus, aštrus smūgis.
5. Pokštelėjimas sulėtinamas, šiek tiek sutvirtinamas žemas „kūnas“, bet išlaikomas aštrus įtrūkis.

`silas.js` pusėje:
- VTEC perėjimas trumpas (≈0,045 s `cam` sankloda), aukštųjų kumštelių stiprinimas 1,16, filtro rezonansas – 650 Hz.
- Pavarų perjungimai girdimi: aukštyn metant trumpam (30 %) prigęsta išmetimas, žemyn metant – ≈0,16 s trukmės garso ir filtro „blip“.
- Pokštelėjimai: numetus akceleratorių aukštuose sūkiuose, kiekvieną kartą metant pavarą žemyn (net stabdant) ir sporadiški „burble“ garsai varikliu stabdant. Visi jie naudoja `Silas-pop.wav` su atsitiktiniu greičiu ir lygiu.

## Atkūrimas

Reikia Python 3 su `numpy` ir `scipy`. Paleidus šiame aplanke, perrašomi `public/game/Silas-*.wav` failai:

```sh
python3 export.py
```

Norint įrašyti kitur, pirmu argumentu galima nurodyti katalogą: `python3 export.py /tmp/out`.
