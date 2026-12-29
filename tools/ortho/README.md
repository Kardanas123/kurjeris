# Katedros ortofoto bandymas

Bandymo plotas apima 240 × 240 m prie J. Tilvyčio, J. Zikaro ir Vaižganto gatvių. Vietinis „OpenCV“ skriptas iš ORT10LT iškarpos išskiria žalių plotų ir galimos kietos dangos kontūrus. Atsisiuntimui naudojama [Geoportalo ORT10LT 2024–2026 peržiūros paslauga](https://www.geoportal.lt/mapproxy/nzt_ort10lt_2024_2026/MapServer). Šaltinis © NŽT, SSVA.

```bash
python3 -m venv .ortofoto/venv
.ortofoto/venv/bin/python -m pip install opencv-python-headless
.ortofoto/venv/bin/python tools/ortho/katedros.py --download
```

Pakartotinei analizei naudok tą pačią komandą be `--download`. Atverk `.ortofoto/katedros/preview.png` ir peržiūrėk kontūrus. Žalia reiškia augmenijos plotą, oranžinė – galimą kietą dangą. Šešėliai, perdžiūvusi žolė ir panašios dangos gali suklaidinti šiuos spalvų filtrus.

Vietiniam bandymui nukopijuok tik kontūrus ir paleidęs įprastą žaidimo serverį atverk `/?ortofoto=katedros`. Kontūrai piešiami ant esamų 60 m reljefo segmentų po gatvėmis ir OSM aikštelėmis. Važiavimo logika, navigacija ir kolizijos šiame bandyme remiasi esamais duomenimis.

```bash
cp .ortofoto/katedros/surfaces.json public/data/katedros-ortofoto.json
```

Nuotrauka, peržiūra ir bandymo JSON laikomi vietoje. Prieš viešinant išvestį reikia patikrinti ORT10LT išvestinių duomenų platinimo sąlygas.
