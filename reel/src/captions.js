// Clean cinematic captions: small, bottom-centre at 75% height (y = 1440), white with soft shadow, at most ONE orange highlight word.
import { ctx, spring } from './core/lib.js';
import { T } from './core/timing.js';

export const CAP = { y: 1440, size: 44, maxW: 840 };
export let ACCENT = '#FF942E';
let KEY = /^$/;
let HIDE_AFTER = 88.1;

export function setKeys(words = [], accent) {
  if (accent) ACCENT = accent;
  KEY = words.length ? new RegExp('^(' + words.map((w) => String(w).replace(/[^A-Za-z0-9']/g, '')).join('|') + ')$', 'i') : /^$/;
}
export function setCaptionCutoff(t) { HIDE_AFTER = t; }

let caps = [];
export function buildCaptions() {
  caps = []; let cur = null;
  T.words.forEach((w, i) => {
    const bare = w.w.replace(/[^A-Za-z0-9']/g, ''), prev = T.words[i - 1];
    const brk = !cur || cur.words.length >= 3 || cur.line !== w.line || /[,.?!…"]$/.test(prev?.w || '') || (cur.words.join(' ').length + bare.length > 20) || w.s - prev.e > 0.25;
    if (brk) { cur = { line: w.line, s: w.s - 0.04, words: [] }; caps.push(cur); }
    cur.words.push(w.w.replace(/["…]/g, '').replace(/\.\.\.$/, '')); cur.e = w.e;
  });
  caps.forEach((c, k) => { const n = caps[k + 1]; c.e = n ? Math.min(n.s, c.e + 0.55) : Math.min(HIDE_AFTER, T.dur); });
  return caps;
}

export const captionList = () => caps.map((c) => ({ s: c.s, e: c.e, words: [{ txt: c.words.join(' ') }] }));

export function drawCaption(t) {
  if (t >= HIDE_AFTER) return;
  const c = caps.find((c) => t >= c.s && t < c.e); if (!c) return;
  const sc = 0.90 + 0.10 * spring((t - c.s) / 0.24);
  ctx.save();
  ctx.font = `800 ${CAP.size}px Inter`;
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  const parts = c.words.map((w) => ({ w, wd: ctx.measureText(w).width }));
  const sp = 14;
  const tot = parts.reduce((a, p) => a + p.wd, 0) + sp * (parts.length - 1);
  const fit = Math.min(1, CAP.maxW / tot);
  ctx.translate(540, CAP.y);
  ctx.scale(sc * fit, sc * fit);

  // Pick at most ONE highlight word per caption group
  let hiIdx = parts.findIndex((p) => KEY.test(p.w.replace(/[^A-Za-z0-9']/g, '')));
  if (hiIdx < 0 && parts.length > 1) {
    // Highlight the longest meaningful word (>4 chars) if none in KEY
    let best = -1, bestLen = 4;
    parts.forEach((p, idx) => { const l = p.w.replace(/[^A-Za-z]/g, '').length; if (l > bestLen) { bestLen = l; best = idx; } });
    hiIdx = best;
  }

  let x = -tot / 2;
  for (let i = 0; i < parts.length; i++) {
    const p = parts[i];
    const isHi = i === hiIdx;
    // Soft cinematic drop shadow (no heavy box)
    ctx.shadowColor = 'rgba(0, 0, 0, 0.82)';
    ctx.shadowBlur = 14;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 4;
    ctx.strokeStyle = 'rgba(8, 12, 16, 0.65)';
    ctx.lineWidth = 5;
    ctx.strokeText(p.w, x, 0);
    ctx.fillStyle = isHi ? ACCENT : '#FFFFFF';
    ctx.fillText(p.w, x, 0);
    x += p.wd + sp;
  }
  ctx.restore();
}
