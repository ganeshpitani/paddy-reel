# Cinematic Folk Score + Layered SFX + Voice Mix Master (-14 LUFS) for Tholakari_Dalwa_Konaseema_v3_cinematic
import os, wave, subprocess
import numpy as np

SR = 48000
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VOICE_PATH = os.path.join(ROOT, "work", "voice48.wav")
RAW_MIX = os.path.join(ROOT, "work", "mix_v3_raw.wav")
OUT_MIX = os.path.join(ROOT, "data", "mix.wav")

def load_wav(path):
    with wave.open(path, "rb") as w:
        ch, sw, sr, n = w.getnchannels(), w.getsampwidth(), w.getframerate(), w.getnframes()
        raw = w.readframes(n)
    data = np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768.0
    if ch == 2:
        data = data.reshape(-1, 2)
    else:
        data = np.stack([data, data], axis=1)
    return data, sr

def save_wav(path, stereo, sr=SR):
    clipped = np.clip(stereo, -0.99, 0.99)
    pcm = (clipped * 32767.0).astype(np.int16)
    with wave.open(path, "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(sr)
        w.writeframes(pcm.tobytes())

def lowpass_1pole(x, cutoff_hz):
    # Fast vectorized exponential smoothing via FFT-domain 1st-order filter
    n = len(x)
    freqs = np.fft.rfftfreq(n, 1.0 / SR)
    H = 1.0 / (1.0 + 1j * (freqs / max(cutoff_hz, 1.0)))
    return np.fft.irfft(np.fft.rfft(x) * H, n=n).astype(np.float32)

def bandpass(x, f_lo, f_hi):
    n = len(x)
    freqs = np.fft.rfftfreq(n, 1.0 / SR)
    H = (1.0 / (1.0 + (f_lo / np.maximum(freqs, 1.0)) ** 4)) * (1.0 / (1.0 + (freqs / max(f_hi, 1.0)) ** 4))
    return np.fft.irfft(np.fft.rfft(x) * H, n=n).astype(np.float32)

def add_seg(buf, t0, sig, pan=0.0, gain=1.0):
    i0 = int(t0 * SR)
    if i0 >= len(buf): return
    i1 = min(len(buf), i0 + len(sig))
    seg = sig[: i1 - i0] * gain
    gl = np.sqrt(0.5 * (1.0 - pan))
    gr = np.sqrt(0.5 * (1.0 + pan))
    buf[i0:i1, 0] += seg * gl
    buf[i0:i1, 1] += seg * gr

def flute_note(freq, dur, amp=0.18):
    n = int(dur * SR)
    t = np.linspace(0, dur, n, endpoint=False, dtype=np.float32)
    vib = 1.0 + 0.009 * np.sin(2 * np.pi * 5.2 * t) * np.minimum(1.0, t / 0.25)
    ph = 2 * np.pi * np.cumsum(freq * vib) / SR
    sig = 0.72 * np.sin(ph) + 0.22 * np.sin(2 * ph) + 0.06 * np.sin(3 * ph)
    # Breathy bamboo air noise
    breath = bandpass(np.random.randn(n).astype(np.float32), freq * 1.4, freq * 3.8) * 0.08
    env = np.minimum(1.0, t / 0.09) * np.minimum(1.0, (dur - t) / 0.14)
    return (sig + breath) * env * amp

def nadaswaram_note(freq, dur, amp=0.14):
    n = int(dur * SR)
    t = np.linspace(0, dur, n, endpoint=False, dtype=np.float32)
    # Expressive gamaka vibrato
    vib = 1.0 + 0.015 * np.sin(2 * np.pi * 6.0 * t) * np.minimum(1.0, t / 0.18)
    ph = 2 * np.pi * np.cumsum(freq * vib) / SR
    # Rich double-reed harmonics
    sig = (0.45 * np.sin(ph) + 0.34 * np.sin(2 * ph) + 0.24 * np.sin(3 * ph) +
           0.15 * np.sin(4 * ph) + 0.09 * np.sin(5 * ph))
    sig = lowpass_1pole(sig, 2400.0)
    env = np.minimum(1.0, t / 0.06) * np.minimum(1.0, (dur - t) / 0.10)
    return sig * env * amp

def dappu_hit(dur=0.22, pitch=125.0, accent=1.0):
    n = int(dur * SR)
    t = np.linspace(0, dur, n, endpoint=False, dtype=np.float32)
    f = pitch * (1.0 + 0.65 * np.exp(-t * 28.0))
    ph = 2 * np.pi * np.cumsum(f) / SR
    body = np.sin(ph) * np.exp(-t * 14.0)
    slap = bandpass(np.random.randn(n).astype(np.float32), 700, 3200) * np.exp(-t * 48.0) * 0.55
    return (body + slap) * 0.28 * accent

def temple_bell(freq=660.0, dur=2.8, amp=0.16):
    n = int(dur * SR)
    t = np.linspace(0, dur, n, endpoint=False, dtype=np.float32)
    sig = (0.55 * np.sin(2 * np.pi * freq * t) * np.exp(-t * 1.3) +
           0.30 * np.sin(2 * np.pi * freq * 2.02 * t) * np.exp(-t * 2.1) +
           0.18 * np.sin(2 * np.pi * freq * 2.98 * t) * np.exp(-t * 3.2) +
           0.10 * np.sin(2 * np.pi * freq * 4.15 * t) * np.exp(-t * 4.5))
    env = np.minimum(1.0, t / 0.008)
    return sig * env * amp

def thunder_crack(dur=2.6, amp=0.55):
    n = int(dur * SR)
    t = np.linspace(0, dur, n, endpoint=False, dtype=np.float32)
    raw = np.random.randn(n).astype(np.float32)
    crack = bandpass(raw, 220, 1800) * np.exp(-t * 9.0) * 0.6
    rumble = lowpass_1pole(raw, 130.0) * np.exp(-t * 1.25) * 1.4
    return (crack + rumble) * amp

def sickle_cut(dur=0.25, amp=0.22):
    n = int(dur * SR)
    t = np.linspace(0, dur, n, endpoint=False, dtype=np.float32)
    raw = np.random.randn(n).astype(np.float32)
    swish = bandpass(raw, 1800, 6200) * np.exp(-t * 16.0)
    return swish * amp

def main():
    np.random.seed(42)
    voice, sr = load_wav(VOICE_PATH)
    assert sr == SR
    N = len(voice)
    dur = N / SR
    t = np.linspace(0, dur, N, endpoint=False, dtype=np.float32)

    music = np.zeros((N, 2), dtype=np.float32)
    sfx = np.zeros((N, 2), dtype=np.float32)

    # ── 1. Warm Tanpura + Orchestral String Pad Drone (D major pentatonic / Mohanam Raga: D4, E4, F#4, A4, B4, D5) ──
    # Mood intensity curve: gentle struggle -> rising hope -> storm tension -> soaring golden triumph -> warm calm -> proud climax
    pad_env = np.ones(N, dtype=np.float32) * 0.22
    pad_env += 0.14 * np.clip((t - 14.0) / 8.0, 0, 1)                 # rises at barrage
    pad_env -= 0.16 * np.exp(-((t - 41.2) / 3.8) ** 2)                # drops into tension during cyclone
    pad_env += 0.20 * np.clip((t - 45.0) / 4.0, 0, 1)                 # warm swell at golden harvest
    pad_env -= 0.14 * np.exp(-((t - 53.8) / 2.6) ** 2)                # intimate breath of rest
    pad_env += 0.18 * np.clip((t - 64.0) / 8.0, 0, 1)                 # soaring climax
    pad_env *= np.clip((dur - t) / 1.8, 0, 1)

    # Root D2 (73.42), A2 (110.0), D3 (146.83), F#3 (185.00), A3 (220.00)
    # Shift to minor/tension (D-F-A) during cyclone (37.9-44.8s)
    storm_mask = np.clip(1.0 - np.abs(t - 41.3) / 3.8, 0, 1)
    f_third = 185.00 * (1.0 - storm_mask) + 174.61 * storm_mask
    ph3 = 2 * np.pi * np.cumsum(f_third) / SR

    pad_l = (0.35 * np.sin(2 * np.pi * 73.42 * t) +
             0.28 * np.sin(2 * np.pi * 146.83 * t + 0.2 * np.sin(0.4 * t)) +
             0.22 * np.sin(ph3) +
             0.18 * np.sin(2 * np.pi * 220.0 * t)) * pad_env * 0.20
    pad_r = (0.35 * np.sin(2 * np.pi * 73.42 * t + 0.5) +
             0.28 * np.sin(2 * np.pi * 110.0 * t) +
             0.22 * np.sin(ph3 + 0.6) +
             0.18 * np.sin(2 * np.pi * 220.5 * t)) * pad_env * 0.20
    music[:, 0] += pad_l
    music[:, 1] += pad_r

    # ── 2. Lyrical Bamboo Flute Phrases (Mohanam Raga: D5=587.3, E5=659.3, F#5=740.0, A5=880.0, B5=987.8) ──
    flute_phrases = [
        # Scene 1-2: hopeful awakening
        (4.5, 587.3, 1.1), (5.7, 659.3, 0.9), (6.7, 740.0, 1.3),
        (10.5, 880.0, 0.9), (11.5, 740.0, 1.0), (12.6, 659.3, 1.2),
        # Scene 4: water spreading joy
        (24.0, 587.3, 0.8), (24.9, 740.0, 0.9), (25.9, 880.0, 1.1), (27.1, 740.0, 1.0),
        # Scene 8: quiet intimate dawn breath of rest
        (51.8, 587.3, 1.4), (53.3, 659.3, 1.2), (54.6, 740.0, 1.5),
        # Scene 9: Dalwa calm clear skies
        (58.5, 740.0, 1.0), (59.6, 880.0, 1.1), (60.8, 987.8, 1.2), (62.1, 880.0, 1.3),
        # Scene 12: warm closing resolution
        (83.2, 880.0, 1.2), (84.5, 740.0, 1.2), (85.8, 659.3, 1.3), (87.2, 587.3, 2.0),
    ]
    for ts, f, d in flute_phrases:
        add_seg(music, ts, flute_note(f, d, amp=0.14), pan=-0.22)

    # ── 3. Celebratory Nadaswaram Motif (Barrage Release, Golden Harvest, Second Harvest Climax) ──
    nada_phrases = [
        # Scene 3: barrage gates open!
        (16.2, 587.3, 0.7), (17.0, 740.0, 0.8), (17.9, 880.0, 1.1), (19.1, 987.8, 1.2),
        # Scene 7: Sankranti golden harvest!
        (45.4, 587.3, 0.6), (46.1, 659.3, 0.6), (46.8, 740.0, 0.9), (47.8, 880.0, 1.0),
        (49.1, 987.8, 0.9), (50.1, 1174.7, 1.1),
        # Scene 10-11: Dalwa pride & full-circle climax!
        (66.2, 740.0, 0.8), (67.1, 880.0, 0.9), (68.1, 987.8, 1.1), (69.3, 1174.7, 1.3),
        (74.2, 587.3, 0.8), (75.1, 740.0, 0.8), (76.0, 880.0, 1.0), (77.1, 987.8, 1.1), (78.3, 1174.7, 1.6),
    ]
    for ts, f, d in nada_phrases:
        add_seg(music, ts, nadaswaram_note(f, d, amp=0.11), pan=0.24)

    # ── 4. Energetic Folk Dappu Percussion (Monsoon Joy, Sankranti, Second Harvest Climax) ──
    def add_dappu_groove(t_start, t_end, bpm=116, gain=0.65):
        beat = 60.0 / bpm
        cur = t_start
        idx = 0
        while cur < t_end:
            accent = 1.0 if idx % 4 == 0 else (0.72 if idx % 2 == 0 else 0.45)
            pitch = 115.0 if idx % 4 == 0 else 148.0
            add_seg(music, cur, dappu_hit(0.20, pitch, accent), pan=(-0.15 if idx % 2 == 0 else 0.15), gain=gain)
            cur += beat * 0.5
            idx += 1

    add_dappu_groove(18.5, 25.0, bpm=112, gain=0.45)
    add_dappu_groove(30.5, 37.5, bpm=118, gain=0.52)
    add_dappu_groove(45.5, 51.2, bpm=120, gain=0.58)
    add_dappu_groove(65.5, 79.8, bpm=122, gain=0.62)

    # ── 5. Temple Bells (Sankranti celebration & closing payoff) ──
    for ts, f in [(49.0, 660.0), (50.2, 880.0), (70.4, 740.0), (82.8, 587.3), (85.6, 880.0)]:
        add_seg(sfx, ts, temple_bell(f, 2.8, amp=0.14), pan=0.18)

    # ── 6. Layered Environmental SFX (Wind, Barrage Torrent, Rain, Thunder, Sickle Cuts) ──
    white = np.random.randn(N).astype(np.float32)
    wind_bed = bandpass(white, 160, 720)
    rain_bed = bandpass(np.random.randn(N).astype(np.float32), 900, 6800)
    water_bed = bandpass(np.random.randn(N).astype(np.float32), 240, 2400)

    # Dry wind in Scene 1 (0–4.8s) + Cyclone howling wind in Scene 6 (37.9–44.8s)
    w_env = (0.14 * np.exp(-((t - 2.2) / 2.2) ** 2) +
             0.38 * np.clip(1.0 - np.abs(t - 41.3) / 3.6, 0, 1) * (0.75 + 0.25 * np.sin(t * 2.1)))
    sfx[:, 0] += wind_bed * w_env
    sfx[:, 1] += np.roll(wind_bed, 420) * w_env

    # Heavy barrage torrent (15.5–25.0s) + gentle Dalwa canal flow (56.6–63.0s)
    wat_env = (0.34 * np.clip(1.0 - np.abs(t - 20.0) / 4.8, 0, 1) +
               0.14 * np.clip(1.0 - np.abs(t - 59.5) / 3.6, 0, 1))
    sfx[:, 0] += water_bed * wat_env
    sfx[:, 1] += np.roll(water_bed, 310) * wat_env

    # Monsoon rain (29.5–37.8s) + Cyclone sideways rain (37.9–44.8s) + Cycle morph rain (73.2–75.5s)
    r_env = (0.20 * np.clip(1.0 - np.abs(t - 33.6) / 4.4, 0, 1) +
             0.30 * np.clip(1.0 - np.abs(t - 41.3) / 3.6, 0, 1) +
             0.16 * np.clip(1.0 - np.abs(t - 74.2) / 1.4, 0, 1))
    sfx[:, 0] += rain_bed * r_env
    sfx[:, 1] += np.roll(rain_bed, 250) * r_env

    # Thunder cracks synced to Scene 6 lightning flashes!
    for ts in [39.35, 41.35, 43.05, 44.15]:
        add_seg(sfx, ts, thunder_crack(2.4, amp=0.42), pan=np.random.uniform(-0.35, 0.35))

    # Sickle harvest cuts in Scene 7 (46.8–48.9s)
    for ts in [46.9, 47.4, 47.9, 48.4]:
        add_seg(sfx, ts, sickle_cut(0.22, amp=0.20), pan=np.random.uniform(-0.2, 0.2))

    # ── 7. Intelligent Sidechain Ducking under Telugu Narration ──
    v_mono = np.abs(voice[:, 0]) + np.abs(voice[:, 1])
    v_env = lowpass_1pole(v_mono, 4.0)
    duck = np.clip(1.0 - v_env * 2.2, 0.42, 1.0)[:, None]

    mix = voice * 1.05 + music * duck * 0.72 + sfx * duck * 0.65
    # Soft limiter prevent clipping before loudnorm
    peak = np.max(np.abs(mix)) + 1e-6
    if peak > 0.94:
        mix *= 0.94 / peak

    save_wav(RAW_MIX, mix, SR)
    print(f"Wrote raw mix: {RAW_MIX} ({dur:.2f}s)")

    # Master to -14 LUFS via ffmpeg loudnorm
    cmd = [
        "ffmpeg", "-v", "error", "-y", "-i", RAW_MIX,
        "-af", "loudnorm=I=-14:TP=-1.5:LRA=11",
        "-ar", str(SR), "-ac", "2", OUT_MIX,
    ]
    subprocess.run(cmd, check=True)
    print(f"Mastered -14 LUFS mix: {OUT_MIX}")

if __name__ == "__main__":
    main()
