# Šilo R variklio garsas

`Silas-idle.wav`, `Silas-low.wav`, `Silas-vtec.wav` ir `Silas-pop.wav` – „Šilo R“ (Honda B18C Type R) variklio garsas, pagamintas iš FiveM modifikacijos **„Honda B18C Type R I4 Engine Sound by Aquaphobic v1.0“** (`aq22honb18c`). Modifikacijos `dlc.rpf` išskleistas, `aq22honb18c.awc` srautai (32 kHz mono PCM) išsaugoti `b18c/` kataloge, o `sounds.dat54.rel` ir `game.dat151.rel` duomenys panaudoti nustatant, kurie srautai ką reiškia.

## Šaltiniai (`b18c/`)

| Failas | Srautas `aq22honb18c.awc` | Ką tai yra |
| --- | --- | --- |
| `exhaust-idle.wav` | 0x179DDCAA (3,00 s) | išmetimo tuščioji eiga, 31,4 Hz – 942 sūk./min |
| `engine-idle.wav` | 0x1D18B9A1 (3,39 s) | variklio skyriaus tuščioji eiga, 30,4 Hz; prideda mechaninį tarškėjimą |
| `exhaust-accel.wav` | 0x03AB9171 (9,70 s) | išmetimo trauka 1860–7600 sūk./min (62–253 Hz) |
| `pop.wav` | 0x1050E468 (0,19 s) | `RevLimiterPopSound` (0x7AD95555) rinkinio pokštelėjimas |

Modo `sounds.dat54.rel` variklį aprašo kaip granuliarinę sintezę: `GranularSound` 0xDEF2ECB5 (EngineAccel) ir 0x930346F4 (NPCEngineAccel) naudoja po šešis ilgus kanalus (0x03AB9171 ir 0x179DDCAA yra išmetimo kanalai, OutputBuffer 1), o `RevLimiterPopSound` 0x7AD95555 – kelių trumpų pokštelėjimų rinkinį (0x051FCC9C, 0x050C0C5D, 0x1050E468, 0x0D5D9E81). Kanalų `granulargrains` chunk'ai rodo, kad tai sūkių trauka, o sintezė iš jos parenka grūdus pagal variklio sūkius.

## Apdorojimas

1. Šaltiniai perkeliami į 48 kHz (`resample_poly` ×3/2), kad atitiktų kitus žaidimo garsus.
2. Traukos sūkiai matuojami autokoreliacija: keturių cilindrų keturtakčio degimo dažnis `f0 = sūkiai/30`, tad `sūkiai = 30·f0`. Išmetimo eiga duoda 31,4 Hz (942 sūk./min), trauka – 62–253 Hz (1860–7600 sūk./min).
3. Traukos `rpm(t)` išlyginama kubiniu polinomu (atmetant >8 % nuokrypius), tada ruožas „ištiesinamas“ laike kintamu varispeed `dt/dτ = tikslas/rpm(t)`, jog kilpos tonas per visą ilgį nebekristų. Tikslai: vidutiniai kumšteliai 4290 sūk./min, VTEC 6300 sūk./min; išmatavus gaunama 4260 ir 6280 sūk./min.
4. Kilpa kerpama koreliacija (50 ms kryžminis perėjimas, ±80 ms pradžios/pabaigos paieška) ir sujungiama kosinusine sankloda. Siūlės koreliacija: idle 1,00, low 0,91, vtec 0,81 (turi būti bent 0,55).
5. Tuščioji eiga maišoma: išmetimo eiga + 6 % (RMS) variklio eigos, prieš tai paaukštintos iki to paties degimo dažnio (31,4/30,4), – toks pat dviejų sluoksnių balansas kaip modelyje, tik švelnesnis.
6. Temibras ir lygiai: švelnus nesimetrinis prisotinimas (`saturate`) ir periodinis nulinės fazės ekvalaizeris (siūlė lieka tiksli iki pavyzdžio):
   - idle: peak 600 Hz +1,5 dB; RMS 0,160
   - low: low 140 Hz +2,5 dB, peak 700 Hz +1,2 dB; RMS 0,210
   - vtec: low 150 Hz +1,0 dB, peak 430 Hz +1,2 dB; RMS 0,215
   - pop: peak 350 Hz +2,0 dB, high 1800 Hz −3,0 dB; RMS 0,130

   RMS vertės paliktos ankstesnės, spektro centrai – 651 / 1237 / 1808 / 2638 Hz (anksčiau 698 / 1188 / 1951 / 1883 Hz).

`silas.js` pusėje:
- `silasSampleRpm = [940, 4260, 6280]` – išmatuoti kilpų degimo dažniai (31,4 Hz, 142,0 Hz, 209,2 Hz).
- `playbackRate` riba pakelta 2,25 → 2,6: tuščiosios eigos kilpa skaičiuojama nuo 940 sūk./min ir iki išblukimo (2420 sūk./min) pasiekia 2,57.
- VTEC įsijungimas 5700 sūk./min ir 8400 sūk./min riba (`silasHandling`) nepakeisti – jie atitinka B18C Type R.
- Pavarų perjungimo garsai (auksčiau – trumpas išmetimo prigęsimas, žemyn – „blip“ ir pokštelėjimas) palikti kaip buvę, nes modelyje jų nėra kaip atskirų mėginių.

## Ką iš modifikacijos dar galima paimti

- **Sūkiai:** `game.dat151.rel` granuliarinio variklio įraše (0x79C7C23A) `MinRPMOverride` ir `MaxRPMOverride` lygūs 0 – ribos nekeičiamos, sūkiai imami iš transporto priemonės. Modelyje nėra nei pavarų skaičių, nei sūkių–tono lentelės, todėl pavarų santykiai ir toliau imami iš `silasHandling`.
- **Pavarų perjungimai:** atskiro perjungimo mėginio nėra; perjungimą kuria granuliarinės sintezės parametrai `GearChangeWobble` (trukmė 35 ms ±30 %, greitis 0,26 ±0,05, tonas 0,10 ±0,05, garsas 0 ±0,2) ir sankabos prigęsimas 0. Senosios `dat151` dalies nuorodos – `GearTransLoop` 0x38F8E0EA, `LowEngineLoop` 0x00D0A5BA, `HighEngineLoop` 0x1D19CCAE, `IdleEngineSimpleLoop` 0x4685572C ir kt. – šios modifikacijos `sounds.dat54.rel` nėra, jos likusios iš šablono ir negroja.
- **Ribotuvas:** `RevLimiterGrainsToPlay` 5, `RevLimiterGrainsToSkip` 2, `RevLimiterApplyType` 1, `RevLimiterVolumeCut` 0,2; pats pokštelėjimas – `RevLimiterPopSound` 0x7AD95555.
- **Garso balansas:** `EngineVolume_PostSubmix` 400, `ExhaustVolume_PostSubmix` 800, `EngineIdleVolume_PostSubmix` 200, `ExhaustIdleVolume_PostSubmix` 400 – išmetimas dvigubai garsesnis už variklį, todėl kilpos darytos iš išmetimo kanalų.
- **Senosios dalies tono ribos:** `MinPitch` −1200 … `MaxPitch` 1400 (centais) – variklio kilpų varispeed diapazonas, atitinkantis `playbackRate` 0,5–2,25.
- **Neišnaudoti srautai:** užvedimas `EngineStartUp` 0x391C34AE (0x1D64B840 arba 0x00BE07BB + 0x0934CB84), degimas `Ignition` 0x4B4DB4FE (0x089932B3, 0x0FEE2833), gesinimas `EngineShutdown` 0xE1BD5A39 (0x1B393DEA), signalas `HornSounds` 0x372F1CF1 (0x02DC3BD9 + 0x04B66449), dar vienas pokštelėjimas 0x1D5F7E84.

## Atkūrimas

Reikia Python 3 su `numpy` ir `scipy`. Paleidus šiame aplanke, perrašomi `public/game/Silas-*.wav` failai:

```sh
python3 export.py
```

Norint įrašyti kitur, pirmu argumentu galima nurodyti katalogą: `python3 export.py /tmp/out`.

Šaltiniai paimti iš Aquaphobic modifikacijos (Forza Horizon 5 ir GRID 2 garso įrašai), skirta tik asmeniniam projektui.
