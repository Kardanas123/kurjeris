# Panevėžys · vienas bendras miestas

Vienas Node.js procesas aptarnauja žaidimą ir /ws. Kiekvienas naršyklės langas palaiko vieną WebSocket ryšį. Iki 32 langų, įskaitant atidarytus miesto planus. Vairuojant matomi kiti vairuotojai. AI, pėstieji ir fizika vietiniai. Žaidėjų automobiliai vienas per kitą pravažiuoja. Serveris pasitiki klientų pozicijomis. Prisijungti gali visi, kas pasiekia svetainę. Radijo failas neįtrauktas.

## Debian 13

Iš Windows projekto aplanko perkelk archyvą, pakeitęs vardą ir IP.

```powershell
scp .\Panevezys-Multiplayer.zip vardas@IP:~/
```

Prisijungęs per SSH vykdyk šias komandas naujam diegimui.

```sh
sudo apt update
sudo apt install nodejs node-ws unzip
sudo mkdir /opt/panevezys
sudo unzip ~/Panevezys-Multiplayer.zip -d /opt/panevezys
sudo install -m 644 /opt/panevezys/panevezys.service /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable --now panevezys
sudo systemctl status panevezys --no-pager
```

Bandymui be domeno savo kompiuteryje palik atidarytą SSH tunelį.

```powershell
ssh -N -L 8787:127.0.0.1:8787 vardas@IP
```

Atverk http://127.0.0.1:8787/ dviejuose languose ir abiejuose paspausk „Vairuoti“. 

## Bendra nuoroda draugams

Nukreipk subdomeno DNS į VPS. Jei 80 ir 443 prievadus jau naudoja kitas serveris, naudok jo atvirkštinį tarpinį serverį su WebSocket palaikymu ir išlaikyk originalią Host antraštę. 8787 palik vietinį.

Jei VPS švarus, leisk TCP 80 ir 443, įdiek Caddy su `sudo apt install caddy`. Į /etc/caddy/Caddyfile pridėk bloką su savo tikru subdomenu.

```caddy
zaidimas.example.lt {
    reverse_proxy 127.0.0.1:8787
}
```

```sh
sudo caddy validate --config /etc/caddy/Caddyfile && sudo systemctl reload caddy
```

Visi atidaro tą patį HTTPS adresą ir spaudžia „Vairuoti“. Žaidimą atverk per serverį. Tiesiogiai iš disko atidarytas index.html neturės ryšio.

Žurnalai pasiekiami per `sudo journalctl -u panevezys -n 40`.
