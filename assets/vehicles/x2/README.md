# X2

Išorės modelio versija 0.4 pagal septynias pateiktas nuotraukas. Proporcijos apytikslės. Ratų bazė 3,03 m, ratų spindulys 0,364 m. Modeliuojama metrais, priekis nukreiptas išilgai +X, viršus +Z.

[Ratlankis ir stabdžiai](X2-wheel.jpg) · [Priekis iš arti](X2-detail.jpg) · [Priekis iš kampo](X2.jpg) · [Šonas](X2-side.jpg) · [Galas iš kampo](X2-rear.jpg)

[Tiesiai iš priekio](X2-front.jpg) · [Tiesiai iš galo](X2-back.jpg) · [Vaizdas iš aukščiau](X2-high.jpg)

Atverk [X2.blend](X2.blend) su „Blender 4.5“. Kėbulas, kabina, priekinė ir galinė dalys su žibintais, keturi ratai ir keturi stabdžių suportai yra atskiri objektai. Ratai naudoja bendrą geometriją. Stabdžių diskai sukasi kartu su ratais. Suportai yra atskiri X2 objektai, todėl sukant ratą jie lieka vietoje. Salonas nesumodeliuotas.

## Įskiepis

„Blender“ nuostatose per „Add-ons → Install from Disk“ įdiek [x2.py](x2.py) ir įjunk „Kurjeris X2“. Objektų režimu pasirink „Add → Mesh → X2“. Automobilis atsiras ties 3D žymekliu.

## Atkūrimas

Iš šio katalogo paleista komanda perrašo X2.blend ir aštuonias JPG peržiūras. Prieš paleisdamas rankinius modelio pakeitimus išsaugok kitu vardu.

```sh
blender -b --factory-startup --python-exit-code 1 -P build.py
```

[build.py](build.py) patikrina objektų skaičių, geometriją, ratų bei suportų padėtį ir suportų kryptį. Studijos apšvietimą ir kamerą prideda jau išsaugojęs modelį.

## Eksportas žaidimui

Iš šio katalogo paleisk su „Blender 4.5“.

```sh
blender -b --factory-startup --python-exit-code 1 -P export.py
```

[export.py](export.py) atveria išsaugotą modelį, sujungia kėbulo detales ir suportus į `Body`, palieka atskirus ratus su bendra geometrija ir supakuoja spalvas, paviršius bei šviečiančias detales į vieną medžiagą. Žaidime anglies pluošto raštą pakeičia vientisa spalva. Rezultatai yra `public/game/models/X2.glb` ir `public/game/models/previews/x2.webp`.

Žaidimo X2 numeris 6. [Automobilio duomenyse](../../../public/game/vehicles/vehicle-data.js) parinkta 1450 kg masė, 1000 AG, 1100 Nm, 30 % traukos priekyje ir 70 % gale. Septynių pavarų automatinė dėžė su 0,06 s perjungimu imituoja DCT. 15 450 N traukos riba suderinta 2,7 s įsibėgėjimui iki 100 km/h ant sauso lygaus kelio. Greičio ribotuvas nustatytas ties 350 km/h.

[WAV failai ir jų paruošimas](audio/README.md)
