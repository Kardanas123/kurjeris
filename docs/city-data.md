# Miesto duomenys

| Failas ar katalogas | Kaip atnaujinamas ir kur naudojamas |
| --- | --- |
| `public/game/data/city-layout.js`, `road-layout.js`, `road-survey.js`, `terrain-heights.js` | Miesto plano, kelių, dangų ir aukščių duomenys. Įkeliami prieš gatvių paruošimą. Kelių generatorius taip pat skaito dalį šių rinkinių. |
| `public/data/panevezys_city.json` | `node scripts/fetchPanevezysData.js` atnaujina iš „OpenStreetMap“. Duomenis skaito `public/game/city/buildings-builder.js`. |
| `public/data/pnvz/` | Suspaustos modelių ir žemėlapio dalys. Įkėlimo logika yra `public/game/city/building-models.js` ir `city-streaming.js` tame pačiame kataloge. |
| `public/game/data/parking-bays.js`, `server/data/roads.json` | `node scripts/build-roads.cjs` perrenka parkavimo vietas bei kelių tinklą. |
| `server/orders/venues.json` | `npm run build:orders` perrenka užsakymų vietas pagal `server/data/roads.json`. |

Pakeitus kelių duomenis ir nutarus atnaujinti jų išvestį, pirmiausia vykdyk `node scripts/build-roads.cjs`, tada `npm run build:orders`. Peržiūrėk sugeneruotus skirtumus ir paleisk `node --test test/city/*.test.cjs test/traffic/*.test.cjs test/orders/*.test.cjs`.

## Pastatai ir dangos

- Įprastų pastatų forma ir stogas parenkami `buildings-builder.js` pagal žemėlapio kontūrą ir žymas. Pasirinktų vietų modelių indeksas yra `public/game/city/building-index.js`.
- Individualaus pastato įkėlimo ir lygiavimo pavyzdys yra Kniaudiškių g. 75. Žaidimo GLB laikomas `public/game/models/`. Žemėlapyje patikrink pastato kontūrą, pasukimą, aukštį ir susidūrimo ribas. Įtraukiant naują GLB patikrink, ar serveris pateikia jo adresą.
- Rankomis paruoštos kiemų ir aikštelių dangos aprašytos `public/game/city/road-lots.js`. Katedros ortofoto bandymo tvarka aprašyta [įrankio instrukcijoje](../tools/ortho/README.md).

„OpenStreetMap“ duomenys teikiami pagal [ODbL 1.0](https://www.openstreetmap.org/copyright). Vietinio OSM rinkinio koordinatės matuojamos metrais į rytus ir pietus nuo 55,731° š. pl. ir 24,355° r. ilg.
