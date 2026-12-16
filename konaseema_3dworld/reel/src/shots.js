// THOLAKARI & DALWA — Konaseema two-crop cycle. 33 shots; every cut / pop / camera key sits on a spoken word: W('word', line).
// Sets: KONASEEMA DELTA (dry elsewhere → green delta → barrage → canals → monsoon transplant → cyclone → mist harvest →
// Sankranti → dry gap → rotational water → Dalwa sun → golden harvest) · HOME (banana-leaf meal callback).
import * as THREE from 'three';
import { clamp, lerp, eio, rnd, spring, softBack, easeOutBack, popIn, popInOut } from './core/lib.js';
import { T, Wd } from './core/timing.js';
import * as WD from './world.js';
import { V3 } from './world.js';
import { Person, HOLD } from './people.js';
import * as N from './nature.js';
import * as D from './delta.js';
import * as IN from './interiors.js';
import { makeLabelFitter } from './labels.js';

const mix = (a, b, k) => a.clone().lerp(b, k);
const talk = (t, on = 1) => (on ? 0.3 + 0.7 * Math.abs(Math.sin(t * 13)) * (0.6 + 0.4 * Math.sin(t * 5.3)) : 0);
const blink = (t, off = 0) => (((t + off) % 3.1) < 0.12 ? 1 : 0);
const std = (o) => new THREE.MeshStandardMaterial(o);
const H = N.height;
const seg = (t, a, b) => clamp((t - a) / (b - a));

// ═════════ cast (from the script: a Konaseema farming family + the people of the water) ═════════
export const LOOKS = {
  ramu: { skin: '#8A5A3C', hair: 'short', shirt: '#F1EEE6', lower: 'lungi', lowerCol: '#2F4E8C', lowerCol2: '#DCE3F0', check: true, towel: '#B8322E', mustache: true },
  lakshmi: { skin: '#9A6444', hair: 'bun', lower: 'saree', sareeCol: '#2E7A4A', sareeBorder: '#E2B33C', blouse: '#C8452E' },
  thatha: { skin: '#7A4E34', hair: 'grey', banian: true, shirt: '#F4F1EA', lower: 'dhoti', lowerCol: '#F2EEE4', border: '#C9A13B', mustache: true },
  chinni: { skin: '#94603F', hair: 'short', shirt: '#E2B33C', lower: 'pants', lowerCol: '#2F4E8C' },
  w1: { skin: '#7E5238', hair: 'bun', lower: 'saree', sareeCol: '#B8452E', sareeBorder: '#2E5A8A', blouse: '#2E5A8A' },
  w2: { skin: '#8A5A3C', hair: 'bun', lower: 'saree', sareeCol: '#7A3E8A', sareeBorder: '#E2B33C', blouse: '#E2B33C' },
  lashkar: { skin: '#7A4E34', hair: 'cap', capCol: '#A89464', shirt: '#C2AE80', lower: 'pants', lowerCol: '#A8966A', mustache: true },
  dry: { skin: '#6E4630', hair: 'turban', capCol: '#E8E0CE', bare: true, thin: true, lower: 'dhoti', lowerCol: '#D8CCB4', mustache: true },
};
// cut-outs are unlit — tint them per light so they sit in the same world as the 3D set
const TINT = { famine: '#F6E0C4', dawn: '#FFE6D0', noon: '#FFFFFF', golden: '#FFD8B8', monsoon: '#B9C3CC', storm: '#8E98A8', mist: '#ECE6DE', home: '#FFE6C8' };
Object.assign(WD.TOD, {
  famine: { top: '#7F98B6', hor: '#EBD5AA', bot: '#D9C29A', sun: '#FFF0D2', sunI: 3.7, sunDir: [-0.3, 0.9, 0.3], hemiS: '#EADCC2', hemiG: '#8A6A40', hemiI: 0.8, fog: '#E4CFA6', fogD: 0.0046, exposure: 1.0, glow: '#FFF4D8' },
  golden: { top: '#3A66A8', hor: '#FFC98A', bot: '#E8A870', sun: '#FFC48A', sunI: 3.0, sunDir: [-0.8, 0.2, 0.45], hemiS: '#C8D2E8', hemiG: '#6A5038', hemiI: 0.75, fog: '#F2C8A0', fogD: 0.0028, exposure: 1.0, glow: '#FFA860' },
  monsoon: { top: '#55657A', hor: '#A2ACB4', bot: '#7E8892', sun: '#D0D6DC', sunI: 1.5, sunDir: [-0.3, 0.8, 0.4], hemiS: '#B4BEC8', hemiG: '#4E4E40', hemiI: 1.2, fog: '#8E9AA4', fogD: 0.0075, exposure: 1.05, glow: '#B8C2CC' },
  mist: { top: '#9AB0C8', hor: '#F2E6D6', bot: '#E8DCCC', sun: '#FFE0BC', sunI: 2.3, sunDir: [-0.8, 0.2, -0.35], hemiS: '#ECE8E2', hemiG: '#7A6A58', hemiI: 1.0, fog: '#ECE4DA', fogD: 0.006, exposure: 1.0, glow: '#FFD8A8' },
});
const INK = '#24160E';
HOLD.sickle = (g, x, y) => { g.translate(x, y); g.fillStyle = '#6A4424'; g.strokeStyle = INK; g.lineWidth = 3; g.fillRect(-7, -12, 14, 62); g.strokeRect(-7, -12, 14, 62); g.strokeStyle = '#C9CED6'; g.lineWidth = 11; g.beginPath(); g.arc(34, -14, 36, Math.PI, Math.PI * 1.85); g.stroke(); g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); g.arc(34, -14, 41, Math.PI, Math.PI * 1.85); g.stroke(); };
HOLD.seedling = (g, x, y) => { g.translate(x, y); g.fillStyle = '#7A5A3A'; g.beginPath(); g.ellipse(0, 20, 26, 12, 0, 0, 7); g.fill(); for (let i = 0; i < 14; i++) { g.strokeStyle = i % 2 ? '#5E9A34' : '#86BE4A'; g.lineWidth = 5; g.beginPath(); g.moveTo(-14 + i * 2, 14); g.quadraticCurveTo(-20 + i * 3, -40, -40 + i * 6, -80 - (i % 3) * 10); g.stroke(); } g.fillStyle = '#C8A86A'; g.fillRect(-18, 0, 36, 9); };
HOLD.sheaf = (g, x, y) => { g.translate(x, y); g.rotate(-0.25); for (let i = 0; i < 16; i++) { g.strokeStyle = i % 2 ? '#C89A3A' : '#E2B84A'; g.lineWidth = 6; g.beginPath(); g.moveTo(-10 + i * 1.4, 60); g.lineTo(-30 + i * 4, -70); g.stroke(); g.fillStyle = '#F0C850'; g.beginPath(); g.ellipse(-30 + i * 4 - 6, -82, 6, 16, 0.3, 0, 7); g.fill(); } g.fillStyle = '#8A6A2A'; g.fillRect(-20, 8, 40, 10); };

export function buildShots(E) {
  const S = [], BEATS = new Set();
  const cam = new THREE.PerspectiveCamera(40, 1080 / 1920, 0.05, 4000);
  const FIT = makeLabelFitter(cam);
  const add = (id, at, note, draw) => S.push({ id, at, note, draw });
  const beat = (...ts) => ts.forEach((x) => BEATS.add(+x.toFixed(2)));
  const W = (w, l) => Wd(w, l);
  E.renderer.localClippingEnabled = true;
  const labels = [];
  const shoot = (scene, people, from, to, at, at2, k, look = {}) => {
    if (cam.fov !== (look.fov || 40)) { cam.fov = look.fov || 40; cam.updateProjectionMatrix(); }
    cam.position.copy(mix(from, to, k)); const tg = at2 ? mix(at, at2, k) : at; cam.lookAt(tg);
    if (look.roll) cam.rotateZ(look.roll);
    if (look.shake) { cam.position.x += Math.sin(look.t * 53) * look.shake; cam.position.y += Math.sin(look.t * 71) * look.shake; }
    cam.updateMatrixWorld();
    people.forEach((p) => p.group.visible && p.face(cam));
    FIT.begin();
    labels.forEach((b) => { if (b.visible && b.parent === scene) { b.rotation.y = Math.atan2(cam.position.x - b.position.x, cam.position.z - b.position.z); FIT.fit(b); } });
    window.__last = { scene, cam };
    E.render(scene, cam, { bloom: 0.3, aperture: 0.0012, maxblur: 0.006, ...look, focus: look.focus ?? cam.position.distanceTo(look.focusAt || tg) });
  };
  const pop = (obj, k, base = 1) => { obj.visible = k > 0.001; obj.scale.setScalar(Math.max(0.001, k * base)); obj.userData.popK = Math.max(0.001, k); return obj; };
  const keys = (t, K) => { if (t <= K[0][0]) return K[0][1]; for (let i = 1; i < K.length; i++) if (t <= K[i][0]) return lerp(K[i - 1][1], K[i][1], eio((t - K[i - 1][0]) / (K[i][0] - K[i - 1][0]))); return K[K.length - 1][1]; };

  // ═════════════════════════ SET 1 · KONASEEMA DELTA ═════════════════════════
  const VL = WD.outdoor(E, { shadowBox: 30 }), vl = VL.scene; WD.textures();
  const setShadow = (b) => { const c = VL.sun.shadow.camera; if (c.right !== b) { Object.assign(c, { left: -b, right: b, top: b, bottom: -b }); c.updateProjectionMatrix(); } };
  vl.add(N.terrain());
  const upR = N.riverRibbon(-1900, N.WEIR_X), dnR = N.riverRibbon(N.WEIR_X, 900), seaM = N.sea(); vl.add(upR, dnR, seaM);
  const canal = N.canalWater(); vl.add(canal);
  const branches = D.branchWaters(); branches.forEach((b) => vl.add(b.east, b.west));
  const fwater = D.fieldWater(); vl.add(fwater);
  vl.add(N.grass(), N.reeds(), D.bundGrass(), D.canalReeds());
  const paddy = D.paddy(); vl.add(paddy);
  const FP = N.forestPoints(); Object.entries(FP).forEach(([k, pts], i) => vl.add(N.trees(k, pts, i + 1)));
  vl.add(N.rocks());
  const palmPts = D.palmPoints(); vl.add(D.palms(palmPts)); vl.add(D.banana(D.bananaPoints()));
  const vil = D.village(); vl.add(vil); const VP = vil.userData;
  const bar = D.barrage(); vl.add(bar);
  const sluice = N.headSluice(); sluice.position.set(N.canalX(-50), 0, -50); vl.add(sluice);
  const gates = N.BRANCH_Z.map((zb) => { const g = D.miniGate(); g.position.set(N.canalX(zb) + 6, 0, zb); vl.add(g); return g; });
  const clouds = N.clouds(30); vl.add(clouds);
  const birds = N.birds(16); vl.add(birds);
  const boats = [N.boat(), N.boat()]; boats.forEach((b) => { b.scale.setScalar(0.8); vl.add(b); });
  const rain = D.rain(7000), splash = D.splashes(900), mist = D.mist(46); vl.add(rain, splash, mist);
  // field outlet: a pipe through the branch-canal levee pouring into the hero plot
  const outlet = new THREE.Group(); { const con = std({ color: '#B8B0A0', roughness: 0.9, map: WD.TEX.concrete }); const box = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.0, 1.2), con); box.castShadow = box.receiveShadow = true; outlet.add(box);
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 1.4, 16, 1, true).rotateX(Math.PI / 2), std({ color: '#6E6A62', roughness: 0.6, side: THREE.DoubleSide })); pipe.position.set(0, 0.1, -0.9); outlet.add(pipe); }
  const ft = N.NT.foam.clone(); ft.needsUpdate = true; ft.wrapS = ft.wrapT = THREE.RepeatWrapping; ft.repeat.set(1, 2);
  const stream = new THREE.Mesh((() => { const c = new THREE.QuadraticBezierCurve3(V3(0, 0.1, -1.55), V3(0, 0.15, -2.2), V3(0, -0.5, -2.6)); return new THREE.TubeGeometry(c, 12, 0.17, 10, false); })(), new THREE.MeshStandardMaterial({ map: ft, color: '#E8F0F0', transparent: true, opacity: 0.9, roughness: 0.2 })); outlet.add(stream);
  const pool = new THREE.Mesh(new THREE.CircleGeometry(0.9, 24).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: N.NT.foam, color: '#F4F8F6', transparent: true, opacity: 0.8, depthWrite: false })); pool.position.set(0, -0.32, -2.7); outlet.add(pool);
  const OUT = [46, -144.2]; outlet.position.set(OUT[0], H(OUT[0], OUT[1] + 0.6) - 0.35, OUT[1]); vl.add(outlet);
  // sheaves left on the stubble during the harvest
  const sheafN = 140, sheaves = new THREE.InstancedMesh(new THREE.LatheGeometry([[0, 0], [0.1, 0], [0.08, 0.2], [0.06, 0.27], [0.09, 0.33], [0.17, 0.5], [0.2, 0.58], [0.12, 0.64], [0, 0.66]].map(([a, b]) => new THREE.Vector2(a, b)), 12), std({ color: '#D8B050', roughness: 0.95, map: WD.TEX.grass, side: THREE.DoubleSide }), sheafN); sheaves.castShadow = true; sheaves.frustumCulled = false; vl.add(sheaves);
  const placeSheaves = (x0, x1, z0, z1) => { const m = new THREE.Matrix4(), q = new THREE.Quaternion(); let n = 0; for (let i = 0; i < sheafN; i++) { const x = 14.6 + (i % 14) * 1.8 + (rnd(i) - 0.5) * 0.5, z = -135.4 + Math.floor(i / 14) * 1.8 + (rnd(i * 3) - 0.5) * 0.5;
      if (x > x0 && x < x1 && z > z0 && z < z1 && z < -118.6) { const lay = rnd(i * 7) < 0.5; q.setFromEuler(new THREE.Euler((rnd(i * 5) - 0.5) * 0.25, rnd(i) * 6, lay ? 1.45 : (rnd(i * 9) - 0.5) * 0.2)); m.compose(V3(x, H(x, z) + (lay ? 0.12 : 0.02), z), q, V3(1, 1, 1)); } else m.makeScale(0, 0, 0); sheaves.setMatrixAt(i, m); n++; } sheaves.instanceMatrix.needsUpdate = true; };
  const sparkle = (() => { const n = 400, pos = new Float32Array(n * 3), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); const p = new THREE.Points(g, new THREE.PointsMaterial({ map: WD.TEX.dot, size: 0.35, transparent: true, depthWrite: false, color: '#FFE7A0', blending: THREE.AdditiveBlending, toneMapped: false })); p.frustumCulled = false;
    p.userData.update = (t, c, k, along = V3(0, 0, -1)) => { p.visible = k > 0.01; p.material.opacity = k; for (let i = 0; i < n; i++) { const ph = (t * 0.5 + rnd(i)) % 1, d = ph * 40; pos.set([c.x + along.x * d + (rnd(i * 3) - 0.5) * 9, c.y + 0.4 + rnd(i * 5) * 2 + Math.sin(t * 3 + i) * 0.3, c.z + along.z * d + (rnd(i * 7) - 0.5) * 9], i * 3); } g.attributes.position.needsUpdate = true; }; return p; })();
  vl.add(sparkle);

  // people of the delta
  const ramu = new Person(LOOKS.ramu, { height: 1.7 }), lakshmi = new Person(LOOKS.lakshmi, { height: 1.56 }), thatha = new Person(LOOKS.thatha, { height: 1.62 }), chinni = new Person(LOOKS.chinni, { height: 1.12 });
  const w1 = new Person(LOOKS.w1, { height: 1.54 }), w2 = new Person(LOOKS.w2, { height: 1.52 }), lashkar = new Person(LOOKS.lashkar, { height: 1.72 }), dryF = new Person(LOOKS.dry, { height: 1.64 });
  const vlPeople = [ramu, lakshmi, thatha, chinni, w1, w2, lashkar, dryF]; vlPeople.forEach((p) => vl.add(p.group));
  const P = (p, x, z, dy = 0) => p.show(true).at(x, H(x, z) + dy, z);

  const lbl = (scene, lines, o) => { const b = WD.board(lines, { lit: true, ...o }); b.children[0].material.depthTest = false; b.children[0].renderOrder = 50; scene.add(b); labels.push(b); return b; };
  const DARK = 'rgba(30,20,10,0.78)', RAINB = 'rgba(22,48,86,0.86)', SUNB = 'rgba(150,88,10,0.88)', GRN = 'rgba(20,56,24,0.84)';
  const L = {
    one: lbl(vl, ['YEAR KI 1 PANTA', 'ade kastam'], { w: 2.6, h: 0.95, bg: DARK, fg: '#FFE2A0', sizes: [110, 60], radius: 40 }),
    kona: lbl(vl, ['KONASEEMA'], { w: 30, h: 8, bg: GRN, fg: '#FFE27A', radius: 70 }),
    two: lbl(vl, ['RENDU PEDDA', 'VARI PANTALU'], { w: 22, h: 9, bg: DARK, fg: '#FFFFFF', sizes: [100, 100], radius: 60 }),
    q: lbl(vl, '?', { w: 0.7, h: 0.7, bg: '#FFD43B', fg: '#2A1A10', radius: 140 }),
    oneTwo: lbl(vl, ['OKKATE BHOOMI', '= 2 PANTALU?'], { w: 2.5, h: 0.95, bg: DARK, fg: '#FFE2A0', sizes: [100, 100], radius: 40 }),
    tho: lbl(vl, ['THOLAKARI', 'varsham panta · Kharif'], { w: 2.6, h: 1.0, bg: RAINB, fg: '#FFFFFF', sizes: [120, 56], radius: 40 }),
    dal: lbl(vl, ['DALWA', 'enda panta · Rabi'], { w: 2.6, h: 1.0, bg: SUNB, fg: '#FFFFFF', sizes: [120, 56], radius: 40 }),
    net: lbl(vl, ['GODAVARI', 'CANAL NETWORK'], { w: 26, h: 10, bg: 'rgba(14,40,60,0.82)', fg: '#FFFFFF', sizes: [110, 80], radius: 60 }),
    june: lbl(vl, ['JUNE 1'], { w: 18, h: 6, bg: DARK, fg: '#FFB43A', radius: 60 }),
    dow: lbl(vl, ['DOWLESWARAM', 'BARRAGE'], { w: 24, h: 9, bg: 'rgba(14,30,44,0.82)', fg: '#FFFFFF', sizes: [110, 80], radius: 60 }),
    lakh: lbl(vl, ['2 LAKH', 'EKARALU'], { w: 30, h: 13, bg: GRN, fg: '#FFE27A', sizes: [130, 80], radius: 70 }),
    thoStart: lbl(vl, ['THOLAKARI', 'June → November'], { w: 2.4, h: 0.95, bg: RAINB, fg: '#FFFFFF', sizes: [120, 60], radius: 40 }),
    sky: lbl(vl, ['AAKASAM NUNCHI', 'VARSHAM'], { w: 2.6, h: 0.95, bg: RAINB, fg: '#FFFFFF', sizes: [100, 100], radius: 40 }),
    canalN: lbl(vl, ['CANAL NUNCHI', 'NEERU'], { w: 2.2, h: 0.85, bg: 'rgba(14,40,60,0.86)', fg: '#FFFFFF', sizes: [100, 100], radius: 40 }),
    sea: lbl(vl, ['PACHANI', 'SAMUDRAM'], { w: 20, h: 8.5, bg: GRN, fg: '#FFE27A', sizes: [110, 110], radius: 60 }),
    easy: lbl(vl, ['EASY KAADU!'], { w: 2.4, h: 0.7, bg: 'rgba(120,20,16,0.88)', fg: '#FFFFFF', radius: 40 }),
    cyc: lbl(vl, ['OCT – NOV', 'CYCLONES'], { w: 6, h: 2.6, bg: 'rgba(110,16,12,0.86)', fg: '#FFFFFF', sizes: [100, 120], radius: 50 }),
    dec: lbl(vl, ['DECEMBER', 'chali manchu'], { w: 9, h: 3.4, bg: DARK, fg: '#FFE2A0', sizes: [120, 70], radius: 50 }),
    gold: lbl(vl, ['BANGARU', 'VARI KOTHA'], { w: 2.5, h: 1.0, bg: SUNB, fg: '#FFFFFF', sizes: [100, 100], radius: 40 }),
    sank: lbl(vl, ['SANKRANTI', 'kotha dhanyam intiki'], { w: 3.2, h: 1.2, bg: 'rgba(150,30,60,0.88)', fg: '#FFFFFF', sizes: [120, 60], radius: 44 }),
    rest: lbl(vl, ['REST LEDU'], { w: 2.0, h: 0.65, bg: DARK, fg: '#FFFFFF', radius: 40 }),
    second: lbl(vl, ['RENDO PANTA', 'ELA?'], { w: 1.5, h: 0.62, bg: DARK, fg: '#FFE2A0', sizes: [100, 100], radius: 40 }),
    magic: lbl(vl, ['GODAVARI', 'CANALS MAGIC'], { w: 7, h: 2.8, bg: 'rgba(14,40,60,0.84)', fg: '#FFE27A', sizes: [110, 80], radius: 50 }),
    janfeb: lbl(vl, ['JAN – FEB'], { w: 22, h: 7, bg: DARK, fg: '#FFB43A', radius: 60 }),
    rot: lbl(vl, ['ROTATIONAL', 'vanthula vaariga neeru'], { w: 26, h: 10, bg: 'rgba(14,40,60,0.84)', fg: '#FFFFFF', sizes: [110, 60], radius: 60 }),
    n1: lbl(vl, ['1'], { w: 5, h: 5, bg: '#FFD43B', fg: '#2A1A10', radius: 140 }), n2: lbl(vl, ['2'], { w: 5, h: 5, bg: '#FFD43B', fg: '#2A1A10', radius: 140 }), n3: lbl(vl, ['3'], { w: 5, h: 5, bg: '#FFD43B', fg: '#2A1A10', radius: 140 }),
    dal2: lbl(vl, ['DALWA', '2nd panta · Rabi'], { w: 2.6, h: 1.0, bg: SUNB, fg: '#FFFFFF', sizes: [120, 56], radius: 40 }),
    noCyc: lbl(vl, ['CYCLONE BHAYAM LEDU'], { w: 20, h: 4, bg: SUNB, fg: '#FFFFFF', radius: 50 }),
    noCl: lbl(vl, ['MABBULU LEVU'], { w: 14, h: 4, bg: 'rgba(20,80,150,0.86)', fg: '#FFFFFF', radius: 50 }),
    yield: lbl(vl, ['↑ EKKUVA DIGUBADI', 'Tholakari kante'], { w: 3.0, h: 1.05, bg: SUNB, fg: '#FFFFFF', sizes: [100, 60], radius: 40 }),
    apr: lbl(vl, ['APRIL – MAY', 'Dalwa kotha ready'], { w: 3.0, h: 1.1, bg: SUNB, fg: '#FFFFFF', sizes: [110, 60], radius: 40 }),
    mon: lbl(vl, ['MONSOON', 'buradalo naatlu'], { w: 2.6, h: 1.0, bg: RAINB, fg: '#FFFFFF', sizes: [110, 60], radius: 40 }),
    win: lbl(vl, ['WINTER', 'manchulo kotha'], { w: 7, h: 2.7, bg: DARK, fg: '#FFE2A0', sizes: [110, 60], radius: 50 }),
    tho3: lbl(vl, ['THOLAKARI'], { w: 2.3, h: 0.7, bg: RAINB, fg: '#FFFFFF', radius: 40 }), dal3: lbl(vl, ['DALWA'], { w: 2.3, h: 0.7, bg: SUNB, fg: '#FFFFFF', radius: 40 }),
    two2: lbl(vl, ['2 SEASONS · 2 PANTALU'], { w: 3.6, h: 0.7, bg: DARK, fg: '#FFE27A', radius: 40 }),
    kona2: lbl(vl, ['KONASEEMA'], { w: 40, h: 10, bg: GRN, fg: '#FFE27A', radius: 80 }),
    green: lbl(vl, ['EPPUDU PACHAGA'], { w: 34, h: 8, bg: 'rgba(30,20,10,0.72)', fg: '#FFFFFF', radius: 70 }),
  };
  const vlLabels = Object.values(L);

  /** reset the whole delta for a shot */
  const showV = (o = {}) => {
    const t = o.t || 0, green = o.green ?? 1;
    N.TER.uGreen.value = green; N.VEG.uGreen.value = green; N.VEG.uTime.value = t; N.VEG.uWind.value = o.wind ?? 1; N.VEG.uGrow.value = lerp(0.45, 1, green); N.setCanopy(o.canopy ?? green);
    D.PALM.uTime.value = t; D.PALM.uWind.value = o.palmWind ?? (o.wind ?? 1); D.PALM.uBias.value = o.bias ?? 0;
    paddy.visible = o.grow != null; Object.assign(D.PD.uGrow, { value: o.grow ?? 0 }); D.PD.uRipe.value = o.ripe ?? 0; D.PD.uLodge.value = o.lodge ?? 0; D.PD.uTime.value = t; D.PD.uWind.value = o.wind ?? 1;
    D.PD.uCut.value.set(...(o.cut || [0, 0, 0, 0]));
    const up = o.wUp ?? 0.3, dn = o.wDn ?? -1.2; upR.userData.level(up); dnR.userData.level(dn);
    const wc = o.wCol || '#567262'; upR.material.color.set(wc); dnR.material.color.set(wc);
    canal.visible = o.canal !== false; canal.userData.set(o.canal ? o.canal[0] : -0.9, o.canal ? o.canal[1] : -640, t);
    const br = o.br ?? [[400, 400], [400, 400], [400, 400]]; branches.forEach((b, i) => { b.east.userData.set(o.brLevel ?? -0.45, br[i][0], t); b.west.userData.set(o.brLevel ?? -0.45, br[i][1], t); });
    const fw = o.field ?? [0.5, 1e4]; fwater.userData.set(fw[0], fw[1], o.fieldCol || '#7E9488');
    bar.userData.set(o.lift ?? 1, o.flow ?? 0.6, t, up, dn); sluice.userData.lift(o.sluice ?? 1); gates.forEach((g, i) => g.userData.lift(o.gates ? o.gates[i] : 1));
    WD.animWater(t); WD.TEX.ripple.offset.set(t * 0.05, t * 0.006);
    boats.forEach((b, i) => { const x = -160 + i * 230 + ((t * 2.2 + i * 40) % 80), z = N.zc(x) + (i ? -18 : 16); b.position.set(x, up + 0.05, z); b.rotation.y = Math.atan2(N.zc(x + 1) - N.zc(x), 1) * -1; b.rotation.z = Math.sin(t * 1.3 + i) * 0.03; });
    rain.userData.update(t, o.rainAt || cam.position, o.rain || 0, o.rainWind || 0); splash.userData.update(t, o.rainAt || cam.position, (o.field?.[0] ?? 0.5) + 0.0, (o.rain || 0) * (o.splash ?? 1));
    mist.userData.update(t, o.mistAt || V3(40, H(40, -126), -126), o.mist || 0);
    VP.grain.userData.set(o.grain ?? 0); VP.rangoli.visible = !!o.rangoli; VP.kites.visible = !!o.kites; if (o.kites) VP.kites.userData.update(t, V3(80, 4, -96), cam);
    outlet.visible = !!o.outlet; if (o.outlet) { ft.offset.y = -t * 2.4; stream.visible = pool.visible = o.outlet > 0.5; }
    sheaves.visible = !!o.sheaves; if (o.sheaves) placeSheaves(...o.sheaves);
    sparkle.visible = false;
    vlLabels.forEach((b) => (b.visible = false)); vlPeople.forEach((p) => { p.show(false); p.flip = false; p.mat.color.set(TINT[o.tint || o.tod || 'dawn']); });
    VL.focusAt.copy(o.sunAt || V3(40, 0, -126)); VL.setTOD(o.tod || 'dawn', o.tod2, o.k || 0, { stars: 0, flash: o.flash || 0 }); vl.fog.density *= o.fogK ?? 0.55; setShadow(o.box || 30);
    clouds.userData.tint(o.cloudCol || '#FFFFFF', o.cloudO ?? 0.8); birds.visible = !!o.birds; if (o.birds) birds.userData.update(t, o.birdAt || V3(40, 22, -160), cam);
  };
  const lookV = (o = {}) => ({ exposure: VL.look.exposure, bloom: 0.22, bloomThreshold: 0.88, vignette: 0.22, sat: 1.1, ...o });
  const HB = [40, -126];            // hero bund (a north–south bund between two plots)
  const A = (x, z, dy = 0) => V3(x, H(x, z) + dy, z);

  // ═════════════════════════ SET 2 · HOME (callback) ═════════════════════════
  const HM = IN.homeSet(E), hm = HM.scene; HM.fC.visible = false;
  const hKid = new Person(LOOKS.chinni, { height: 1.12 }), hAmma = new Person(LOOKS.lakshmi, { height: 1.56 }), hmPeople = [hKid, hAmma];
  hmPeople.forEach((p) => { hm.add(p.group); p.mat.color.set(TINT.home); p.mat.fog = false; });
  const hTho = lbl(hm, ['THOLAKARI', 'varsham lo pandindo'], { w: 0.44, h: 0.18, bg: RAINB, fg: '#FFFFFF', sizes: [110, 60], radius: 30 });
  const hDal = lbl(hm, ['DALWA', 'endalo pandindo'], { w: 0.44, h: 0.18, bg: SUNB, fg: '#FFFFFF', sizes: [110, 60], radius: 30 });
  const hQ = lbl(hm, ['?'], { w: 0.2, h: 0.2, bg: '#FFD43B', fg: '#2A1A10', radius: 140 });
  const showHM = (o = {}) => { hmPeople.forEach((p) => p.show(false)); [hTho, hDal, hQ].forEach((b) => (b.visible = false)); HM.update(o.t || 0, o); };
  const lookH = (o = {}) => ({ exposure: 0.85, bloom: 0.22, bloomThreshold: 0.92, sat: 1.04, vignette: 0.3, ...o });

  // ═════════════════════════ SHOTS ═════════════════════════
  // ── [0] Chala chotla year ki okka panta pandinchadame kastam. ──
  add('S01', 0, 'elsewhere: parched land, a thin farmer looks at an empty sky; YEAR KI 1 PANTA', (lt, d, t, blit) => {
    const x = 150, z = 84;
    showV({ t, tod: 'famine', green: 0, canopy: 0.05, wUp: -2.6, wDn: -2.6, canal: false, field: [0, 0], sunAt: V3(x, 0, z), box: 18, tint: 'famine', wind: 0.4, cloudO: 0.3 });
    beat(W('chotla', 0), W('year', 0), W('okka', 0), W('pandinchadame', 0), W('kastam', 0));
    P(dryF, x, z).set({ mood: t < W('pandinchadame', 0) ? 'worried' : 'sad', blink: blink(t), armL: [8, 8], armR: t > W('okka', 0) ? [96, 40] : [12, 30], look: [0.1, -0.6], sweat: t > W('kastam', 0) - 0.2 });
    pop(L.one, easeOutBack(popIn(t, W('okka', 0), 0.6))).position.set(x + 0.4, H(x, z) + 2.4, z + 0.3);
    const k = softBack(lt / d);
    shoot(vl, vlPeople, A(x - 6, z - 9, 9), A(x - 1.5, z - 4.4, 1.5), A(x, z + 6, 0.5), A(x + 0.2, z, 1.4), k, lookV({ aperture: lerp(0, 0.0018, k), t, sat: 0.9, warm: 0.05, focusAt: A(x, z, 1.4) }));
    blit();
  });
  // ── Kani Konaseema lo, ade polam lo rendu pedda vari pantalu pandutayi. ──
  add('S02', W('Kani', 0) - 0.08, 'aerial reveal: palm-lined canals, green delta; KONASEEMA, RENDU PEDDA VARI PANTALU', (lt, d, t, blit) => {
    showV({ t, tod: 'dawn', grow: 0.85, field: [0.5, 1e4], sunAt: V3(40, 0, -150), box: 120, birds: true, birdAt: V3(40, 26, -130) });
    beat(W('Konaseema', 0), W('polam', 0), W('rendu', 0), W('pantalu', 0), W('pandutayi', 0));
    pop(L.kona, easeOutBack(popIn(t, W('Konaseema', 0), 0.6))).position.set(30, 26, -230);
    pop(L.two, easeOutBack(popIn(t, W('rendu', 0), 0.6))).position.set(46, 12, -170);
    const k = softBack(lt / d);
    shoot(vl, vlPeople, V3(70, 80, 10), V3(44, 38, -58), V3(30, 0, -260), V3(36, 0, -170), k, lookV({ aperture: 0, t, fov: 48 }));
    blit();
  });
  // ── [1] Ela? Okkate bhoomi, rendu sarlu ela pandutundi? ──
  add('S03', W('Ela', 1) - 0.08, 'Ramu + Lakshmi on the bund; ? pops; Ramu shows the plot; OKKATE BHOOMI = 2 PANTALU?', (lt, d, t, blit) => {
    showV({ t, tod: 'noon', grow: 0.8, sunAt: V3(40, 0, -126), box: 16 });
    beat(W('Ela', 1), W('Okkate', 1), W('rendu', 1), W('pandutundi', 1), W('pandutundi', 1) + 1.0);
    const [x, z] = HB, pt = t >= W('Okkate', 1);
    P(ramu, x, z).set({ mood: t < W('rendu', 1) ? 'worried' : 'shock', blink: blink(t), armL: [10, 10], armR: pt ? [80, 20] : [30, 120], look: [pt ? -0.7 : 0.2, pt ? 0.4 : -0.2], talk: 0 });
    P(lakshmi, x + 0.2, z + 2.2).set({ mood: t < W('pandutundi', 1) ? 'neutral' : 'happy', blink: blink(t, 1.2), armL: [20, 90], armR: [20, 90], look: [-0.4, 0] });
    pop(L.q, easeOutBack(popInOut(t, W('Ela', 1), W('Okkate', 1) - 0.1, 0.5))).position.set(x - 0.2, H(x, z) + 2.4, z + 1);
    pop(L.oneTwo, easeOutBack(popIn(t, W('rendu', 1), 0.6))).position.set(x - 0.4, H(x, z) + 2.5, z + 1.2);
    const k = softBack(lt / d);
    shoot(vl, vlPeople, A(31, -131.5, 1.0), A(34.5, -128.6, 1.4), A(x, z + 1, 1.2), A(x, z + 1, 1.35), k, lookV({ aperture: 0.0018, t, fov: 40, focusAt: A(x, z + 1, 1.3) }));
    blit();
  });
  // ── [2] Deeni secret rendu seasons: Tholakari, Dalwa. ──
  add('S04', W('Deeni', 2) - 0.08, 'low over paddy, crane up; THOLAKARI (rain) + DALWA (sun) pop either side', (lt, d, t, blit) => {
    showV({ t, tod: 'dawn', tod2: 'noon', k: seg(t, W('Tholakari', 2), W('Dalwa', 2) + 0.4), grow: 0.85, sunAt: V3(26, 0, -128), box: 20, birds: true, birdAt: V3(26, 14, -150) });
    beat(W('secret', 2), W('rendu', 2), W('seasons', 2), W('Tholakari', 2), W('Dalwa', 2), W('Dalwa', 2) + 1.0);
    const x = 26, z = -127, y = H(x, z);
    pop(L.tho, easeOutBack(popIn(t, W('Tholakari', 2), 0.6))).position.set(x - 1.6, y + 2.3, z - 3);
    pop(L.dal, easeOutBack(popIn(t, W('Dalwa', 2), 0.6))).position.set(x + 1.6, y + 1.0, z - 3);
    const k = softBack(lt / d);
    shoot(vl, vlPeople, V3(x, y + 0.55, z + 4.5), V3(x, y + 1.8, z + 3.4), V3(x, y + 0.4, z - 6), V3(x, y + 1.6, z - 3), k, lookV({ aperture: 0.0016, t, fov: 44, focusAt: V3(x, y + 1.6, z - 3) }));
    blit();
  });
  // ── Veetiki pranam posedi Godavari canal network. ──
  add('S05', W('Veetiki', 2) - 0.08, 'aerial along the main canal: palms both banks, branch canals glinting; GODAVARI CANAL NETWORK', (lt, d, t, blit) => {
    showV({ t, tod: 'noon', grow: 0.85, sunAt: V3(-24, 0, -150), box: 120, birds: true, birdAt: V3(-10, 30, -140) });
    beat(W('pranam', 2), W('Godavari', 2), W('canal', 2), W('network', 2));
    pop(L.net, easeOutBack(popIn(t, W('Godavari', 2), 0.6))).position.set(-20, 26, -210);
    const k = softBack(lt / d);
    shoot(vl, vlPeople, V3(-4, 46, -30), V3(-16, 26, -76), V3(-30, 0, -300), V3(-26, 0, -240), k, lookV({ aperture: 0, t, fov: 46 }));
    blit();
  });
  // ── [3] June 1st ki Dowleswaram barrage ──
  add('S06', W('June', 3) - 0.08, 'aerial of the Dowleswaram barrage, gates shut, river held; JUNE 1, DOWLESWARAM BARRAGE', (lt, d, t, blit) => {
    showV({ t, tod: 'dawn', grow: 0.05, field: [0.5, 0], canal: [-2.4, -40], br: [[0, 0], [0, 0], [0, 0]], lift: 0, flow: 0, wUp: 0.35, wDn: -1.9, sluice: 0, gates: [0, 0, 0], sunAt: V3(0, 0, 0), box: 70, birds: true, birdAt: V3(20, 24, 10) });
    beat(W('1st', 3), W('Dowleswaram', 3), W('barrage', 3));
    pop(L.june, easeOutBack(popIn(t, W('June', 3), 0.6))).position.set(-30, 20, -30);
    pop(L.dow, easeOutBack(popIn(t, W('Dowleswaram', 3), 0.6))).position.set(10, 16, 30);
    const k = softBack(lt / d);
    shoot(vl, vlPeople, V3(84, 40, 74), V3(54, 20, 46), V3(0, 2, 4), V3(0, 2, 0), k, lookV({ aperture: 0, t, fov: 46 }));
    blit();
  });
  // ── gates open chestharu. ──
  add('S07', W('gates', 3) - 0.08, 'lashkar on the deck; the steel gates lift and the Godavari roars out', (lt, d, t, blit) => {
    const lift = spring(clamp((t - W('open', 3)) / 1.0)), fl = popIn(t, W('open', 3) + 0.25, 0.8);
    showV({ t, tod: 'dawn', grow: 0.05, field: [0.5, 0], canal: [-2.4, -40], br: [[0, 0], [0, 0], [0, 0]], lift: lift * 0.55, flow: fl, wUp: 0.35, wDn: lerp(-1.9, -1.4, fl), sluice: 0, gates: [0, 0, 0], sunAt: V3(0, 0, -20), box: 30 });
    beat(W('open', 3), W('chestharu', 3), W('chestharu', 3) + 0.6);
    P(lashkar, -1.8, -14, 0).at(-1.8, 4.81, -14).set({ mood: t < W('open', 3) ? 'neutral' : 'proud', blink: blink(t), armL: [70, 40], armR: [80, 60], look: [0.5, 0], lean: 0 });
    const k = softBack(lt / d), sh = 0.05 * popInOut(t, W('open', 3) + 0.2, W('open', 3) + 0.9, 0.3);
    shoot(vl, vlPeople, V3(30, 7.5, -30), V3(20, 6.5, -24), V3(-1.6, 2.5, -18), V3(-1.8, 5.4, -14), k, lookV({ aperture: 0.0006, t, fov: 44, shake: sh, focusAt: V3(-1.8, 5.5, -14) }));
    blit();
  });
  // ── Neeru canals lo parugeduthu, ──
  add('S08', W('Neeru', 3) - 0.08, 'chase: the water front races up the palm-lined main canal', (lt, d, t, blit) => {
    const fr = eio(clamp(lt / (d + 0.6))), front = -44 - fr * 170;
    showV({ t, tod: 'dawn', grow: 0.05, field: [0.5, 0], canal: [-0.9, front], br: [[0, 0], [0, 0], [0, 0]], lift: 0.55, flow: 1, wDn: -1.4, sunAt: V3(N.canalX(front), 0, front), box: 40 });
    beat(W('canals', 3), W('parugeduthu', 3));
    const cx = N.canalX(front + 18);
    shoot(vl, vlPeople, V3(cx + 7, 3.2, front + 20), V3(N.canalX(front + 10) + 6, 2.6, front + 12), V3(N.canalX(front - 10), -0.6, front - 12), V3(N.canalX(front - 16), -0.4, front - 20), softBack(lt / d) * 0.2, lookV({ aperture: 0.0006, t, fov: 52, focusAt: V3(N.canalX(front), -0.6, front) }));
    blit();
  });
  // ── Konaseema 2 lakh ekaralaki cheruthundi. ──
  add('S09', W('Konaseema', 3) - 0.08, 'aerial: branch canals fill, water spreads into every plot; 2 LAKH EKARALU', (lt, d, t, blit) => {
    const fb = eio(clamp((t - W('Konaseema', 3)) / 2.2)), ff = eio(clamp((t - W('2', 3)) / 2.6));
    showV({ t, tod: 'dawn', tod2: 'noon', k: 0.3, grow: 0.05, field: [0.5, ff * 340], canal: [-0.9, -640], br: [[fb * 360, fb * 360], [clamp(fb * 1.2 - 0.2) * 360, clamp(fb * 1.2 - 0.2) * 360], [clamp(fb * 1.4 - 0.4) * 360, clamp(fb * 1.4 - 0.4) * 360]], sunAt: V3(40, 0, -220), box: 150, birds: true, birdAt: V3(60, 30, -140) });
    beat(W('2', 3), W('ekaralaki', 3), W('cheruthundi', 3), W('cheruthundi', 3) + 0.9, W('cheruthundi', 3) + 1.8);
    pop(L.lakh, easeOutBack(popIn(t, W('2', 3), 0.6))).position.set(60, 30, -250);
    const k = softBack(lt / d);
    shoot(vl, vlPeople, V3(150, 70, -40), V3(110, 52, -96), V3(20, 0, -260), V3(10, 0, -280), k, lookV({ aperture: 0, t, fov: 50 }));
    blit();
  });
  // ── [4] Modati vaana chukkaltho Tholakari start avuthundi. ──
  add('S10', W('Modati', 4) - 0.08, 'monsoon: first drops ring the flooded plot; THOLAKARI June → November', (lt, d, t, blit) => {
    const [x, z] = [30, -124], r = 0.15 + 0.5 * seg(t, W('Modati', 4), W('avuthundi', 4) + 0.6);
    showV({ t, tod: 'monsoon', grow: 0.02, field: [0.5, 1e4], fieldCol: '#7A8A84', rain: r, rainAt: V3(x, 0.5, z), sunAt: V3(x, 0, z), box: 18, cloudCol: '#8A949E', cloudO: 1, wind: 1.4 });
    beat(W('vaana', 4), W('Tholakari', 4), W('avuthundi', 4) + 0.3);
    P(ramu, x + 2.6, z - 4.2, -0.06).set({ mood: t < W('Tholakari', 4) ? 'neutral' : 'happy', blink: blink(t), armL: [10, 10], armR: [100, 30], look: [0, -0.8] });
    pop(L.thoStart, easeOutBack(popIn(t, W('Tholakari', 4), 0.6))).position.set(x, 2.9, z - 3.2);
    const k = softBack(lt / d);
    shoot(vl, vlPeople, V3(x + 1.0, 1.5, z + 3.6), V3(x + 0.8, 1.7, z + 2.4), V3(x + 1, 0.6, z - 3), V3(x + 1.6, 1.4, z - 3.6), k, lookV({ aperture: 0.0028, t, fov: 42, focusAt: V3(x, 0.5, z - 0.4), sat: 1.0 }));
    blit();
  });
  // ── Aakasam nunchi varsham, canal nunchi neeru. ──
  add('S11', W('Aakasam', 4) - 0.08, 'tilt from the rain clouds down to the canal outlet pouring into the plot', (lt, d, t, blit) => {
    const [x, z] = [OUT[0] + 3, OUT[1] + 6.5];
    showV({ t, tod: 'monsoon', grow: 0.02, field: [0.5, 1e4], fieldCol: '#7A8A84', rain: 0.85, rainAt: V3(x, 0.5, z), outlet: 1, sunAt: V3(x, 0, z), box: 16, cloudCol: '#7E8892', cloudO: 1, wind: 1.6, palmWind: 2.2 });
    beat(W('nunchi', 4), W('varsham', 4), W('canal', 4), W('neeru', 4), W('neeru', 4) + 1.0);
    const tilt = keys(t, [[W('Aakasam', 4), 0], [W('varsham', 4) + 0.2, 0.08], [W('canal', 4) + 0.1, 1]]);
    pop(L.sky, easeOutBack(popInOut(t, W('Aakasam', 4), W('canal', 4) - 0.1, 0.5))).position.set(x - 2, 9, z - 10);
    pop(L.canalN, easeOutBack(popIn(t, W('canal', 4) + 0.2, 0.6))).position.set(OUT[0] - 0.6, 2.4, OUT[1] - 2.2);
    const look = mix(V3(x - 2, 18, z - 14), V3(OUT[0], 0.6, OUT[1] - 2.4), tilt);
    shoot(vl, vlPeople, V3(x, 1.5, z), V3(x - 0.8, 1.6, z - 1.2), look, null, softBack(lt / d), lookV({ aperture: lerp(0, 0.0022, tilt), t, fov: 46, focusAt: V3(OUT[0], 0.5, OUT[1] - 2.4), sat: 1.0 }));
    blit();
  });
  // ── [5] Buradalo digi, varsham lo raithulu naatlu vestharu. ──
  add('S12', W('Buradalo', 5) - 0.08, 'transplanting in the rain: Lakshmi + women bent in the mud, Ramu brings seedling bundles', (lt, d, t, blit) => {
    const [x, z] = [28, -127];
    showV({ t, tod: 'monsoon', grow: 0.13, field: [0.5, 1e4], fieldCol: '#7A8A84', rain: 0.7, rainAt: V3(x, 0.5, z), sunAt: V3(x, 0, z), box: 14, cloudCol: '#7E8892', cloudO: 1, wind: 1.4, palmWind: 2 });
    beat(W('digi', 5), W('varsham', 5), W('naatlu', 5), W('vestharu', 5));
    const bend = (p, xx, zz, off) => P(p, xx, zz, -0.06).set({ mood: 'neutral', blink: blink(t, off), lean: 0, armL: [14 + Math.sin(t * 3 + off) * 10, 10], armR: [20, 40], holdL: HOLD.seedling, look: [0, 0.8] });
    bend(lakshmi, x, z, 0.3); bend(w1, x + 2.2, z - 1.4, 1.6); bend(w2, x - 2.0, z - 1.8, 2.7);
    P(ramu, x - 0.8, z - 3.6, -0.06).set({ mood: t > W('naatlu', 5) ? 'happy' : 'neutral', walk: t > W('varsham', 5) ? null : t * 4, blink: blink(t), armL: [40, 60], armR: [40, 60], holdR: HOLD.seedling, holdL: HOLD.seedling, look: [-0.4, 0.4] });
    const k = softBack(lt / d);
    shoot(vl, vlPeople, V3(x + 3.4, 1.55, z + 5.6), V3(x + 2.4, 1.6, z + 4.4), V3(x, 0.8, z - 1.2), V3(x + 0.2, 0.95, z - 1.0), k, lookV({ aperture: 0.0016, t, fov: 42, focusAt: V3(x + 0.4, 1.1, z), sat: 1.02 }));
    blit();
  });
  // ── Polalu pachani samudram laaga maarathayi. ──
  add('S13', W('Polalu', 5) - 0.08, 'time-lapse crane: rain clears, seedlings shoot up into a green sea; PACHANI SAMUDRAM', (lt, d, t, blit) => {
    const g = eio(seg(t, W('Polalu', 5), W('maarathayi', 5) + 0.6));
    showV({ t, tod: 'monsoon', tod2: 'noon', k: g, grow: lerp(0.13, 1, g), field: [0.5, 1e4], rain: 0.6 * (1 - g), rainAt: V3(30, 0.5, -130), sunAt: V3(30, 0, -150), box: 60, cloudCol: '#B0B8C0', cloudO: 1, wind: 1.2, birds: g > 0.5, birdAt: V3(20, 18, -170) });
    beat(W('pachani', 5), W('samudram', 5), W('maarathayi', 5), W('maarathayi', 5) + 0.8);
    pop(L.sea, easeOutBack(popIn(t, W('pachani', 5), 0.6))).position.set(30, 18, -175);
    const k = softBack(lt / d);
    shoot(vl, vlPeople, V3(30, 2.2, -112), V3(34, 26, -96), V3(30, 0.5, -140), V3(30, 0, -180), k, lookV({ aperture: 0, t, fov: 46 }));
    blit();
  });
  // ── [6] Kani Tholakari easy kaadu. ──
  add('S14', W('Kani', 6) - 0.08, 'Ramu on the bund looks up as the sky turns black; EASY KAADU!', (lt, d, t, blit) => {
    const dk = seg(t, W('Kani', 6), W('kaadu', 6) + 0.6);
    showV({ t, tod: 'noon', tod2: 'storm', k: 0.3 + 0.7 * dk, grow: 1, sunAt: V3(40, 0, -126), box: 14, cloudCol: '#5A6472', cloudO: 1, wind: 1 + dk * 2, palmWind: 1 + dk * 3, tint: dk > 0.5 ? 'storm' : 'monsoon' });
    beat(W('Tholakari', 6), W('easy', 6), W('kaadu', 6));
    const [x, z] = HB; P(ramu, x, z).set({ mood: t < W('easy', 6) ? 'worried' : 'shock', blink: blink(t), armL: [10, 10], armR: [150, 140], look: [0.1, -0.9], sweat: t > W('kaadu', 6) });
    pop(L.easy, easeOutBack(popIn(t, W('easy', 6), 0.5))).position.set(x, H(x, z) + 2.3, z + 0.4);
    const k = softBack(lt / d);
    shoot(vl, vlPeople, A(x - 5.2, z + 1.4, 1.0), A(x - 3.8, z + 1.0, 1.3), A(x, z, 1.5), A(x, z, 2.1), k, lookV({ aperture: 0.0018, t, fov: 42, focusAt: A(x, z, 1.4) }));
    blit();
  });
  // ── October, November lo cyclones vastayi. ──
  add('S15', W('October', 6) - 0.08, 'cyclone: palms bend, sideways rain, lightning; OCT – NOV CYCLONES', (lt, d, t, blit) => {
    const f1 = Math.max(0, 1 - Math.abs(t - W('cyclones', 6) - 0.05) / 0.18), f2 = Math.max(0, 1 - Math.abs(t - W('vastayi', 6) - 0.9) / 0.15), flash = Math.max(f1, f2 * 0.8);
    showV({ t, tod: 'storm', grow: 1, rain: 1, rainWind: 7, rainAt: V3(14, 2, -114), sunAt: V3(30, 0, -130), box: 40, cloudCol: '#3A4450', cloudO: 1, wind: 3.2, palmWind: 5, bias: 0.5 + 0.2 * Math.sin(t * 2.1), flash, tint: 'storm', fogK: 0.9 });
    beat(W('November', 6), W('cyclones', 6), W('vastayi', 6), W('vastayi', 6) + 0.9);
    pop(L.cyc, easeOutBack(popIn(t, W('October', 6), 0.6))).position.set(32, 8, -140);
    const k = softBack(lt / d);
    shoot(vl, vlPeople, V3(4, 3.6, -106), V3(9, 5.0, -111), V3(36, 3, -140), V3(38, 4.5, -138), k, lookV({ aperture: 0, t, fov: 48, shake: 0.06 + flash * 0.1, sat: 0.92, exposure: VL.look.exposure + flash * 0.3 }));
    blit();
  });
  // ── Okka tuphaanu motham panta ni padagottagalaadu. ──
  add('S16', W('Okka', 6) - 0.08, 'the storm flattens the whole crop; Ramu in shock', (lt, d, t, blit) => {
    const lo = spring(seg(t, W('padagottagalaadu', 6) - 0.3, W('padagottagalaadu', 6) + 0.9)) * 0.95;
    showV({ t, tod: 'storm', grow: 1, lodge: lo, rain: 0.9, rainWind: 6, rainAt: V3(36, 1, -126), sunAt: V3(40, 0, -126), box: 16, cloudCol: '#3A4450', cloudO: 1, wind: 2.6, palmWind: 4, bias: 0.4, tint: 'storm', fogK: 0.9 });
    beat(W('tuphaanu', 6), W('panta', 6), W('padagottagalaadu', 6), W('padagottagalaadu', 6) + 0.9);
    const [x, z] = HB; P(ramu, x, z).set({ mood: lo > 0.3 ? 'shock' : 'worried', blink: blink(t), armL: lo > 0.3 ? [60, 100] : [10, 10], armR: lo > 0.3 ? [60, 100] : [20, 30], look: [-0.6, 0.6], tears: lo > 0.6 ? t : 0 });
    const k = softBack(lt / d);
    shoot(vl, vlPeople, A(32, -122.5, 1.3), A(34.6, -124.2, 1.5), A(37, -126, 0.6), A(x, z, 1.3), k, lookV({ aperture: 0.0012, t, fov: 44, shake: 0.02, sat: 0.92, focusAt: A(x, z, 1.3) }));
    blit();
  });
  // ── [7] Avi daati, December chali manchulo, bangaru vari kotha jarugutundi. ──
  add('S17', W('Avi', 7) - 0.08, 'December dawn mist over the delta; the paddy turns gold; DECEMBER', (lt, d, t, blit) => {
    const gold = lerp(0.35, 1, spring(seg(t, W('bangaru', 7) - 0.2, W('bangaru', 7) + 1.2)));
    showV({ t, tod: 'mist', grow: 1, ripe: gold, field: [0.4, 0], mist: 0, fogK: 0.5, mistAt: A(30, -150, 0), sunAt: V3(30, 0, -140), box: 40, cloudO: 0.4, wind: 0.5, palmWind: 0.6, birds: true, birdAt: V3(20, 12, -170) });
    beat(W('daati', 7), W('December', 7), W('manchulo', 7), W('bangaru', 7));
    pop(L.dec, easeOutBack(popIn(t, W('December', 7), 0.6))).position.set(30, 8, -158);
    const k = softBack(lt / d);
    shoot(vl, vlPeople, V3(40, 9, -104), V3(34, 3.6, -116), V3(26, 1, -160), V3(28, 1.5, -150), k, lookV({ aperture: 0, t, fov: 44, bloom: 0.35, bloomThreshold: 0.8 }));
    blit();
  });
  add('S18', W('kotha', 7) - 0.08, 'harvest: Ramu + Lakshmi cut the golden rows with sickles, sheaves drop on the stubble; BANGARU VARI KOTHA', (lt, d, t, blit) => {
    const cx = 22 + 10 * eio(clamp(lt / (d + 1)));
    showV({ t, tod: 'mist', tod2: 'golden', k: 0.5, grow: 1, ripe: 1, field: [0.4, 0], mist: 0, fogK: 0.5, mistAt: A(30, -140, 0), cut: [14, cx, -136, -118], sheaves: [14, cx - 0.8, -136, -118], sunAt: V3(24, 0, -127), box: 14, wind: 0.5, tint: 'mist' });
    beat(W('jarugutundi', 7), W('jarugutundi', 7) + 0.8);
    const sw = (o) => Math.sin(t * 5 + o) * 25;
    P(ramu, cx + 0.5, -127.0).set({ mood: 'happy', blink: blink(t), lean: 0, armL: [10 + sw(0) * 0.6, 30], armR: [20 + sw(0), 50], holdR: HOLD.sickle, look: [0, 0.7] });
    P(lakshmi, cx + 0.2, -129.6).set({ mood: 'happy', blink: blink(t, 1.1), lean: 0, armL: [10 + sw(1.5) * 0.6, 30], armR: [20 + sw(1.5), 50], holdR: HOLD.sickle, look: [0, 0.7] });
    pop(L.gold, easeOutBack(popIn(t, W('kotha', 7) + 0.1, 0.6))).position.set(cx + 0.4, H(cx, -128) + 2.9, -128.3);
    const k = softBack(lt / d);
    shoot(vl, vlPeople, A(cx + 10.5, -127.6, 2.2), A(cx + 9.0, -128.0, 2.0), A(cx, -128.3, 0.9), A(cx + 0.3, -128.3, 1.1), k, lookV({ aperture: 0.0016, t, fov: 44, focusAt: A(cx + 0.5, -128, 1.0) }));
    blit();
  });
  // ── Sankranti kalla kotha dhanyam intiki cheruthundi. ──
  add('S19', W('Sankranti', 7) - 0.08, 'Sankranti at home: rangoli, kites, the new grain heap rises; Ramu carries a sack in; SANKRANTI', (lt, d, t, blit) => {
    const hp = VP.hero.position, rot = VP.hero.rotation.y, fwd = (a, b) => V3(a, 0, b).applyAxisAngle(V3(0, 1, 0), rot).add(hp);
    const gh = spring(seg(t, W('dhanyam', 7) - 0.1, W('dhanyam', 7) + 1.0));
    showV({ t, tod: 'golden', grow: 1, ripe: 1, cut: [-400, 400, -400, 0], field: [0.4, 0], grain: 0.25 + 0.75 * gh, rangoli: true, kites: true, sunAt: fwd(0, 6), box: 16, wind: 0.6, birds: true, birdAt: fwd(0, 0).add(V3(0, 16, -10)) });
    beat(W('kalla', 7), W('dhanyam', 7), W('intiki', 7), W('cheruthundi', 7), W('cheruthundi', 7) + 0.7);
    const p1 = fwd(0.6, 9.8), p3 = fwd(-0.8, 10.8);
    thatha.show(true).at(p1.x, H(p1.x, p1.z), p1.z).set({ mood: 'happy', blink: blink(t, 0.8), armL: [10, 10], armR: [60, 50], look: [0.3, 0] });
    const walkK = clamp((t - W('Sankranti', 7)) / 1.4), rp = fwd(3.8 - 1.6 * eio(walkK), 12.8 - 1.2 * eio(walkK));
    ramu.show(true).at(rp.x, H(rp.x, rp.z), rp.z).set({ mood: 'happy', blink: blink(t), walk: walkK < 1 ? t * 6 : null, armL: [162, 28], armR: [162, 28], load: 'sack' });
    chinni.show(true).at(p3.x, H(p3.x, p3.z), p3.z).set({ mood: 'laugh', blink: blink(t, 1.5), armL: [160, 10], armR: [20, 10], bob: Math.abs(Math.sin(t * 6)) * -18, look: [0.2, -0.6] });
    pop(L.sank, easeOutBack(popIn(t, W('Sankranti', 7), 0.6))).position.copy(fwd(1, 9.6).add(V3(0, 3.4 + H(p1.x, p1.z), 0)));
    const k = softBack(lt / d), c0 = fwd(-6.0, 19), c1 = fwd(-4.4, 16.4), a0 = fwd(1.2, 9.2);
    shoot(vl, vlPeople, V3(c0.x, H(c0.x, c0.z) + 2.6, c0.z), V3(c1.x, H(c1.x, c1.z) + 1.7, c1.z), V3(a0.x, H(a0.x, a0.z) + 2.6, a0.z), V3(a0.x, H(a0.x, a0.z) + 1.6, a0.z + 1), k, lookV({ aperture: 0.0012, t, fov: 46, focusAt: fwd(0, 8).add(V3(0, 1.2, 0)) }));
    blit();
  });
  // ── [8] Kani rest undadu. ──
  add('S20', W('Kani', 8) - 0.08, 'the stubble field after harvest; Ramu wipes his sweat; REST LEDU', (lt, d, t, blit) => {
    showV({ t, tod: 'noon', grow: 1, ripe: 1, cut: [-400, 400, -400, 0], field: [0.4, 0], br: [[0, 0], [0, 0], [0, 0]], sunAt: V3(40, 0, -126), box: 16, wind: 0.6, cloudO: 0.9 });
    beat(W('rest', 8), W('undadu', 8), W('undadu', 8) + 0.8);
    const [x, z] = HB; P(ramu, x, z).set({ mood: 'worried', blink: blink(t), armL: [10, 10], armR: [150, 150], sweat: true, look: [-0.5, 0.2] });
    pop(L.rest, easeOutBack(popIn(t, W('rest', 8), 0.5))).position.set(x, H(x, z) + 2.3, z);
    const k = softBack(lt / d);
    shoot(vl, vlPeople, A(x - 4.8, z - 3.4, 1.4), A(x - 3.2, z - 2.2, 1.5), A(x, z, 1.2), A(x, z, 1.4), k, lookV({ aperture: 0.002, t, fov: 40, focusAt: A(x, z, 1.4) }));
    blit();
  });
  // ── Vaana aagipoyindi... mari rendo panta ela? ──
  add('S21', W('Vaana', 8) - 0.08, 'clouds clear off, the branch canal is dry; Ramu looks at it; RENDO PANTA ELA?', (lt, d, t, blit) => {
    const cl = 1 - softBack(seg(t, W('Vaana', 8), W('aagipoyindi', 8) + 1.0));
    showV({ t, tod: 'noon', grow: 1, ripe: 1, cut: [-400, 400, -400, 0], field: [0.4, 0], br: [[0, 0], [0, 0], [0, 0]], brLevel: -1.6, gates: [0, 0, 0], sunAt: V3(44, 0, -146), box: 18, cloudO: 0.15 + cl * 0.85, wind: 0.4 });
    beat(W('aagipoyindi', 8), W('mari', 8), W('rendo', 8), W('ela', 8), W('ela', 8) + 0.7);
    const x = 44, z = -140.2; P(ramu, x, z).set({ mood: t < W('mari', 8) ? 'neutral' : 'worried', blink: blink(t), armL: [10, 10], armR: t > W('rendo', 8) ? [40, 120] : [14, 20], look: [0.3, 0.6] });
    pop(L.second, easeOutBack(popIn(t, W('rendo', 8), 0.55))).position.set(x - 0.3, H(x, z) + 2.75, z - 0.4);
    pop(L.q, easeOutBack(popIn(t, W('ela', 8), 0.5), 0.55)).position.set(x + 0.9, H(x, z) + 3.5, z - 0.4);
    const k = softBack(lt / d);
    shoot(vl, vlPeople, A(x + 4, z - 14, 7), A(x + 2.4, z - 7.4, 3.2), A(x - 2, -150, -0.5), A(x, z, 1.3), k, lookV({ aperture: lerp(0, 0.0016, k), t, fov: 42, focusAt: A(x, z, 1.3) }));
    blit();
  });
  // ── [9] Akkade Godavari canals magic chupisthayi. ──
  add('S22', W('Akkade', 9) - 0.08, 'head sluice at the canal mouth: gates rise, sparkling water surges in; GODAVARI CANALS MAGIC', (lt, d, t, blit) => {
    const lift = spring(seg(t, W('Godavari', 9), W('Godavari', 9) + 1.0)), fr = eio(seg(t, W('canals', 9), W('chupisthayi', 9) + 1.4)), front = -44 - fr * 120;
    showV({ t, tod: 'noon', grow: 0.02, ripe: 0, field: [0.4, 0], canal: [lerp(-2.0, -0.9, fr), front], br: [[0, 0], [0, 0], [0, 0]], sluice: lift, gates: [0, 0, 0], sunAt: V3(-24, 0, -60), box: 30, cloudO: 0.2 });
    beat(W('Godavari', 9), W('canals', 9), W('magic', 9), W('chupisthayi', 9), W('chupisthayi', 9) + 0.8);
    sparkle.userData.update(t, V3(N.canalX(-60), -0.9, -56), popIn(t, W('magic', 9), 0.6));
    P(lashkar, N.canalX(-50) + 6.2, -48.5, 0).at(N.canalX(-50) + 6.2, 1.6, -48.5).set({ mood: t > W('magic', 9) ? 'happy' : 'neutral', blink: blink(t), armL: [80, 60], armR: [90, 50], look: [-0.6, 0.2] });
    pop(L.magic, easeOutBack(popIn(t, W('magic', 9), 0.6))).position.set(N.canalX(-50), 6.5, -50);
    const k = softBack(lt / d), cx = N.canalX(-80);
    shoot(vl, vlPeople, V3(cx + 9, 3.4, -86), V3(cx + 6, 2.2, -72), V3(N.canalX(-50), 0.6, -50), V3(N.canalX(-50), 1.0, -52), k, lookV({ aperture: 0.0008, t, fov: 46, focusAt: V3(N.canalX(-50), 0.5, -50) }));
    blit();
  });
  // ── January, February lo rotational ga neeru istharu. ──
  add('S23', W('January', 9) - 0.08, 'aerial: branch canals take turns — 1, 2, 3 fill one after another; JAN – FEB, ROTATIONAL', (lt, d, t, blit) => {
    const tb = [W('January', 9), W('February', 9), W('rotational', 9)], f = tb.map((x) => eio(seg(t, x, x + 1.8)) * 360), gt = tb.map((x) => spring(seg(t, x - 0.2, x + 0.6)));
    showV({ t, tod: 'noon', grow: 0.02, field: [0.4, eio(seg(t, W('neeru', 9), W('neeru', 9) + 2)) * 200], canal: [-0.9, -640], br: f.map((v) => [v, v]), gates: gt, sunAt: V3(30, 0, -280), box: 160, cloudO: 0.2, birds: true, birdAt: V3(20, 30, -200) });
    beat(W('February', 9), W('rotational', 9), W('neeru', 9), W('istharu', 9), W('istharu', 9) + 0.8);
    pop(L.janfeb, easeOutBack(popIn(t, W('January', 9), 0.6))).position.set(10, 40, -300);
    pop(L.rot, easeOutBack(popIn(t, W('rotational', 9), 0.6))).position.set(30, 22, -240);
    [L.n1, L.n2, L.n3].forEach((b, i) => pop(b, easeOutBack(popIn(t, tb[i], 0.5))).position.set(N.canalX(N.BRANCH_Z[i]) + 40, 7, N.BRANCH_Z[i]));
    const k = softBack(lt / d);
    shoot(vl, vlPeople, V3(-120, 110, -60), V3(-110, 78, -110), V3(40, 0, -300), V3(60, 0, -290), k, lookV({ aperture: 0, t, fov: 48 }));
    blit();
  });
  // ── [10] Ide rendo panta, Dalwa. ──
  add('S24', W('Ide', 10) - 0.08, 'bright winter sun: young Dalwa crop in clean rows, Ramu + Lakshmi proud; DALWA', (lt, d, t, blit) => {
    showV({ t, tod: 'noon', grow: 0.55, field: [0.5, 1e4], sunAt: V3(40, 0, -126), box: 16, cloudO: 0.15, wind: 0.8 });
    beat(W('rendo', 10), W('panta', 10), W('Dalwa', 10), W('Dalwa', 10) + 0.5);
    const [x, z] = HB;
    P(ramu, x, z).set({ mood: t < W('Dalwa', 10) ? 'happy' : 'proud', blink: blink(t), armL: [10, 10], armR: t > W('panta', 10) ? [96, 20] : [20, 30], look: [-0.6, 0.2] });
    P(lakshmi, x + 0.1, z + 2.0).set({ mood: 'happy', blink: blink(t, 1.3), armL: [20, 30], armR: [20, 30], holdR: HOLD.basket, look: [-0.3, 0] });
    pop(L.dal2, easeOutBack(popIn(t, W('Dalwa', 10), 0.6))).position.set(x - 0.6, H(x, z) + 2.5, z + 1);
    const k = softBack(lt / d);
    shoot(vl, vlPeople, A(32.5, -121, 0.9), A(34.5, -122.6, 1.4), A(x, z + 1, 1.0), A(x, z + 1, 1.4), k, lookV({ aperture: 0.0016, t, fov: 42, focusAt: A(x, z + 1, 1.3) }));
    blit();
  });
  // ── Cyclone bhayam ledu, mabbulu levu. ──
  add('S25', W('Cyclone', 10) - 0.08, 'wide blue sky over calm palms; the last clouds vanish; CYCLONE BHAYAM LEDU · MABBULU LEVU', (lt, d, t, blit) => {
    const cl = 1 - softBack(seg(t, W('mabbulu', 10) - 0.2, W('levu', 10) + 0.6));
    showV({ t, tod: 'noon', grow: 0.7, field: [0.5, 1e4], sunAt: V3(40, 0, -170), box: 90, cloudO: 0.05 + cl * 0.75, wind: 0.6, palmWind: 0.5, birds: true, birdAt: V3(30, 30, -200) });
    beat(W('bhayam', 10), W('ledu', 10), W('mabbulu', 10), W('levu', 10));
    pop(L.noCyc, easeOutBack(popIn(t, W('Cyclone', 10), 0.6))).position.set(36, 28, -210);
    pop(L.noCl, easeOutBack(popIn(t, W('mabbulu', 10), 0.6))).position.set(36, 18, -200);
    const k = softBack(lt / d);
    shoot(vl, vlPeople, V3(44, 3, -110), V3(42, 8, -120), V3(36, 26, -220), V3(36, 20, -210), k, lookV({ aperture: 0, t, fov: 50 }));
    blit();
  });
  // ── Manchi endalo, Tholakari kante ekkuva digubadi vastundi. ──
  add('S26', W('Manchi', 10) - 0.08, 'macro: heavy golden heads glowing in the sun; Ramu lifts a fat sheaf; ↑ EKKUVA DIGUBADI', (lt, d, t, blit) => {
    const rp = lerp(0.6, 1, spring(seg(t, W('endalo', 10), W('endalo', 10) + 1.2)));
    showV({ t, tod: 'golden', tod2: 'noon', k: 0.45, grow: 1.05, ripe: rp, field: [0.4, 0], sunAt: V3(32, 0, -125), box: 12, cloudO: 0.1, wind: 0.7 });
    beat(W('endalo', 10), W('Tholakari', 10), W('ekkuva', 10), W('vastundi', 10), W('vastundi', 10) + 1.0);
    const x = 33, z = -125.4; P(ramu, x, z, -0.02).set({ mood: t < W('ekkuva', 10) ? 'happy' : 'laugh', blink: blink(t), armL: [10, 10], armR: t > W('Tholakari', 10) ? [150, 30] : [40, 40], holdR: HOLD.sheaf, look: [0.2, -0.3] });
    pop(L.yield, easeOutBack(popIn(t, W('ekkuva', 10), 0.6))).position.set(x - 0.6, H(x, z) + 2.5, z + 0.2);
    const k = softBack(lt / d);
    shoot(vl, vlPeople, A(x - 3.6, z + 2.8, 0.75), A(x - 2.4, z + 2.4, 1.15), A(x - 1.6, z + 0.6, 0.8), A(x, z, 1.4), k, lookV({ aperture: 0.0026, t, fov: 40, focusAt: A(x, z, 1.3), bloom: 0.32, bloomThreshold: 0.8 }));
    blit();
  });
  // ── [11] April, May kalla Dalwa kotha kuda ready. ──
  add('S27', W('April', 11) - 0.08, 'golden-hour Dalwa harvest: family with sheaves, Chinni jumps; APRIL – MAY', (lt, d, t, blit) => {
    const cx = 30;
    showV({ t, tod: 'golden', grow: 1.05, ripe: 1, field: [0.4, 0], cut: [14, 31, -136, -118], sheaves: [14, 30.2, -136, -118], sunAt: V3(28, 0, -126), box: 16, cloudO: 0.3, cloudCol: '#FFE0C8', wind: 0.6, birds: true, birdAt: V3(20, 14, -150) });
    beat(W('May', 11), W('Dalwa', 11), W('kotha', 11), W('ready', 11), W('ready', 11) + 0.8);
    const jump = t > W('ready', 11) ? -Math.abs(Math.sin((t - W('ready', 11)) * 7)) * 60 : 0;
    P(ramu, 27, -126.5).set({ mood: 'laugh', blink: blink(t), armL: [20, 20], armR: [150, 30], holdR: HOLD.sheaf, look: [0.4, -0.2] });
    P(lakshmi, 25.4, -128).set({ mood: 'happy', blink: blink(t, 1.1), armL: [162, 28], armR: [162, 28], load: 'sack' });
    P(thatha, 29, -128.4).set({ mood: 'proud', blink: blink(t, 2.2), armL: [10, 10], armR: [60, 40], holdR: HOLD.sheaf });
    P(chinni, 28.2, -125.4).set({ mood: t > W('ready', 11) ? 'laugh' : 'happy', blink: blink(t, 0.6), armL: t > W('ready', 11) ? [160, 10] : [20, 10], armR: t > W('ready', 11) ? [160, 10] : [20, 10], bob: jump });
    pop(L.apr, easeOutBack(popIn(t, W('April', 11), 0.6))).position.set(27.4, H(27, -127) + 3.0, -127.6);
    const k = softBack(lt / d);
    shoot(vl, vlPeople, A(36, -121.2, 1.6), A(34, -122.8, 1.5), A(27.5, -127, 1.1), A(27.5, -127, 1.3), k, lookV({ aperture: 0.0014, t, fov: 44, focusAt: A(27.5, -127, 1.2) }));
    blit();
  });
  // ── [12] Monsoon buradalo naatlu, ──
  add('S28', W('Monsoon', 12) - 0.08, 'recap: rain, women planting in the mud; MONSOON', (lt, d, t, blit) => {
    const [x, z] = [24, -129];
    showV({ t, tod: 'monsoon', grow: 0.13, field: [0.5, 1e4], fieldCol: '#7A8A84', rain: 0.75, rainAt: V3(x, 0.5, z), sunAt: V3(x, 0, z), box: 14, cloudCol: '#7E8892', cloudO: 1, wind: 1.4, palmWind: 2 });
    beat(W('buradalo', 12), W('naatlu', 12));
    const bend = (p, xx, zz, off) => P(p, xx, zz, -0.06).set({ mood: 'happy', blink: blink(t, off), lean: 0, armL: [14 + Math.sin(t * 3 + off) * 10, 10], armR: [20, 40], holdL: HOLD.seedling, look: [0, 0.8] });
    bend(w1, x, z, 0.2); bend(lakshmi, x + 1.9, z + 0.6, 1.4); bend(w2, x - 1.8, z + 0.4, 2.4);
    pop(L.mon, easeOutBack(popIn(t, W('Monsoon', 12), 0.5))).position.set(x, 2.6, z);
    const k = softBack(lt / d);
    shoot(vl, vlPeople, V3(x - 1.6, 1.5, z + 6.4), V3(x - 1.0, 1.5, z + 5.0), V3(x, 0.8, z), V3(x, 1.0, z), k, lookV({ aperture: 0.0016, t, fov: 44, focusAt: V3(x, 1.0, z), sat: 1.02 }));
    blit();
  });
  // ── winter manchulo kotha. ──
  add('S29', W('winter', 12) - 0.08, 'recap: misty golden harvest at dawn; WINTER', (lt, d, t, blit) => {
    const cx = 26;
    showV({ t, tod: 'mist', grow: 1, ripe: 1, field: [0.4, 0], mist: 0, fogK: 0.55, mistAt: A(30, -140, 0), cut: [14, cx, -136, -118], sheaves: [14, cx - 0.8, -136, -118], sunAt: V3(26, 0, -127), box: 16, wind: 0.5, tint: 'mist' });
    beat(W('manchulo', 12), W('kotha', 12));
    const sw = (o) => Math.sin(t * 5 + o) * 25;
    P(ramu, cx + 0.5, -127).set({ mood: 'happy', blink: blink(t), lean: 0, armL: [10 + sw(0) * 0.6, 30], armR: [20 + sw(0), 50], holdR: HOLD.sickle, look: [0, 0.7] });
    pop(L.win, easeOutBack(popIn(t, W('winter', 12), 0.5))).position.set(cx + 3, 4.6, -132);
    const k = softBack(lt / d);
    shoot(vl, vlPeople, A(cx + 7, -121, 2.0), A(cx + 5, -122.4, 1.6), A(cx, -128, 1.0), A(cx + 0.5, -127, 1.0), k, lookV({ aperture: 0.0012, t, fov: 44, focusAt: A(cx + 0.5, -127, 1.0), bloom: 0.35, bloomThreshold: 0.8 }));
    blit();
  });
  // ── Rendu seasons, rendu pantalu. ──
  add('S30', W('Rendu', 12) - 0.08, 'the family on the bund between a rain plot and a sun plot; THOLAKARI | DALWA, 2 SEASONS · 2 PANTALU', (lt, d, t, blit) => {
    showV({ t, tod: 'golden', tod2: 'noon', k: 0.4, grow: 1, ripe: 0.55, field: [0.45, 1e4], sunAt: V3(40, 0, -126), box: 16, cloudO: 0.5, wind: 0.8 });
    beat(W('seasons', 12), W('rendu', 12) + 0.0, W('pantalu', 12), W('pantalu', 12) + 0.6);
    const [x, z] = HB;
    P(ramu, x, z).set({ mood: 'proud', blink: blink(t), armL: t > W('seasons', 12) ? [96, 20] : [10, 10], armR: t > W('pantalu', 12) ? [96, 20] : [10, 10], look: [0, -0.1] });
    P(lakshmi, x + 0.1, z + 1.9).set({ mood: 'happy', blink: blink(t, 1.2), armL: [10, 10], armR: [20, 20] }); P(chinni, x + 0.1, z - 1.3).set({ mood: 'laugh', blink: blink(t, 0.4), armL: [150, 10], armR: [20, 10] });
    const y = H(x, z);
    pop(L.tho3, easeOutBack(popIn(t, W('Rendu', 12), 0.5))).position.set(x - 0.2, y + 3.75, z + 0.3);
    pop(L.dal3, easeOutBack(popIn(t, W('seasons', 12), 0.5))).position.set(x - 0.2, y + 2.95, z + 0.3);
    const k = softBack(lt / d);
    shoot(vl, vlPeople, A(31, -125.6, 1.3), A(33.4, -125.6, 1.6), A(x, z + 0.4, 1.3), A(x, z + 0.4, 1.6), k, lookV({ aperture: 0.0012, t, fov: 46, focusAt: A(x, z, 1.3) }));
    blit();
  });
  // ── [13] Anduke Konaseema eppudu pachaga, dhanyam tho kalakalaladuthu untundi. ──
  add('S31', W('Anduke', 13) - 0.08, 'golden aerial: the whole palm-and-paddy delta, kites over the village; KONASEEMA · EPPUDU PACHAGA', (lt, d, t, blit) => {
    showV({ t, tod: 'golden', grow: 0.95, ripe: 0.25, field: [0.5, 1e4], kites: true, rangoli: true, sunAt: V3(60, 0, -160), box: 160, cloudO: 0.6, cloudCol: '#FFE0C8', birds: true, birdAt: V3(70, 24, -120) });
    beat(W('Konaseema', 13), W('eppudu', 13), W('pachaga', 13), W('dhanyam', 13), W('kalakalaladuthu', 13), W('untundi', 13), W('untundi', 13) + 1.0);
    pop(L.kona2, easeOutBack(popIn(t, W('Konaseema', 13), 0.6))).position.set(60, 34, -240);
    pop(L.green, easeOutBack(popIn(t, W('pachaga', 13), 0.6))).position.set(60, 20, -230);
    const k = softBack(lt / d);
    shoot(vl, vlPeople, V3(160, 34, -58), V3(160, 66, -30), V3(84, 2, -100), V3(50, 0, -220), k, lookV({ aperture: 0, t, fov: 50, warm: 0.04 }));
    blit();
  });
  // ── [14] Next time mee plate lo annam chusinappudu... ──
  add('S32', W('Next', 14) - 0.08, 'home: banana-leaf meal, the rice heap springs up, steam', (lt, d, t, blit) => {
    showHM({ t, meal: true }); beat(W('plate', 14), W('annam', 14), W('chusinappudu', 14));
    HM.rice.userData.set(spring(clamp((t - W('annam', 14) + 0.15) / 0.8))); HM.ghee.visible = false;
    hKid.show(true).at(-0.5, 0, -0.4).set({ mood: 'happy', blink: blink(t), armL: [20, 30], armR: [20, 30], look: [0.4, 0.6] });
    const k = softBack(lt / d), m = HM.meal.position;
    shoot(hm, hmPeople, V3(m.x + 0.7, 0.75, m.z + 1.1), V3(m.x + 0.35, 0.45, m.z + 0.6), V3(m.x, 0.05, m.z), V3(m.x + 0.05, 0.08, m.z), k, lookH({ aperture: 0.005, maxblur: 0.01, t, fov: 38, focusAt: V3(m.x + 0.05, 0.06, m.z) }));
    blit();
  });
  // ── adi Tholakari varsham lo pandindo, Dalwa endalo pandindo okkasari aalochinchandi. ──
  add('S33', W('adi', 14) - 0.08, 'rice close-up: THOLAKARI (rain) then DALWA (sun) pop over it; slow pull back; ? and fade', (lt, d, t, blit) => {
    showHM({ t, meal: true, lamp: 1.1 }); HM.rice.userData.set(1); HM.ghee.visible = false;
    beat(W('Tholakari', 14), W('varsham', 14), W('Dalwa', 14), W('endalo', 14), W('okkasari', 14), W('aalochinchandi', 14), W('aalochinchandi', 14) + 1.0, W('aalochinchandi', 14) + 2.0);
    const m = HM.meal.position;
    pop(hTho, easeOutBack(popIn(t, W('Tholakari', 14), 0.6))).position.set(m.x - 0.05, 0.62, m.z - 0.3);
    pop(hDal, easeOutBack(popIn(t, W('Dalwa', 14), 0.6))).position.set(m.x - 0.05, 0.4, m.z - 0.3);
    pop(hQ, easeOutBack(popIn(t, W('aalochinchandi', 14) + 0.3, 0.6))).position.set(m.x + 0.34, 0.8, m.z - 0.3);
    hAmma.show(t > W('okkasari', 14)).at(m.x - 0.9, 0, m.z - 1.4).set({ mood: 'happy', blink: blink(t), armL: [-10, -137], armR: [-10, -137], look: [0.4, 0.3] });
    const k = softBack(lt / d);
    shoot(hm, hmPeople, V3(m.x + 0.3, 0.42, m.z + 0.55), V3(m.x + 0.5, 0.95, m.z + 1.7), V3(m.x, 0.12, m.z), V3(m.x, 0.4, m.z - 0.3), k, lookH({ aperture: lerp(0.004, 0.0015, k), maxblur: 0.01, t, fov: 40, focusAt: V3(m.x, 0.3, m.z) }));
    blit();
  });

  S.forEach((s) => BEATS.add(+s.at.toFixed(2)));
  window.OP._beats = () => [...BEATS].sort((a, b) => a - b);
  window.OP.dbg = () => { const c = window.__last.cam, f = new THREE.Vector3(); c.getWorldDirection(f); return { cam: c.position.toArray().map((v) => +v.toFixed(2)), dir: f.toArray().map((v) => +v.toFixed(2)), ramu: ramu.group.position.toArray().map((v) => +v.toFixed(2)), vis: ramu.group.visible, lak: lakshmi.group.visible };
  };
  window.OP.ray = (t) => { window.OP.draw(t); const { scene, cam: c } = window.__last; const rc = new THREE.Raycaster(); rc.setFromCamera(new THREE.Vector2(0, 0), c); const h = rc.intersectObjects(scene.children, true)[0]; return h ? { d: h.distance, p: h.point.toArray().map((v) => +v.toFixed(2)), o: h.object.type } : null; };
  return { shots: S, cues: [] };
}
