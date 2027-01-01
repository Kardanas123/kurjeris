# Diegimas

Produkcijos serveris atnaujinamas iš GitHub `main` pagal esamą darbo eigą. `panevezys.service` paleidžia `/opt/panevezys/server.cjs` ir skaito aplinkos kintamuosius iš `/etc/panevezys.env`. Puslapio pradžia yra `public/index.html`.

- Patikrink `npm test` ir žaidimo paleidimą prieš siunčiant į `main`.
- `DATABASE_URL` nurodo PostgreSQL. `DATABASE_CA_FILE` gali nurodyti serverio sertifikavimo institucijos failą. `PUBLIC_ORIGIN` turi sutapti su adresu, kuriuo žaidėjai atveria žaidimą.
- Kodo failų perkėlimas gali pakeisti statinių išteklių URL. Po tokio diegimo atnaujink atvertą žaidimo puslapį, kad jis gautų naują įkėlimo eilę.
- SQL migracijoms taikoma esama diegimo tvarka. Istorines kodo versijas galima rasti Git istorijoje. Paskyrų ir užsakymų duomenys saugomi PostgreSQL.
