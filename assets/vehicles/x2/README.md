# X2

Pirmoji išorės modelio versija pagal šešias pateiktas nuotraukas. Proporcijos apytikslės. Ratų bazė 2,84 m, ratų spindulys 0,364 m. Modeliuojama metrais, priekis nukreiptas išilgai +X, viršus +Z.

[Priekis](X2.jpg) · [Šonas](X2-side.jpg) · [Galas](X2-rear.jpg)

Atverk [X2.blend](X2.blend) su „Blender 4.5“. Kėbulas, kabina, aerodinaminės detalės su žibintais ir keturi ratai yra atskiri objektai. Ratai naudoja bendrą geometriją. Salono ir žaidimo parametrų šiame etape nėra.

## Įskiepis

„Blender“ nuostatose per „Add-ons → Install from Disk“ įdiek [x2.py](x2.py) ir įjunk „Kurjeris X2“. Objektų režimu pasirink „Add → Mesh → X2“. Automobilis atsiras ties 3D žymekliu.

## Atkūrimas

Iš šio katalogo paleista komanda perrašo X2.blend ir tris JPG peržiūras. Prieš paleisdamas rankinius modelio pakeitimus išsaugok kitu vardu.

```sh
blender -b --factory-startup --python-exit-code 1 -P build.py
```

[build.py](build.py) patikrina objektų skaičių ir geometriją. Studijos apšvietimą ir kamerą prideda jau išsaugojęs modelį.
