# X2 variklio garsas

„OpenAI Sound“ šiam modeliui sugeneravo tris garso efektus. [X2.wav](X2.wav) yra V8 imitacija nuo laisvos eigos iki aukštų sūkių, [turbo.wav](turbo.wav) yra kompresoriaus garsas, [bov.wav](bov.wav) yra du slėgio išleidimo garsai. Tai kūrybinė interpretacija pagal pasirinktą V8 „Twin Turbo“ konfigūraciją. [Žaidimo garso pavyzdyje](X2-demo.wav) girdėti du įsibėgėjimai, slėgio išleidimas ir stabdymas.

Iš projekto šaknies paleisk su „Python 3“ ir „NumPy“.

```sh
python3 assets/vehicles/x2/audio/export.py
```

Scenarijus iš šaltinių paruošia aštuonis 48 kHz 16 bitų mono PCM WAV failus kataloge `public/game/sounds/`. Šešios išmetimo kilpos suderintos pagal apytikslį degimo impulsų dažnį. Atkuriant išmetimo garsą paryškinami žemi dažniai. Virš 3500 aps./min. tonas kyla lėčiau, o aukšti dažniai palaipsniui slopinami. Išmetimo kilpoms taikomas maždaug 1,4 dB stiprinimas. Turbinos įrašas sulėtintas ir sujungtas persidengiančiais kraštais. Atleidus akceleratorių ir esant pakankamam slėgiui grojamas vienas trumpas BOV šnypštimas. Slėgio įvertis pagal apkrovą ir sūkius veikia tik garsą. [Vairuotojo ir artimiausio kito X2 WAV grotuvas](../../../../public/game/audio/silas.js)
