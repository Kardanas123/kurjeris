# Šilas R

Redaguojamas modelis yra [Silas.blend](Silas.blend). Žaidimas įkelia [Silas.glb](../../../public/game/models/Silas.glb), o peržiūros saugomos kaip [Silas.jpg](Silas.jpg), [Silas-side.jpg](Silas-side.jpg) ir [Silas-rear.jpg](Silas-rear.jpg).

GLB vienetas yra metras. Priekis nukreiptas išilgai +X, aukštis +Y. Ratų bazė yra 2,50 m, tarpvėžė 1,47 m, rato spindulys 0,285 m. Eksportas turi `Body` ir keturis `Wheel_FL`, `Wheel_FR`, `Wheel_RL`, `Wheel_RR` objektus, kurių pradžios taškai yra ratų stebulėse.

## Atkūrimas

[silas.py](silas.py) yra „Blender 4.5“ įskiepis. Įdiegus per „Install from Disk“ ir įjungus, modelį galima kurti per „Add → Mesh → Šilas R“.

Paleidus komandą šiame kataloge, `build.py` atkuria `.blend`, žaidimo GLB ir peržiūras. Eksportui naudojamas bendras „Vėtros“ scenarijus. [build.py](build.py), [export_game.py](../vetra/export_game.py)

```sh
blender -b --factory-startup --python-exit-code 1 -P build.py
```

- Garso šaltiniai ir WAV eksportas. [Garso instrukcija](audio/README.md)
- „Šilo“ fizikos ir transmisijos parametrai. [vehicle-data.js](../../../public/game/vehicles/vehicle-data.js)
- Automobilių įtraukimas į žaidimą ir bandymai. [Bendra instrukcija](../README.md)
