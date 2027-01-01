"""Trim the sustained slide and crossfade the WAV loop in mono."""
from pathlib import Path
import wave

import numpy as np

source = Path(__file__).with_name('Tire-squeal.wav')
output = source.parents[3] / 'public/game/sounds/Tire-squeal.wav'
rate = 48000
with wave.open(str(source)) as wav:
    assert (wav.getframerate(), wav.getnchannels(), wav.getsampwidth()) == (rate, 2, 2)
    wav.setpos(round(.63 * rate))
    slide = wav.readframes(round(2.79 * rate))
mono = np.frombuffer(slide, dtype='<i2').reshape(-1, 2).mean(axis=1)
mono -= mono.mean()
fade = round(.25 * rate)
blend = np.sin(np.linspace(0, np.pi / 2, fade)) ** 2
loop = mono[:-fade].copy()
loop[:fade] = mono[-fade:] * (1 - blend) + loop[:fade] * blend
join = 1 + np.argmin(np.abs(np.diff(loop[fade:fade + 500]))) + fade
loop = np.roll(loop, -join)
loop *= min(.26 / loop.std(), .89 / np.abs(loop).max())
with wave.open(str(output), 'wb') as wav:
    wav.setparams((1, 2, rate, 0, 'NONE', ''))
    wav.writeframes(np.rint(loop * 32767).astype('<i2').tobytes())
