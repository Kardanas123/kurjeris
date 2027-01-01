# Kurjeris

Daugelio žaidėjų vairavimo žaidimas Panevėžyje. Naršyklės klientas atvaizduoja miestą ir skaičiuoja vairavimą. „Node.js“ serveris tvarko paskyras, užsakymus, NPC eismą ir bendrą žaidimo būseną.

## Išlipimas ir ėjimas

Sustok ir spausk **F**. Eik **W A S D** arba rodyklėmis. Vienu metu spausk du gretimų krypčių klavišus, kad eitum įstrižai. Einant ir važiuojant kamera seka pelės judesius. **Dešinysis pelės mygtukas** arba **Esc** atlaisvina žymeklį. **Kairiuoju pelės mygtuku** spustelėk žaidimo vaizdą, kad vėl valdytum kamerą.

Automobilio vietą radare žymi geltonas stačiakampis. Prieik prie vairuotojo durelių ir vėl spausk **F**. Laikyk **Shift** judėdamas, kad bėgtum. **Delete** grąžina į pradinę vietą.

Norėdamas važiuoti keleiviu, prieik prie sustojusio automobilio priekinių dešiniųjų durelių ir spausk **F**. Spausk **F**, kad išliptum arba iššoktum važiuojant. Automobilyje yra viena keleivio vieta. Kartu važiuojančių žaidėjų vardai rodomi ekrano kampe.

Vairuoti gali tik savininkas, kol telefono garaže įjungia „Transportą gali vairuoti visi“. Tada kitas žaidėjas gali prieiti prie laisvos vairuotojo vietos ir spausti **F**. Keleivio vietai šis nustatymas netaikomas. Prisijungus iš naujo vairavimo leidimas išjungiamas.

## Paleidimas ir testai

1. Įdiek priklausomybes su `npm ci`. Projektas palaiko „Node.js“ 20 ar naujesnę versiją. Patikrinta su 22 versija.
2. Vietinei duomenų bazei pritaikyk `sql/` migracijas eilės tvarka. `.env.example` išvardyti serverio nustatymai. Vietiniam paleidimui naudok `PUBLIC_ORIGIN=http://127.0.0.1:8787`.
3. Paleisk `npm start` su nustatytais aplinkos kintamaisiais ir atverk [vietinį žaidimą](http://127.0.0.1:8787).
4. Vykdyk `npm test`. Integraciniai testai naudoja laikiną „PGlite“ duomenų bazę ir atidaro vietinį HTTP prievadą.

## Kur pradėti

| Užduotis | Dokumentacija |
| --- | --- |
| Rasti sistemos kodą ir testus | [AGENTS.md](AGENTS.md) |
| Suprasti kliento ir serverio veikimą | [Architektūra](docs/architecture.md) |
| Pridėti automobilį ar keisti jo valdymą | [Automobilių kūrimas](assets/vehicles/README.md) |
| Keisti pastatus, kelius ar duomenis | [Miesto duomenys](docs/city-data.md) |
| Keisti mobiliojo žaidimo sąsają | [Mobiliosios sąsajos planas](docs/mobile/README.md) |
| Patikrinti diegimo sąlygas | [Diegimas](docs/deployment.md) |
