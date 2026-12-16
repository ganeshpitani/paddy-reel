# Word timestamps for the voiceover with faster-whisper (CPU, int8).
#   python tools/transcribe.py work/v16.raw en work/words_en.json
# Use language "en" even for Tanglish: Whisper writes the Telugu words phonetically in Latin letters and the
# timestamps are good. The text will be wrong in places - only the TIMES matter. You map them onto the real
# script by hand in work/segments.txt (see tools/align.py).
import sys, json
import numpy as np
from faster_whisper import WhisperModel

src, lang, out = sys.argv[1], sys.argv[2], sys.argv[3]
m = WhisperModel("medium", device="cpu", compute_type="int8")
audio = np.fromfile(src, dtype=np.int16).astype(np.float32) / 32768.0
segs, info = m.transcribe(audio, language=lang, word_timestamps=True, vad_filter=False, beam_size=5)
res = []
for s in segs:
    res.append({"s": s.start, "e": s.end, "text": s.text, "words": [{"w": w.word, "s": w.start, "e": w.end} for w in s.words]})
    print(f"{s.start:6.2f}-{s.end:6.2f} {s.text}", flush=True)
json.dump(res, open(out, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
