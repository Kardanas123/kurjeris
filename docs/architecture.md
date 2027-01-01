# Architektūra

## Klientas

`public/index.html` parodo įžangą ir įkelia klasikinius naršyklės scenarijus dokumente nurodyta seka. Jie dalijasi globaliais simboliais. Įkeliant žemėlapį ir gatves paruošimas dalijamas į dalis. `public/game/core/engine.js` sujungia vaizdą, įvestį ir pasaulio atnaujinimą.

| Sritis | Pagrindiniai failai |
| --- | --- |
| Automobilis | `vehicles/vehicle-data.js` ir `vehicles/physics.js`. Serveris taip pat skaito modelių aprašus susidūrimams ir garažo failų keliams. |
| Miestas | `city/streets.js` ir `city/buildings-builder.js`. [Duomenų grandinė](city-data.md) |
| Žaidimo meniu | `ui/hud/`, `ui/phone/` ir `vehicles/garage.js`. [Mobiliojo išdėstymo planas](mobile/README.md) |
| Užsakymai | `orders/orders.js` atvaizduoja užsakymų veiksmus, `orders/navigation.js` apskaičiuoja nurodymus. |
| Sinchronizacija | `network/network.js` palaiko ryšį, `network/state-codec.js` apdoroja būsenos skirtumus, `network/world-sync.js` sinchronizuoja laiką ir orus. |

Kliento keliai lentelėje pateikti nuo `public/game/`.

## Serveris

`server.cjs` sujungia statinius failus, paskyrų HTTP užklausas per `/api/` ir žaidimo „WebSocket“ ryšį per `/ws`. Paskyrų sesija naudojama prisijungimui prie pasaulio. Serveris tikrina naršyklės kilmę pagal `PUBLIC_ORIGIN`. JS ir CSS URL puslapyje gauna atskirą failo versiją podėliui. Suspaustos miesto dalys pateikiamos su `Content-Encoding: gzip`.

- `server/world/index.cjs` valdo pasaulio laiką, orus ir atnaujinimus klientams.
- `server/traffic/index.cjs` skaičiuoja NPC eismą. Maršrutų ir sankryžų duomenys gaunami per `scripts/build-roads.cjs`. Įvykių logika paskirstyta tarp `server/physics/`, `server/police/` ir `server/emergency/`.
- `server/orders/index.cjs` apdoroja užsakymų komandas. `store.cjs` valdo užsakymo būseną, `rewards.cjs` apskaičiuoja atlygį, o `repository.cjs` saugo rezultatus. Atstumai skaičiuojami pagal `server/data/roads.json`.

## Duomenų bazė

`sql/001_accounts.sql` sukuria `kurjeris` schemą ir žaidėjų, sesijų bei administravimo veiksmų lenteles. `002_balance.sql` prideda balansą centais. `003_orders.sql` sukuria užsakymų lentelę. Užklausos paskirstytos tarp `server/accounts/index.cjs` ir `server/orders/repository.cjs`. Paskyrų ir užsakymų integraciniuose testuose naudojamos tikros migracijos laikinoje duomenų bazėje.
