# Katedros ortofoto bandymas

Bandymo plotas apima 240 × 240 m prie J. Tilvyčio, J. Zikaro ir Vaižganto gatvių. Vietinis „OpenCV“ skriptas iš ORT10LT iškarpos išskiria žalių plotų ir galimos kietos dangos kontūrus. Atsisiuntimui naudojama [Geoportalo ORT10LT 2024–2026 peržiūros paslauga](https://www.geoportal.lt/mapproxy/nzt_ort10lt_2024_2026/MapServer). Šaltinis © NŽT, SSVA.

## Bandymas žaidime

Atverk žaidimą įprastu adresu ir nuvažiuok į J. Tilvyčio, J. Zikaro ir Vaižganto gatvių aplinką. Katedros dangų sluoksnis įkeliamas automatiškai. Bandymo kontūrai jau įtraukti į `public/data/katedros-ortofoto.json`. Kontūrai piešiami ant 60 m reljefo segmentų po gatvėmis ir OSM aikštelėmis. Važiavimo logika, navigacija ir kolizijos remiasi esamais duomenimis.

Galimos kietos dangos kontūrai keičia pagrindo atspalvį. Tikrindamas J. Tilvyčio ir Krekenavos g. sankryžą atkreipk dėmesį į takus ir plotus prie pastatų, kur vaizdo filtras gali supainioti taką, žvyrą ir sausą žolę.

## Pakartotinis generavimas

```bash
python3 -m venv .ortofoto/venv
.ortofoto/venv/bin/python -m pip install opencv-python-headless
.ortofoto/venv/bin/python tools/ortho/katedros.py --download
```

Pakartotinei analizei naudok tą pačią komandą be `--download`. Atverk `.ortofoto/katedros/preview.png` ir peržiūrėk kontūrus. Žalia reiškia augmenijos plotą, oranžinė – galimą kietą dangą. Šešėliai, perdžiūvusi žolė ir panašios dangos gali suklaidinti šiuos spalvų filtrus.

Atnaujintus kontūrus į žaidimo duomenis perkelk peržiūrėjęs rezultatą.

```bash
cp .ortofoto/katedros/surfaces.json public/data/katedros-ortofoto.json
```

Pirminė nuotrauka ir analizės peržiūra saugomos vietiniame `.ortofoto/` aplanke. Įtrauktame JSON yra automatiškai klasifikuoti ir supaprastinti kontūrai. Pastatų, vandens ir žinomų aikštelių kaukėms naudojami „OpenStreetMap“ duomenys © „OpenStreetMap“ dalyviai, [ODbL 1.0](https://www.openstreetmap.org/copyright). ORT10LT rinkinio įrašas su [CC BY 4.0 licencija](https://data.gov.lt/datasets/2564/).
