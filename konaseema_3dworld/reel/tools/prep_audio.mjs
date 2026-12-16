// Prepare the user's voiceover (cross-platform: PowerShell, cmd, bash). Run from the project folder (the one with index.html):
//   node tools/prep_audio.mjs "../voice.wav"
// Writes work/voice48.wav (48 kHz master), work/v16.raw (16 kHz mono for transcribe.py), data/mix.wav (-14 LUFS soundtrack).
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
const IN = process.argv[2];
if (!IN || !fs.existsSync(IN)) { console.error('usage: node tools/prep_audio.mjs voice.wav'); process.exit(1); }
fs.mkdirSync('work', { recursive: true }); fs.mkdirSync('data', { recursive: true });
const ff = (...a) => { const r = spawnSync('ffmpeg', ['-v', 'error', '-y', ...a], { stdio: 'inherit' }); if (r.status) { console.error('ffmpeg failed'); process.exit(1); } };
ff('-i', IN, '-ar', '48000', '-ac', '2', 'work/voice48.wav');
ff('-i', IN, '-ar', '16000', '-ac', '1', '-f', 's16le', 'work/v16.raw');
ff('-i', 'work/voice48.wav', '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11', '-ar', '48000', '-ac', '2', 'data/mix.wav');
const p = spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=nw=1:nk=1', 'data/mix.wav'], { encoding: 'utf8' });
console.log(`duration ${(+p.stdout).toFixed(2)} s -> put this in work/segments.txt as DUR`);
