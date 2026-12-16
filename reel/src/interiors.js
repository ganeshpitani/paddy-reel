// Interiors: a Godavari home's pooja room (and the banana-leaf meal) + the Sir Arthur Cotton Museum. Plus small props
// shared with the valley (theodolite, portrait frames, garlands, a rice heap, the giant rice bowl, the bronze statue).
import * as THREE from 'three';
import { rnd, clamp } from './core/lib.js';
import { canvasTex, V3, TEX, textures, board } from './world.js';
import { drawPerson } from './people.js';

const TAU = Math.PI * 2;
const std = (o) => new THREE.MeshStandardMaterial(o);
const brass = () => new THREE.MeshPhysicalMaterial({ color: '#D9A845', metalness: 1, roughness: 0.28, clearcoat: 0.4 });
function noisy(g, w, h, base, spots, n, r, a) { g.fillStyle = base; g.fillRect(0, 0, w, h); for (let i = 0; i < n; i++) { g.globalAlpha = a * rnd(i * 3.1); g.fillStyle = spots[i % spots.length]; g.beginPath(); g.arc(rnd(i) * w, rnd(i + 99) * h, r[0] + rnd(i + 7) * (r[1] - r[0]), 0, TAU); g.fill(); } g.globalAlpha = 1; }

// ═════════ portrait of Sir Arthur Cotton (painted, sepia, oval) ═════════
export const COTTON_LOOK = { skin: '#E9C2A2', hair: 'short', hairCol: '#5A3E2A', uniform: '#A8262A', collar: '#1F2A44', lower: 'pants', lowerCol: '#EDE8DC', mustache: true, sideburns: '#5A3E2A' };
export function portraitTex({ sepia = true, label = 'Sir Arthur Cotton' } = {}) {
  return canvasTex(600, 760, (g, w, h) => {
    const src = document.createElement('canvas'); src.width = w; src.height = h; const s = src.getContext('2d');
    const bg = s.createRadialGradient(w / 2, h * 0.4, 40, w / 2, h * 0.45, h * 0.65); bg.addColorStop(0, '#CBB592'); bg.addColorStop(1, '#5E4A34'); s.fillStyle = bg; s.fillRect(0, 0, w, h);
    s.save(); s.translate(w / 2 - 256 * 1.9, h * 0.2 - 40 * 1.9); s.scale(1.9, 1.9); drawPerson(s, { ...COTTON_LOOK, hair: 'grey', hairCol: '#C9C3BA', beard: '#D8D2C8', sideburns: null }, { mood: 'neutral', look: [0.1, 0] }); s.restore();
    g.filter = sepia ? 'sepia(0.9) contrast(1.25) brightness(0.86)' : 'none'; g.drawImage(src, 0, 0); g.filter = 'none';
    const v = g.createRadialGradient(w / 2, h * 0.44, h * 0.28, w / 2, h * 0.46, h * 0.56); v.addColorStop(0, 'rgba(40,28,16,0)'); v.addColorStop(1, 'rgba(40,28,16,0.9)'); g.fillStyle = v; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 1500; i++) { g.fillStyle = `rgba(${rnd(i) < 0.5 ? '255,240,210' : '30,20,10'},${rnd(i * 3) * 0.08})`; g.fillRect(rnd(i * 5) * w, rnd(i * 7) * h, 2, 2); }
    if (label) { g.fillStyle = 'rgba(30,20,10,0.75)'; g.fillRect(0, h - 74, w, 74); g.fillStyle = '#F4E6C4'; g.font = '700 40px Caladea, serif'; g.textAlign = 'center'; g.fillText(label, w / 2, h - 24); }
  });
}
/** a devotional frame: warm halo, lotus + kalash + diyas (generic, respectful, no specific deity) */
export function devotionalTex(seed = 0) {
  return canvasTex(600, 760, (g, w, h) => {
    const bg = g.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, seed ? '#7A1E2A' : '#1E3A6A'); bg.addColorStop(1, seed ? '#C8452E' : '#3E7AB0'); g.fillStyle = bg; g.fillRect(0, 0, w, h);
    const halo = g.createRadialGradient(w / 2, h * 0.4, 10, w / 2, h * 0.4, w * 0.5); halo.addColorStop(0, 'rgba(255,230,140,1)'); halo.addColorStop(0.45, 'rgba(255,190,70,0.75)'); halo.addColorStop(1, 'rgba(255,170,60,0)'); g.fillStyle = halo; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(255,240,190,0.7)'; g.lineWidth = 3; for (let i = 0; i < 36; i++) { const a = (i / 36) * TAU; g.beginPath(); g.moveTo(w / 2 + Math.cos(a) * 120, h * 0.4 + Math.sin(a) * 120); g.lineTo(w / 2 + Math.cos(a) * 270, h * 0.4 + Math.sin(a) * 270); g.stroke(); }
    // lotus
    for (let i = -3; i <= 3; i++) { g.save(); g.translate(w / 2, h * 0.72); g.rotate(i * 0.32); g.fillStyle = i % 2 ? '#F28AA8' : '#F6B2C6'; g.strokeStyle = '#8A2A4A'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(-46, -90, 0, -170); g.quadraticCurveTo(46, -90, 0, 0); g.fill(); g.stroke(); g.restore(); }
    // kalash on the lotus
    g.fillStyle = '#E2B33C'; g.strokeStyle = '#7A5A1A'; g.lineWidth = 4; g.beginPath(); g.ellipse(w / 2, h * 0.47, 78, 86, 0, 0, TAU); g.fill(); g.stroke(); g.fillRect(w / 2 - 40, h * 0.33, 80, 34); g.strokeRect(w / 2 - 40, h * 0.33, 80, 34);
    g.fillStyle = '#3E8A3A'; for (let i = -2; i <= 2; i++) { g.beginPath(); g.ellipse(w / 2 + i * 26, h * 0.3, 14, 40, i * 0.4, 0, TAU); g.fill(); }
    g.fillStyle = '#C8302A'; g.beginPath(); g.arc(w / 2, h * 0.47, 16, 0, TAU); g.fill(); g.fillStyle = '#F4EEE0'; for (const s of [-1, 0, 1]) g.fillRect(w / 2 - 50, h * 0.44 + s * 14, 100, 5);
    g.strokeStyle = '#C9A13B'; g.lineWidth = 18; g.strokeRect(9, 9, w - 18, h - 18);
  });
}
export function frame(tex, { w = 0.46, h = 0.58, col = '#6A3A1A', gilt = true } = {}) {
  const g = new THREE.Group(); const f = new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, h + 0.08, 0.04), gilt ? brass() : std({ color: col, roughness: 0.5 })); f.castShadow = true; g.add(f);
  const pic = new THREE.Mesh(new THREE.PlaneGeometry(w, h), std({ map: tex, roughness: 0.35 })); pic.position.z = 0.022; g.add(pic);
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshPhysicalMaterial({ color: '#ffffff', transparent: true, opacity: 0.08, roughness: 0.03, metalness: 0, clearcoat: 1 })); glass.position.z = 0.026; g.add(glass);
  g.userData.pic = pic; return g;
}
/** marigold garland hanging in a U across a frame */
export function garland(w = 0.5, drop = 0.42, n = 46) {
  const geo = new THREE.SphereGeometry(0.024, 8, 6), inst = new THREE.InstancedMesh(geo, std({ roughness: 0.85 }), n), m = new THREE.Matrix4(), c = new THREE.Color();
  for (let i = 0; i < n; i++) { const t = i / (n - 1), x = (t - 0.5) * w, y = -drop * Math.sin(t * Math.PI) ** 0.9; m.makeTranslation(x, y, 0.05 + Math.sin(t * Math.PI) * 0.03); inst.setMatrixAt(i, m); c.set(i % 7 === 3 ? '#D8342A' : i % 2 ? '#F2A01E' : '#F7C22A'); inst.setColorAt(i, c); }
  inst.castShadow = true; return inst;
}

// ═════════ shared props ═════════
export function theodolite() {
  const g = new THREE.Group(), b = brass(), wood = std({ color: '#7A5434', roughness: 0.6 });
  for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU, leg = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, 1.45, 6), wood); leg.position.set(Math.cos(a) * 0.32, 0.68, Math.sin(a) * 0.32); leg.rotation.set(Math.sin(a) * 0.24, 0, -Math.cos(a) * 0.24); leg.castShadow = true; g.add(leg); }
  const head = new THREE.Group(); head.position.y = 1.4; g.add(head);
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.05, 24), b); head.add(plate);
  for (const s of [-1, 1]) { const st = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.18, 0.06), b); st.position.set(s * 0.08, 0.1, 0); head.add(st); }
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.42, 16).rotateZ(Math.PI / 2), b); tube.position.y = 0.17; tube.castShadow = true; head.add(tube);
  const lens = new THREE.Mesh(new THREE.CircleGeometry(0.034, 16), new THREE.MeshPhysicalMaterial({ color: '#203040', roughness: 0.02, clearcoat: 1 })); lens.rotation.y = Math.PI / 2; lens.position.set(0.211, 0.17, 0); head.add(lens);
  const dial = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.012, 8, 28), b); dial.rotation.x = Math.PI / 2; dial.position.y = 0.03; head.add(dial);
  g.userData.head = head; return g;
}
export function riceHeap(n = 2600, R = 0.16, H = 0.09) {
  const geo = new THREE.SphereGeometry(1, 6, 4); geo.scale(0.0045, 0.0045, 0.012);
  const inst = new THREE.InstancedMesh(geo, new THREE.MeshPhysicalMaterial({ color: '#F6F2E6', roughness: 0.45, sheen: 0.5, sheenColor: new THREE.Color('#ffffff') }), n), m = new THREE.Matrix4(), q = new THREE.Quaternion();
  const pts = []; for (let i = 0; i < n; i++) { const r = R * Math.sqrt(rnd(i * 1.3)), a = rnd(i * 2.7) * TAU, y = H * (1 - (r / R) ** 2) * (0.6 + rnd(i * 4.1) * 0.4); pts.push([Math.cos(a) * r, y, Math.sin(a) * r]); }
  inst.userData.set = (k) => { pts.forEach(([x, y, z], i) => { const kk = clamp(k * 1.25 - rnd(i * 9) * 0.25); q.setFromEuler(new THREE.Euler(rnd(i) * 3, rnd(i + 1) * 6, rnd(i + 2) * 3)); m.compose(V3(x * kk, y * kk + 0.003, z * kk), q, V3(1, 1, 1).multiplyScalar(Math.max(0.001, kk > 0 ? 1 : 0))); inst.setMatrixAt(i, m); }); inst.instanceMatrix.needsUpdate = true; };
  inst.userData.set(1); inst.castShadow = true; inst.receiveShadow = true; return inst;
}
export function bananaLeaf() {
  const tex = canvasTex(256, 1024, (g, w, h) => { const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, '#2E6A22'); gr.addColorStop(0.5, '#4E9A34'); gr.addColorStop(1, '#3A7A28'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(200,230,150,0.35)'; g.lineWidth = 2; for (let y = -200; y < h; y += 9) { g.beginPath(); g.moveTo(w / 2, y + 200); g.quadraticCurveTo(w * 0.3, y + 120, 0, y); g.moveTo(w / 2, y + 200); g.quadraticCurveTo(w * 0.7, y + 120, w, y); g.stroke(); }
    g.fillStyle = '#B8D08A'; g.fillRect(w / 2 - 5, 0, 10, h); });
  const geo = new THREE.PlaneGeometry(0.42, 0.95, 8, 16); geo.rotateX(-Math.PI / 2); const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, Math.abs(x) * 0.12 + Math.sin(z * 9) * 0.004); p.setX(i, x * (1 - Math.max(0, (z + 0.3) / 0.65) ** 3 * 0.6)); }
  geo.computeVertexNormals(); const m = new THREE.Mesh(geo, std({ map: tex, roughness: 0.4, side: THREE.DoubleSide })); m.receiveShadow = true; m.rotation.y = Math.PI / 2; return m;
}
export function steam(n = 90) { const geo = new THREE.BufferGeometry(), pos = new Float32Array(n * 3); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ map: TEX.dot || textures().dot, size: 0.025, transparent: true, depthWrite: false, opacity: 0.12, color: '#ffffff' })); pts.frustumCulled = false;
  pts.userData.update = (t, rise = 0.45, spread = 0.07) => { for (let i = 0; i < n; i++) { const life = 2.4, ph = ((t + rnd(i) * life) % life) / life; pos[i * 3] = Math.sin(ph * 5 + i) * spread * (0.3 + ph) + (rnd(i + 1) - 0.5) * 0.12; pos[i * 3 + 1] = ph * rise; pos[i * 3 + 2] = Math.cos(ph * 4 + i * 2) * spread * (0.3 + ph); } geo.attributes.position.needsUpdate = true; }; return pts; }
/** a brass samai lamp; userData.flicker(t) */
export function diya() {
  const g = new THREE.Group(), b = brass();
  const prof = [[0, 0], [0.09, 0], [0.1, 0.02], [0.03, 0.05], [0.022, 0.25], [0.035, 0.27], [0.02, 0.29], [0.075, 0.31], [0.08, 0.33], [0, 0.33]].map(([x, y]) => new THREE.Vector2(x, y));
  const body = new THREE.Mesh(new THREE.LatheGeometry(prof, 28), b); body.castShadow = true; g.add(body);
  const flameM = new THREE.MeshBasicMaterial({ color: '#FFC15A', toneMapped: false, transparent: true, opacity: 0.95 }), flames = [];
  for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU, f = new THREE.Mesh(new THREE.SphereGeometry(0.012, 10, 8).scale(1, 2.6, 1), flameM); f.position.set(Math.cos(a) * 0.065, 0.36, Math.sin(a) * 0.065); g.add(f); flames.push(f);
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.006, 8, 6).scale(1, 2, 1), new THREE.MeshBasicMaterial({ color: '#FFF6D8', toneMapped: false })); core.position.copy(f.position).add(V3(0, -0.006, 0)); g.add(core); }
  const light = new THREE.PointLight('#FFB25A', 1.1, 4.5, 1.6); light.position.y = 0.42; light.castShadow = true; light.shadow.mapSize.set(512, 512); light.shadow.bias = -0.002; g.add(light);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.dot || textures().dot, color: '#FFB04A', transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); glow.scale.set(0.35, 0.35, 1); glow.position.y = 0.37; g.add(glow);
  g.userData.flicker = (t, k = 1) => { const f = 0.85 + Math.sin(t * 23) * 0.06 + Math.sin(t * 37 + 1) * 0.05 + Math.sin(t * 9.3) * 0.04; flames.forEach((fl, i) => { fl.scale.set(1, (f + Math.sin(t * 29 + i) * 0.08) * k, 1); }); light.intensity = 1.1 * f * k; glow.material.opacity = 0.28 * f * k; flameM.opacity = k; };
  return g;
}

// ═════════ the home (pooja room) ═════════
export function homeSet(E) {
  textures(); const scene = new THREE.Scene(); scene.background = new THREE.Color('#1A120C'); scene.environment = E.envMap; scene.environmentIntensity = 0.25;
  scene.fog = new THREE.Fog('#2A1C12', 6, 16);
  const wallT = canvasTex(512, 512, (g, w, h) => noisy(g, w, h, '#E4D0A4', ['#D8C090', '#EEDDB6', '#CDB384', '#E8D4A8'], 3000, [3, 14], 0.22), { repeat: [3, 2] });
  const floorT = canvasTex(512, 512, (g, w, h) => { noisy(g, w, h, '#8A2E22', ['#7A2418', '#9A3A2A', '#6E2016'], 2400, [2, 10], 0.25); g.strokeStyle = 'rgba(40,10,6,0.35)'; g.lineWidth = 3; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 128, 0); g.lineTo(i * 128, h); g.moveTo(0, i * 128); g.lineTo(w, i * 128); g.stroke(); } }, { repeat: [4, 4] });
  const wallM = std({ map: wallT, roughness: 0.92 }), room = new THREE.Group(); scene.add(room);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(8, 8).rotateX(-Math.PI / 2), new THREE.MeshPhysicalMaterial({ map: floorT, roughness: 0.35, clearcoat: 0.6, clearcoatRoughness: 0.2 })); floor.receiveShadow = true; room.add(floor);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(8, 3.4), wallM); back.position.set(0, 1.7, -3); back.receiveShadow = true; room.add(back);
  // left wall with a window opening (two panels around a hole)
  const lw = (z0, z1, y0, y1) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(z1 - z0, y1 - y0), wallM); m.rotation.y = Math.PI / 2; m.position.set(-3, (y0 + y1) / 2, (z0 + z1) / 2); m.receiveShadow = true; room.add(m); };
  lw(-3, -1.6, 0, 3.4); lw(-0.6, 4, 0, 3.4); lw(-1.6, -0.6, 0, 1.1); lw(-1.6, -0.6, 2.2, 3.4);
  const bars = std({ color: '#3A2A1E', roughness: 0.6 }); for (let i = 0; i < 5; i++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.1, 6), bars); b.position.set(-3, 1.65, -1.5 + i * 0.2); b.castShadow = true; room.add(b); }
  const right = new THREE.Mesh(new THREE.PlaneGeometry(8, 3.4), wallM); right.rotation.y = -Math.PI / 2; right.position.set(3, 1.7, 0); room.add(right);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(8, 8).rotateX(Math.PI / 2), std({ color: '#D8CBB0', roughness: 1 })); ceil.position.y = 3.4; room.add(ceil);
  const skirt = new THREE.Mesh(new THREE.BoxGeometry(8, 0.16, 0.02), std({ color: '#6A2A1E' })); skirt.position.set(0, 0.08, -2.99); room.add(skirt);
  // window light: warm sun beam + dust
  const sun = new THREE.DirectionalLight('#FFE2B8', 2.6); sun.position.set(-7, 5.2, -0.4); sun.target.position.set(0.6, 0, -1.2); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 0.5, far: 20 }); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02; scene.add(sun, sun.target);
  scene.add(new THREE.HemisphereLight('#FFF0DC', '#6A4A3A', 0.7));
  const beamM = new THREE.MeshBasicMaterial({ color: '#FFE2A8', transparent: true, opacity: 0.07, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  const beam = new THREE.Mesh(new THREE.BoxGeometry(1, 1.1, 7), beamM); beam.position.set(-0.2, 1.1, -1.1); beam.lookAt(V3(7, 5.2, -0.4).negate().add(V3(-0.2, 1.1, -1.1))); beam.position.set(-0.2, 1.1, -1.1); scene.add(beam);
  { const d = V3(0.6, 0, -1.2).sub(V3(-7, 5.2, -0.4)).normalize(); beam.quaternion.setFromUnitVectors(V3(0, 0, 1), d); beam.position.copy(V3(-3, 1.65, -1.1).addScaledVector(d, 2.6)); }
  const DN = 260, dpos = new Float32Array(DN * 3), dgeo = new THREE.BufferGeometry(); dgeo.setAttribute('position', new THREE.BufferAttribute(dpos, 3));
  const dust = new THREE.Points(dgeo, new THREE.PointsMaterial({ map: TEX.dot, size: 0.018, transparent: true, depthWrite: false, opacity: 0.7, color: '#FFE8C0', blending: THREE.AdditiveBlending })); dust.frustumCulled = false; scene.add(dust);
  // pooja cabinet
  const teak = std({ color: '#6A3A1E', roughness: 0.45 }), cab = new THREE.Group(); cab.position.set(0, 0, -2.72); scene.add(cab);
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.95, 0.5), teak); base.position.y = 0.475; base.castShadow = base.receiveShadow = true; cab.add(base);
  for (const s of [-1, 1]) { const d = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.75, 0.02), std({ color: '#5A2E16', roughness: 0.4 })); d.position.set(s * 0.46, 0.48, 0.26); cab.add(d); const k = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 6), brass()); k.position.set(s * 0.08, 0.5, 0.28); cab.add(k); }
  const top = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.05, 0.56), teak); top.position.y = 0.97; top.receiveShadow = true; cab.add(top);
  const shelf = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.04, 0.3), teak); shelf.position.set(0, 1.95, -0.1); shelf.castShadow = true; cab.add(shelf);
  const arch = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.04, 8, 40, Math.PI), teak); arch.position.set(0, 1.98, -0.12); cab.add(arch);
  // frames: two devotional + Cotton (right, "Devudi pakkane")
  const fD1 = frame(devotionalTex(0), { w: 0.42, h: 0.54 }), fD2 = frame(devotionalTex(1), { w: 0.52, h: 0.66 }), fC = frame(portraitTex(), { w: 0.42, h: 0.54, gilt: false, col: '#4A2A14' });
  fD1.position.set(-0.6, 1.36, -0.2); fD2.position.set(0, 1.42, -0.22); fC.position.set(0.6, 1.36, -0.2); [fD1, fD2, fC].forEach((f) => { f.rotation.x = -0.05; cab.add(f); });
  const gl1 = garland(0.46, 0.4), gl2 = garland(0.56, 0.48, 54), gl3 = garland(0.46, 0.42); gl1.position.set(-0.6, 1.62, -0.17); gl2.position.set(0, 1.74, -0.19); gl3.position.set(0.6, 1.62, -0.17); cab.add(gl1, gl2, gl3);
  
  const lamp = diya(); lamp.position.set(-0.45, 0.995, 0.08); cab.add(lamp); const lamp2 = diya(); lamp2.position.set(0.45, 0.995, 0.08); lamp2.scale.setScalar(0.8); cab.add(lamp2);
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.012, 30), brass()); plate.position.set(0, 1.0, 0.1); cab.add(plate);
  for (let i = 0; i < 26; i++) { const f = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), std({ color: i % 3 ? '#F2A01E' : '#F4F0E0', roughness: 0.8 })); const a = rnd(i) * TAU, r = rnd(i + 3) * 0.12; f.position.set(Math.cos(a) * r, 1.02 + rnd(i + 5) * 0.02, 0.1 + Math.sin(a) * r); cab.add(f); }
  const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.002, 0.002, 0.28, 4), std({ color: '#4A2A1A' })); stick.position.set(0.22, 1.13, 0.0); stick.rotation.z = 0.15; cab.add(stick);
  const incense = steam(70); incense.position.set(0.24, 1.27, 0.0); incense.material.size = 0.03; incense.material.opacity = 0.18; cab.add(incense);
  // kolam on the floor
  const kolam = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.6).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ transparent: true, roughness: 0.9, map: canvasTex(512, 512, (g, w, h) => {
    g.clearRect(0, 0, w, h); g.strokeStyle = 'rgba(250,246,236,0.92)'; g.lineWidth = 7; g.lineCap = 'round';
    for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) { g.fillStyle = 'rgba(250,246,236,0.95)'; g.beginPath(); g.arc(64 + i * 96, 64 + j * 96, 6, 0, TAU); g.fill(); }
    for (let r = 1; r <= 4; r++) { g.beginPath(); for (let k = 0; k <= 64; k++) { const a = (k / 64) * TAU, rr = r * 54 + Math.sin(a * 8) * 16; g.lineTo(w / 2 + Math.cos(a) * rr, h / 2 + Math.sin(a) * rr); } g.stroke(); }
    g.fillStyle = 'rgba(214,40,57,0.8)'; for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU; g.beginPath(); g.arc(w / 2 + Math.cos(a) * 160, h / 2 + Math.sin(a) * 160, 12, 0, TAU); g.fill(); }
  }) })); kolam.position.set(0, 0.004, -1.6); kolam.receiveShadow = true; scene.add(kolam);
  // the meal: banana leaf + rice on the floor, steel tumbler
  const meal = new THREE.Group(); meal.position.set(0.3, 0.01, 0.6); scene.add(meal);
  const leaf = bananaLeaf(); meal.add(leaf); const rice = riceHeap(); rice.position.set(0.05, 0.03, 0.02); meal.add(rice);
  const dal = new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 8, 0, TAU, 0, Math.PI / 2).scale(1, 0.4, 1), std({ color: '#E0A42A', roughness: 0.3 })); dal.position.set(-0.17, 0.03, 0.06); meal.add(dal);
  const pickle = new THREE.Mesh(new THREE.SphereGeometry(0.025, 10, 6, 0, TAU, 0, Math.PI / 2).scale(1, 0.5, 1), std({ color: '#A8281E', roughness: 0.3 })); pickle.position.set(-0.24, 0.03, -0.05); meal.add(pickle);
  const ghee = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 6), new THREE.MeshPhysicalMaterial({ color: '#F2C450', roughness: 0.1, clearcoat: 1 })); ghee.position.set(0.05, 0.12, 0.02); meal.add(ghee);
  const tumbler = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.028, 0.11, 20), new THREE.MeshPhysicalMaterial({ color: '#D8DCE0', metalness: 1, roughness: 0.18 })); tumbler.position.set(0.25, 0.065, 0.2); tumbler.castShadow = true; meal.add(tumbler);
  const mst = steam(80); mst.position.set(0.05, 0.1, 0.02); meal.add(mst);
  const S = { scene, cab, lamps: [lamp, lamp2], fC, fD1, fD2, meal, rice, ghee, beam, dust, sun,
    update(t, o = {}) { lamp.userData.flicker(t, o.lamp ?? 1); lamp2.userData.flicker(t + 3, o.lamp2 ?? o.lamp ?? 1); incense.userData.update(t); mst.userData.update(t); meal.visible = !!o.meal;
      for (let i = 0; i < DN; i++) { const ph = (t * 0.03 + rnd(i)) % 1; dpos.set([-2.6 + rnd(i + 3) * 3.6 + Math.sin(t * 0.3 + i) * 0.05, 0.3 + ((rnd(i + 5) * 2.2 + t * 0.02 * (rnd(i) - 0.5)) % 2.2), -2.2 + rnd(i + 7) * 2.4 + ph * 0.1], i * 3); } dgeo.attributes.position.needsUpdate = true;
      [gl1, gl2, gl3].forEach((gl, i) => (gl.rotation.z = Math.sin(t * 1.3 + i) * 0.02)); } };
  return S;
}

// ═════════ the museum ═════════
export function museumSet(E) {
  textures(); const scene = new THREE.Scene(); scene.background = new THREE.Color('#14110E'); scene.environment = E.envMap; scene.environmentIntensity = 0.45; scene.fog = new THREE.Fog('#1A1612', 10, 30);
  const floorT = canvasTex(512, 512, (g, w, h) => { noisy(g, w, h, '#BDB2A0', ['#A89C88', '#CFC5B4', '#968A76'], 2600, [2, 9], 0.25); g.strokeStyle = 'rgba(80,70,60,0.35)'; g.lineWidth = 2; for (let i = 0; i <= 2; i++) { g.beginPath(); g.moveTo(i * 256, 0); g.lineTo(i * 256, h); g.moveTo(0, i * 256); g.lineTo(w, i * 256); g.stroke(); } }, { repeat: [10, 10] });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(24, 30).rotateX(-Math.PI / 2), new THREE.MeshPhysicalMaterial({ map: floorT, roughness: 0.22, clearcoat: 0.8, clearcoatRoughness: 0.12 })); floor.position.z = -6; floor.receiveShadow = true; scene.add(floor);
  const wallM = std({ color: '#E9E1D2', roughness: 0.9, map: canvasTex(256, 256, (g, w, h) => noisy(g, w, h, '#ECE4D6', ['#E0D6C4', '#F4EEE2'], 900, [3, 10], 0.25), { repeat: [6, 2] }) });
  const wall = (w, x, z, ry) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, 5), wallM); m.position.set(x, 2.5, z); m.rotation.y = ry; m.receiveShadow = true; scene.add(m); };
  wall(24, 0, -16, 0); wall(30, -8, -6, Math.PI / 2); wall(30, 8, -6, -Math.PI / 2);
  const dado = std({ color: '#5A3A22', roughness: 0.5 }); [[-7.98, Math.PI / 2], [7.98, -Math.PI / 2]].forEach(([x, ry]) => { const d = new THREE.Mesh(new THREE.PlaneGeometry(30, 1.0), dado); d.position.set(x, 0.5, -6); d.rotation.y = ry; scene.add(d); });
  scene.add(new THREE.HemisphereLight('#FFF4E2', '#6A5A48', 0.45));
  const spot = (x, y, z, tx, ty, tz, i = 40, ang = 0.42) => { const s = new THREE.SpotLight('#FFE6C4', i, 16, ang, 0.55, 1.4); s.position.set(x, y, z); s.target.position.set(tx, ty, tz); s.castShadow = true; s.shadow.mapSize.set(1024, 1024); s.shadow.bias = -0.0005; scene.add(s, s.target); return s; };
  spot(0, 4.6, -2.5, 0, 0.9, -5); spot(-5.5, 4.6, -6, -6.4, 1.2, -8, 30); spot(5, 4.6, -7, 7.6, 2.2, -8, 36); spot(0, 4.8, -11, 0, 2.4, -15.8, 46, 0.5);
  // banner + portrait on the back wall
  const banner = board(['SIR ARTHUR COTTON MUSEUM', 'DOWLESWARAM · RAJAHMUNDRY'], { w: 6.2, h: 1.1, bg: '#2A1E14', fg: '#F2D58A', sizes: [130, 70], radius: 10 }); banner.position.set(0, 3.55, -15.95); scene.add(banner);
  const big = frame(portraitTex({ label: 'Sir Arthur Thomas Cotton · 1803 – 1899' }), { w: 1.5, h: 1.9, gilt: true }); big.position.set(0, 2.1, -15.9); scene.add(big);
  // vitrine 1: anicut model under glass
  const vit = new THREE.Group(); vit.position.set(0, 0, -5); scene.add(vit);
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.9, 1.6), std({ color: '#3A2A1E', roughness: 0.5 })); plinth.position.y = 0.45; plinth.castShadow = plinth.receiveShadow = true; vit.add(plinth);
  const model = new THREE.Group(); model.position.y = 0.92; vit.add(model);
  const sand = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.12, 1.4), std({ color: '#C9B48A', roughness: 0.95, map: TEX.mud })); sand.position.y = 0.06; model.add(sand);
  const banks = std({ color: '#6E8A3E', roughness: 0.9 }); for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.16, 0.3), banks); b.position.set(0, 0.14, s * 0.55); model.add(b); }
  const wUp = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.03, 0.8), new THREE.MeshPhysicalMaterial({ color: '#3E7A8A', roughness: 0.05, clearcoat: 1, transparent: true, opacity: 0.85 })); wUp.position.set(-0.62, 0.16, 0); model.add(wUp);
  const wDn = wUp.clone(); wDn.position.set(0.68, 0.135, 0); wDn.scale.set(0.95, 1, 1); model.add(wDn);
  const weirM = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.09, 0.82), std({ color: '#A69C8A', roughness: 0.8 })); weirM.position.set(0.02, 0.17, 0); weirM.castShadow = true; model.add(weirM);
  const apron = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.02, 0.82), std({ color: '#968C7A' })); apron.position.set(0.17, 0.14, 0); apron.rotation.z = -0.25; model.add(apron);
  const gm = new THREE.MeshPhysicalMaterial({ color: '#ffffff', transparent: true, opacity: 0.1, roughness: 0.02, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false });
  const glass = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.7, 1.5), gm); glass.position.y = 1.27; vit.add(glass);
  const lbl1 = board(['GODAVARI ANICUT · MODEL', '1847 – 1852'], { w: 1.2, h: 0.32, bg: '#F4EEDF', fg: '#2A1E14', sizes: [80, 60], radius: 6 }); lbl1.position.set(0, 0.62, 0.81); vit.add(lbl1);
  // vitrine 2: his tools
  const tv = new THREE.Group(); tv.position.set(-6.2, 0, -8); tv.rotation.y = 0.5; scene.add(tv);
  const tp = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.95, 1.0), std({ color: '#3A2A1E', roughness: 0.5 })); tp.position.y = 0.475; tp.castShadow = true; tv.add(tp);
  const velvet = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.02, 0.9), std({ color: '#5A1A22', roughness: 1 })); velvet.position.y = 0.96; tv.add(velvet);
  const th = theodolite(); th.scale.setScalar(0.42); th.position.set(-0.45, 0.97, 0); tv.add(th);
  const comp = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.04, 28), brass()); comp.position.set(0.25, 0.99, 0.15); tv.add(comp);
  const face = new THREE.Mesh(new THREE.CircleGeometry(0.095, 28).rotateX(-Math.PI / 2), std({ map: canvasTex(128, 128, (g) => { g.fillStyle = '#F2EAD6'; g.fillRect(0, 0, 128, 128); g.strokeStyle = '#2A1E14'; g.lineWidth = 2; g.beginPath(); g.arc(64, 64, 56, 0, TAU); g.stroke(); g.fillStyle = '#B8322E'; g.beginPath(); g.moveTo(64, 14); g.lineTo(72, 64); g.lineTo(56, 64); g.fill(); g.fillStyle = '#2A1E14'; g.font = '900 20px Inter'; g.textAlign = 'center'; g.fillText('N', 64, 34); }) })); face.position.set(0.25, 1.012, 0.15); tv.add(face);
  const links = new THREE.InstancedMesh(new THREE.TorusGeometry(0.018, 0.004, 6, 12), new THREE.MeshPhysicalMaterial({ color: '#8A8278', metalness: 1, roughness: 0.4 }), 40), lm = new THREE.Matrix4();
  for (let i = 0; i < 40; i++) { const a = i * 0.23; lm.makeRotationFromEuler(new THREE.Euler(Math.PI / 2, 0, (i % 2) * Math.PI / 2)); lm.setPosition(0.45 + Math.cos(a) * (0.08 + i * 0.004), 0.975, -0.15 + Math.sin(a) * (0.08 + i * 0.004)); links.setMatrixAt(i, lm); } tv.add(links);
  const book = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.04, 0.22), std({ color: '#5A3A22', roughness: 0.7 })); book.position.set(0.05, 0.985, -0.2); book.rotation.y = 0.3; tv.add(book);
  const tglass = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.6, 0.95), gm); tglass.position.y = 1.26; tv.add(tglass);
  const lbl2 = board(['HIS SURVEY TOOLS'], { w: 0.9, h: 0.2, bg: '#F4EEDF', fg: '#2A1E14', radius: 6 }); lbl2.position.set(0, 0.66, 0.51); tv.add(lbl2);
  // plan drawing on the right wall
  const plan = board(['GODAVARI ANICUT', 'PLAN · 1847'], { w: 2.6, h: 1.6, bg: '#1F3F66', fg: '#DDE8F4', sizes: [80, 50], radius: 4 }); plan.position.set(7.95, 1.4, -8); plan.rotation.y = -Math.PI / 2; scene.add(plan);
  return { scene, vit, tv, model, th, banner, big, plan };
}

// ═════════ the bronze statue + the giant rice bowl ═════════
export function statue() {
  const g = new THREE.Group(), bronze = new THREE.MeshPhysicalMaterial({ color: '#7A5A3A', metalness: 0.9, roughness: 0.38, clearcoat: 0.3 }), stone = std({ color: '#D8D0C0', roughness: 0.8, map: TEX.mud || textures().mud });
  const ped = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.6, 1.4), std({ color: '#E8E2D4', roughness: 0.7 })); ped.position.y = 0.8; ped.castShadow = ped.receiveShadow = true; g.add(ped);
  const cap = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.18, 1.6), stone); cap.position.y = 1.69; cap.castShadow = true; g.add(cap);
  const plaque = board(['SIR ARTHUR', 'COTTON'], { w: 0.9, h: 0.42, bg: '#2A1E14', fg: '#E8C45A', sizes: [60, 70], radius: 4 }); plaque.position.set(0, 0.6, 0.71); g.add(plaque);
  const fig = new THREE.Group(); fig.position.y = 1.78; g.add(fig);
  const coatP = [[0, 0], [0.28, 0], [0.3, 0.1], [0.26, 0.55], [0.22, 0.95], [0.27, 1.25], [0.25, 1.4], [0.12, 1.47], [0, 1.47]].map(([x, y]) => new THREE.Vector2(x, y));
  const body = new THREE.Mesh(new THREE.LatheGeometry(coatP, 24), bronze); body.position.y = 0.35; body.scale.set(1, 1, 0.7); body.castShadow = true; fig.add(body);
  for (const s of [-1, 1]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.5, 10), bronze); l.position.set(s * 0.12, 0.25, 0); fig.add(l); }
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 20, 16), bronze); head.scale.set(0.92, 1.1, 1); head.position.y = 1.98; head.castShadow = true; fig.add(head);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.12, 10), bronze); neck.position.y = 1.85; fig.add(neck);
  const armA = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.055, 0.72, 10), bronze); armA.position.set(-0.32, 1.42, 0); armA.rotation.z = -0.12; fig.add(armA);
  const armB = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.055, 0.68, 10), bronze); armB.position.set(0.36, 1.6, 0.16); armB.rotation.set(0.9, 0, 0.5); fig.add(armB);   // pointing toward the river
  const scroll = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.3, 10), bronze); scroll.position.set(-0.36, 1.06, 0.05); scroll.rotation.x = Math.PI / 2; fig.add(scroll);
  const gar = garland(0.5, 0.55, 60); gar.scale.setScalar(1.15); gar.position.set(0, 1.86, 0.14); fig.add(gar);
  const gar2 = garland(1.2, 0.5, 90); gar2.position.set(0, 1.7, 0.81); g.add(gar2);
  return g;
}
export function riceBowl(n = 9000) {
  const g = new THREE.Group(), prof = []; for (let i = 0; i <= 24; i++) { const a = (i / 24) * Math.PI * 0.5; prof.push(new THREE.Vector2(Math.sin(a) * 16, (1 - Math.cos(a)) * 9)); } prof.push(new THREE.Vector2(15.6, 9)); prof.push(new THREE.Vector2(15.2, 9.2));
  for (let i = 24; i >= 0; i--) { const a = (i / 24) * Math.PI * 0.5; prof.push(new THREE.Vector2(Math.sin(a) * 15.2, 0.5 + (1 - Math.cos(a)) * 8.6)); }
  const bowl = new THREE.Mesh(new THREE.LatheGeometry(prof, 64), new THREE.MeshPhysicalMaterial({ color: '#D9A845', metalness: 1, roughness: 0.22, clearcoat: 0.6 })); bowl.castShadow = bowl.receiveShadow = true; g.add(bowl);
  const foot = new THREE.Mesh(new THREE.CylinderGeometry(6, 7, 1.2, 40), bowl.material); foot.position.y = -0.4; g.add(foot);
  const geo = new THREE.SphereGeometry(1, 6, 4); geo.scale(0.22, 0.22, 0.6);
  const inst = new THREE.InstancedMesh(geo, new THREE.MeshPhysicalMaterial({ color: '#F6F2E6', roughness: 0.45, sheen: 0.5, sheenColor: new THREE.Color('#ffffff') }), n), m = new THREE.Matrix4(), q = new THREE.Quaternion();
  for (let i = 0; i < n; i++) { const r = 15 * Math.sqrt(rnd(i * 1.3)), a = rnd(i * 2.7) * TAU, y = 7.2 + 5.2 * (1 - (r / 15) ** 2) * (0.7 + rnd(i * 4.1) * 0.3); q.setFromEuler(new THREE.Euler(rnd(i) * 3, rnd(i + 1) * 6, rnd(i + 2) * 3)); m.compose(V3(Math.cos(a) * r, y, Math.sin(a) * r), q, V3(1, 1, 1)); inst.setMatrixAt(i, m); }
  inst.castShadow = true; inst.receiveShadow = true; g.add(inst);
  const heap = new THREE.Mesh(new THREE.SphereGeometry(15, 40, 16, 0, TAU, 0, Math.PI / 2).scale(1, 0.33, 1), std({ color: '#EDE6D4', roughness: 0.6 })); heap.position.y = 7.4; g.add(heap);
  return g;
}

// ═════════ Original Konaseema Veranda & Steel Thali Meal Set (for Tholakari & Dalwa) ═════════
export function konaseemaHomeSet(E) {
  textures();
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#221A12');
  scene.environment = E.envMap;
  scene.environmentIntensity = 0.45;
  scene.fog = new THREE.Fog('#281E14', 6, 18);

  // Warm veranda floor (terracotta tiles) & carved teak dining table
  const floorT = canvasTex(512, 512, (g, w, h) => {
    noisy(g, w, h, '#9A4830', ['#863A24', '#AA563C', '#7A321E'], 2400, [2, 10], 0.24);
    g.strokeStyle = 'rgba(42,18,10,0.35)'; g.lineWidth = 3;
    for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 128, 0); g.lineTo(i * 128, h); g.moveTo(0, i * 128); g.lineTo(w, i * 128); g.stroke(); }
  }, { repeat: [4, 4] });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(8, 8).rotateX(-Math.PI / 2), new THREE.MeshPhysicalMaterial({ map: floorT, roughness: 0.4, clearcoat: 0.4 }));
  floor.receiveShadow = true; scene.add(floor);

  // Open veranda backdrop: painted lush Konaseema palm & paddy view outside the courtyard
  const viewTex = canvasTex(1024, 512, (g, w, h) => {
    const sky = g.createLinearGradient(0, 0, 0, h * 0.6); sky.addColorStop(0, '#8CC8E8'); sky.addColorStop(1, '#F6E2B8');
    g.fillStyle = sky; g.fillRect(0, 0, w, h * 0.6);
    const fld = g.createLinearGradient(0, h * 0.55, 0, h); fld.addColorStop(0, '#4E8A32'); fld.addColorStop(1, '#2D5A1C');
    g.fillStyle = fld; g.fillRect(0, h * 0.55, w, h * 0.45);
    for (let i = 0; i < 9; i++) {
      const x = 70 + i * 115 + (rnd(i) - 0.5) * 35, topY = 90 + rnd(i + 4) * 70;
      g.strokeStyle = '#5B432C'; g.lineWidth = 10; g.beginPath(); g.moveTo(x, h * 0.65); g.quadraticCurveTo(x + 12, (h * 0.65 + topY) / 2, x, topY); g.stroke();
      g.strokeStyle = '#2E6A22'; g.lineWidth = 6;
      for (let f = 0; f < 7; f++) { const a = (f / 7) * TAU; g.beginPath(); g.moveTo(x, topY); g.quadraticCurveTo(x + Math.cos(a) * 44, topY + Math.sin(a) * 18 - 10, x + Math.cos(a) * 78, topY + Math.sin(a) * 34 + 18); g.stroke(); }
    }
  });
  const backView = new THREE.Mesh(new THREE.PlaneGeometry(9, 4.2), std({ map: viewTex, roughness: 0.9 }));
  backView.position.set(0, 1.9, -3.2); scene.add(backView);

  // Veranda low parapet + carved wooden pillars framing the open Konaseema palm view
  const wallT = canvasTex(512, 512, (g, w, h) => noisy(g, w, h, '#EFE0B8', ['#E4D2A4', '#F6EACA', '#DAC496'], 2000, [3, 12], 0.2), { repeat: [3, 1] });
  const parapet = new THREE.Mesh(new THREE.BoxGeometry(8, 0.45, 0.25), std({ map: wallT, roughness: 0.9 }));
  parapet.position.set(0, 0.22, -2.2); parapet.receiveShadow = true; scene.add(parapet);
  backView.position.set(0, 1.35, -3.2);
  const teak = std({ color: '#5E341A', roughness: 0.48 });
  for (const px of [-2.1, -0.7, 0.7, 2.1]) {
    const pil = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.095, 3.2, 12), teak);
    pil.position.set(px, 1.6, -2.15); pil.castShadow = true; scene.add(pil);
  }
  const beamTop = new THREE.Mesh(new THREE.BoxGeometry(8, 0.22, 0.3), teak); beamTop.position.set(0, 3.05, -2.15); scene.add(beamTop);

  // Warm wooden dining table
  const woodTex = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#6E4022'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 6) { g.fillStyle = `rgba(${y % 12 ? '92,52,26' : '54,28,12'},0.28)`; g.fillRect(0, y, w, 4); }
  }, { repeat: [2, 2] });
  const table = new THREE.Group(); table.position.set(0, 0, 0.2); scene.add(table);
  const top = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.06, 0.95), std({ map: woodTex, roughness: 0.42 }));
  top.position.y = 0.74; top.castShadow = top.receiveShadow = true; table.add(top);
  for (const sx of [-0.62, 0.62]) for (const sz of [-0.36, 0.36]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.72, 0.07), teak);
    leg.position.set(sx, 0.36, sz); leg.castShadow = true; table.add(leg);
  }

  // Steel South Indian Thali Plate + Steaming Rice Heap + Katoris + Tumbler
  const steel = new THREE.MeshPhysicalMaterial({ color: '#DCE2E8', metalness: 0.92, roughness: 0.16, clearcoat: 0.5 });
  const meal = new THREE.Group(); meal.position.set(0, 0.77, 0.2); scene.add(meal);
  const plateProf = [[0, 0], [0.22, 0], [0.24, 0.025], [0.235, 0.028], [0.215, 0.008], [0, 0.008]].map(([x, y]) => new THREE.Vector2(x, y));
  const plate = new THREE.Mesh(new THREE.LatheGeometry(plateProf, 48), steel);
  plate.castShadow = plate.receiveShadow = true; meal.add(plate);

  // Banana leaf liner inside the steel plate
  const leafDisc = new THREE.Mesh(new THREE.CircleGeometry(0.205, 36).rotateX(-Math.PI / 2), std({ color: '#3E822B', roughness: 0.45 }));
  leafDisc.position.y = 0.011; leafDisc.receiveShadow = true; meal.add(leafDisc);

  const rice = riceHeap(2800, 0.125, 0.085); rice.position.set(0.02, 0.014, 0.02); meal.add(rice);
  const ghee = new THREE.Mesh(new THREE.SphereGeometry(0.016, 12, 8), new THREE.MeshPhysicalMaterial({ color: '#F6C642', roughness: 0.08, clearcoat: 1 }));
  ghee.position.set(0.02, 0.102, 0.02); meal.add(ghee);

  // Two steel katoris (dal & green chutney) + avakaya pickle
  const katori = (x, z, col) => {
    const kg = new THREE.Group(); kg.position.set(x, 0.012, z);
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.036, 0.036, 20, 1, true), steel);
    cup.position.y = 0.018; cup.castShadow = true; kg.add(cup);
    const fill = new THREE.Mesh(new THREE.CircleGeometry(0.041, 20).rotateX(-Math.PI / 2), std({ color: col, roughness: 0.3 }));
    fill.position.y = 0.032; kg.add(fill);
    meal.add(kg);
  };
  katori(-0.11, -0.07, '#E4A828');
  katori(0.0, -0.12, '#C83A22');
  const pickle = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 6, 0, TAU, 0, Math.PI / 2).scale(1, 0.45, 1), std({ color: '#9E2418', roughness: 0.3 }));
  pickle.position.set(-0.13, 0.012, 0.04); meal.add(pickle);

  const tumbler = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.026, 0.105, 22), steel);
  tumbler.position.set(0.32, 0.052, -0.08); tumbler.castShadow = true; meal.add(tumbler);

  const mst = steam(90); mst.position.set(0.02, 0.09, 0.02); meal.add(mst);

  // Lighting: sun + warm veranda fill
  const sun = new THREE.DirectionalLight('#FFE4B8', 2.8);
  sun.position.set(-3.5, 4.5, -2.5); sun.target.position.set(0, 0.8, 0.2);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -2.5, right: 2.5, top: 2.5, bottom: -2.5, near: 0.5, far: 14 });
  sun.shadow.bias = -0.0004; scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight('#FFF4E0', '#6A4A30', 0.85); scene.add(hemi);

  return {
    scene, meal, rice, ghee, sun, hemi,
    update(t) { mst.userData.update(t, 0.42, 0.06); },
  };
}
