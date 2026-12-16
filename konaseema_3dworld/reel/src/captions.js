// Captions: 1-3 words at a time, word-synced, bold white with a dark edge; key words glow in the accent colour. Spring pop on entry.
// KEY words come from script.json "keys": ["royyalu", "dabbulu", ...] (bare words, case-insensitive). ACCENT = highlight colour.
import { ctx, clamp, spring } from './core/lib.js';
import { T } from './core/timing.js';
export const CAP = { y: 1500, size: 58, maxW: 760 };
export let ACCENT = '#FF9A4A';
let KEY = /^$/;
export function setKeys(words = [], accent) { if (accent) ACCENT = accent; KEY = words.length ? new RegExp('^(' + words.map((w) => String(w).replace(/[^A-Za-z0-9']/g, '')).join('|') + ')$', 'i') : /^$/; }
let caps = [];
export function buildCaptions() {
  caps = []; let cur = null;
  T.words.forEach((w, i) => {
    const bare = w.w.replace(/[^A-Za-z0-9']/g, ''), prev = T.words[i - 1];
    const brk = !cur || cur.words.length >= 3 || cur.line !== w.line || /[,.?!…"]$/.test(prev?.w || '') || (cur.words.join(' ').length + bare.length > 15) || w.s - prev.e > 0.25;
    if (brk) { cur = { line: w.line, s: w.s - 0.04, words: [] }; caps.push(cur); }
    cur.words.push(w.w.replace(/["…]/g, '').replace(/\.\.\.$/, '')); cur.e = w.e;
  });
  caps.forEach((c, k) => { const n = caps[k + 1]; c.e = n ? Math.min(n.s, c.e + 0.6) : T.dur; });
  return caps;
}
export const captionList = () => caps.map((c) => ({ s: c.s, e: c.e, words: [{ txt: c.words.join(' ') }] }));
export function drawCaption(t) {
  const c = caps.find((c) => t >= c.s && t < c.e); if (!c) return;
  const sc = 0.82 + 0.18 * spring((t - c.s) / 0.32);
  ctx.save(); ctx.font = `900 ${CAP.size}px Inter`; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  const parts = c.words.map((w) => ({ w, wd: ctx.measureText(w).width })), sp = 18, tot = parts.reduce((a, p) => a + p.wd, 0) + sp * (parts.length - 1);
  const fit = Math.min(1, CAP.maxW / tot); ctx.translate(540, CAP.y); ctx.scale(sc * fit, sc * fit);
  let x = -tot / 2;
  for (const p of parts) {
    const key = KEY.test(p.w.replace(/[^A-Za-z0-9']/g, ''));
    ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillText(p.w, x + 3, 6);
    ctx.lineWidth = 11; ctx.strokeStyle = '#10141A'; ctx.strokeText(p.w, x, 0);
    ctx.fillStyle = key ? ACCENT : '#FFFFFF'; ctx.fillText(p.w, x, 0);
    x += p.wd + sp;
  }
  ctx.restore();
}
