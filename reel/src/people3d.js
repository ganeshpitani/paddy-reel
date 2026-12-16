// Fully 3D Expressive Stylized Konaseema Cast (painterly animated-film proportions, scene-lit, contact shadows, articulated arms/hands/head/face, 3D props).
import * as THREE from 'three';
import { canvasTex } from './world.js';

const TAU = Math.PI * 2;
const R = Math.PI / 180;

// Shared procedural fabric textures (cached)
const FAB = {};
function fabricTex(key, draw) {
  if (!FAB[key]) FAB[key] = canvasTex(256, 256, draw, { repeat: [1, 1] });
  return FAB[key];
}

function checkTex(c1, c2) {
  return fabricTex(`chk_${c1}_${c2}`, (g, w, h) => {
    g.fillStyle = c1; g.fillRect(0, 0, w, h);
    g.fillStyle = c2; g.globalAlpha = 0.52;
    for (let x = 0; x < w; x += 32) g.fillRect(x, 0, 10, h);
    for (let y = 0; y < h; y += 32) g.fillRect(0, y, w, 10);
    g.globalAlpha = 0.28; g.fillStyle = '#111824';
    for (let x = 16; x < w; x += 32) g.fillRect(x, 0, 3, h);
    for (let y = 16; y < h; y += 32) g.fillRect(0, y, w, 3);
  });
}

function borderTex(base, border) {
  return fabricTex(`brd_${base}_${border}`, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    // subtle woven vertical pleats
    g.fillStyle = 'rgba(0,0,0,0.08)';
    for (let x = 0; x < w; x += 16) g.fillRect(x, 0, 5, h);
    // golden jari border near bottom
    g.fillStyle = border; g.fillRect(0, h - 38, w, 26);
    g.fillStyle = 'rgba(255,255,255,0.28)'; g.fillRect(0, h - 34, w, 4);
    g.fillRect(0, h - 18, w, 4);
  });
}

let SHADOW_TEX = null;
function contactShadowTex() {
  if (SHADOW_TEX) return SHADOW_TEX;
  SHADOW_TEX = canvasTex(128, 128, (g, w, h) => {
    const gr = g.createRadialGradient(w / 2, h / 2, 6, w / 2, h / 2, w / 2);
    gr.addColorStop(0, 'rgba(12,10,8,0.52)');
    gr.addColorStop(0.55, 'rgba(12,10,8,0.24)');
    gr.addColorStop(1, 'rgba(12,10,8,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });
  return SHADOW_TEX;
}

const mat = (o) => new THREE.MeshStandardMaterial({ roughness: 0.78, metalness: 0.02, ...o });

function makeProp(kind) {
  const g = new THREE.Group();
  if (kind === 'seedling') {
    const mud = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), mat({ color: '#4B3624', roughness: 0.95 }));
    mud.scale.set(1.1, 0.75, 1.1); g.add(mud);
    const bladeMat = mat({ color: '#4CA82E', roughness: 0.55 });
    for (let i = 0; i < 11; i++) {
      const a = (i / 11) * TAU;
      const b = new THREE.Mesh(new THREE.ConeGeometry(0.012, 0.34 + (i % 3) * 0.05, 5), bladeMat);
      b.position.set(Math.cos(a) * 0.028, 0.16, Math.sin(a) * 0.028);
      b.rotation.set(Math.sin(a) * 0.25, 0, -Math.cos(a) * 0.25);
      b.castShadow = true; g.add(b);
    }
  } else if (kind === 'sickle') {
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.15, 8), mat({ color: '#6E4222', roughness: 0.85 }));
    handle.position.y = -0.02; g.add(handle);
    const blade = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.012, 6, 16, Math.PI * 1.18), mat({ color: '#D6DEE6', roughness: 0.25, metalness: 0.85 }));
    blade.position.set(0.06, 0.12, 0); blade.rotation.z = -0.5;
    blade.castShadow = true; g.add(blade);
  } else if (kind === 'sheaf') {
    const stalkMat = mat({ color: '#E0A82C', roughness: 0.75 });
    const headMat = mat({ color: '#F5CB46', roughness: 0.65 });
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * TAU, r = 0.03 + (i % 3) * 0.02;
      const st = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.01, 0.52, 5), stalkMat);
      st.position.set(Math.cos(a) * r, 0.18, Math.sin(a) * r);
      st.rotation.set(Math.sin(a) * 0.18, 0, -Math.cos(a) * 0.18);
      g.add(st);
      const hd = new THREE.Mesh(new THREE.SphereGeometry(0.024, 6, 6), headMat);
      hd.scale.set(0.7, 2.0, 0.7);
      hd.position.set(Math.cos(a) * (r + 0.06), 0.44, Math.sin(a) * (r + 0.06));
      g.add(hd);
    }
    const tie = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.014, 6, 12), mat({ color: '#8C5220' }));
    tie.rotation.x = Math.PI / 2; tie.position.y = 0.04; g.add(tie);
  } else if (kind === 'tea') {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.028, 0.095, 12), mat({ color: '#D8E0E6', roughness: 0.22, metalness: 0.85 }));
    cup.position.y = 0.04; cup.castShadow = true; g.add(cup);
    const chai = new THREE.Mesh(new THREE.CircleGeometry(0.035, 12), mat({ color: '#9C5C2A', roughness: 0.2 }));
    chai.rotation.x = -Math.PI / 2; chai.position.y = 0.084; g.add(chai);
  } else if (kind === 'basket') {
    const bsk = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.20, 0.24, 16), mat({ color: '#B48242', roughness: 0.9 }));
    bsk.position.y = 0.12; bsk.castShadow = true; g.add(bsk);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.022, 8, 20), mat({ color: '#8A5E28', roughness: 0.85 }));
    rim.rotation.x = Math.PI / 2; rim.position.y = 0.24; g.add(rim);
    const mound = new THREE.Mesh(new THREE.SphereGeometry(0.30, 14, 10, 0, TAU, 0, Math.PI * 0.5), mat({ color: '#F0BE38', roughness: 0.65, emissive: '#5A3A06', emissiveIntensity: 0.15 }));
    mound.scale.set(1, 0.62, 1); mound.position.y = 0.21; mound.castShadow = true; g.add(mound);
  } else if (kind === 'sack') {
    const s = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 10), mat({ color: '#C8A46C', roughness: 0.92 }));
    s.scale.set(0.85, 1.25, 0.72); s.position.y = 0.18; s.castShadow = true; g.add(s);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 0.12, 10), mat({ color: '#B89258', roughness: 0.92 }));
    neck.position.y = 0.44; g.add(neck);
  } else if (kind === 'grain') {
    const mound = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 8), mat({ color: '#F5C642', roughness: 0.6, emissive: '#6E4608', emissiveIntensity: 0.22 }));
    mound.scale.set(1.2, 0.65, 1.0); mound.position.y = 0.03; g.add(mound);
  }
  return g;
}

export const CAST_LOOKS = {
  farmer: { skin: '#8D5B3E', hair: 'short', shirt: '#F2EFE6', lower: 'lungi', lowerCol: '#284A84', lowerCol2: '#DCE4F2', check: true, towel: '#C4342C', mustache: true },
  amma:   { skin: '#9A6546', hair: 'bun', lower: 'saree', sareeCol: '#267A48', sareeBorder: '#E8B838', blouse: '#C8422C' },
  amma2:  { skin: '#88563A', hair: 'bun', lower: 'saree', sareeCol: '#C83E2A', sareeBorder: '#F4C444', blouse: '#2A4E8C' },
  youth:  { skin: '#946142', hair: 'short', shirt: '#7A2E28', lower: 'lungi', lowerCol: '#264478', lowerCol2: '#D4DCE8', check: true },
  elder:  { skin: '#7C5036', hair: 'grey', shirt: '#F6F2E8', lower: 'dhoti', lowerCol: '#F4F0E4', border: '#D4A438', mustache: true },
  kid:    { skin: '#966242', hair: 'short', shirt: '#E6B234', lower: 'pants', lowerCol: '#2B4C86' },
  worker: { skin: '#744A32', hair: 'turban', capCol: '#ECE2CE', bare: true, lower: 'lungi', lowerCol: '#385686', lowerCol2: '#CED4DC', check: true },
};

export class Person3D {
  constructor(look = {}, { height = 1.66 } = {}) {
    this.L = { skin: '#8D5B3E', hair: 'short', hairCol: '#1C1410', shirt: '#F2EFE6', lower: 'lungi', lowerCol: '#284A84', lowerCol2: '#DCE4F2', ...look };
    this.height = height;
    this.group = new THREE.Group();
    const sc = height / 1.66;

    // Grounded contact shadow disc (prevents any floating appearance!)
    this.shadowDisc = new THREE.Mesh(
      new THREE.PlaneGeometry(0.82 * sc, 0.82 * sc),
      new THREE.MeshBasicMaterial({ map: contactShadowTex(), transparent: true, depthWrite: false })
    );
    this.shadowDisc.rotation.x = -Math.PI / 2;
    this.shadowDisc.position.y = 0.012;
    this.group.add(this.shadowDisc);

    // Character root scaled to target height
    this.root = new THREE.Group();
    this.root.scale.setScalar(sc);
    this.group.add(this.root);

    const skinMat = mat({ color: this.L.skin, roughness: 0.66 });
    const hairColor = this.L.hair === 'grey' ? '#D6D4D0' : (this.L.hairCol || '#1B130F');
    const hairMat = mat({ color: hairColor, roughness: 0.85 });

    // ─── Pelvis / Hips pivot (for bending, sitting, walking bob) ───
    this.hips = new THREE.Group();
    this.hips.position.y = 0.84;
    this.root.add(this.hips);

    // ─── Legs & Feet ───
    const makeLeg = (s) => {
      const leg = new THREE.Group();
      leg.position.set(s * 0.10, 0, 0);
      const isPants = this.L.lower === 'pants';
      const legMat = isPants ? mat({ color: this.L.lowerCol, roughness: 0.85 }) : skinMat;
      const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.062, 0.28, 6, 10), legMat);
      thigh.position.y = -0.18; thigh.castShadow = true; thigh.receiveShadow = true;
      leg.add(thigh);
      const calf = new THREE.Group(); calf.position.y = -0.38; leg.add(calf);
      const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.28, 6, 10), isPants ? legMat : skinMat);
      shin.position.y = -0.18; shin.castShadow = true; shin.receiveShadow = true;
      calf.add(shin);
      const foot = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), isPants ? mat({ color: '#2B2420' }) : skinMat);
      foot.scale.set(0.85, 0.45, 1.55); foot.position.set(0, -0.41, 0.045); foot.castShadow = true;
      calf.add(foot);
      return { leg, calf };
    };
    const lL = makeLeg(-1), lR = makeLeg(1);
    this.legL = lL.leg; this.calfL = lL.calf;
    this.legR = lR.leg; this.calfR = lR.calf;
    this.hips.add(this.legL, this.legR);

    // ─── Draped Lower Garment (Lungi / Dhoti / Saree) ───
    if (this.L.lower !== 'pants') {
      let lowMat;
      if (this.L.lower === 'saree') {
        lowMat = mat({ map: borderTex(this.L.sareeCol || '#267A48', this.L.sareeBorder || '#E8B838'), roughness: 0.78 });
      } else if (this.L.check) {
        lowMat = mat({ map: checkTex(this.L.lowerCol, this.L.lowerCol2 || '#DCE4F2'), roughness: 0.84 });
      } else {
        lowMat = mat({ map: borderTex(this.L.lowerCol, this.L.border || '#D4A438'), roughness: 0.84 });
      }
      const skirtH = this.L.lower === 'saree' ? 0.80 : 0.72;
      this.skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.235, skirtH, 16, 1, false), lowMat);
      this.skirt.position.y = -skirtH * 0.48 + 0.03;
      this.skirt.scale.set(1.06, 1, 0.86);
      this.skirt.castShadow = true; this.skirt.receiveShadow = true;
      this.hips.add(this.skirt);
    }

    // ─── Spine / Torso ───
    this.spine = new THREE.Group();
    this.spine.position.y = 0.04;
    this.hips.add(this.spine);

    const topCol = this.L.bare ? this.L.skin : (this.L.lower === 'saree' ? (this.L.blouse || '#C8422C') : this.L.shirt);
    const topMat = mat({ color: topCol, roughness: this.L.bare ? 0.66 : 0.82 });
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.175, 0.22, 8, 14), topMat);
    torso.scale.set(1.08, 1.0, 0.78);
    torso.position.y = 0.23;
    torso.castShadow = true; torso.receiveShadow = true;
    this.spine.add(torso);

    // Saree diagonal pallu drape
    if (this.L.lower === 'saree') {
      const palluMat = mat({ color: this.L.sareeCol || '#267A48', roughness: 0.78 });
      const pallu = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.48, 0.30), palluMat);
      pallu.position.set(-0.04, 0.25, 0.01);
      pallu.rotation.z = -0.44;
      pallu.castShadow = true;
      this.spine.add(pallu);
      const trim = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.49, 0.31), mat({ color: this.L.sareeBorder || '#E8B838', roughness: 0.6 }));
      trim.position.set(-0.09, 0.25, 0.01); trim.rotation.z = -0.44;
      this.spine.add(trim);
    }

    // Farmer folded red shoulder towel (tuvvalu)
    if (this.L.towel) {
      const twMat = mat({ color: this.L.towel, roughness: 0.86 });
      const tw = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.42, 0.30), twMat);
      tw.position.set(-0.15, 0.31, 0.0);
      tw.rotation.z = 0.08;
      tw.castShadow = true;
      this.spine.add(tw);
    }

    // ─── Neck & Sculpted Expressive 3D Head ───
    this.neck = new THREE.Group();
    this.neck.position.y = 0.46;
    this.spine.add(this.neck);

    const neckMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.066, 0.11, 10), skinMat);
    neckMesh.position.y = 0.04; neckMesh.castShadow = true;
    this.neck.add(neckMesh);

    this.head = new THREE.Group();
    this.head.position.y = 0.21;
    this.neck.add(this.head);

    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.165, 20, 16), skinMat);
    skull.scale.set(0.95, 1.08, 0.96);
    skull.castShadow = true; skull.receiveShadow = true;
    this.head.add(skull);

    // Nose & ears
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 8), skinMat);
    nose.scale.set(0.85, 1.15, 1.15); nose.position.set(0, -0.01, 0.156);
    this.head.add(nose);
    for (const s of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), skinMat);
      ear.scale.set(0.55, 1.1, 0.85); ear.position.set(s * 0.156, 0.0, 0.0);
      this.head.add(ear);
    }

    // 3D Expressive Eyes + Pupils + Specular Highlights + Eyelids
    const whiteMat = mat({ color: '#FFFFFF', roughness: 0.25 });
    const pupilMat = mat({ color: '#14100E', roughness: 0.15 });
    const glintMat = new THREE.MeshBasicMaterial({ color: '#FFFFFF' });
    this.eyes = [];
    this.brows = [];
    for (const s of [-1, 1]) {
      const eyeG = new THREE.Group();
      eyeG.position.set(s * 0.056, 0.025, 0.132);
      const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.027, 12, 10), whiteMat);
      sclera.scale.set(1.0, 1.1, 0.65); eyeG.add(sclera);
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.015, 10, 8), pupilMat);
      pupil.position.set(0, 0, 0.014); eyeG.add(pupil);
      const glint = new THREE.Mesh(new THREE.SphereGeometry(0.0055, 6, 6), glintMat);
      glint.position.set(0.006, 0.007, 0.026); eyeG.add(glint);
      this.head.add(eyeG);
      this.eyes.push(eyeG);

      const brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.0085, 0.038, 4, 8), hairMat);
      brow.rotation.z = Math.PI / 2;
      brow.position.set(s * 0.056, 0.068, 0.144);
      this.head.add(brow);
      this.brows.push(brow);
    }

    // Bindi for women
    if (this.L.lower === 'saree') {
      const bindi = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 6), mat({ color: '#C82222', roughness: 0.3 }));
      bindi.scale.set(1, 1, 0.4); bindi.position.set(0, 0.065, 0.154);
      this.head.add(bindi);
    }

    // 3D Mustache
    if (this.L.mustache) {
      const mG = new THREE.Group();
      mG.position.set(0, -0.044, 0.152);
      for (const s of [-1, 1]) {
        const half = new THREE.Mesh(new THREE.CapsuleGeometry(0.013, 0.042, 4, 8), hairMat);
        half.position.set(s * 0.026, 0, 0);
        half.rotation.z = Math.PI / 2 + s * 0.22;
        mG.add(half);
      }
      this.head.add(mG);
    }

    // 3D Animated Mouth (smile / open / worried)
    this.mouth = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.0085, 6, 12, Math.PI), mat({ color: '#5A1E18', roughness: 0.4 }));
    this.mouth.position.set(0, -0.066, 0.142);
    this.mouth.rotation.z = Math.PI; // smile curve
    this.head.add(this.mouth);

    this.mouthOpen = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 8), mat({ color: '#4A1210', roughness: 0.5 }));
    this.mouthOpen.scale.set(1.25, 0.85, 0.45);
    this.mouthOpen.position.set(0, -0.074, 0.142);
    this.mouthOpen.visible = false;
    this.head.add(this.mouthOpen);

    // 3D Hair / Turban
    if (this.L.hair === 'turban') {
      const turbMat = mat({ color: this.L.capCol || '#ECE2CE', roughness: 0.88 });
      const t1 = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.056, 10, 18), turbMat);
      t1.rotation.x = Math.PI / 2 - 0.15; t1.position.set(0, 0.09, -0.01); t1.castShadow = true;
      const t2 = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 10, 0, TAU, 0, Math.PI * 0.55), turbMat);
      t2.position.set(0, 0.05, -0.01);
      this.head.add(t1, t2);
    } else {
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.172, 18, 14, 0, TAU, 0, Math.PI * 0.62), hairMat);
      cap.scale.set(0.97, 1.05, 0.99);
      cap.rotation.x = -0.22;
      cap.position.set(0, 0.025, -0.012);
      cap.castShadow = true;
      this.head.add(cap);
      if (this.L.hair === 'bun') {
        const bun = new THREE.Mesh(new THREE.SphereGeometry(0.088, 12, 10), hairMat);
        bun.position.set(0, 0.01, -0.175); bun.castShadow = true;
        this.head.add(bun);
        // Jasmine flower garland around bun!
        const jas = new THREE.Mesh(new THREE.TorusGeometry(0.082, 0.018, 6, 14), mat({ color: '#FFFDF4', roughness: 0.5, emissive: '#FFF6D8', emissiveIntensity: 0.12 }));
        jas.position.set(0, 0.01, -0.155);
        this.head.add(jas);
      }
    }

    // ─── Articulated 3D Arms & Hands ───
    const makeArm = (s) => {
      const sh = new THREE.Group();
      sh.position.set(s * 0.215, 0.37, 0);
      const sleeveMat = this.L.bare ? skinMat : topMat;
      const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.056, 0.10, 6, 10), sleeveMat);
      sleeve.position.y = -0.06; sleeve.castShadow = true;
      sh.add(sleeve);
      const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.044, 0.16, 6, 10), skinMat);
      upper.position.y = -0.15; upper.castShadow = true;
      sh.add(upper);

      const elbow = new THREE.Group();
      elbow.position.y = -0.25;
      sh.add(elbow);
      const fore = new THREE.Mesh(new THREE.CapsuleGeometry(0.039, 0.18, 6, 10), skinMat);
      fore.position.y = -0.11; fore.castShadow = true;
      elbow.add(fore);
      const hand = new THREE.Group();
      hand.position.y = -0.23;
      const palm = new THREE.Mesh(new THREE.SphereGeometry(0.046, 10, 8), skinMat);
      palm.scale.set(0.85, 1.1, 0.72); palm.castShadow = true;
      hand.add(palm);
      elbow.add(hand);
      return { sh, elbow, hand };
    };
    const aL = makeArm(-1), aR = makeArm(1);
    this.shL = aL.sh; this.elL = aL.elbow; this.handL = aL.hand;
    this.shR = aR.sh; this.elR = aR.elbow; this.handR = aR.hand;
    this.spine.add(this.shL, this.shR);

    this._propsL = {};
    this._propsR = {};
  }

  _setProp(side, kind) {
    const map = side === 'L' ? this._propsL : this._propsR;
    const hand = side === 'L' ? this.handL : this.handR;
    for (const k of Object.keys(map)) map[k].visible = false;
    if (!kind) return;
    if (!map[kind]) {
      map[kind] = makeProp(kind);
      hand.add(map[kind]);
    }
    map[kind].visible = true;
  }

  at(x, y, z) { this.group.position.set(x, y, z); return this; }
  rotY(a) { this.group.rotation.y = a; return this; }
  face(pos) {
    const dx = pos.x - this.group.position.x, dz = pos.z - this.group.position.z;
    this.group.rotation.y = Math.atan2(dx, dz);
    return this;
  }

  /**
   * Pose the 3D character expressively.
   * st = {
   *   mood: 'neutral'|'happy'|'laugh'|'worried'|'squint'|'proud'|'awe'|'calm',
   *   headYaw (deg), headPitch (deg), lean (deg forward), torsoYaw (deg),
   *   armL: [pitchDeg, spreadDeg, elbowBendDeg],
   *   armR: [pitchDeg, spreadDeg, elbowBendDeg],
   *   walk (rad) | null, sit (0..1), bend (0..1),
   *   blink (0..1), talk (0..1), holdL, holdR
   * }
   */
  set(st = {}) {
    const {
      mood = 'neutral', headYaw = 0, headPitch = 0, lean = 0, torsoYaw = 0,
      armL = [0, 8, 12], armR = [0, 8, 12],
      walk = null, sit = 0, bend = 0,
      blink = 0, talk = 0, holdL = null, holdR = null,
    } = st;

    // Sitting / bending / walking lower body
    const walkBob = walk != null ? Math.abs(Math.sin(walk)) * 0.045 : 0;
    this.hips.position.y = 0.84 - sit * 0.34 - bend * 0.12 + walkBob;
    this.spine.rotation.x = (lean + bend * 42) * R;
    this.spine.rotation.y = torsoYaw * R;

    if (sit > 0.01) {
      this.legL.rotation.x = -sit * 1.35; this.calfL.rotation.x = sit * 1.35;
      this.legR.rotation.x = -sit * 1.35; this.calfR.rotation.x = sit * 1.35;
      if (this.skirt) this.skirt.rotation.x = -sit * 0.45;
    } else if (walk != null) {
      const s = Math.sin(walk) * 0.55;
      this.legL.rotation.x = s; this.calfL.rotation.x = Math.max(0, -s * 0.8);
      this.legR.rotation.x = -s; this.calfR.rotation.x = Math.max(0, s * 0.8);
      if (this.skirt) this.skirt.rotation.x = Math.sin(walk) * 0.08;
    } else {
      this.legL.rotation.x = -bend * 0.25; this.calfL.rotation.x = bend * 0.45;
      this.legR.rotation.x = -bend * 0.25; this.calfR.rotation.x = bend * 0.45;
      if (this.skirt) this.skirt.rotation.x = 0;
    }

    // Head
    this.head.rotation.y = headYaw * R;
    this.head.rotation.x = headPitch * R;

    // Arms: pitch (>0 raises arm forward/up), spread (>0 opens arm outward), elbow (>0 bends forearm forward/up)
    this.shL.rotation.set(-armL[0] * R, 0, -armL[1] * R);
    this.elL.rotation.set(-armL[2] * R, 0, 0);
    this.shR.rotation.set(-armR[0] * R, 0, armR[1] * R);
    this.elR.rotation.set(-armR[2] * R, 0, 0);

    // Facial expression
    const eyeScaleY = blink > 0.5 ? 0.12 : (mood === 'squint' ? 0.48 : (mood === 'laugh' ? 0.62 : 1.0));
    this.eyes.forEach((e) => { e.scale.y = eyeScaleY; });

    const bL = this.brows[0], bR = this.brows[1];
    if (mood === 'worried') {
      bL.position.y = 0.072; bR.position.y = 0.072;
      bL.rotation.z = Math.PI / 2 - 0.30; bR.rotation.z = Math.PI / 2 + 0.30;
    } else if (mood === 'squint') {
      bL.position.y = 0.056; bR.position.y = 0.056;
      bL.rotation.z = Math.PI / 2 + 0.14; bR.rotation.z = Math.PI / 2 - 0.14;
    } else if (mood === 'happy' || mood === 'laugh' || mood === 'proud' || mood === 'awe') {
      bL.position.y = 0.076; bR.position.y = 0.076;
      bL.rotation.z = Math.PI / 2 + 0.08; bR.rotation.z = Math.PI / 2 - 0.08;
    } else {
      bL.position.y = 0.068; bR.position.y = 0.068;
      bL.rotation.z = Math.PI / 2; bR.rotation.z = Math.PI / 2;
    }

    if (mood === 'worried' || mood === 'squint') {
      this.mouth.visible = true;
      this.mouth.rotation.z = 0; // downward curve
      this.mouth.position.y = -0.078;
      this.mouthOpen.visible = false;
    } else if (mood === 'laugh' || mood === 'awe' || talk > 0.45) {
      this.mouth.visible = false;
      this.mouthOpen.visible = true;
      this.mouthOpen.scale.set(mood === 'laugh' ? 1.45 : 1.1, mood === 'awe' ? 1.25 : 0.95, 0.45);
    } else {
      this.mouth.visible = true;
      this.mouth.rotation.z = Math.PI; // smile
      this.mouth.position.y = -0.066;
      this.mouthOpen.visible = false;
    }

    this._setProp('L', holdL);
    this._setProp('R', holdR);
    return this;
  }
}
