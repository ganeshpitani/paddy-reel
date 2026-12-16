// Frame-exact 30fps headless Chrome -> FFmpeg capture for Konaseema HD-2D First 15s
// Zero npm packages required (Node 22+).
import { spawn, spawnSync } from 'node:child_process';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const PROJ_DIR = path.dirname(fileURLToPath(import.meta.url));
const WORKSPACE = path.resolve(PROJ_DIR, '..');
const FPS = 30;
const CHROME = [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
].find((p) => fs.existsSync(p));

const MIME = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.mjs': 'text/javascript',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.wav': 'audio/wav',
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const mode = process.argv[2] || 'all'; // 'sheet' | 'video' | 'all'

function serveWorkspace() {
  return new Promise((res) => {
    const srv = http.createServer((req, r) => {
      const u = decodeURIComponent(req.url.split('?')[0]);
      const rel = u === '/' ? 'konaseema_hd2d_15s/index.html' : u.replace(/^\/+/, '');
      const f = path.join(WORKSPACE, rel);
      if (!f.startsWith(WORKSPACE) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) {
        r.writeHead(404);
        r.end('Not found: ' + rel);
        return;
      }
      r.writeHead(200, {
        'Content-Type': MIME[path.extname(f).toLowerCase()] || 'application/octet-stream',
        'Cache-Control': 'no-store',
      });
      fs.createReadStream(f).pipe(r);
    });
    srv.listen(0, '127.0.0.1', () => res(srv));
  });
}

async function openChrome(port) {
  if (!CHROME) throw new Error('Chrome not found');
  const prof = path.join(PROJ_DIR, '_chrome_tmp');
  fs.mkdirSync(prof, { recursive: true });

  const chrome = spawn(CHROME, [
    '--headless=new',
    '--no-sandbox',
    '--disable-crash-reporter',
    '--remote-debugging-port=0',
    `--user-data-dir=${prof}`,
    '--no-first-run',
    '--no-default-browser-check',
    '--hide-scrollbars',
    '--window-size=1080,1920',
    '--ignore-gpu-blocklist',
    '--enable-unsafe-swiftshader',
    '--disable-background-timer-throttling',
    '--disable-renderer-backgrounding',
    'about:blank',
  ], { stdio: 'ignore' });

  let dbg;
  for (let i = 0; i < 160 && !dbg; i++) {
    try {
      dbg = fs.readFileSync(path.join(prof, 'DevToolsActivePort'), 'utf8').split('\n')[0].trim();
    } catch {
      await sleep(100);
    }
  }
  if (!dbg) throw new Error('Chrome DevTools port did not start');

  const pageUrl = `http://127.0.0.1:${port}/konaseema_hd2d_15s/index.html`;
  const resp = await fetch(`http://127.0.0.1:${dbg}/json/new?${encodeURIComponent(pageUrl)}`, { method: 'PUT' });
  const target = await resp.json();
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });

  let id = 0;
  const pend = new Map();
  const logs = [];
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.id && pend.has(m.id)) {
      const p = pend.get(m.id);
      pend.delete(m.id);
      m.error ? p.rej(new Error(m.error.message)) : p.res(m.result);
    } else if (m.method === 'Runtime.exceptionThrown') {
      logs.push('EXCEPTION: ' + (m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text));
    } else if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') {
      logs.push('CONSOLE ERROR: ' + m.params.args.map((a) => a.value ?? a.description).join(' '));
    }
  };

  const send = (method, params = {}) => new Promise((res, rej) => {
    const i = ++id;
    pend.set(i, { res, rej });
    ws.send(JSON.stringify({ id: i, method, params }));
  });
  const ev = async (expr) => {
    const x = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
    if (x.exceptionDetails) throw new Error(x.exceptionDetails.exception?.description || x.exceptionDetails.text);
    return x.result.value;
  };

  await send('Runtime.enable');
  for (let i = 0; ; i++) {
    const st = await ev('window.OP ? (OP.bootError ? "ERR:" + OP.bootError : OP.ready) : false').catch(() => false);
    if (st === true) break;
    if (typeof st === 'string') throw new Error('Scene boot error: ' + st + '\n' + logs.join('\n'));
    if (i > 200) throw new Error('Scene boot timeout\n' + logs.join('\n'));
    await sleep(100);
  }

  const close = () => {
    try { ws.close(); } catch {}
    try { chrome.kill('SIGKILL'); } catch {}
    setTimeout(() => { try { fs.rmSync(prof, { recursive: true, force: true }); } catch {} }, 400);
  };
  return { ev, logs, close };
}

const b64ToBuf = (d) => Buffer.from(d.slice(d.indexOf(',') + 1), 'base64');

async function main() {
  const srv = await serveWorkspace();
  const port = srv.address().port;
  const P = await openChrome(port);

  try {
    const dur = await P.ev('OP.duration()');
    console.log(`Scene ready! Duration: ${dur.toFixed(2)}s`);

    if (mode === 'sheet' || mode === 'all') {
      const tmpDir = path.join(PROJ_DIR, '_sheet_frames');
      fs.mkdirSync(tmpDir, { recursive: true });
      const times = [];
      for (let i = 0; i < 15; i++) times.push(+(0.5 + i * 1.0).toFixed(2));
      for (let i = 0; i < times.length; i++) {
        const t = times[i];
        const dataUrl = await P.ev(`OP.frame(${t}, 0.88)`);
        fs.writeFileSync(path.join(tmpDir, `f_${String(i).padStart(2, '0')}.jpg`), b64ToBuf(dataUrl));
      }
      // Tile into a crisp 5x3 contact sheet using FFmpeg
      const sheetOut = path.join(PROJ_DIR, 'konaseema_hd2d_15s_sheet.jpg');
      const ff = spawnSync('ffmpeg', [
        '-y', '-i', path.join(tmpDir, 'f_%02d.jpg'),
        '-vf', 'scale=360:640,tile=5x3:padding=8:margin=8:color=0x12151c',
        '-q:v', '3', sheetOut,
      ], { stdio: 'inherit' });
      fs.rmSync(tmpDir, { recursive: true, force: true });
      if (ff.status !== 0) throw new Error('FFmpeg sheet failed');
      console.log('Saved contact sheet ->', sheetOut);
    }

    if (mode === 'video' || mode === 'all') {
      const outMp4 = path.join(PROJ_DIR, 'Konaseema_HD2D_First15s.mp4');
      const audioSrc = path.join(WORKSPACE, 'reel', 'data', 'mix.wav');
      const hasAudio = fs.existsSync(audioSrc);
      const totalFrames = Math.round(dur * FPS);

      const ffArgs = [
        '-y',
        '-f', 'image2pipe',
        '-vcodec', 'mjpeg',
        '-r', String(FPS),
        '-i', '-',
      ];
      if (hasAudio) {
        ffArgs.push(
          '-i', audioSrc,
          '-t', dur.toFixed(3),
          '-af', `afade=t=out:st=${(dur - 0.25).toFixed(2)}:d=0.25`,
          '-c:a', 'aac',
          '-b:a', '192k',
        );
      }
      ffArgs.push(
        '-c:v', 'libx264',
        '-preset', 'medium',
        '-crf', '18',
        '-pix_fmt', 'yuv420p',
        '-movflags', '+faststart',
        outMp4,
      );

      const ff = spawn('ffmpeg', ffArgs, { stdio: ['pipe', 'inherit', 'inherit'] });
      for (let f = 0; f < totalFrames; f++) {
        const t = f / FPS;
        const dataUrl = await P.ev(`OP.frame(${t.toFixed(4)}, 0.93)`);
        const buf = b64ToBuf(dataUrl);
        if (!ff.stdin.write(buf)) {
          await new Promise((r) => ff.stdin.once('drain', r));
        }
        if (f % 45 === 0 || f === totalFrames - 1) {
          console.log(`Rendered frame ${f + 1}/${totalFrames} (t=${t.toFixed(2)}s)`);
        }
      }
      ff.stdin.end();
      const code = await new Promise((r) => ff.on('close', r));
      if (code !== 0) throw new Error(`FFmpeg video failed with code ${code}`);
      console.log('Saved MP4 ->', outMp4);
    }

    if (P.logs.length) console.log('Browser logs:\n' + P.logs.join('\n'));
  } finally {
    P.close();
    srv.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
