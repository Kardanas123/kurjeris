"""Trim shared exhaust afterfire WAVs from the Sound recording."""
from pathlib import Path
import wave

import numpy as np

source = Path(__file__).with_name('Exhaust-pops.wav')
output = source.parents[3] / 'public/game/sounds'
rate = 48000
with wave.open(str(source)) as wav:
    assert (wav.getframerate(), wav.getnchannels(), wav.getsampwidth()) == (rate, 2, 2)
    raw = wav.readframes(wav.getnframes())
mono = np.frombuffer(raw, dtype='<i2').reshape(-1, 2).mean(axis=1)

# The first double crack also supplies the shorter single upshift bark.
for name, start, end, speed, peak in [
    ('lift', .473, 1.02, .90, .78),
    ('upshift', .473, .67, 1.08, .73),
    ('downshift', 4.07, 4.57, .85, .72),
    ('burble', 6.28, 7.27, .93, .38),
]:
    clip = mono[round(start*rate):round(end*rate)]
    audio = np.interp(np.arange(0, len(clip)-1, speed), np.arange(len(clip)), clip)
    audio -= audio.mean()
    attack = round(.007*rate)
    fade = round(.035*rate)
    audio[:attack] *= np.sin(np.linspace(0, np.pi/2, attack))**2
    audio[-fade:] *= np.cos(np.linspace(0, np.pi/2, fade))**2
    audio *= peak*32767/np.max(np.abs(audio))
    with wave.open(str(output / f'Exhaust-{name}.wav'), 'wb') as wav:
        wav.setparams((1, 2, rate, 0, 'NONE', ''))
        wav.writeframes(np.rint(audio).astype('<i2').tobytes())
