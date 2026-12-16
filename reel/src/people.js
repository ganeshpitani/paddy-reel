// Godavari people: painted 2D paper cut-outs (soft gouache shading, thin warm ink edge, NO white border by default — opt in with { border: 6 }) that stand in
// the realistic 3D world, turn to the camera and cast real shadows.
//   drawPerson(g, look, st)  draws into a 512 x 1024 box, feet at y 1000
//   new Person(look, { height })  .set(st) .face(cam) .at(x,y,z)
// look = { skin, hair: 'short'|'bun'|'grey'|'cap'|'net'|'turban', shirt, sleeve, lower: 'lungi'|'dhoti'|'pants'|'saree',
//          lowerCol, lowerCol2, check, towel, mustache, coat, gloves, border, sareeCol, sareeBorder, capCol }
// st   = { mood: neutral|happy|laugh|shock|sad|worried|proud|angry, look:[dx,dy], blink, talk, tears, sweat,
//          armL/armR: [shoulder°, elbow°] (0 = hanging, + = out/up), walk (phase, radians) | null, lean°, bob, holdL/holdR }
import * as THREE from 'three';

const R = Math.PI / 180;
const EDGE = 'rgba(52,30,18,0.85)';
export function shade(hex, k) {
  const n = parseInt(hex.slice(1), 16); let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  const f = (v) => Math.max(0, Math.min(255, Math.round(k > 1 ? v + (255 - v) * (k - 1) : v * k)));
  return `rgb(${f(r)},${f(g)},${f(b)})`;
}
const dir = (a, s) => [s * Math.sin(a * R), Math.cos(a * R)];

const INK = '#24160E';
/** 2D cartoon cel paint: flat base, one hard shadow crescent (light from top-left), bold ink outline */
function paint(g, path, col, { edge = 2.5, shadow = true, k2 = 0.78, sx = -15, sy = -7 } = {}) {
  g.fillStyle = col; g.fill(path);
  if (shadow) { g.save(); g.clip(path); g.fillStyle = shade(col, k2); g.fill(path); g.translate(sx, sy); g.fillStyle = col; g.fill(path); g.translate(-sx * 0.4, -sy * 0.4 + 2); g.restore(); }
  if (edge) { g.strokeStyle = INK; g.lineWidth = Math.max(4.5, edge * 2); g.stroke(path); }
}
function checks(g, path, a, b, size = 26, x0 = 0, y0 = 0, w = 512, h = 1024) {
  g.save(); g.clip(path); g.globalAlpha = 0.55; g.fillStyle = b;
  for (let x = x0; x < x0 + w; x += size * 2) g.fillRect(x, y0, size * 0.75, h);
  for (let y = y0; y < y0 + h; y += size * 2) g.fillRect(x0, y, w, size * 0.75);
  g.globalAlpha = 0.35; g.fillStyle = a;
  for (let x = x0 + size; x < x0 + w; x += size * 2) g.fillRect(x, y0, 3, h);
  g.restore();
}

export function drawPerson(g, look = {}, st = {}) {
  const L = { skin: '#8A5A3C', hair: 'short', hairCol: '#1C1410', shirt: '#F3EFE6', sleeve: 'half', lower: 'lungi', lowerCol: '#3E5C9A', lowerCol2: '#E8E2D4', ...look };
  const S = { mood: 'neutral', look: [0, 0], blink: 0, talk: 0, armL: [6, 8], armR: [6, 8], lean: 0, bob: 0, ...st };
  g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
  g.translate(256, 1000); g.rotate((S.lean || 0) * R); g.translate(-256, -1000);
  const walk = S.walk != null, ph = S.walk || 0, by = (S.bob || 0) + (walk ? -Math.abs(Math.sin(ph)) * 10 : 0);
  g.translate(0, by);
  const cx = 256, sh = 252, waist = 480, hip = 560;
  const skin = L.skin;

  // ---------- legs / feet ----------
  const foot = (x, y, s) => { const p = new Path2D(); p.ellipse(x + s * 8, y - 8, 30, 13, 0, 0, Math.PI * 2); paint(g, p, shade(skin, 0.8), { edge: 2 });
    if (L.lower !== 'saree') { g.strokeStyle = '#3A2418'; g.lineWidth = 5; g.beginPath(); g.moveTo(x - 20 + s * 8, y - 2); g.lineTo(x + 36 + s * 8, y - 2); g.stroke(); } };
  const swing = (s) => (walk ? Math.sin(ph + (s > 0 ? Math.PI : 0)) : 0);
  if (L.lower === 'pants') {
    for (const s of [-1, 1]) {
      const a = swing(s) * 18, kx = cx + s * 36 + Math.sin(a * R) * 190, ky = hip + 200, fx = kx + Math.sin(a * R * 0.6) * 200, fy = 996 - Math.max(0, -Math.cos(ph + (s > 0 ? Math.PI : 0))) * (walk ? 26 : 0);
      const p = new Path2D(); p.moveTo(cx + s * 4, hip - 10); p.lineTo(cx + s * 70, hip - 10); p.lineTo(kx + s * 30, ky); p.lineTo(fx + s * 26, fy - 22); p.lineTo(fx - s * 26, fy - 22); p.lineTo(kx - s * 26, ky); p.closePath();
      paint(g, p, L.lowerCol, { edge: 2.5 }); const f = new Path2D(); f.ellipse(fx + s * 10, fy - 10, 36, 16, 0, 0, Math.PI * 2); paint(g, f, '#2B2522', { edge: 2 });
    }
  } else {
    for (const s of [-1, 1]) { const a = swing(s); const x = cx + s * 34 + a * 40, lift = walk ? Math.max(0, -Math.cos(ph + (s > 0 ? Math.PI : 0))) * 24 : 0;
      const p = new Path2D(); p.roundRect(x - 15, 900 - lift, 30, 96, 12); paint(g, p, skin, { edge: 2 }); foot(x, 1000 - lift, s); }
  }

  if (L.lower === 'pants') { const hp = new Path2D(); hp.moveTo(cx - 76, waist - 8); hp.lineTo(cx + 76, waist - 8); hp.lineTo(cx + 78, hip + 26); hp.quadraticCurveTo(cx, hip + 44, cx - 78, hip + 26); hp.closePath(); paint(g, hp, L.lowerCol, { edge: 2.5 });
    g.strokeStyle = shade(L.lowerCol, 0.7); g.lineWidth = 3; g.beginPath(); g.moveTo(cx, hip - 30); g.lineTo(cx, hip + 36); g.stroke(); }
  // ---------- lower garment ----------
  const sway = walk ? Math.sin(ph) * 10 : 0;
  if (L.lower === 'lungi' || L.lower === 'dhoti') {
    const p = new Path2D(); const hem = L.lower === 'dhoti' ? 925 : 935;
    p.moveTo(cx - 74, waist); p.bezierCurveTo(cx - 92, 640, cx - 96 + sway, 820, cx - 104 + sway, hem);
    p.quadraticCurveTo(cx, hem + 16, cx + 104 + sway, hem); p.bezierCurveTo(cx + 96 + sway, 820, cx + 92, 640, cx + 74, waist); p.closePath();
    paint(g, p, L.lowerCol, { edge: 2.5 });
    if (L.check) checks(g, p, shade(L.lowerCol, 0.6), L.lowerCol2, 22, 0, waist);
    g.save(); g.clip(p); g.strokeStyle = shade(L.lowerCol, 0.7); g.lineWidth = 3; g.globalAlpha = 0.6;
    for (const fx of [-40, 8, 50]) { g.beginPath(); g.moveTo(cx + fx, waist + 30); g.quadraticCurveTo(cx + fx + 12, 720, cx + fx + sway * 0.6, hem); g.stroke(); }
    if (L.border) { g.globalAlpha = 1; g.fillStyle = L.border; g.fillRect(0, hem - 24, 512, 14); }
    g.restore();
    g.fillStyle = shade(L.lowerCol, 0.75); g.fillRect(cx - 74, waist - 6, 148, 16);
  }
  if (L.lower === 'saree') {
    const p = new Path2D(); p.moveTo(cx - 70, waist - 10); p.bezierCurveTo(cx - 90, 660, cx - 104 + sway, 850, cx - 112 + sway, 992);
    p.quadraticCurveTo(cx, 1004, cx + 112 + sway, 992); p.bezierCurveTo(cx + 104 + sway, 850, cx + 90, 660, cx + 70, waist - 10); p.closePath();
    paint(g, p, L.sareeCol || '#D9692E', { edge: 2.5 });
    g.save(); g.clip(p); g.fillStyle = L.sareeBorder || '#2E7A4A'; g.fillRect(0, 960, 512, 40);
    g.strokeStyle = shade(L.sareeCol || '#D9692E', 0.72); g.lineWidth = 4; g.globalAlpha = 0.7;
    for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(cx - 30 + i * 12, waist + 40); g.lineTo(cx - 40 + i * 16 + sway, 990); g.stroke(); }
    g.restore();
  }

  // ---------- torso ----------
  const torso = new Path2D();
  torso.moveTo(cx - 30, sh - 22); torso.quadraticCurveTo(cx - 84, sh - 14, cx - 88, sh + 26);
  torso.bezierCurveTo(cx - 90, 360, cx - 76, 430, cx - 74, waist + 8); torso.lineTo(cx + 74, waist + 8);
  torso.bezierCurveTo(cx + 76, 430, cx + 90, 360, cx + 88, sh + 26); torso.quadraticCurveTo(cx + 84, sh - 14, cx + 30, sh - 22); torso.closePath();
  if (L.bare) { L.banian = true; L.shirt = skin; }
  if (L.uniform) { L.shirt = L.uniform; L.sleeve = 'long'; }
  const top = L.coat || (L.lower === 'saree' ? (L.blouse || '#7A2448') : L.shirt);
  if (L.coat) { // long white coat down to the knees
    const c = new Path2D(); c.moveTo(cx - 30, sh - 22); c.quadraticCurveTo(cx - 86, sh - 14, cx - 90, sh + 26); c.bezierCurveTo(cx - 94, 450, cx - 100, 640, cx - 104, 760);
    c.lineTo(cx + 104, 760); c.bezierCurveTo(cx + 100, 640, cx + 94, 450, cx + 90, sh + 26); c.quadraticCurveTo(cx + 86, sh - 14, cx + 30, sh - 22); c.closePath();
    paint(g, c, L.coat, { edge: 2.5, k2: 0.82 }); g.strokeStyle = 'rgba(120,130,140,0.6)'; g.lineWidth = 3; g.beginPath(); g.moveTo(cx, sh); g.lineTo(cx, 760); g.stroke();
    g.fillStyle = '#9AA6B2'; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(cx + 10, 320 + i * 90, 5, 0, 7); g.fill(); }
  } else {
    paint(g, torso, top, { edge: 2.5 });
    if (L.shirtCheck) checks(g, torso, shade(top, 0.7), L.shirtCheck, 18, 0, sh - 30, 512, 300);
    if (L.uniform) { // officer's coatee: high collar, white cross-belts, gold buttons, epaulettes
      g.save(); g.clip(torso); g.strokeStyle = '#F2EEE2'; g.lineWidth = 22; g.beginPath(); g.moveTo(cx - 80, sh - 6); g.lineTo(cx + 70, waist + 8); g.stroke(); g.beginPath(); g.moveTo(cx + 80, sh - 6); g.lineTo(cx - 70, waist + 8); g.stroke();
      g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 3; g.stroke(); g.fillStyle = '#D9B24A'; g.beginPath(); g.ellipse(cx, sh + 118, 20, 16, 0, 0, 7); g.fill(); g.fillStyle = L.belt || '#1F2A44'; g.fillRect(cx - 90, waist - 22, 180, 26); g.restore();
      g.fillStyle = '#E8C45A'; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(cx + 30, sh + 30 + i * 48, 5.5, 0, 7); g.fill(); g.beginPath(); g.arc(cx - 30, sh + 30 + i * 48, 5.5, 0, 7); g.fill(); }
      for (const sd of [-1, 1]) { const e = new Path2D(); e.ellipse(cx + sd * 70, sh - 10, 34, 13, sd * 0.2, 0, 7); paint(g, e, '#D9B24A', { edge: 2, k2: 0.8 }); g.strokeStyle = '#E8C45A'; g.lineWidth = 3; for (let k = -2; k <= 2; k++) { g.beginPath(); g.moveTo(cx + sd * 70 + k * 10, sh); g.lineTo(cx + sd * 70 + k * 11, sh + 16); g.stroke(); } }
      const col2 = new Path2D(); col2.roundRect(cx - 40, sh - 34, 80, 30, 8); paint(g, col2, L.collar || '#1F2A44', { edge: 2, shadow: false });
    } else if (L.lower !== 'saree' && !L.banian) { g.strokeStyle = shade(top, 0.62); g.lineWidth = 3; g.beginPath(); g.moveTo(cx - 34, sh - 20); g.lineTo(cx, sh + 34); g.lineTo(cx + 34, sh - 20); g.stroke();
      g.beginPath(); g.moveTo(cx, sh + 34); g.lineTo(cx, waist); g.stroke(); g.fillStyle = shade(top, 0.6); for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(cx + 6, sh + 70 + i * 60, 4, 0, 7); g.fill(); }
      const pk = new Path2D(); pk.rect(cx - 66, sh + 50, 40, 44); g.strokeStyle = shade(top, 0.62); g.lineWidth = 2.5; g.stroke(pk); }
    if (L.banian && !L.bare) { g.fillStyle = skin; g.beginPath(); g.moveTo(cx - 40, sh - 22); g.quadraticCurveTo(cx, sh + 40, cx + 40, sh - 22); g.fill(); }
    if (L.bare) { g.strokeStyle = shade(skin, 0.7); g.lineWidth = 3.5; g.beginPath(); g.moveTo(cx - 52, sh + 92); g.quadraticCurveTo(cx - 24, sh + 112, cx - 4, sh + 96); g.moveTo(cx + 52, sh + 92); g.quadraticCurveTo(cx + 24, sh + 112, cx + 4, sh + 96); g.stroke();
      if (L.thin) { for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(cx - 60, sh + 130 + i * 22); g.quadraticCurveTo(cx - 30, sh + 120 + i * 22, cx - 12, sh + 128 + i * 22); g.moveTo(cx + 60, sh + 130 + i * 22); g.quadraticCurveTo(cx + 30, sh + 120 + i * 22, cx + 12, sh + 128 + i * 22); g.stroke(); } } }
    if (L.thread) { g.strokeStyle = '#F4EEDC'; g.lineWidth = 5; g.beginPath(); g.moveTo(cx - 60, sh - 10); g.lineTo(cx + 66, waist); g.stroke(); }
    if (L.jewel) { g.strokeStyle = '#E2B33C'; g.lineWidth = 9; g.beginPath(); g.ellipse(cx, sh - 4, 52, 62, 0, 0.15, Math.PI - 0.15); g.stroke(); g.fillStyle = '#C8302A'; g.beginPath(); g.arc(cx, sh + 58, 11, 0, 7); g.fill(); g.strokeStyle = '#E2B33C'; g.lineWidth = 5; g.stroke();
      g.strokeStyle = '#E2B33C'; g.lineWidth = 6; g.beginPath(); g.ellipse(cx, sh + 10, 70, 100, 0, 0.3, Math.PI - 0.3); g.stroke(); }
  }
  if (L.lower === 'saree') { // pallu: diagonal drape over the left shoulder
    const p = new Path2D(); p.moveTo(cx - 70, sh - 18); p.lineTo(cx - 20, sh - 24); p.bezierCurveTo(cx + 30, 380, cx + 70, waist, cx + 86, waist + 40);
    p.lineTo(cx - 30, waist + 30); p.bezierCurveTo(cx - 70, 420, cx - 90, 330, cx - 70, sh - 18); p.closePath();
    paint(g, p, L.sareeCol || '#D9692E', { edge: 2 }); g.save(); g.clip(p); g.strokeStyle = L.sareeBorder || '#2E7A4A'; g.lineWidth = 16; g.beginPath(); g.moveTo(cx - 20, sh - 24); g.bezierCurveTo(cx + 30, 380, cx + 70, waist, cx + 92, waist + 40); g.stroke(); g.restore();
  }
  if (L.towel) { // kanduva over the right shoulder
    const p = new Path2D(); p.moveTo(cx + 26, sh - 26); p.quadraticCurveTo(cx + 80, sh - 30, cx + 96, sh + 4); p.lineTo(cx + 88, sh + 190); p.lineTo(cx + 50, sh + 196); p.lineTo(cx + 48, sh + 10); p.quadraticCurveTo(cx + 40, sh - 6, cx + 26, sh - 10); p.closePath();
    paint(g, p, L.towel, { edge: 2 }); checks(g, p, '#fff', '#F4E9D8', 12, cx + 20, sh - 40, 100, 260);
    g.fillStyle = '#F4E9D8'; for (let i = 0; i < 6; i++) g.fillRect(cx + 52 + i * 6, sh + 194, 3, 14);
  }

  // ---------- arms ----------
  const hands = {};
  const arm = (s, [a1, a2], hold) => {
    const sx = cx + s * 72, sy = sh + 12, [ux, uy] = dir(a1, s), ex = sx + ux * 142, ey = sy + uy * 142, [fx, fy] = dir(a1 + a2, s), hx = ex + fx * 128, hy = ey + fy * 128;
    const kx = 2 * ex - (sx + hx) / 2, ky = 2 * ey - (sy + hy) / 2;                       // curve passes through the elbow
    const q = (t) => [(1 - t) ** 2 * sx + 2 * (1 - t) * t * kx + t * t * hx, (1 - t) ** 2 * sy + 2 * (1 - t) * t * ky + t * t * hy];
    const tube = (t0, t1, w, col) => { const n = 12; g.beginPath(); for (let i = 0; i <= n; i++) { const [x, y] = q(t0 + (t1 - t0) * (i / n)); i ? g.lineTo(x, y) : g.moveTo(x, y); }
      g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = INK; g.lineWidth = w + 10; g.stroke(); g.strokeStyle = col; g.lineWidth = w; g.stroke();
      g.strokeStyle = shade(col, 0.8); g.lineWidth = w * 0.35; g.save(); g.translate(s * w * 0.22, 2); g.stroke(); g.restore(); };
    const sleeveCol = L.coat || top, long = L.coat || L.sleeve === 'long';
    tube(0, 1, 28, long ? sleeveCol : skin);
    if (long) tube(0.86, 1, 26, L.gloves && L.coat ? L.gloves : skin);
    else if (!L.banian) tube(0, 0.34, 46, sleeveCol);
    // mitten hand with a thumb
    const hc = L.gloves || skin, ang = Math.atan2(fy, fx) - Math.PI / 2;
    g.save(); g.translate(hx, hy); g.rotate(ang);
    const th = new Path2D(); th.ellipse(-s * 16, 6, 9, 15, s * 0.6, 0, Math.PI * 2); paint(g, th, hc, { edge: 2, shadow: false });
    const pm = new Path2D(); pm.ellipse(0, 12, 19, 22, 0, 0, Math.PI * 2); paint(g, pm, hc, { edge: 2 });
    g.strokeStyle = INK; g.lineWidth = 3; g.beginPath(); g.moveTo(-6, 24); g.lineTo(-6, 31); g.moveTo(5, 24); g.lineTo(5, 31); g.stroke();
    g.restore();
    if (L.jewel) { const [ax, ay] = q(0.3); g.fillStyle = '#E2B33C'; g.beginPath(); g.ellipse(ax, ay, 19, 9, 0, 0, 7); g.fill(); const [wx, wy] = q(0.9); g.beginPath(); g.ellipse(wx, wy, 16, 8, 0, 0, 7); g.fill(); }
    hands[s] = { x: hx + fx * 12, y: hy + fy * 12, a: (a1 + a2) * s };
    if (hold) { g.save(); hold(g, hx + fx * 12, hy + fy * 12, (a1 + a2) * s); g.restore(); }
  };
  arm(-1, S.armL, S.holdL); arm(1, S.armR, S.holdR);

  // ---------- neck + head ----------
  const hx = cx, hy = 132;
  g.save(); g.translate(cx, 230); g.rotate((S.tilt || 0) * R); g.translate(-cx, -230);
  const neck = new Path2D(); neck.roundRect(cx - 22, 186, 44, 70, 14); paint(g, neck, shade(skin, 0.86), { edge: 0 });
  if (L.coat && L.mask) { g.fillStyle = '#8FC4E8'; g.beginPath(); g.roundRect(cx - 40, 214, 80, 34, 10); g.fill(); }
  const ear = (s) => { const p = new Path2D(); p.ellipse(hx + s * 64, hy + 6, 13, 22, 0, 0, Math.PI * 2); paint(g, p, skin, { edge: 2 }); };
  ear(-1); ear(1);
  const head = new Path2D(); head.moveTo(hx, hy - 88); head.bezierCurveTo(hx + 72, hy - 88, hx + 70, hy + 20, hx + 52, hy + 58);
  head.quadraticCurveTo(hx, hy + 104, hx - 52, hy + 58); head.bezierCurveTo(hx - 70, hy + 20, hx - 72, hy - 88, hx, hy - 88); head.closePath();
  paint(g, head, skin, { lightX: hx - 60, darkX: hx + 70, top: hy - 60, bot: hy + 80, edge: 2.5, k1: 1.08, k2: 0.8 });
  g.fillStyle = 'rgba(200,80,60,0.18)'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(hx + s * 34, hy + 38, 16, 10, 0, 0, 7); g.fill(); }

  // hair / headwear
  const hc = L.hair === 'grey' ? '#B9B4AC' : L.hairCol;
  if (L.hair === 'short' || L.hair === 'grey' || L.hair === 'bun') {
    const p = new Path2D(); p.moveTo(hx - 64, hy - 4); p.bezierCurveTo(hx - 74, hy - 96, hx + 74, hy - 104, hx + 64, hy - 4);
    p.bezierCurveTo(hx + 58, hy - 44, hx + 30, hy - 60, hx + 4, hy - 56); p.bezierCurveTo(hx - 30, hy - 62, hx - 58, hy - 44, hx - 64, hy - 4); p.closePath();
    paint(g, p, hc, { edge: 2, k1: 1.5, k2: 0.8 });
    if (L.hair === 'bun') { const b = new Path2D(); b.ellipse(hx + 52, hy - 74, 30, 26, 0, 0, Math.PI * 2); paint(g, b, hc, { edge: 2, k1: 1.5 }); g.strokeStyle = '#C0392B'; g.lineWidth = 3; g.beginPath(); g.moveTo(hx, hy - 88); g.lineTo(hx, hy - 58); g.stroke(); }
  }
  if (L.hair === 'turban') { const p = new Path2D(); p.ellipse(hx, hy - 62, 74, 40, 0, Math.PI, 0); p.lineTo(hx + 70, hy - 44); p.quadraticCurveTo(hx, hy - 30, hx - 70, hy - 44); p.closePath(); paint(g, p, L.capCol || '#F1ECE2', { edge: 2 });
    g.strokeStyle = 'rgba(120,110,90,0.5)'; g.lineWidth = 3; for (let i = 0; i < 3; i++) { g.beginPath(); g.ellipse(hx, hy - 50 - i * 14, 70 - i * 6, 18, 0, Math.PI * 1.05, Math.PI * 1.95); g.stroke(); } }
  if (L.hair === 'net') { const p = new Path2D(); p.ellipse(hx, hy - 46, 78, 54, 0, Math.PI * 0.96, Math.PI * 2.04); p.closePath(); paint(g, p, '#F4F6F8', { edge: 2, k2: 0.86 }); g.strokeStyle = 'rgba(150,160,170,0.5)'; g.lineWidth = 2; for (let i = -3; i <= 3; i++) { g.beginPath(); g.moveTo(hx + i * 20, hy - 98); g.lineTo(hx + i * 22, hy - 34); g.stroke(); } }
  if (L.hair === 'cap') { const p = new Path2D(); p.ellipse(hx, hy - 52, 70, 46, 0, Math.PI, 0); p.closePath(); paint(g, p, L.capCol || '#B23A3A', { edge: 2 }); const v = new Path2D(); v.ellipse(hx - 34, hy - 52, 62, 12, -0.08, 0, Math.PI * 2); paint(g, v, shade(L.capCol || '#B23A3A', 0.8), { edge: 2 }); }

  if (L.hair === 'topee') { // white sola topee (pith helmet)
    const hb = new Path2D(); hb.moveTo(hx - 64, hy - 4); hb.bezierCurveTo(hx - 70, hy - 60, hx + 70, hy - 60, hx + 64, hy - 4); hb.closePath(); paint(g, hb, L.hairCol, { edge: 2 });
    const brim = new Path2D(); brim.ellipse(hx, hy - 42, 104, 22, 0, 0, Math.PI * 2); paint(g, brim, shade(L.capCol || '#EFE8D6', 0.9), { edge: 2.5 });
    const dome = new Path2D(); dome.moveTo(hx - 76, hy - 46); dome.bezierCurveTo(hx - 80, hy - 150, hx + 80, hy - 150, hx + 76, hy - 46); dome.quadraticCurveTo(hx, hy - 34, hx - 76, hy - 46); dome.closePath(); paint(g, dome, L.capCol || '#EFE8D6', { edge: 2.5, k2: 0.84 });
    const band = new Path2D(); band.moveTo(hx - 76, hy - 50); band.quadraticCurveTo(hx, hy - 38, hx + 76, hy - 50); band.lineTo(hx + 74, hy - 66); band.quadraticCurveTo(hx, hy - 54, hx - 74, hy - 66); band.closePath(); paint(g, band, L.bandCol || '#8A2A24', { edge: 1.5, shadow: false });
    g.fillStyle = '#D9B24A'; g.beginPath(); g.arc(hx, hy - 140, 8, 0, 7); g.fill(); }
  if (L.hair === 'crown') { // gold kireetam
    const hb = new Path2D(); hb.moveTo(hx - 66, hy - 4); hb.bezierCurveTo(hx - 74, hy - 90, hx + 74, hy - 90, hx + 66, hy - 4); hb.quadraticCurveTo(hx, hy - 52, hx - 66, hy - 4); hb.closePath(); paint(g, hb, L.hairCol, { edge: 2 });
    for (const sd of [-1, 1]) { const lk = new Path2D(); lk.moveTo(hx + sd * 62, hy - 20); lk.quadraticCurveTo(hx + sd * 84, hy + 40, hx + sd * 74, hy + 96); lk.lineTo(hx + sd * 62, hy + 60); lk.quadraticCurveTo(hx + sd * 66, hy + 20, hx + sd * 56, hy - 10); lk.closePath(); paint(g, lk, L.hairCol, { edge: 2, shadow: false }); }
    const cr = new Path2D(); cr.moveTo(hx - 66, hy - 36); cr.lineTo(hx - 54, hy - 120); cr.lineTo(hx - 24, hy - 150); cr.lineTo(hx, hy - 210); cr.lineTo(hx + 24, hy - 150); cr.lineTo(hx + 54, hy - 120); cr.lineTo(hx + 66, hy - 36); cr.quadraticCurveTo(hx, hy - 24, hx - 66, hy - 36); cr.closePath(); paint(g, cr, '#E0AE3A', { edge: 2.5, k2: 0.78 });
    g.fillStyle = '#C8302A'; for (const [jx, jy, r] of [[0, -70, 12], [-36, -62, 8], [36, -62, 8], [0, -132, 9]]) { g.beginPath(); g.arc(hx + jx, hy + jy, r, 0, 7); g.fill(); }
    g.fillStyle = '#2E7A4A'; for (const sd of [-1, 1]) { g.beginPath(); g.arc(hx + sd * 54, hy - 44, 7, 0, 7); g.fill(); }
    g.fillStyle = '#E2B33C'; for (const sd of [-1, 1]) { g.beginPath(); g.arc(hx + sd * 66, hy + 30, 9, 0, 7); g.fill(); } }

  // face
  const M = S.mood, [lx, ly] = S.look;
  const browA = { neutral: 0, happy: -4, laugh: -8, shock: -14, sad: 16, worried: 18, proud: -6, angry: -18 }[M] || 0;
  const browY = { shock: -14, worried: -6, sad: -4, laugh: -6 }[M] || 0;
  const open = S.blink > 0.5 ? 0.08 : ({ shock: 1.35, laugh: 0.45, happy: 0.8, sad: 0.75, proud: 0.7, angry: 0.8 }[M] || 1);
  for (const s of [-1, 1]) {
    const ex = hx + s * 26, ey = hy + 4;
    g.save(); g.beginPath(); g.ellipse(ex, ey, 14, 9 * open, 0, 0, Math.PI * 2); g.fillStyle = '#F7F1E8'; g.fill(); g.clip();
    g.fillStyle = '#2A1A10'; g.beginPath(); g.arc(ex + lx * 5, ey + ly * 4, 7.5, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(ex + lx * 5 + 2.5, ey + ly * 4 - 2.5, 2.2, 0, 7); g.fill(); g.restore();
    g.strokeStyle = INK; g.lineWidth = 4.5; g.beginPath(); g.ellipse(ex, ey, 14, 9 * open, 0, Math.PI * 1.05, Math.PI * 1.95); g.stroke();
    g.strokeStyle = hc === '#B9B4AC' ? '#8E877D' : '#1C1410'; g.lineWidth = 6.5; g.beginPath();
    const a = browA * R * s; g.moveTo(ex - s * 16 + 0, ey - 20 + browY + Math.sin(a) * 10); g.lineTo(ex + s * 16, ey - 20 + browY - Math.sin(a) * 10); g.stroke();
  }
  g.strokeStyle = shade(skin, 0.62); g.lineWidth = 3.5; g.beginPath(); g.moveTo(hx + 2, hy + 10); g.quadraticCurveTo(hx + 10, hy + 32, hx - 4, hy + 36); g.stroke();
  // mouth
  const my = hy + 60, talk = S.talk || 0;
  g.fillStyle = '#4A1C18'; g.strokeStyle = '#4A1C18'; g.lineWidth = 4;
  if (M === 'laugh' || M === 'shock' || talk > 0.15) {
    const w = M === 'shock' ? 13 : M === 'laugh' ? 26 : 15, h = M === 'shock' ? 16 : M === 'laugh' ? 16 + talk * 6 : 4 + talk * 11;
    g.beginPath(); if (M === 'laugh') { g.moveTo(hx - w, my - 4); g.quadraticCurveTo(hx, my - 2, hx + w, my - 4); g.quadraticCurveTo(hx, my + h * 1.8, hx - w, my - 4); } else g.ellipse(hx, my, w, h, 0, 0, Math.PI * 2);
    g.fill(); if (M === 'laugh') { g.fillStyle = '#F4EEE6'; g.fillRect(hx - w * 0.7, my - 4, w * 1.4, 6); }
  } else {
    const c = { happy: 9, proud: 7, neutral: 1, sad: -8, worried: -4, angry: -5 }[M] ?? 1;
    g.beginPath(); g.moveTo(hx - 16, my - c * 0.3); g.quadraticCurveTo(hx, my + c, hx + 16, my - c * 0.3);
    if (M === 'worried') { g.moveTo(hx - 16, my); g.bezierCurveTo(hx - 6, my - 5, hx + 6, my + 5, hx + 16, my); }
    g.stroke();
  }
  if (L.mustache) { const p = new Path2D(); p.moveTo(hx - 28, my - 6); p.quadraticCurveTo(hx - 14, my - 22, hx, my - 14); p.quadraticCurveTo(hx + 14, my - 22, hx + 28, my - 6); p.quadraticCurveTo(hx + 12, my - 10, hx, my - 8); p.quadraticCurveTo(hx - 12, my - 10, hx - 28, my - 6); g.fillStyle = L.hair === 'grey' ? '#C9C3BA' : '#1C1410'; g.fill(p); }
  if (L.beard) { const p = new Path2D(); p.moveTo(hx - 58, hy + 10); p.quadraticCurveTo(hx - 64, hy + 80, hx - 30, hy + 98); p.quadraticCurveTo(hx, hy + 112, hx + 30, hy + 98); p.quadraticCurveTo(hx + 64, hy + 80, hx + 58, hy + 10);
    p.lineTo(hx + 50, hy + 12); p.quadraticCurveTo(hx + 46, hy + 66, hx + 18, hy + 74); p.quadraticCurveTo(hx, hy + 70, hx - 18, hy + 74); p.quadraticCurveTo(hx - 46, hy + 66, hx - 50, hy + 12); p.closePath(); paint(g, p, L.beard, { edge: 2, shadow: false }); }
  if (L.sideburns) { g.fillStyle = L.sideburns; for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(hx + sd * 60, hy - 20); g.lineTo(hx + sd * 62, hy + 40); g.quadraticCurveTo(hx + sd * 50, hy + 60, hx + sd * 44, hy + 44); g.lineTo(hx + sd * 50, hy - 20); g.closePath(); g.fill(); } }
  if (S.load) { // head load: a basket of stones (or a lime sack)
    const yb = hy - 104; const ring = new Path2D(); ring.ellipse(hx, yb + 16, 46, 12, 0, 0, 7); paint(g, ring, '#C9B48A', { edge: 2, shadow: false });
    if (S.load === 'sack') { const p = new Path2D(); p.ellipse(hx, yb - 36, 92, 50, 0, 0, 7); paint(g, p, '#EDE6D4', { edge: 2.5 }); g.strokeStyle = 'rgba(120,110,90,0.5)'; g.lineWidth = 3; g.beginPath(); g.moveTo(hx - 60, yb - 40); g.lineTo(hx + 60, yb - 34); g.stroke(); }
    else { const b = new Path2D(); b.moveTo(hx - 110, yb - 40); b.lineTo(hx + 110, yb - 40); b.lineTo(hx + 78, yb + 10); b.lineTo(hx - 78, yb + 10); b.closePath();
      for (let i = 0; i < 6; i++) { const p = new Path2D(); p.ellipse(hx - 70 + i * 28, yb - 52 - (i % 2) * 14, 26, 20, i, 0, 7); paint(g, p, ['#8E887C', '#A39C8E', '#7A7468'][i % 3], { edge: 2 }); }
      paint(g, b, '#9A6A3A', { edge: 2.5 }); g.strokeStyle = '#6A4424'; g.lineWidth = 3; for (let k = -3; k <= 3; k++) { g.beginPath(); g.moveTo(hx + k * 28, yb - 40); g.lineTo(hx + k * 21, yb + 10); g.stroke(); } } }
  if (S.tears) { g.fillStyle = 'rgba(150,210,255,0.9)'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(hx + s * 30, hy + 24 + (S.tears * 30) % 30, 4, 7, 0, 0, 7); g.fill(); } }
  if (S.sweat) { g.fillStyle = 'rgba(170,220,255,0.95)'; g.beginPath(); g.ellipse(hx + 58, hy - 30, 6, 10, 0.3, 0, 7); g.fill(); g.strokeStyle = INK; g.lineWidth = 3; g.stroke(); }
  g.restore();
  g.restore();
  return hands;
}

// ---------- props held in hands (drawn in 2D, in hand coords) ----------
export const HOLD = {
  torch: (g, x, y, a) => { g.translate(x, y); g.rotate((-a + 90) * R); g.fillStyle = '#2E3238'; g.fillRect(-12, -14, 70, 28); g.fillStyle = '#C9CED6'; g.fillRect(56, -20, 22, 40); g.fillStyle = '#FFF6C8'; g.fillRect(76, -16, 6, 32); },
  tray: (g, x, y) => { g.translate(x, y - 10); g.strokeStyle = '#3A3A3A'; g.lineWidth = 4; g.fillStyle = 'rgba(40,40,40,0.35)'; g.beginPath(); g.ellipse(70, -10, 90, 22, 0, 0, 7); g.fill(); g.stroke();
    g.fillStyle = '#E9B48A'; for (let i = 0; i < 7; i++) { g.beginPath(); g.ellipse(20 + i * 16, -14 + (i % 2) * 6, 9, 5, 0.4, 0, 7); g.fill(); } },
  basket: (g, x, y) => { g.translate(x - 60, y - 30); g.fillStyle = '#B07A3E'; g.strokeStyle = '#5A3A1A'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 0); g.lineTo(130, 0); g.lineTo(112, 80); g.lineTo(18, 80); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#E8C3A8'; for (let i = 0; i < 8; i++) { g.beginPath(); g.ellipse(18 + i * 14, -4 - (i % 3) * 5, 12, 7, 0.5, 0, 7); g.fill(); } },
  fork: (g, x, y, a) => { g.translate(x, y); g.rotate((-a + 180) * R); g.fillStyle = '#C9CED6'; g.fillRect(-4, -100, 8, 100); g.fillRect(-14, -120, 28, 24);
    g.fillStyle = '#F07A3C'; g.beginPath(); g.ellipse(0, -140, 26, 16, 0.6, 0, 7); g.fill(); },
  money: (g, x, y) => { g.translate(x, y - 20); for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? '#B6A3D9' : '#C9B6E8'; g.strokeStyle = '#5A4A7A'; g.lineWidth = 2; g.beginPath(); g.roundRect(-50 + i * 8, -30 - i * 10, 110, 52, 4); g.fill(); g.stroke(); } },
  box: (g, x, y) => { g.translate(x - 70, y - 70); g.fillStyle = '#E9E4D8'; g.strokeStyle = '#6A6458'; g.lineWidth = 3; g.fillRect(0, 0, 150, 90); g.strokeRect(0, 0, 150, 90); g.fillStyle = '#1F5FA8'; g.fillRect(0, 30, 150, 26); g.fillStyle = '#fff'; g.font = '900 18px Inter'; g.fillText('SHRIMP', 38, 50); },
};

// ---------- horse (side view, facing +x) with an optional seated rider ----------
export function drawHorse(g, st = {}, rider = null, riderSt = {}) {
  const ph = st.walk || 0, coat = st.coat || '#7A4A2A', dark = '#2A1A12';
  g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
  const bob = Math.abs(Math.sin(ph)) * 8; g.translate(0, -bob);
  const leg = (x, y, a, near, phase) => { const sw = Math.sin(ph + phase) * 26 * (st.walk != null ? 1 : 0), k = Math.max(0, Math.sin(ph + phase + 1.2)) * 40 * (st.walk != null ? 1 : 0);
    const kx = x + Math.sin(sw * R) * 160, ky = y + 170, fx = kx + Math.sin((sw - k) * R) * 170, fy = ky + 170 + bob - Math.max(0, Math.sin(ph + phase)) * 18;
    const c = near ? coat : shade(coat, 0.72); g.strokeStyle = INK; g.lineWidth = 50; g.beginPath(); g.moveTo(x, y); g.lineTo(kx, ky); g.lineTo(fx, fy); g.stroke(); g.strokeStyle = c; g.lineWidth = 40; g.stroke();
    g.lineWidth = 30; g.strokeStyle = shade(c, 0.85); g.beginPath(); g.moveTo(kx, ky); g.lineTo(fx, fy); g.stroke();
    const hf = new Path2D(); hf.roundRect(fx - 24, fy - 8, 50, 26, 6); paint(g, hf, '#2A2420', { edge: 2, shadow: false }); };
  leg(520, 640, 0, false, Math.PI); leg(880, 640, 0, false, 0);
  // tail
  const tl = new Path2D(); tl.moveTo(380, 520); tl.bezierCurveTo(300, 540 + Math.sin(ph * 0.5) * 10, 270, 700, 300, 820); tl.bezierCurveTo(330, 720, 350, 620, 410, 560); tl.closePath(); paint(g, tl, dark, { edge: 2, shadow: false });
  // body + neck + head
  const body = new Path2D(); body.moveTo(390, 520); body.bezierCurveTo(400, 420, 600, 440, 760, 450); body.bezierCurveTo(860, 450, 900, 380, 960, 300);
  body.bezierCurveTo(990, 250, 1040, 210, 1090, 200); body.bezierCurveTo(1150, 200, 1210, 290, 1250, 360); body.quadraticCurveTo(1262, 392, 1226, 398);
  body.bezierCurveTo(1180, 394, 1140, 360, 1100, 340); body.bezierCurveTo(1060, 400, 1000, 470, 960, 560); body.bezierCurveTo(950, 650, 860, 690, 740, 690);
  body.bezierCurveTo(600, 690, 470, 700, 420, 650); body.bezierCurveTo(380, 610, 380, 560, 390, 520); body.closePath(); paint(g, body, coat, { edge: 2.5, k2: 0.8, sx: -10, sy: -30 });
  const mane = new Path2D(); mane.moveTo(1080, 196); for (let i = 0; i <= 8; i++) { const t = i / 8; mane.lineTo(1080 - t * 150 + (i % 2) * 14, 196 + t * 230 + (i % 2) * 22); } mane.lineTo(900, 400); mane.bezierCurveTo(960, 300, 1010, 230, 1080, 196); mane.closePath(); paint(g, mane, dark, { edge: 2, shadow: false });
  const ear = new Path2D(); ear.moveTo(1090, 206); ear.lineTo(1100, 150); ear.lineTo(1122, 212); ear.closePath(); paint(g, ear, coat, { edge: 2, shadow: false });
  g.fillStyle = '#140C08'; g.beginPath(); g.ellipse(1140, 262, 11, 9, 0.3, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(1144, 259, 3, 0, 7); g.fill();
  g.fillStyle = shade(coat, 0.6); g.beginPath(); g.ellipse(1232, 372, 8, 6, 0.4, 0, 7); g.fill();
  g.strokeStyle = '#3A2618'; g.lineWidth = 6; g.beginPath(); g.moveTo(1100, 230); g.lineTo(1215, 350); g.lineTo(1160, 380); g.moveTo(1120, 300); g.lineTo(1215, 350); g.stroke();
  // saddle cloth + saddle
  const cloth = new Path2D(); cloth.moveTo(600, 452); cloth.lineTo(800, 450); cloth.lineTo(790, 600); cloth.lineTo(612, 606); cloth.closePath(); paint(g, cloth, st.cloth || '#8A2A24', { edge: 2 });
  g.fillStyle = '#D9B24A'; g.fillRect(612, 590, 178, 10);
  const sad = new Path2D(); sad.moveTo(612, 450); sad.quadraticCurveTo(700, 480, 790, 440); sad.lineTo(800, 470); sad.quadraticCurveTo(700, 510, 604, 476); sad.closePath(); paint(g, sad, '#4A2E1A', { edge: 2 });
  leg(560, 640, 0, true, 0); leg(900, 640, 0, true, Math.PI);
  // rider: upper body of a drawPerson, legs astride
  if (rider) {
    g.save(); g.translate(700 - 256 * 0.95, 470 - 560 * 0.95); g.scale(0.95, 0.95);
    g.save(); g.beginPath(); g.rect(-200, -400, 900, 560 + 400); g.clip(); drawPerson(g, rider, riderSt); g.restore(); g.restore();
    const pc = rider.lowerCol || '#EDE8DC'; g.strokeStyle = INK; g.lineWidth = 62; g.beginPath(); g.moveTo(690, 470); g.lineTo(780, 560); g.lineTo(760, 700); g.stroke(); g.strokeStyle = pc; g.lineWidth = 52; g.stroke();
    const boot = new Path2D(); boot.moveTo(732, 640); boot.lineTo(790, 640); boot.lineTo(796, 720); boot.lineTo(830, 730); boot.lineTo(828, 752); boot.lineTo(732, 752); boot.closePath(); paint(g, boot, '#1E1A18', { edge: 2 });
  }
  g.restore();
}

// ---------- the 3D cut-out ----------
// Cut-outs get a faint paper grain; a white paper border only if new Person(look, { border > 0 }) (off since Cotton Dora v2 — read as a sticker).
let PAPER = null;
function paperPattern(g) { if (!PAPER) { const c = document.createElement('canvas'); c.width = c.height = 256; const p = c.getContext('2d'); p.fillStyle = 'rgba(0,0,0,0)'; p.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2600; i++) { const v = Math.sin(i * 12.9898) * 43758.5453, r = v - Math.floor(v), v2 = Math.sin(i * 78.233) * 43758.5453, r2 = v2 - Math.floor(v2); p.fillStyle = i % 2 ? `rgba(255,250,240,${0.05 + r * 0.06})` : `rgba(60,40,20,${0.03 + r2 * 0.05})`; p.fillRect(r * 256, r2 * 256, 1 + (i % 3), 1 + ((i >> 2) % 2)); }
  PAPER = c; } return g.createPattern(PAPER, 'repeat'); }
const SCR = {};
function scratch(w, h, tag) { const k = tag + w + 'x' + h; if (!SCR[k]) { const c = document.createElement('canvas'); c.width = w; c.height = h; SCR[k] = c; } return SCR[k]; }
function finishPaper(dst, src, border) {
  const g = dst.getContext('2d'), w = dst.width, h = dst.height; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h);
  if (border > 0) {
    const sil = scratch(w, h, 'sil');
    const s = sil.getContext('2d'); s.globalCompositeOperation = 'copy'; s.drawImage(src, 0, 0); s.globalCompositeOperation = 'source-in'; s.fillStyle = '#FBF6EA'; s.fillRect(0, 0, w, h); s.globalCompositeOperation = 'source-over';
    g.globalAlpha = 0.22; g.drawImage(sil, 6, 9); g.globalAlpha = 1; // soft card thickness shadow
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; g.drawImage(sil, Math.cos(a) * border, Math.sin(a) * border); }
  }
  g.drawImage(src, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = paperPattern(g); g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'source-over';
}
let blob = null;
function blobTex() { if (blob) return blob; const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(20,14,10,0.7)'); gr.addColorStop(1, 'rgba(20,14,10,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return (blob = new THREE.CanvasTexture(c)); }

const PADX = 128, PADY = 110, CW = 768, CH = 1200;
let SEED = 0;
export class Person {
  /** look = drawPerson look; opts.horse = true makes a horse-and-rider cut-out (rider = look) */
  constructor(look = {}, { height = 1.7, res = 1.4, border = 0, horse = false } = {}) {
    this.look = look; this.res = res; this.seed = (SEED++) * 1.7; this.border = border; this.horse = horse;
    const cw = horse ? 1500 : CW, ch = horse ? 1350 : CH, feetPx = horse ? 1258 : PADY + 1000, unitH = horse ? 3.95 : height / 0.94 * CH / 1024;
    this.cw = cw; this.ch = ch; this.pad = horse ? [40, 260] : [PADX, PADY];
    this.canvas = document.createElement('canvas'); this.canvas.width = cw * res; this.canvas.height = ch * res; this.g = this.canvas.getContext('2d');
    
    this.tex = new THREE.CanvasTexture(this.canvas); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 8;
    const PH = unitH * (horse ? (height / 1.7) : 1), PW = PH * cw / ch, feet = feetPx / ch;
    const geo = new THREE.PlaneGeometry(PW, PH); geo.translate(0, PH / 2 - PH * (1 - feet), 0);
    this.mat = new THREE.MeshBasicMaterial({ map: this.tex, transparent: true, alphaTest: 0.05, side: THREE.DoubleSide, toneMapped: false });
    this.mesh = new THREE.Mesh(geo, this.mat); this.mesh.castShadow = true;
    this.mesh.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: this.tex, alphaTest: 0.5 });
    const Wd = horse ? PW * 0.8 : PH / 2.4;
    this.blob = new THREE.Mesh(new THREE.PlaneGeometry(Wd * 0.8, Wd * (horse ? 0.25 : 0.3)), new THREE.MeshBasicMaterial({ map: blobTex(), transparent: true, depthWrite: false, opacity: 0.6 }));
    this.blob.rotation.x = -Math.PI / 2; this.blob.position.y = 0.012;
    this.group = new THREE.Group(); this.pivot = new THREE.Group(); this.pivot.add(this.mesh); this.group.add(this.pivot, this.blob);
    this.st = {}; this.key = ''; this.flip = false; this.draw();
  }
  /** store the acted state; the frame is drawn in face() with idle motion layered on top */
  set(st = {}) { this.st = st; return this; }
  draw() {
    const T = (typeof window !== 'undefined' && window.__T) || 0, sd = this.seed, b = this.st, st = { ...b };
    if (b.walk == null) {
      const sway = Math.sin(T * 1.7 + sd);
      st.armL = [(b.armL?.[0] ?? 6) + sway * 3.5, (b.armL?.[1] ?? 8) + Math.sin(T * 2.3 + sd) * 4];
      st.armR = [(b.armR?.[0] ?? 6) - sway * 3.5, (b.armR?.[1] ?? 8) + Math.sin(T * 2.1 + sd + 1) * 4];
      st.lean = (b.lean || 0) + Math.sin(T * 0.9 + sd) * 1.2;
    }
    st.bob = (b.bob || 0) + Math.sin(T * 2.2 + sd) * 3;
    st.tilt = (b.tilt || 0) + Math.sin(T * 1.3 + sd) * 2.8 + (b.talk ? Math.sin(T * 6.5) * 1.6 : 0) + (b.mood === 'laugh' ? Math.sin(T * 9) * 3 : 0);
    const key = JSON.stringify(st, (k, v) => (typeof v === 'function' ? v.name || String(v).length : typeof v === 'number' ? Math.round(v * 20) / 20 : v));
    if (key === this.key) return this; this.key = key;
    const raw = scratch(this.canvas.width, this.canvas.height, 'raw'), g = raw.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, raw.width, raw.height);
    g.scale(this.res, this.res); g.translate(this.pad[0], this.pad[1]);
    if (this.horse) drawHorse(g, { walk: b.gait, coat: b.coat, cloth: b.cloth }, this.look, { ...st, lean: 0, bob: 0, walk: null }); else drawPerson(g, this.look, st);
    finishPaper(this.canvas, raw, this.border * this.res);
    this.tex.needsUpdate = true; return this;
  }
  face(cam) { this.draw(); const p = new THREE.Vector3(); this.group.getWorldPosition(p); this.pivot.rotation.y = Math.atan2(cam.position.x - p.x, cam.position.z - p.z) - this.group.rotation.y; this.mesh.scale.x = this.flip ? -1 : 1; return this; }
  at(x, y, z) { this.group.position.set(x, y, z); return this; }
  show(v) { this.group.visible = v; return this; }
  scale(s) { this.group.scale.setScalar(Math.max(0.001, s)); return this; }
}
