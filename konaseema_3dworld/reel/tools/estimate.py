# Draft timing BEFORE the real voice exists (so shots can be built and previewed early).
#   python tools/estimate.py work/script.txt [words_per_second=3.1]
# work/script.txt: optional "TITLE ..." / "KEYS ..." / "ACCENT ..." rows, then one script line per row
# (a leading "[N]" shot tag is stripped). Writes work/segments.txt with guessed times and runs tools/align.py on it.
# Replace with real times once the user's voice.wav arrives - never render a final from estimated timing.
import re, sys, subprocess, os

src = sys.argv[1] if len(sys.argv) > 1 else "work/script.txt"
wps = float(sys.argv[2]) if len(sys.argv) > 2 else 3.1
head, rows, t = [], [], 0.8
for raw in open(src, encoding="utf-8"):
    ln = raw.strip()
    if not ln: continue
    if re.match(r"^(TITLE|KEYS|ACCENT) ", ln): head.append(ln); continue
    ln = re.sub(r"^\[\d+\]\s*", "", ln)
    n = len(ln.split()); d = n / wps
    rows.append(f"{len(rows)} | {t:.2f} | {t + d:.2f} | {ln}"); t += d + 0.45
os.makedirs("work", exist_ok=True)
open("work/segments.txt", "w", encoding="utf-8").write("\n".join(head + [f"DUR {t + 0.6:.2f}"] + rows) + "\n")
print(f"work/segments.txt: {len(rows)} lines, ~{t + 0.6:.1f} s (ESTIMATED)")
subprocess.run([sys.executable, os.path.join(os.path.dirname(os.path.abspath(__file__)), "align.py"), "work/segments.txt"], check=True)
