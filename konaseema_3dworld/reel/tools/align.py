# Real script text + phrase times -> data/lines.json, data/words.json, script.json
#   python tools/align.py work/segments.txt
#
# work/segments.txt (UTF-8). One phrase per row, split wherever the speaker pauses. Times come from the
# whisper output (work/words_en.json): start of the phrase's first word, end of its last word.
#   TITLE Godavari Shrimp Revolution
#   DUR 81.93
#   KEYS royyalu dabbulu virus vannamei
#   ACCENT #FF9A4A
#   0 | 0.88 | 5.03 | Bhimavaram lo farmers, vari panta aapesi... polam lo royyalu penchadam start chesaru.
#   1 | 5.55 | 6.15 | Enduku?
#   1 | 6.30 | 10.03 | Endukante vari kante, royyalaki chala ekkuva dabbulu vastayi.
# The first number is the SCRIPT LINE index (several phrases can share one line). Words inside a phrase are spread
# by syllable count (+ a little extra after punctuation), which lands within ~0.1 s for Tanglish.
import json, re, sys

src = sys.argv[1] if len(sys.argv) > 1 else "work/segments.txt"
TITLE, DUR, KEYS, ACCENT, SEG = "Reel", None, [], None, []
for raw in open(src, encoding="utf-8"):
    ln = raw.strip()
    if not ln or ln.startswith("#"): continue
    if ln.startswith("TITLE "): TITLE = ln[6:].strip(); continue
    if ln.startswith("DUR "): DUR = float(ln[4:]); continue
    if ln.startswith("KEYS "): KEYS = ln[5:].split(); continue
    if ln.startswith("ACCENT "): ACCENT = ln[7:].strip(); continue
    i, s, e, text = [p.strip() for p in ln.split("|", 3)]
    SEG.append((int(i), float(s), float(e), text))
if DUR is None: DUR = round(SEG[-1][2] + 0.9, 2)

def syl(w):
    w = re.sub(r"[^a-z]", "", w.lower())
    return 1 if not w else max(1, len(re.findall(r"[aeiouy]+", w)))

words, lines = [], {}
for li, s, e, text in SEG:
    ws = text.split()
    wt = [syl(w) + (0.6 if re.search(r"[,.?!…]$", w) else 0) for w in ws]
    tot, t = sum(wt), s
    for w, k in zip(ws, wt):
        d = (e - s) * k / tot
        words.append({"w": w, "line": li, "s": round(t, 3), "e": round(t + d * 0.92, 3)}); t += d
    a = lines.setdefault(li, {"i": li, "text": "", "start": s, "end": e})
    a["text"] = (a["text"] + " " + text).strip(); a["end"] = e

import os
os.makedirs("data", exist_ok=True)
json.dump({"duration": DUR, "lines": [lines[i] for i in sorted(lines)]}, open("data/lines.json", "w", encoding="utf-8"), indent=1, ensure_ascii=False)
json.dump(words, open("data/words.json", "w", encoding="utf-8"), indent=1, ensure_ascii=False)
sj = {"title": TITLE, "keys": KEYS, "lines": [{"text": lines[i]["text"]} for i in sorted(lines)]}
if ACCENT: sj["accent"] = ACCENT
json.dump(sj, open("script.json", "w", encoding="utf-8"), indent=1, ensure_ascii=False)
print(len(words), "words,", len(lines), "lines,", DUR, "s")
