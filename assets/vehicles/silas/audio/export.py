"""Build the Silas R engine loops from the Honda B18C Type R samples in b18c/.

The FiveM sound mod aq22honb18c ("Honda B18C Type R I4 Engine Sound by
Aquaphobic") stores the engine as a granular synth: one long loaded exhaust
pull (0x03AB9171, 1860-7600 rpm) and one steady exhaust idle (0x179DDCAA,
942 rpm), plus a rev limiter pop (0x1050E468). The pull covers both cams, so
the loops are cut from it by pitch: autocorrelation gives the firing
frequency of the four-cylinder four-stroke (rpm = 30 * f0), the section
around the wanted rpm is varispeeded flat, and a seam-matched loop is cut
from it. Every loop therefore carries the real cam character of the B18C at
the reference rpm listed in `silasSampleRpm` (public/game/silas.js), and the
game's playbackRate = soundRpm / reference scales it from there.

Sources are 32 kHz mono PCM from aq22honb18c.awc (see README.md); the game
files are 48 kHz like before.

Run with Python 3 and numpy + scipy:  python3 export.py [output directory]
"""
from pathlib import Path
import sys

import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfiltfilt, correlate, resample_poly

here = Path(__file__).resolve().parent
sources = here/'b18c'
out = Path(sys.argv[1]) if len(sys.argv) > 1 else here.parents[3]/'public'/'game'
out.mkdir(parents=True, exist_ok=True)
rate = 48000
SRC_RATE = 32000
SPAN = 2.4  # seconds of flattened pull around the wanted rpm


def read(path):
    fs, audio = wavfile.read(path)
    data = audio.astype('float64')
    if data.ndim > 1:
        data = data.mean(1)
    data /= 32768
    if fs != rate:
        assert fs == SRC_RATE, fs
        data = resample_poly(data, rate, fs)
    return data


def frames(seconds):
    return round(seconds*rate)


def highpass(audio, hz):
    return sosfiltfilt(butter(2, hz, btype='high', fs=rate, output='sos'), audio)


def periodicity(audio, lo=18, hi=340, min_corr=.35):
    """Firing frequency: shortest lag that repeats (strongest period peak)."""
    n = len(audio)
    nfft = 1 << int(np.ceil(np.log2(2*n)))
    spec = np.fft.rfft(audio, nfft)
    ac = np.fft.irfft(spec*np.conj(spec))[:n]
    ac /= ac[0] + 1e-12
    first, last = int(rate/hi), min(n - 2, int(rate/lo))
    peaks = [(k, ac[k]) for k in range(first, last)
             if ac[k] > ac[k - 1] and ac[k] >= ac[k + 1] and ac[k] > min_corr]
    if not peaks:
        return 0.0, 0.0
    top = max(c for _, c in peaks)
    lag = min(k for k, c in peaks if c >= .8*top)
    a, b, c = ac[lag - 1], ac[lag], ac[lag + 1]
    d = .5*(a - c)/(a - 2*b + c) if (a - 2*b + c) != 0 else 0
    return rate/(lag + d), top


def rpm_curve(audio, win=.4, hop=.1, min_corr=.55):
    """Smoothed rpm(t) of a pull, fitted to the autocorrelation measurements."""
    n, h = frames(win), frames(hop)
    times, rpms = [], []
    for i in range(0, len(audio) - n + 1, h):
        seg = audio[i:i + n]
        if np.sqrt((seg**2).mean()) < .004:
            continue
        f0, corr = periodicity(seg)
        if f0 and corr > min_corr:
            times.append((i + n/2)/rate)
            rpms.append(f0*30)
    times, rpms = np.array(times), np.array(rpms)
    keep = np.ones(len(times), bool)
    for _ in range(4):
        coef = np.polyfit(times[keep], rpms[keep], 3)
        fit = np.polyval(coef, times)
        keep = np.abs(rpms - fit) < .08*fit
    return coef


def flatten(audio, curve, target, center, span=SPAN):
    """Varispeed around `center` so the local rpm becomes `target`."""
    half = frames(span/2)
    times = np.empty(2*half)
    times[half] = center
    for k in range(half, 2*half - 1):
        times[k + 1] = times[k] + target/np.polyval(curve, times[k])/rate
    for k in range(half, 0, -1):
        times[k - 1] = times[k] - target/np.polyval(curve, times[k])/rate
    return np.interp(times, np.arange(len(audio))/rate, audio)


def center_of(curve, target):
    """Time on the pull where the fitted rpm equals `target`."""
    grid = np.arange(0, 12, .01)
    rpms = np.polyval(curve, grid)
    rising = np.where(np.diff(rpms) > 0)[0]
    hit = rising[np.argmin(np.abs(rpms[rising] - target))]
    return grid[hit]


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
    report(name, pcm, output)


def report(name, pcm, output):
    f0, corr = periodicity(highpass(pcm, 24))
    spec = np.abs(np.fft.rfft(pcm*np.hanning(len(pcm))))
    freqs = np.fft.rfftfreq(len(pcm), 1/rate)
    centroid = (spec*freqs).sum()/spec.sum()
    print(f'{name:12s} {len(pcm)/rate:.3f}s  peak {np.max(abs(output))/32767:.3f}  '
          f'RMS {np.std(output)/32767:.3f}  centroid {centroid:.0f} Hz  '
          f'firing {f0:.1f} Hz ({corr:.2f}) -> {f0*30:.0f} rpm')


def seam_loop(name, raw, start_times, ends, rms, low_cut, pre=(), drive=None, post=(), min_length=.45):
    """Cut a loop: correlation finds the best start/end pair, cosine joins them."""
    clean = shape(highpass(raw, low_cut), pre)
    fade = frames(.05)
    weights = .5-.5*np.cos(np.linspace(0, np.pi, fade))
    search = frames(.08)
    best = (-1, None)
    ends = ends if isinstance(ends, tuple) else (ends,)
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
            stop = stop_time-search+idx
            length = stop-start
            if corr[idx] > best[0] and length > frames(min_length) and stop+fade <= len(clean):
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


idle = read(sources/'exhaust-idle.wav')
engine = read(sources/'engine-idle.wav')
pull = read(sources/'exhaust-accel.wav')
pop = read(sources/'pop.wav')
curve = rpm_curve(pull)

# Idle: the exhaust burble carries the note; the engine-bay layer, pitched to
# the same firing frequency, adds the mechanical rattle the mod also mixes in.
idle_f0, _ = periodicity(idle, min_corr=.6)
engine_f0, _ = periodicity(engine, min_corr=.3)
print(f'idle firing: exhaust {idle_f0:.1f} Hz, engine {engine_f0:.1f} Hz')
engine = resample_poly(engine, 1000, round(1000*idle_f0/engine_f0))
n = min(len(idle), len(engine))
idle = idle[:n] + engine[:n]*(np.std(idle[:n])/np.std(engine[:n]))*.06

seam_loop('Silas-idle', idle, np.arange(.15, 1.0, .02),
          (2.45, 2.5, 2.55, 2.6, 2.65, 2.7), .16, 24,
          pre=[('peak', 140, 1.0, 1)],
          drive=(1.3, .10),
          post=[('peak', 600, 1.5, 1.2)],
          min_length=.9)

for name, target, rms_, min_len, drive, post in [
    ('Silas-low', 4290, .21, .6, (1.6, .12),
     [('low', 140, 2.5, .8), ('peak', 700, 1.2, 1.2)]),
    ('Silas-vtec', 6300, .215, .9, (1.2, .08),
     [('low', 150, 1.0, .8), ('peak', 430, 1.2, 1.2)]),
]:
    seg = flatten(pull, curve, target, center_of(curve, target))
    seam_loop(name, seg, np.arange(.4, 1.1, .02),
              (len(seg)/rate - .55, len(seg)/rate - .5, len(seg)/rate - .45), rms_, 38,
              drive=drive, post=post, min_length=min_len)

# Rev limiter pop: the single dry crackle from the mod, trimmed and rounded off.
impulse = highpass(pop, 60).copy()
impulse[:frames(.004)] *= np.linspace(0, 1, frames(.004))
impulse[-frames(.06):] *= np.cos(np.linspace(0, np.pi/2, frames(.06)))**2
pop_eq = [('peak', 350, 2.0, .9), ('high', 1800, -3.0, .7)]
save('Silas-pop', shape(saturate(impulse, 1.05, .10), pop_eq), .13, .87)
