"""Cut loops from the recorded pull, matching the engine phase at each join."""
from pathlib import Path
import wave
import numpy as np

base = Path(__file__).resolve().parent
output = base.parents[3] / 'public/game/sounds'
rate = 48000


def recording(name):
    with wave.open(str(base / name)) as source:
        assert (source.getframerate(), source.getnchannels(), source.getsampwidth()) == (rate, 2, 2)
        raw = source.readframes(source.getnframes())
    return np.frombuffer(raw, dtype='<i2').reshape(-1, 2).mean(axis=1)


def save(name, samples):
    samples = samples - samples.mean()
    samples *= min(.145 / samples.std(), .82 / abs(samples).max())
    with wave.open(str(output / f'X2-{name}.wav'), 'wb') as dest:
        dest.setparams((1, 2, rate, 0, 'NONE', ''))
        dest.writeframes(np.rint(samples * 32767).astype('<i2').tobytes())


mono = recording("X2.wav")
# Measured exhaust frequencies during the pull, in Hz (4 firings/revolution).
for rpm, marks in [
    (950, [(1.05, 63), (2.35, 63), (3.4, 63)]),
    (1800, [(6.70, 119), (6.85, 118), (7.0, 123), (7.19, 127)]),
    (2850, [(7.29, 174), (7.6, 187), (7.9, 198), (8.35, 219)]),
    (3750, [(8.65, 233), (9.25, 242), (9.75, 252), (10.4, 263)]),
    (4800, [(11.8, 297), (12.25, 308), (12.75, 324), (13.35, 344)]),
    (6300, [(14.68, 392), (15.25, 406), (15.75, 424), (16.15, 433), (16.36, 432)]),
]:
    # Remove pitch rise by resampling the original audio, then overlap whole
    # 720-degree cycles so playback can wrap without a discontinuity.
    start, end = [int(m[0]*rate) for m in (marks[0], marks[-1])]
    indices = np.arange(start, end)
    phase = np.cumsum(np.interp(indices/rate, *zip(*marks))) / rate
    cycles = int((phase[-1] - rpm/15*.105) / 8)
    length = round(cycles*120*rate/rpm)
    fade = round(.1*rate)
    clip = np.interp(np.arange(length+fade)*cycles*8/length, phase, mono[start:end])
    blend = np.sin(np.linspace(0, np.pi/2, fade))**2
    clip[:fade] = clip[:fade]*blend + clip[length:]*(1-blend)
    save(rpm, clip[:length])

# Use only the steady stretch of the compressor. The microphone caught a
# strong 9.85 kHz whine. Slow the recording down to put it near 2.8 kHz.
spool = recording("turbo.wav")[int(3.83*rate):int(4.98*rate)]
spool = np.interp(np.arange(0,len(spool)-1,.285),np.arange(len(spool)),spool)
fade = int(.36*rate)
blend = np.sin(np.linspace(0, np.pi/2, fade))**2
spool[:fade] = spool[:fade]*blend + spool[-fade:]*(1-blend)
# Rotate to a low-slope boundary without changing the continuous waveform.
loop = spool[:-fade]
join = 1 + np.argmin(abs(np.diff(loop[:480])))
save('turbo', np.roll(loop, -join))

valve = recording("bov.wav")
cut = valve[round(.18*rate):round(.62*rate)].copy()
cut[-4800:] *= np.cos(np.linspace(0, np.pi/2, 4800))**2
save('bov', np.interp(np.arange(0, len(cut)-1, .72), np.arange(len(cut)), cut))

# Hold the strongest low exhaust order at 120 Hz, the second order at 3600 RPM.
# Match whole groups of five periods to preserve the slower exhaust pulses.
growl = recording("X2-growl.wav")
start,end = round(1.7*rate),round(4.5*rate)
indices = np.arange(start,end)
frequency = np.interp(indices/rate,[1.7,2.4,3.8,4.5],[98,100,102,102])
phase = np.cumsum(frequency)/rate
fade = round(.24*rate)
periods = int((phase[-1]-.25*120)/5)*5
length = periods*rate//120
audio = np.interp(np.arange(length+fade)*periods/length,phase,growl[start:end])
blend = np.sin(np.linspace(0,np.pi/2,fade))**2
audio[:fade] = audio[:fade]*blend + audio[length:]*(1-blend)
save('growl',audio[:length])
