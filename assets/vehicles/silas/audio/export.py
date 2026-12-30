"""Build the Silas R engine loops from the dry field recording in this folder.

The take (Silas-take.wav) is a single steady dyno pull with plateaus at idle,
low cam and high cam. Each plateau is varispeeded down so the engine note sits
deeper, cut into a loop whose start and end are matched with correlation search
plus a cosine crossfade, softly saturated for exhaust growl, then voiced with a
periodic zero-phase equalizer so the loop seam stays sample-exact. The high cam
gets more body and a rolled-off top and is not normalized louder than the low
cam, which keeps the VTEC change audible without a loud, sharp kick.

Run with Python 3 and numpy + scipy:  python3 export.py [output directory]
"""
from pathlib import Path
import sys

import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfiltfilt, correlate, resample_poly

here = Path(__file__).resolve().parent
record = here/'Silas-take.wav'
out = Path(sys.argv[1]) if len(sys.argv) > 1 else here.parents[3]/'public'/'game'
out.mkdir(parents=True, exist_ok=True)
rate = 48000
DEPTH = 23/25  # varispeed down: about -1.25 semitones, loops 25/23 longer
SCALE = 1/DEPTH


def read(path):
    fs, audio = wavfile.read(path)
    assert fs == rate
    data = audio.astype('float64')
    if data.ndim > 1:
        data = data.mean(1)
    return data/32768


def frames(seconds):
    return round(seconds*rate)


def highpass(audio, hz):
    return sosfiltfilt(butter(2, hz, btype='high', fs=rate, output='sos'), audio)


def biquad_response(freqs, kind, hz, db, q):
    w = 2*np.pi*freqs/rate
    w0 = 2*np.pi*hz/rate
    cw0, sw0 = np.cos(w0), np.sin(w0)
    alpha = sw0/(2*q)
    a_lin = 10**(db/40)
    if kind == 'peak':
        b = [1+alpha*a_lin, -2*cw0, 1-alpha*a_lin]
        a = [1+alpha/a_lin, -2*cw0, 1-alpha/a_lin]
    else:
        root = 2*np.sqrt(a_lin)*alpha
        if kind == 'low':
            b = [a_lin*((a_lin+1)-(a_lin-1)*cw0+root),
                 2*a_lin*((a_lin-1)-(a_lin+1)*cw0),
                 a_lin*((a_lin+1)-(a_lin-1)*cw0-root)]
            a = [(a_lin+1)+(a_lin-1)*cw0+root,
                 -2*((a_lin-1)+(a_lin+1)*cw0),
                 (a_lin+1)+(a_lin-1)*cw0-root]
        elif kind == 'high':
            b = [a_lin*((a_lin+1)+(a_lin-1)*cw0+root),
                 -2*a_lin*((a_lin-1)+(a_lin+1)*cw0),
                 a_lin*((a_lin+1)+(a_lin-1)*cw0-root)]
            a = [(a_lin+1)-(a_lin-1)*cw0+root,
                 2*((a_lin-1)-(a_lin+1)*cw0),
                 (a_lin+1)-(a_lin-1)*cw0-root]
        else:
            raise ValueError(kind)
    z = np.exp(-1j*w)
    return (b[0]+b[1]*z+b[2]*z*z)/(a[0]+a[1]*z+a[2]*z*z)


def shape(audio, stages):
    """Zero-phase circular EQ: keeps the loop seam periodic."""
    if not stages:
        return audio
    freqs = np.fft.rfftfreq(len(audio), 1/rate)
    response = np.ones_like(freqs, dtype='complex128')
    for kind, hz, db, q in stages:
        response *= biquad_response(freqs, kind, hz, db, q)
    return np.fft.irfft(np.fft.rfft(audio)*response, len(audio))


def saturate(audio, amount, bias=0.0):
    """Soft asymmetric clipping: adds exhaust growl, memoryless and seamless."""
    x = audio/np.max(np.abs(audio))
    y = np.tanh(amount*(x + bias*x*x))
    return y - y.mean()


def save(name, pcm, rms, peak=.9):
    scale = min(rms/np.std(pcm), peak/np.max(np.abs(pcm)))
    output = np.round(pcm*scale*32767).astype('<i2')
    wavfile.write(out/(name+'.wav'), rate, output)
    print(f'{name:17s} {len(pcm)/rate:.3f}s  peak {np.max(abs(output))/32767:.3f}  RMS {np.std(output)/32767:.3f}')


def loop(name, raw, start_times, end, rms, low_cut, pre=(), drive=None, post=(), min_length=.45):
    clean = shape(highpass(raw, low_cut), pre)
    fade = frames(.05)
    weights = .5-.5*np.cos(np.linspace(0, np.pi, fade))
    search = frames(.08)
    best = (-1, None)
    ends = end if isinstance(end, tuple) else (end,)
    for time in ends:
        stop_time = frames(time)
        region = clean[stop_time-search:stop_time+search+fade]
        energy = np.concatenate(([0.], np.cumsum(region**2)))
        for ts in start_times:
            start = frames(ts)
            head = clean[start:start+fade]
            norm = np.sqrt(np.maximum(1e-14, energy[fade:]-energy[:-fade]))*np.linalg.norm(head)
            corr = correlate(region, head, mode='valid')/norm
            idx = np.argmax(corr)
            length = stop_time-search+idx-start
            if corr[idx] > best[0] and length > frames(min_length):
                stop = stop_time-search+idx
                join = clean[stop:stop+fade]*(1-weights)+head*weights
                best = (corr[idx], np.concatenate((clean[start+fade:stop], join)))
    if best[0] < .55:
        raise ValueError(f'{name}: seam correlation {best[0]:.2f}')
    print(f'{name} seam correlation {best[0]:.2f}')
    pcm = best[1]
    if drive:
        pcm = saturate(pcm, *drive)
    pcm = shape(pcm, post)
    save(name, pcm, rms)


take = resample_poly(read(record), 25, 23)
shift = lambda values: np.asarray(values)*SCALE

loop('Silas-idle', take, shift(np.arange(.28, .46, .02)),
     tuple(shift((.95, 1.00, 1.05))), .16, 26,
     pre=[('peak', 140, 1.0, 1)],
     drive=(1.3, .16),
     post=[('low', 90, 1.5, .7), ('peak', 300, 2.2, 1.1), ('peak', 620, 2.6, 1.2)],
     min_length=.55)

loop('Silas-low', take, shift(np.arange(6.98, 7.21, .01)),
     tuple(shift((7.60, 7.65, 7.70, 7.75))), .21, 38,
     pre=[('peak', 280, 1.5, 1.2)],
     drive=(2.8, .2),
     post=[('low', 120, 1.6, .7), ('peak', 330, 3.2, 1.0), ('peak', 700, 4.2, 1.1),
           ('peak', 1500, 2.4, 1.2), ('high', 2500, 3.5, .7)], min_length=.60)

loop('Silas-vtec', take, shift(np.arange(13.64, 14.11, .01)),
     tuple(shift((15.45, 15.50, 15.60, 15.65))), .215, 46,
     pre=[('peak', 560, .8, 1.7)],
     drive=(1.3, .12),
     post=[('low', 120, 4.2, .7), ('peak', 240, 2.0, 1.0), ('peak', 600, 1.0, 1.1),
           ('peak', 1100, 1.2, 1.2), ('high', 1300, -0.5, .7),
           ('high', 3500, -1.0, .7), ('high', 7500, -3.0, .7)],
     min_length=1.2)

# Tailpipe crackle: the original dry transient from the same take,
# varispeeded down slightly, with the harsh top rolled off for a rounder pop.
pop_source = read(record)
impulse = highpass(pop_source, 100)[frames(16.547):frames(16.704)].copy()
impulse[:frames(.006)] *= np.linspace(0, 1, frames(.006))
impulse[-frames(.078):] *= np.cos(np.linspace(0, np.pi/2, frames(.078)))**2
impulse = resample_poly(impulse, 25, 23)
second = resample_poly(impulse, 9, 8)
offset = frames(.081)
double = np.zeros(offset+len(second))
double[:len(impulse)] += impulse
double[offset:] += second*.64
pop = shape(double, [('peak', 300, 2.4, .9), ('high', 2400, -1.2, .7),
                     ('high', 6500, -2.2, .7)])
save('Silas-pop', saturate(pop, 1.15, .14), .13, .87)
