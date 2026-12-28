# Panevėžys · vienas bendras miestas

Vienas Node.js procesas aptarnauja žaidimą ir /ws. Kiekvienas prisijungęs naršyklės langas palaiko vieną WebSocket ryšį. Vienu metu palaikomi iki 32 ryšių. Vairuojant matomi kiti vairuotojai. Žaidėjai registruojasi su unikaliu slapyvardžiu ir slaptažodžiu. Paskyros, 30 dienų sesijos ir administratorių atlikti pasaulio pakeitimai saugomi PostgreSQL.

## Supabase

Pagrindinį „Supabase“ projektą administruoja `Kardanas`. Dėl prieigos, nustatymų ir duomenų bazės pakeitimų kreipkitės į jį.

Jei kodo pakeitimui reikia keisti lenteles, prie PR pridėkite naują numeruotą SQL failą kataloge `sql/` ir PR aprašyme pažymėkite, kad reikia migracijos. Pagrindinėje bazėje migraciją rankiniu būdu pritaiko `Kardanas` prieš paleidžiant kodą, kuriam jos reikia. Įprasta VPS atnaujinimo komanda migracijų nevykdo.

1. `Kardanas` vieną kartą paleidžia `sql/001_accounts.sql` per „Supabase“ projekto SQL Editor.
2. Skiltyje **Connect** nukopijuok **Session pooler** ryšio adresą (5432 prievadas). Įrašyk duomenų bazės slaptažodį. Slaptažodyje esančius specialiuosius simbolius užkoduok kaip URL dalį. Skiltyje **Database Settings** atsisiųsk projekto CA sertifikatą. Žr. [Supabase ryšio per TLS instrukciją](https://supabase.com/docs/guides/database/psql).
3. Pagal `.env.example` nustatyk `DATABASE_URL`, `DATABASE_CA_FILE` ir `PUBLIC_ORIGIN`. Vietiniam bandymui naudok `http://127.0.0.1:8787`. Serveryje naudok tikslų viešą HTTPS adresą. Tikras prisijungimo eilutes laikyk serverio aplinkoje.

Vietiniam paleidimui su Node.js 20.6 ar naujesniu įrašyk reikšmes į `.env` ir vykdyk `npm ci`, tada `node --env-file=.env server.cjs`. Integracijos testams vykdyk `npm test`.

Administratoriaus teises suteik SQL Editor. Vietoj pavyzdžio įrašyk tikslų rodomą slapyvardį:

```sql
UPDATE kurjeris.players SET is_admin = true WHERE nickname = 'TavoSlapyvardis';
```

Prisijungus klavišas HOME atidaro miesto valdymą. Oro ir laiko komandai serveris kiekvieną kartą patikrina teises. Aktyvių žaidėjų meniu būsena atnaujinama kas 15 sekundžių. Teisėms panaikinti nustatyk `is_admin = false`, paskyrai blokuoti – `is_blocked = true`.

## Debian 13

Iš Windows projekto aplanko perkelk archyvą, pakeitęs vardą ir IP.

```powershell
scp .\Panevezys-Multiplayer.zip vardas@IP:~/
```

Prisijungęs per SSH vykdyk šias komandas naujam diegimui.

```sh
sudo apt update
sudo apt install nodejs npm unzip
sudo mkdir /opt/panevezys
sudo unzip ~/Panevezys-Multiplayer.zip -d /opt/panevezys
cd /opt/panevezys
sudo npm ci --omit=dev
sudo install -m 600 .env.example /etc/panevezys.env
sudoedit /etc/panevezys.env
sudo install -m 644 /opt/panevezys/panevezys.service /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable --now panevezys
sudo systemctl status panevezys --no-pager
```

Bandymui be domeno savo kompiuteryje palik atidarytą SSH tunelį.

```powershell
ssh -N -L 8787:127.0.0.1:8787 vardas@IP
```

Tunelio bandymui nustatyk `PUBLIC_ORIGIN=http://127.0.0.1:8787` ir atverk tą adresą naršyklėje. Norėdamas išbandyti du skirtingus žaidėjus, naudok du atskirus naršyklės profilius arba įprastą ir privatų langą.

## Bendra nuoroda draugams

Esamame „Apache“ VPS žaidimas atidaromas per `https://svieciantidrobe.lt/game/`. `PUBLIC_ORIGIN` nustatyk į `https://svieciantidrobe.lt`. Esama `/game/` taisyklė perduoda ir `/game/api/` užklausas Node.js serveriui, o `/game/ws` turi atskirą WebSocket taisyklę.

Nukreipk subdomeno DNS į VPS. Jei 80 ir 443 prievadus jau naudoja kitas serveris, naudok jo atvirkštinį tarpinį serverį su WebSocket palaikymu ir išlaikyk originalią Host antraštę. 8787 palik vietinį.

Jei VPS švarus, leisk TCP 80 ir 443, įdiek Caddy su `sudo apt install caddy`. Į /etc/caddy/Caddyfile pridėk bloką su savo tikru subdomenu.

```caddy
zaidimas.example.lt {
    reverse_proxy 127.0.0.1:8787 {
        header_up X-Real-IP {remote_host}
    }
}
```

```sh
sudo caddy validate --config /etc/caddy/Caddyfile && sudo systemctl reload caddy
```

`/etc/panevezys.env` faile nustatyk `PUBLIC_ORIGIN=https://zaidimas.example.lt`. Su šia Caddy konfigūracija pridėk `TRUST_PROXY=1`, kad registracijos ir prisijungimo bandymai būtų ribojami pagal lankytojo IP. CA sertifikato failas turi būti skaitomas `panevezys` paslaugai, pvz., laikomas `/etc/panevezys/` su `0644` failo teisėmis. Atnaujinus aplinkos failą perkrauk paslaugą su `sudo systemctl restart panevezys`.

Žurnalai pasiekiami per `sudo journalctl -u panevezys -n 40`.
