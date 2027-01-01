# X2 variklio garsas

„OpenAI Sound“ šiam modeliui sugeneravo keturis garso efektus. [X2.wav](X2.wav) yra V8 imitacija nuo laisvos eigos iki aukštų sūkių, [turbo.wav](turbo.wav) yra kompresoriaus garsas, [bov.wav](bov.wav) yra du slėgio išleidimo garsai. [X2-growl.wav](X2-growl.wav) yra papildomo žemo išmetimo sluoksnio šaltinis. Tai kūrybinė interpretacija pagal pasirinktą V8 „Twin Turbo“ konfigūraciją. [Žaidimo garso pavyzdyje](X2-demo.wav) girdėti du įsibėgėjimai, slėgio išleidimas, išmetimo pokštelėjimai ir stabdymas.

Iš projekto šaknies paleisk su „Python 3“ ir „NumPy“.

```sh
python3 assets/vehicles/x2/audio/export.py
```

Scenarijus iš šaltinių paruošia devynis 48 kHz 16 bitų mono PCM WAV failus kataloge `public/game/sounds/`. Šešios išmetimo kilpos suderintos pagal apytikslį degimo impulsų dažnį. Atkuriant išmetimo garsą paryškinami žemi dažniai. Virš 3500 aps./min. tonas kyla lėčiau, o aukšti dažniai palaipsniui slopinami. Papildoma žema išmetimo kilpa išryškėja didėjant variklio apkrovai. Turbinos įrašas sulėtintas ir sujungtas persidengiančiais kraštais. Atleidus akceleratorių ir esant pakankamam slėgiui grojamas vienas trumpas BOV šnypštimas. Slėgio įvertis pagal apkrovą ir sūkius veikia tik garsą. X2 groja skirtingus bendrus išmetimo WAV atleidus gazą, perjungus pavarą aukštyn ar žemyn. [Bendri išmetimo garsai](../../audio.md) [Vairuotojo ir artimiausio kito X2 WAV grotuvas](../../../../public/game/audio/silas.js)
