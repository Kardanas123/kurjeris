# X2

Išorės modelio versija 0.4 pagal septynias pateiktas nuotraukas. Proporcijos apytikslės. Ratų bazė 3,03 m, ratų spindulys 0,364 m. Modeliuojama metrais, priekis nukreiptas išilgai +X, viršus +Z.

[Ratlankis ir stabdžiai](X2-wheel.jpg) · [Priekis iš arti](X2-detail.jpg) · [Priekis iš kampo](X2.jpg) · [Šonas](X2-side.jpg) · [Galas iš kampo](X2-rear.jpg)

[Tiesiai iš priekio](X2-front.jpg) · [Tiesiai iš galo](X2-back.jpg) · [Vaizdas iš aukščiau](X2-high.jpg)

Atverk [X2.blend](X2.blend) su „Blender 4.5“. Kėbulas, kabina, priekinė ir galinė dalys su žibintais, keturi ratai ir keturi stabdžių suportai yra atskiri objektai. Ratai naudoja bendrą geometriją. Stabdžių diskai sukasi kartu su ratais. Suportai yra atskiri X2 objektai, todėl sukant ratą jie lieka vietoje. Salono ir žaidimo parametrų šiame etape nėra.

## Įskiepis

„Blender“ nuostatose per „Add-ons → Install from Disk“ įdiek [x2.py](x2.py) ir įjunk „Kurjeris X2“. Objektų režimu pasirink „Add → Mesh → X2“. Automobilis atsiras ties 3D žymekliu.

## Atkūrimas

Iš šio katalogo paleista komanda perrašo X2.blend ir aštuonias JPG peržiūras. Prieš paleisdamas rankinius modelio pakeitimus išsaugok kitu vardu.

```sh
blender -b --factory-startup --python-exit-code 1 -P build.py
```

[build.py](build.py) patikrina objektų skaičių, geometriją, ratų bei suportų padėtį ir suportų kryptį. Studijos apšvietimą ir kamerą prideda jau išsaugojęs modelį.
