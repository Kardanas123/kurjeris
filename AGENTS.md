# Darbas su „Kurjeriu“

Pagal užduotį pasirink eilutę lentelėje. Pirmiausia ieškok reikiamo simbolio su `rg` ir skaityk susijusią failo dalį. Papildomą dokumentaciją atverk pagal poreikį.

| Užduotis | Kur pradėti | Tiksliniai testai |
| --- | --- | --- |
| Išlipimas, ėjimas, vairuotojo animacija | `public/game/controls/on-foot.js`, `public/game/pedestrians/driver.js`, `public/game/core/engine.js` | `test/client/on-foot.test.cjs`, `test/accounts/accounts.test.cjs` |
| Vairavimas, stabdymas, automobilio parametrai | `public/game/vehicles/physics.js`, `vehicle-data.js` tame pačiame kataloge | `test/vehicles/*.test.cjs` |
| Modelio ir garso paruošimas | [Automobilių kūrimas](assets/vehicles/README.md), `public/game/audio/` | `test/vehicles/*.test.cjs` |
| NPC eismas, parkavimas, šviesoforai | `server/traffic/index.cjs`, `public/game/traffic/signal-phases.js` | `test/traffic/*.test.cjs`, `test/city/map-builders.test.cjs` |
| Susidūrimai, policija, gelbėjimas | `server/physics/`, `server/police/`, `server/emergency/` | `test/vehicles/contact.test.cjs`, `test/police/*.test.cjs`, `test/emergency/*.test.cjs` |
| Atlygis, užsakymų priėmimas, navigacija | `server/orders/`, `public/game/orders/` | `test/orders/*.test.cjs` |
| Paskyra ir prisijungimas | `server/accounts/index.cjs`, `public/game/ui/login/join.js` | `test/accounts/*.test.cjs` |
| Telefonas, HUD, garažas, lietimas | `public/game/ui/phone/`, `public/game/ui/hud/`, `public/game/vehicles/garage.js`, `public/game/controls/` | `test/client/*.test.cjs`, `test/vehicles/vehicle-data.test.cjs` |
| Miestas, pastatai, gatvės | [Miesto duomenys](docs/city-data.md), `public/game/city/`, `public/game/ui/map/` | `test/city/*.test.cjs` |
| Orai, apšvietimas, kamera | `public/game/environment/`, `public/game/camera/`, `public/game/effects/` | `test/client/*.test.cjs` |
| NPC žibintai ir kelio apšvietimas | `public/game/environment/city-light.js`, `public/game/traffic/moving.js` | `test/client/city-light.test.cjs` |
| Sinchronizacija, HTTP ir paleidimas | `server.cjs`, `server/world/index.cjs`, `public/game/network/`, `public/index.html` | `test/network/*.test.cjs`, `test/client/startup.test.cjs` |
| Sistemos ryšiai ir diegimas | [Architektūra](docs/architecture.md) ir [diegimas](docs/deployment.md) | `npm test` |

- Rinkinio dydį ar failo vardą tikrink su `rg --files` arba `wc -c`. `public/game/data/`, `public/data/pnvz/`, `public/game/textures/photos.js` ir `public/game/vendor/` skaityk tik užduočiai apimant tuos duomenis. Panašiai elgtis su `node_modules/` ir dvejetainiais ištekliais.
- Generuojamų failų šaltiniai aprašyti [miesto duomenų dokumentacijoje](docs/city-data.md) ir [automobilių kūrimo instrukcijoje](assets/vehicles/README.md). Originalūs modeliai ir garsai laikomi `assets/` bei `tools/`.
- Tikslinius testus paleisk su `node --test` ir keliu iš lentelės. Prieš pateikdamas kelių sistemų pakeitimą paleisk `npm test`.
- Perkeldamas kliento failą patikrink `public/index.html` įkėlimo eilę, dinaminius URL, serverio maršrutą, generatorius ir šią lentelę. Pakeitęs struktūrą atnaujink susijusias nuorodas.
- Istorinėms kodo versijoms naudok Git. Saugok projekto darbo failus įprastose vietose ir palik vietinius slaptus nustatymus už Git ribų.
