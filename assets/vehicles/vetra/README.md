# Vėtra GT

Pagal tris nuotraukas sukurtas sportinio kupė išorės modelis. Galinių žibintų, difuzoriaus ir išmetimo sistemos dizainas parinktas savarankiškai. Stiklai tamsūs, salonas nesumodeliuotas.

- [Vetra.glb](../../../public/game/models/Vetra.glb) yra žaidimo modelis su įterptomis tekstūromis. Viena medžiaga, 51 824 trikampiai su visais keturiais ratais. Važiavimo ir susidūrimų parametrai aprašyti žaidimo konfigūracijoje. [vehicle-data.js](../../../public/game/vehicles/vehicle-data.js)
- `Vetra.blend` išlaiko atskiras medžiagas, žibintus, aerodinamikos dalis ir grafiką.
- `Vetra.jpg`, `Vetra-side.jpg` ir `Vetra-rear.jpg` yra iš GLB sugeneruotos peržiūros.

## Koordinačių sistema

Vienetas yra metras. Priekis nukreiptas išilgai +X. GLB aukščio ašis yra +Y, „Blender“ faile +Z. Pradžios taškas yra ant kelio po automobilio viduriu. Ilgis 4,51 m, plotis su veidrodėliais 2,18 m, aukštis 1,40 m. Ratų bazė 2,58 m, rato spindulys 0,33 m.

GLB šakninis objektas `Vetra_GT` turi kėbulą `Body` ir keturis ratus `Wheel_FL`, `Wheel_FR`, `Wheel_RL`, `Wheel_RR`. Visi ratai naudoja bendrą geometriją. Jų pradžios taškai sutampa su stebulių centrais. Sukant aplink vietinę Z ašį, dešiniųjų ratų sukimosi ženklą reikia apversti, nes pradinė jų orientacija pasukta 180° apie Y.

## Atkūrimas

`vetra.py` yra „Blender 4.5“ įskiepis. Įdiegus per „Install from Disk“ ir įjungus, modelį galima kurti per „Add → Mesh → Vetra GT“.

Visus failus iš naujo sugeneruoja ši komanda, paleista šiame aplanke su „Blender 4.5“ ir jo glTF įskiepiu. Ji perrašo modelio ir peržiūrų failus.

```sh
blender -b --factory-startup --python-exit-code 1 -P build.py
```

`export_game.py` sujungia nejudančias dalis ir įrašo paviršių spalvas, šiurkštumą, metališkumą bei švytėjimą į mažas paletės tekstūras. Po eksporto `build.py` įkelia GLB į tuščią sceną, patikrina ratų struktūrą ir sugeneruoja peržiūras.

Žaidime naudojamas [erdvinio variklio garso ciklas](../../../public/game/sounds/Vetra-loop.wav).

Automobilių įtraukimas į žaidimą ir bandymai aprašyti [bendroje instrukcijoje](../README.md).
