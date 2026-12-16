# Voice + soft WEATHER sounds only (no music). Rain, wind, thunder and water rush are synthesised from filtered noise
# and placed on the same word times as the picture (data/words.json). Ducked under the voice.
#   python tools/mix_weather.py   ->  data/mix.wav
import json, os, wave
import numpy as np

SR = 48000
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VOICE = os.path.join(ROOT, 'work', 'voice48.wav')
OUT = os.path.join(ROOT, 'data', 'mix.wav')
rng = np.random.default_rng(7)

def load(path):
    with wave.open(path, 'rb') as w:
        ch, sw, sr, n = w.getnchannels(), w.getsampwidth(), w.getframerate(), w.getnframes(); raw = w.readframes(n)
    assert sw == 2 and sr == SR, (sw, sr)
    x = np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768.0
    return x.reshape(-1, 2) if ch == 2 else np.stack([x, x], 1)

voice = load(VOICE); N = len(voice); T = np.arange(N) / SR
words = json.load(open(os.path.join(ROOT, 'data', 'words.json'), encoding='utf8'))
norm = lambda s: ''.join(c for c in s.lower() if c.isalnum())
def W(word, line, n=0):
    hits = [x for x in words if x['line'] == line and norm(x['w']).startswith(norm(word))]
    return hits[n]['s']

def band(x, lo, hi):
    f = np.fft.rfftfreq(len(x), 1 / SR); X = np.fft.rfft(x)
    g = np.ones_like(f)
    if lo: g *= 1 / np.sqrt(1 + (lo / np.maximum(f, 1)) ** 4)
    if hi: g *= 1 / np.sqrt(1 + (f / hi) ** 4)
    return np.fft.irfft(X * g, n=len(x)).astype(np.float32)
def noise(lo, hi): return np.stack([band(rng.standard_normal(N).astype(np.float32), lo, hi) for _ in range(2)], 1)
def env(keys):
    """piecewise smooth envelope from [(t, gain), ...]"""
    ts = np.array([k[0] for k in keys]); gs = np.array([k[1] for k in keys])
    e = np.interp(T, ts, gs)
    return smooth(e, int(SR * 0.25))[:, None]
def smooth(x, k):
    c = np.cumsum(np.concatenate([[0.0], x.astype(np.float64)])); h = k // 2
    i0 = np.clip(np.arange(len(x)) - h, 0, len(x)); i1 = np.clip(np.arange(len(x)) + h + 1, 0, len(x))
    return ((c[i1] - c[i0]) / (i1 - i0)).astype(np.float32)
def rms(x): return float(np.sqrt(np.mean(x ** 2)) + 1e-9)

# ── beds ──
rain = noise(900, 9000); rain /= rms(rain)
drops = np.zeros((N, 2), np.float32)                      # sparse droplet ticks give it texture
idx = rng.integers(0, N, 26000); drops[idx, rng.integers(0, 2, len(idx))] = rng.uniform(0.3, 1, len(idx))
drops = np.stack([band(drops[:, c], 1800, 7000) for c in range(2)], 1); drops /= rms(drops)
rain = rain + 0.35 * drops
wind = noise(60, 650); wind /= rms(wind)
gust = (0.6 + 0.4 * np.sin(2 * np.pi * 0.21 * T) * np.sin(2 * np.pi * 0.07 * T + 1))[:, None]
wind *= gust
water = noise(180, 3200); water /= rms(water)
water *= (0.8 + 0.2 * np.sin(2 * np.pi * 3.1 * T))[:, None]

# ── where the weather is (same words as the shots) ──
L = lambda i: next(x['s'] for x in words if x['line'] == i)
rainE = env([(0, 0), (W('Modati', 4) - 0.1, 0), (W('Modati', 4) + 0.3, 0.25), (W('avuthundi', 4) + 0.6, 0.6), (W('Aakasam', 4), 0.85),
             (W('Polalu', 5), 0.75), (W('maarathayi', 5) + 0.8, 0.05), (W('Kani', 6) - 0.1, 0), (W('October', 6) - 0.2, 0.2), (W('October', 6) + 0.2, 1.0),
             (W('Avi', 7) - 0.6, 0.9), (W('Avi', 7), 0), (W('Monsoon', 12) - 0.15, 0), (W('Monsoon', 12) + 0.15, 0.75), (W('winter', 12) - 0.2, 0.6), (W('winter', 12) + 0.1, 0), (T[-1], 0)])
windE = env([(0, 0.18), (3.4, 0.18), (3.6, 0), (W('Kani', 6) - 0.1, 0), (W('kaadu', 6) + 0.5, 0.55), (W('October', 6), 0.7), (W('October', 6) + 0.3, 1.1),
             (W('padagottagalaadu', 6) + 1.0, 0.9), (W('Avi', 7) - 0.3, 0.5), (W('Avi', 7) + 0.2, 0.06), (W('Sankranti', 7), 0.04), (W('Sankranti', 7) + 0.2, 0), (T[-1], 0)])
waterE = env([(0, 0), (W('open', 3), 0), (W('open', 3) + 0.4, 0.9), (W('Neeru', 3), 0.8), (W('Konaseema', 3) + 0.4, 0.25), (W('cheruthundi', 3) + 1.5, 0),
              (W('canal', 4) - 0.1, 0), (W('canal', 4) + 0.3, 0.35), (W('Buradalo', 5) - 0.1, 0.2), (W('Buradalo', 5), 0),
              (W('Godavari', 9), 0), (W('Godavari', 9) + 0.5, 0.65), (W('January', 9) - 0.2, 0.4), (W('istharu', 9) + 1.0, 0.15), (W('Ide', 10), 0), (T[-1], 0)])

def thunder(t0, k=1.0, far=False):
    out = np.zeros((N, 2), np.float32); i0 = int(t0 * SR); L2 = int(SR * (3.2 if not far else 2.6)); i1 = min(N, i0 + L2); n = i1 - i0
    if n <= 0: return out
    tt = np.arange(n) / SR
    rumble = np.stack([band(rng.standard_normal(n).astype(np.float32), 25, 160) for _ in range(2)], 1); rumble /= rms(rumble)
    rumble *= (np.exp(-tt / 1.1) * (1 - np.exp(-tt / 0.08)) * (1 + 0.5 * np.sin(2 * np.pi * 2.3 * tt)))[:, None]
    seg = rumble * 0.9
    if not far:
        crack = np.stack([band(rng.standard_normal(n).astype(np.float32), 700, 6000) for _ in range(2)], 1); crack /= rms(crack)
        seg += crack * np.exp(-tt / 0.09)[:, None] * 0.55
    out[i0:i1] = seg * k; return out
th = thunder(W('kaadu', 6) + 0.2, 0.5, far=True) + thunder(W('cyclones', 6) + 0.05, 1.0) + thunder(W('vastayi', 6) + 0.9, 0.8) + thunder(W('tuphaanu', 6) + 0.3, 0.45, far=True)

# ── levels (soft: weather sits well under the voice) ──
G = 10 ** (-27 / 20)
sfx = G * (rain * rainE * 0.9 + wind * windE * 0.8 + water * waterE * 0.7) + 10 ** (-20 / 20) * th
# duck under speech
ve = smooth(np.abs(voice).mean(1), int(SR * 0.12))
duck = 1 - 0.45 * np.clip(ve / (np.percentile(ve, 90) + 1e-9), 0, 1)
sfx *= duck[:, None].astype(np.float32)
fade = np.clip(np.minimum(T / 0.3, (T[-1] - T) / 0.6), 0, 1)[:, None]
mix = voice + sfx * fade
peak = np.abs(mix).max(); mix *= 0.89 / peak
with wave.open(OUT, 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(mix, -1, 1) * 32767).astype(np.int16).tobytes())
print(f'{OUT}  {N / SR:.2f} s  voice + weather (rain/wind/thunder/water), no music · peak {20 * np.log10(np.abs(mix).max()):.1f} dB')
