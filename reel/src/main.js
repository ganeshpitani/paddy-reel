// Boot: fonts → timing → engine → captions → shots. draw(t) is a pure function of film time t. window.OP drives capture.
import { W, H, setCtx, ctx, clamp } from './core/lib.js';
import { T, loadTiming } from './core/timing.js';
import { buildCaptions, drawCaption, captionList, setKeys } from './captions.js';
import { makeEngine, RES, AA } from './core/engine.js';
import { buildShots } from './shots.js';

const cv = document.getElementById('cv'), GL = document.getElementById('gl');
setCtx(cv.getContext('2d'));
const OP = (window.OP = { ready: false });
function draw(t) {
  t = clamp(t, 0, T.dur - 1e-4); window.__T = t;
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1;
  const S = OP._shots; let i = S.length - 1; while (i > 0 && S[i].at > t) i--;
  const sh = S[i], end = i < S.length - 1 ? S[i + 1].at : T.dur, d = end - sh.at, lt = t - sh.at;
  const blit = () => ctx.drawImage(GL, 0, 0, W, H);
  ctx.save(); sh.draw(lt, d, t, blit); ctx.restore();
  // Cinematic transitions: warm light-leak flash, subtle match-cut glow, or clean cut
  const tr = sh.trans || 'cut';
  if (lt < 0.24 && i > 0) {
    const k = 1 - lt / 0.24;
    if (tr === 'leak') {
      const gr = ctx.createRadialGradient(W * 0.2, H * 0.25, 40, W * 0.5, H * 0.5, H * 0.85);
      gr.addColorStop(0, `rgba(255, 198, 96, ${0.65 * k * k})`);
      gr.addColorStop(0.5, `rgba(255, 128, 42, ${0.32 * k * k})`);
      gr.addColorStop(1, 'rgba(255, 100, 30, 0)');
      ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
    } else if (tr === 'flash') {
      ctx.fillStyle = `rgba(255, 244, 220, ${0.38 * k * k})`; ctx.fillRect(0, 0, W, H);
    } else if (tr === 'storm') {
      ctx.fillStyle = `rgba(210, 232, 255, ${0.42 * k * k})`; ctx.fillRect(0, 0, W, H);
    }
  }
  const fade = Math.min(clamp(t / 0.35), clamp((T.dur - t) / 0.45));
  if (fade < 1) { ctx.fillStyle = '#070B0E'; ctx.globalAlpha = 1 - fade; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
  drawCaption(t);
}
(async () => {
  try {
    await document.fonts.load('900 100px Inter'); await document.fonts.load('800 100px Inter');
    await loadTiming();
    const SCRIPT = await fetch('script.json', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : {})).catch(() => ({}));
    setKeys(SCRIPT.keys || [], SCRIPT.accent); buildCaptions(); if (SCRIPT.title) document.title = SCRIPT.title;
    GL.width = Math.round(1080 * RES); GL.height = Math.round(1920 * RES);
    const E = makeEngine(GL, { w: GL.width, h: GL.height, samples: AA });
    const { shots, cues } = buildShots(E);
    shots.sort((a, b) => a.at - b.at); OP._shots = shots;
    OP.duration = () => T.dur; OP.draw = draw;
    OP.frame = (t, q = 0.92) => { draw(t); return cv.toDataURL('image/jpeg', q); };
    OP.shots = () => shots.map((s, i) => ({ id: s.id, at: +s.at.toFixed(3), end: +(i < shots.length - 1 ? shots[i + 1].at : T.dur).toFixed(3), note: s.note || '' }));
    OP.captions = () => captionList().map((c) => ({ s: +c.s.toFixed(3), e: +c.e.toFixed(3), text: c.words[0].txt }));
    OP.cues = () => cues.slice().sort((a, b) => a.t - b.t);
    OP.beats = () => (OP._beats ? OP._beats() : []);
    OP.ready = true;
    const q = new URLSearchParams(location.search);
    if (!q.has('capture')) {
      if (q.has('t')) draw(+q.get('t'));
      else { const audio = new Audio('data/mix.wav'); let t0 = null; const btn = document.getElementById('play'); btn.hidden = false;
        btn.onclick = () => { btn.hidden = true; t0 = performance.now(); audio.currentTime = 0; audio.play().catch(() => {}); };
        const loop = (now) => { const t = t0 == null ? 0 : (now - t0) / 1000; draw(t); if (t0 != null && t > T.dur) { t0 = null; btn.hidden = false; } requestAnimationFrame(loop); }; requestAnimationFrame(loop); }
    }
  } catch (e) { OP.bootError = String((e && e.stack) || e); console.error(e); }
})();
