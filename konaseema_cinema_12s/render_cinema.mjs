import { spawn } from 'node:child_process';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const THIS_DIR = path.dirname(fileURLToPath(import.meta.url));
const WORKSPACE_ROOT = path.resolve(THIS_DIR, '..');
const FRAMES_DIR = path.join(THIS_DIR, 'frames');
const FPS = 30;
const DURATION = 12.0;
const TOTAL_FRAMES = Math.round(DURATION * FPS); // 360 frames

const CHROME = [
  process.env.CHROME,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
].find((p) => p && fs.existsSync(p));

if (!CHROME) throw new Error('Chrome/Edge not found');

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

function startServer() {
  return new Promise((resolve) => {
    const srv = http.createServer((req, res) => {
      const u = decodeURIComponent(req.url.split('?')[0]);
      const f = path.join(WORKSPACE_ROOT, u === '/' ? 'konaseema_cinema_12s/index.html' : u);
      if (!f.startsWith(WORKSPACE_ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) {
        res.writeHead(404);
        res.end('Not found');
        return;
      }
      res.writeHead(200, {
        'Content-Type': MIME[path.extname(f)] || 'application/octet-stream',
        'Cache-Control': 'no-store',
      });
      fs.createReadStream(f).pipe(res);
    });
    srv.listen(0, '127.0.0.1', () => resolve(srv));
  });
}

async function main() {
  fs.mkdirSync(FRAMES_DIR, { recursive: true });
  const srv = await startServer();
  const port = srv.address().port;
  const prof = fs.mkdtempSync(path.join(os.tmpdir(), 'konaseema-cinema-'));

  const chrome = spawn(CHROME, [
    '--headless=new',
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

  let dbgPort = null;
  for (let i = 0; i < 150 && !dbgPort; i++) {
    try {
      dbgPort = fs.readFileSync(path.join(prof, 'DevToolsActivePort'), 'utf8').split('\n')[0].trim();
    } catch {
      await sleep(100);
    }
  }
  if (!dbgPort) throw new Error('Chrome DevTools port did not start');

  const targetUrl = `http://127.0.0.1:${port}/konaseema_cinema_12s/index.html?capture=1`;
  const resp = await fetch(`http://127.0.0.1:${dbgPort}/json/new?${encodeURIComponent(targetUrl)}`, { method: 'PUT' });
  const target = await resp.json();

  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });

  let id = 0;
  const pend = new Map();
  const errors = [];
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.id && pend.has(m.id)) {
      const p = pend.get(m.id);
      pend.delete(m.id);
      m.error ? p.rej(new Error(m.error.message)) : p.res(m.result);
    } else if (m.method === 'Runtime.exceptionThrown') {
      errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
    } else if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') {
      errors.push(m.params.args.map((a) => a.value ?? a.description).join(' '));
    }
  };

  const send = (method, params = {}) =>
    new Promise((res, rej) => {
      const i = ++id;
      pend.set(i, { res, rej });
      ws.send(JSON.stringify({ id: i, method, params }));
    });

  const ev = async (expression) => {
    const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
    return r.result.value;
  };

  await send('Runtime.enable');

  for (let i = 0; i < 200; i++) {
    const ready = await ev('Boolean(window.CINEMA_API && window.CINEMA_API.ready)').catch(() => false);
    if (ready) break;
    if (errors.length) throw new Error('Page error:\n' + errors.join('\n'));
    await sleep(100);
  }

  console.log(`Cinema 2.5D WebGL ready. Rendering ${TOTAL_FRAMES} frames (${DURATION}s @ ${FPS}fps, 1080x1920)...`);
  const t0 = Date.now();

  for (let f = 0; f < TOTAL_FRAMES; f++) {
    const t = f / FPS;
    const dataUrl = await ev(`window.CINEMA_API.renderAt(${t.toFixed(6)}, 'image/jpeg', 0.95)`);
    const buf = Buffer.from(dataUrl.slice(dataUrl.indexOf(',') + 1), 'base64');
    const outPath = path.join(FRAMES_DIR, `frame_${String(f).padStart(4, '0')}.jpg`);
    fs.writeFileSync(outPath, buf);
    if ((f + 1) % 60 === 0 || f === TOTAL_FRAMES - 1) {
      const elapsed = ((Date.now() - t0) / 1000).toFixed(1);
      console.log(`  Rendered ${f + 1}/${TOTAL_FRAMES} frames (${elapsed}s)`);
    }
  }

  if (errors.length) {
    console.error('WebGL console errors:', errors.join('\n'));
  }

  try { ws.close(); } catch {}
  chrome.kill('SIGKILL');
  srv.close();
  setTimeout(() => { try { fs.rmSync(prof, { recursive: true, force: true }); } catch {} }, 300);
  console.log('Done! All 360 frames saved to:', FRAMES_DIR);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
