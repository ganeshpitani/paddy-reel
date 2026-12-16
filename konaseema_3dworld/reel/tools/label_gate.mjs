// LABEL GATE — one frame shortly after every floating label pops, tiled into one grid to read before any full render.
//   node tools/label_gate.mjs "11.2,15.1,28.3" [review/label_gate.jpg]
// Times = each label's pop word time + 0.5..1 s. Then open the grid and check every label: fully inside the frame,
// readable at phone size, not on top of another label or a face, not hidden behind terrain (references/LESSONS.md §1).
// Cross-platform (no bash, no ffmpeg glob).
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
const times = (process.argv[2] || '').split(',').map((s) => s.trim()).filter(Boolean);
const out = process.argv[3] || 'review/label_gate.jpg';
if (!times.length) { console.error('usage: node tools/label_gate.mjs "t1,t2,..." [out.jpg]'); process.exit(1); }
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'label-gate-'));
const r = spawnSync(process.execPath, ['tools/capture.mjs', 'frames', tmp, times.join(',')], { stdio: 'inherit' });
if (r.status) process.exit(r.status);
const files = fs.readdirSync(tmp).filter((f) => f.endsWith('.jpg')).sort((a, b) => parseFloat(a.slice(1)) - parseFloat(b.slice(1)));
files.forEach((f, i) => fs.renameSync(path.join(tmp, f), path.join(tmp, `s${String(i).padStart(3, '0')}.jpg`)));
const cols = Math.min(8, files.length), rows = Math.ceil(files.length / cols);
fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
const f = spawnSync('ffmpeg', ['-v', 'error', '-y', '-i', path.join(tmp, 's%03d.jpg'), '-vf', `scale=270:480,tile=${cols}x${rows}:padding=4`, '-frames:v', '1', out], { stdio: 'inherit' });
fs.rmSync(tmp, { recursive: true, force: true });
if (f.status) process.exit(f.status);
console.log(`${out}  (${files.length} label frames: ${times.join(', ')}) — open it and check every label`);
