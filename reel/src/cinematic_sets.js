// Cinematic 3D Hero Stages for Tholakari_Dalwa_Konaseema_v3_cinematic:
//   makeMacroSet(E)     - cracked soil, dual rain/sun sprouts, leaping water drop, tumbling rice grain
//   makeBarrageSet(E)   - Dowleswaram barrage hero gates, roaring torrent, mist, rainbow, cheering bank
//   makeDeltaSet(E)     - geometric glowing Konaseema delta canals, plot-by-plot Dalwa gates, full seasonal morph
//   makePlateSet(E)     - centred steaming rice on banana leaf with open bokeh paddy fields & smiling 3D family
//   addHarvestProps(sc) - thatched Sankranti house, rangoli, marigold garland, grain heaps, sacks, god-rays, gold dust
import * as THREE from 'three';
import { clamp, lerp, rnd } from './core/lib.js';
import { canvasTex, TEX, textures } from './world.js';
import { paddyTextures, PT, richSkyDome } from './paddy_world.js';
import { Person3D, CAST_LOOKS } from './people3d.js';

const TAU = Math.PI * 2;
const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.78, ...o });

function makeLightShafts(count = 6, color = '#FFD27A') {
  const g = new THREE.Group();
  const tex = canvasTex(128, 256, (c, w, h) => {
    const gr = c.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, 'rgba(255,236,184,0.38)');
    gr.addColorStop(0.55, 'rgba(255,216,136,0.16)');
    gr.addColorStop(1, 'rgba(255,200,110,0)');
    c.fillStyle = gr; c.fillRect(0, 0, w, h);
    const mask = c.createLinearGradient(0, 0, w, 0);
    mask.addColorStop(0, 'rgba(0,0,0,1)'); mask.addColorStop(0.25, 'rgba(0,0,0,0)');
    mask.addColorStop(0.75, 'rgba(0,0,0,0)'); mask.addColorStop(1, 'rgba(0,0,0,1)');
    c.globalCompositeOperation = 'destination-out';
    c.fillStyle = mask; c.fillRect(0, 0, w, h);
  });
  const m = new THREE.MeshBasicMaterial({ map: tex, color, transparent: true, opacity: 0.42, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  for (let i = 0; i < count; i++) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(3.2 + rnd(i * 3) * 2.5, 22), m);
    p.position.set(-10 + i * 3.8, 8.5, -9 - (i % 3) * 3);
    p.rotation.z = -0.42;
    p.rotation.y = (rnd(i * 7) - 0.5) * 0.4;
    g.add(p);
  }
  return { group: g, mat: m };
}

// ═══════════════════════════════════════════════════════════════════════
// 1. HARVEST & SANKRANTI PROPS (attached to Paddy Stage when needed)
// ═══════════════════════════════════════════════════════════════════════
export function addHarvestProps(scene) {
  textures();
  const group = new THREE.Group();
  scene.add(group);

  // Volumetric sun god-rays
  const shafts = makeLightShafts(7, '#FFD078');
  group.add(shafts.group);

  // Floating golden grain dust motes (for backlit harvest scenes)
  const dustN = 260;
  const dustPos = new Float32Array(dustN * 3);
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dustMat = new THREE.PointsMaterial({ map: TEX.dot, color: '#FFE08A', size: 0.14, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  const dustPts = new THREE.Points(dustGeo, dustMat);
  dustPts.frustumCulled = false;
  group.add(dustPts);

  // Sankranti village cluster (thatched house + colourful rangoli + marigold garland + grain sacks)
  const village = new THREE.Group();
  village.position.set(0, 0, -5.2);
  group.add(village);

  // Courtyard mud plinth
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 4.8, 0.28, 24), std({ color: '#8A6C4A', roughness: 0.94 }));
  plinth.position.set(0, 0.10, 1.4); plinth.receiveShadow = true;
  village.add(plinth);

  // Festive Sankranti Muggu / Rangoli on the courtyard!
  const rangoliTex = canvasTex(512, 512, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    c.translate(w / 2, h / 2);
    // Warm cow-dung washed circle
    c.fillStyle = 'rgba(72, 62, 42, 0.55)';
    c.beginPath(); c.arc(0, 0, 236, 0, TAU); c.fill();
    // White muggu lotus petals
    const cols = ['#FFFDF6', '#F4B828', '#E2442E', '#2FA858', '#F26A8D'];
    for (let ring = 0; ring < 3; ring++) {
      const n = 8 + ring * 4, r = 68 + ring * 62;
      for (let i = 0; i < n; i++) {
        c.save(); c.rotate((i / n) * TAU);
        c.fillStyle = cols[(ring + i) % cols.length];
        c.beginPath(); c.ellipse(0, r, 18 + ring * 4, 34, 0, 0, TAU); c.fill();
        c.strokeStyle = '#FFFDF6'; c.lineWidth = 5; c.stroke();
        c.restore();
      }
    }
    // Centre turmeric & kumkum dots
    c.fillStyle = '#F6C228'; c.beginPath(); c.arc(0, 0, 38, 0, TAU); c.fill();
    c.fillStyle = '#D62828'; c.beginPath(); c.arc(0, 0, 18, 0, TAU); c.fill();
  });
  const rangoli = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 3.2), new THREE.MeshBasicMaterial({ map: rangoliTex, transparent: true, depthWrite: false }));
  rangoli.rotation.x = -Math.PI / 2; rangoli.position.set(0, 0.26, 2.55);
  village.add(rangoli);

  // Cozy thatched Konaseema house
  const house = new THREE.Group();
  house.position.set(0, 0.22, -1.6);
  const wallMat = std({ color: '#E8D8BE', roughness: 0.92 });
  const baseBand = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.55, 3.6), std({ color: '#A8422A', roughness: 0.9 }));
  baseBand.position.y = 0.275; baseBand.castShadow = true; baseBand.receiveShadow = true;
  const walls = new THREE.Mesh(new THREE.BoxGeometry(5.1, 2.1, 3.5), wallMat);
  walls.position.y = 1.35; walls.castShadow = true; walls.receiveShadow = true;
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.85, 0.14), std({ color: '#5A341C', roughness: 0.85 }));
  door.position.set(0, 1.0, 1.74);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(4.3, 2.4, 4), std({ color: '#B4823C', roughness: 0.96 }));
  roof.rotation.y = Math.PI / 4; roof.scale.set(1.22, 1, 0.94); roof.position.y = 3.35; roof.castShadow = true;
  house.add(baseBand, walls, door, roof);

  // Marigold festoon garland over the doorway
  const marMat1 = std({ color: '#FF9A18', roughness: 0.65, emissive: '#5A2800', emissiveIntensity: 0.2 });
  const marMat2 = std({ color: '#FFD228', roughness: 0.65, emissive: '#5A3A00', emissiveIntensity: 0.2 });
  for (let i = 0; i <= 16; i++) {
    const u = i / 16;
    const x = lerp(-2.2, 2.2, u);
    const sag = Math.sin(u * Math.PI) * 0.42;
    const f = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 6), i % 2 === 0 ? marMat1 : marMat2);
    f.position.set(x, 2.22 - sag, 1.84);
    house.add(f);
  }
  village.add(house);

  // Stacked plump paddy sacks beside house
  const sackMat = std({ color: '#CAA46A', roughness: 0.94 });
  const sackCoords = [[-2.4, 0.45, 0.8], [-1.95, 0.45, 0.95], [-2.2, 0.95, 0.88], [2.2, 0.45, 0.9], [2.65, 0.45, 1.05]];
  sackCoords.forEach(([x, y, z], i) => {
    const sk = new THREE.Mesh(new THREE.SphereGeometry(0.38, 12, 10), sackMat);
    sk.scale.set(0.9, 1.25, 0.8); sk.position.set(x, y, z); sk.rotation.z = (i % 2 ? 0.12 : -0.08); sk.castShadow = true;
    village.add(sk);
  });

  // Towering glowing heaps of golden Dalwa rice grain (for Scene 10!)
  const heaps = new THREE.Group();
  const heapMat = std({ color: '#F5C438', roughness: 0.62, emissive: '#6A4206', emissiveIntensity: 0.24 });
  [[-3.2, 0, -4.8, 2.2, 1.5], [3.0, 0, -5.2, 2.5, 1.75], [0.2, 0, -7.8, 3.0, 2.0]].forEach(([x, y, z, r, h]) => {
    const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 24), heapMat);
    m.position.set(x, y + h * 0.46, z); m.castShadow = true; m.receiveShadow = true;
    heaps.add(m);
  });
  group.add(heaps);

  return {
    group, shafts, village, heaps,
    update(t, { showShafts = 0, showDust = 0, showVillage = false, showHeaps = false } = {}) {
      shafts.group.visible = showShafts > 0.01;
      shafts.mat.opacity = clamp(showShafts) * 0.42;
      village.visible = showVillage;
      heaps.visible = showHeaps;
      dustPts.visible = showDust > 0.01;
      if (dustPts.visible) {
        dustMat.opacity = clamp(showDust) * 0.85;
        for (let i = 0; i < dustN; i++) {
          dustPos[i * 3] = (rnd(i * 1.9) - 0.5) * 14 + Math.sin(t * 0.7 + i) * 0.45;
          dustPos[i * 3 + 1] = 0.2 + ((rnd(i * 3.7) * 4.5 + t * 0.35) % 4.5);
          dustPos[i * 3 + 2] = (rnd(i * 5.3) - 0.5) * 12;
        }
        dustGeo.attributes.position.needsUpdate = true;
      }
    },
  };
}

// ═══════════════════════════════════════════════════════════════════════
// 2. MACRO HERO SET (Cracked Soil, Dual Sprouts, Water Drop, Rice Grain)
// ═══════════════════════════════════════════════════════════════════════
export function makeMacroSet(E) {
  paddyTextures(); textures();
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#1B242B');
  scene.environment = E.envMap;

  const key = new THREE.DirectionalLight('#FFE4B8', 3.4);
  key.position.set(4, 7, 5); key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  const rim = new THREE.DirectionalLight('#86C8FF', 2.2);
  rim.position.set(-4, 3, -5);
  const hemi = new THREE.HemisphereLight('#DCEBFF', '#5A4228', 0.9);
  scene.add(key, rim, hemi);

  // --- Mode A: Deep 3D Cracked Soil ---
  const crackedG = new THREE.Group();
  scene.add(crackedG);
  const soilBase = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), std({ color: '#3E2B1A', roughness: 0.98 }));
  soilBase.rotation.x = -Math.PI / 2; soilBase.position.y = -0.06;
  crackedG.add(soilBase);
  const tileMat = std({ map: PT.drySoil, bumpMap: PT.soilBump, bumpScale: 0.06, color: '#C8A474', roughness: 0.95 });
  for (let gx = -5; gx <= 5; gx++) {
    for (let gz = -5; gz <= 5; gz++) {
      const r = 0.36 + rnd(gx * 13 + gz * 7) * 0.14;
      const slab = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.06, 0.12, 6), tileMat);
      slab.position.set(gx * 0.86 + (rnd(gx * 3 + gz) - 0.5) * 0.14, 0, gz * 0.86 + (rnd(gz * 5 + gx) - 0.5) * 0.14);
      slab.rotation.set((rnd(gx + gz * 2) - 0.5) * 0.08, rnd(gx * 9 + gz * 4) * TAU, (rnd(gx * 4 - gz) - 0.5) * 0.08);
      slab.castShadow = true; slab.receiveShadow = true;
      crackedG.add(slab);
    }
  }
  // Drifting ochre dust motes
  const dN = 140, dP = new Float32Array(dN * 3), dG = new THREE.BufferGeometry();
  dG.setAttribute('position', new THREE.BufferAttribute(dP, 3));
  const dustM = new THREE.Points(dG, new THREE.PointsMaterial({ map: TEX.dot, color: '#E8C894', size: 0.08, transparent: true, opacity: 0.55, depthWrite: false }));
  crackedG.add(dustM);

  // --- Mode B: Two Hero Rice Sprouts (Rain on left, Sun on right) ---
  const sproutsG = new THREE.Group();
  scene.add(sproutsG);
  const wetGround = new THREE.Mesh(new THREE.PlaneGeometry(12, 12), std({ color: '#1A2622', roughness: 0.08, metalness: 0.25 }));
  wetGround.rotation.x = -Math.PI / 2; wetGround.position.y = 0;
  sproutsG.add(wetGround);

  const makeSprout = (x, bladeCol, leafMatExtra = {}) => {
    const sp = new THREE.Group(); sp.position.set(x, 0, 0);
    const mud = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 10), std({ color: '#3E2D1E', roughness: 0.92 }));
    mud.scale.set(1.2, 0.45, 1.2); sp.add(mud);
    const bm = std({ color: bladeCol, roughness: 0.35, side: THREE.DoubleSide, ...leafMatExtra });
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU, h = 0.65 + (i % 3) * 0.22;
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(Math.cos(a) * 0.08, h * 0.5, Math.sin(a) * 0.08),
        new THREE.Vector3(Math.cos(a) * 0.26, h, Math.sin(a) * 0.26),
      ]);
      const blade = new THREE.Mesh(new THREE.TubeGeometry(curve, 10, 0.018, 6, false), bm);
      blade.castShadow = true; sp.add(blade);
    }
    return sp;
  };
  const spRain = makeSprout(-0.26, '#2E9A48');
  const spSun = makeSprout(0.26, '#76C832', { emissive: '#38580A', emissiveIntensity: 0.22 });
  // Glistening 3D water droplets clinging to left rain sprout
  const dropMat = new THREE.MeshPhysicalMaterial({ color: '#D8F2FF', roughness: 0.04, metalness: 0.0, transmission: 0.85, ior: 1.33, thickness: 0.2 });
  for (let i = 0; i < 14; i++) {
    const d = new THREE.Mesh(new THREE.SphereGeometry(0.022 + rnd(i) * 0.016, 10, 8), dropMat);
    d.position.set((rnd(i * 3) - 0.5) * 0.36, 0.2 + rnd(i * 5) * 0.62, (rnd(i * 7) - 0.5) * 0.32);
    spRain.add(d);
  }
  sproutsG.add(spRain, spSun);
  // Warm spotlight on right sprout, cool teal light on left
  const coolL = new THREE.PointLight('#68C2FF', 3.5, 4); coolL.position.set(-1.1, 1.3, 0.9);
  const warmR = new THREE.PointLight('#FFB84A', 5.0, 4); warmR.position.set(1.1, 1.4, 0.9);
  sproutsG.add(coolL, warmR);

  // --- Mode C: Match Cut Water Droplet → First Monsoon Raindrop ---
  const dropG = new THREE.Group();
  scene.add(dropG);
  const dropMirror = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), std({ color: '#142C36', roughness: 0.04, metalness: 0.35, envMapIntensity: 2.2 }));
  dropMirror.rotation.x = -Math.PI / 2; dropMirror.position.y = -0.35;
  dropG.add(dropMirror);
  const heroDrop = new THREE.Mesh(new THREE.SphereGeometry(0.14, 24, 20), new THREE.MeshPhysicalMaterial({
    color: '#CBEFFF', roughness: 0.02, metalness: 0.05, transmission: 0.9, ior: 1.33, thickness: 0.4, clearcoat: 1.0,
  }));
  heroDrop.scale.set(0.85, 1.28, 0.85);
  dropG.add(heroDrop);
  const ripRing = new THREE.Mesh(new THREE.RingGeometry(0.18, 0.24, 36), new THREE.MeshBasicMaterial({ color: '#D8F4FF', transparent: true, opacity: 0.7, side: THREE.DoubleSide }));
  ripRing.rotation.x = -Math.PI / 2; ripRing.position.y = -0.34;
  dropG.add(ripRing);

  // --- Mode D: Match Cut Tumbling Golden Rice Grain ---
  const grainG = new THREE.Group();
  scene.add(grainG);
  const grainMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.28, 12, 20), std({
    color: '#F8DF9C', roughness: 0.28, metalness: 0.05, emissive: '#6E4A10', emissiveIntensity: 0.18,
  }));
  grainMesh.castShadow = true;
  grainG.add(grainMesh);
  // Subtle swirling bokeh gold particles behind the grain
  const gN = 90, gP = new Float32Array(gN * 3), gGeo = new THREE.BufferGeometry();
  gGeo.setAttribute('position', new THREE.BufferAttribute(gP, 3));
  const gBokeh = new THREE.Points(gGeo, new THREE.PointsMaterial({ map: TEX.dot, color: '#FFD878', size: 0.22, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false }));
  grainG.add(gBokeh);

  return {
    scene, heroDrop, grainMesh,
    update(t, mode, p = 0) {
      crackedG.visible = mode === 'cracked';
      sproutsG.visible = mode === 'sprouts';
      dropG.visible = mode === 'drop';
      grainG.visible = mode === 'grain';
      if (mode === 'cracked') {
        scene.background.set('#C89E68');
        key.color.set('#FFE4A8'); key.intensity = 3.8;
        rim.color.set('#E2B472'); rim.intensity = 1.6;
        for (let i = 0; i < dN; i++) {
          dP[i * 3] = ((rnd(i * 1.7) * 6 + t * 1.4) % 6) - 3;
          dP[i * 3 + 1] = 0.06 + rnd(i * 3.1) * 1.4;
          dP[i * 3 + 2] = (rnd(i * 5.3) - 0.5) * 4;
        }
        dG.attributes.position.needsUpdate = true;
      } else if (mode === 'sprouts') {
        scene.background.set('#162B32');
        key.color.set('#FFF2D4'); key.intensity = 2.8;
        rim.color.set('#80C8F8'); rim.intensity = 2.4;
        spRain.rotation.z = Math.sin(t * 2.4) * 0.04;
        spSun.rotation.z = Math.sin(t * 1.6 + 1) * 0.03;
      } else if (mode === 'drop') {
        scene.background.set(p < 0.5 ? '#1B3A48' : '#1E3040');
        key.color.set(p < 0.5 ? '#FFE0A4' : '#B8DCFA'); key.intensity = 3.4;
        // First half: droplet leaps up cleanly in center of frame; second half: falls as first monsoon raindrop!
        const y = p < 0.5 ? lerp(-0.18, 0.24, Math.sin(p * Math.PI)) : lerp(0.24, -0.26, (p - 0.5) * 2);
        heroDrop.position.set(0, y, 0);
        heroDrop.scale.set(0.90, 1.25 + Math.abs(p - 0.5) * 0.45, 0.90);
        const rSc = 0.4 + ((p * 2.2) % 1) * 4.2;
        ripRing.scale.set(rSc, rSc, 1);
        ripRing.material.opacity = (1 - ((p * 2.2) % 1)) * 0.72;
      } else if (mode === 'grain') {
        scene.background.set('#2A2012');
        key.color.set('#FFE4A0'); key.intensity = 3.8;
        rim.color.set('#FFB648'); rim.intensity = 2.8;
        grainMesh.rotation.set(t * 2.2, t * 3.1, t * 1.4);
        grainMesh.position.set(0, Math.sin(t * 2) * 0.04, lerp(-0.25, 0.22, p));
        for (let i = 0; i < gN; i++) {
          gP[i * 3] = (rnd(i * 2.1) - 0.5) * 5;
          gP[i * 3 + 1] = (rnd(i * 4.3) - 0.5) * 5;
          gP[i * 3 + 2] = -1.5 - rnd(i * 6.7) * 3.5;
        }
        gGeo.attributes.position.needsUpdate = true;
      }
    },
  };
}

// ═══════════════════════════════════════════════════════════════════════
// 3. DOWLESWARAM BARRAGE HERO SET (Scene 3: Gates Rising, Torrent, Rainbow, Crowd)
// ═══════════════════════════════════════════════════════════════════════
export function makeBarrageSet(E) {
  textures();
  const scene = new THREE.Scene();
  const sky = richSkyDome(520);
  scene.add(sky);
  scene.environment = E.envMap;
  scene.fog = new THREE.FogExp2('#88AFC6', 0.0045);

  const sun = new THREE.DirectionalLight('#FFD28A', 3.9);
  sun.position.set(-28, 18, -32); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 140 });
  const hemi = new THREE.HemisphereLight('#B8D8F4', '#4A4030', 0.95);
  scene.add(sun, hemi);

  // Downstream river water surface
  const rip = TEX.ripple.clone(); rip.needsUpdate = true; rip.wrapS = rip.wrapT = THREE.RepeatWrapping; rip.repeat.set(18, 18);
  const waterMat = new THREE.MeshStandardMaterial({ color: '#1B5E78', roughness: 0.08, metalness: 0.28, normalMap: rip, normalScale: new THREE.Vector2(0.35, 0.35), envMapIntensity: 2.2 });
  const water = new THREE.Mesh(new THREE.PlaneGeometry(180, 180), waterMat);
  water.rotation.x = -Math.PI / 2; water.position.y = 0; water.receiveShadow = true;
  scene.add(water);

  // Colossal Barrage Piers + Roadway Deck + Steel Sluice Gates
  const stoneMat = std({ color: '#BFA888', roughness: 0.88 });
  const darkStone = std({ color: '#7D6A54', roughness: 0.92 });
  const gateMat = std({ color: '#2B3A48', roughness: 0.42, metalness: 0.65 });
  const deck = new THREE.Mesh(new THREE.BoxGeometry(74, 1.4, 6.2), stoneMat);
  deck.position.set(0, 8.2, -10); deck.castShadow = true; deck.receiveShadow = true;
  scene.add(deck);

  // Top hoist gantry bridge
  const gantry = new THREE.Mesh(new THREE.BoxGeometry(74, 0.9, 2.2), darkStone);
  gantry.position.set(0, 12.2, -10); gantry.castShadow = true;
  scene.add(gantry);

  const gates = [];
  const torrents = [];
  for (let i = -4; i <= 4; i++) {
    const px = i * 7.6;
    const pier = new THREE.Mesh(new THREE.BoxGeometry(1.75, 13.0, 8.2), stoneMat);
    pier.position.set(px, 6.0, -10); pier.castShadow = true; pier.receiveShadow = true;
    scene.add(pier);
    if (i < 4) {
      const gx = px + 3.8;
      // Rising steel sluice gate
      const gate = new THREE.Mesh(new THREE.BoxGeometry(5.85, 5.2, 0.55), gateMat);
      gate.position.set(gx, 2.8, -10); gate.castShadow = true;
      scene.add(gate);
      gates.push(gate);

      // Foaming roaring water sheet bursting underneath!
      const torMat = new THREE.MeshStandardMaterial({ color: '#8EE4F8', emissive: '#226680', emissiveIntensity: 0.28, roughness: 0.18, transparent: true, opacity: 0.92 });
      const tor = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 2.6, 8.5, 14, 1, false, 0, Math.PI), torMat);
      tor.rotation.x = Math.PI * 0.42;
      tor.position.set(gx, 1.2, -5.8);
      scene.add(tor);
      torrents.push(tor);
    }
  }

  // Volumetric spray mist particles
  const mN = 260, mP = new Float32Array(mN * 3), mGeo = new THREE.BufferGeometry();
  mGeo.setAttribute('position', new THREE.BufferAttribute(mP, 3));
  const mistMat = new THREE.PointsMaterial({ map: TEX.dot, color: '#E8F6FF', size: 2.8, transparent: true, opacity: 0.5, depthWrite: false });
  const mistPts = new THREE.Points(mGeo, mistMat);
  mistPts.frustumCulled = false;
  scene.add(mistPts);

  // Luminous Rainbow Arc in the golden mist!
  const rbTex = canvasTex(512, 64, (c, w, h) => {
    const gr = c.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0.0, 'rgba(255,60,60,0)');
    gr.addColorStop(0.18, 'rgba(255,90,60,0.55)');
    gr.addColorStop(0.36, 'rgba(255,210,60,0.55)');
    gr.addColorStop(0.54, 'rgba(70,220,120,0.52)');
    gr.addColorStop(0.72, 'rgba(70,180,255,0.52)');
    gr.addColorStop(0.88, 'rgba(150,110,255,0.45)');
    gr.addColorStop(1.0, 'rgba(150,110,255,0)');
    c.fillStyle = gr; c.fillRect(0, 0, w, h);
  });
  const rainbow = new THREE.Mesh(
    new THREE.TorusGeometry(9.5, 1.15, 8, 40, Math.PI),
    new THREE.MeshBasicMaterial({ map: rbTex, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })
  );
  rainbow.position.set(1.5, 0.2, -2.5);
  scene.add(rainbow);

  // Embankment with cheering 3D villagers!
  const bank = new THREE.Mesh(new THREE.BoxGeometry(24, 3.2, 16), std({ color: '#5E7C3A', roughness: 0.92 }));
  bank.position.set(14, 1.2, 6); bank.receiveShadow = true;
  scene.add(bank);

  const crowd = [
    new Person3D(CAST_LOOKS.farmer).at(8.2, 2.8, 3.6).rotY(-0.55),
    new Person3D(CAST_LOOKS.amma).at(9.3, 2.8, 4.0).rotY(-0.48),
    new Person3D(CAST_LOOKS.kid, { height: 1.18 }).at(7.4, 2.8, 4.3).rotY(-0.6),
    new Person3D(CAST_LOOKS.elder).at(10.1, 2.8, 3.3).rotY(-0.68),
    new Person3D(CAST_LOOKS.youth).at(8.8, 2.8, 4.7).rotY(-0.45),
  ];
  crowd.forEach((p) => scene.add(p.group));

  return {
    scene, crowd,
    update(t, { gateOpen = 0, spray = 0 } = {}) {
      const u = sky.material.uniforms;
      u.top.value.set('#1E4E8C'); u.hor.value.set('#F2C27E'); u.bot.value.set('#B48A5E');
      u.glow.value.set('#FFB654'); u.sunDir.value.set(-0.6, 0.35, -0.7);
      u.cloudAmt.value = 0.35; u.cloudDark.value = 0.08; u.uTime.value = t;
      rip.offset.set(0, -t * 0.45 * (0.2 + gateOpen));

      gates.forEach((g) => { g.position.y = lerp(2.6, 6.6, clamp(gateOpen)); });
      torrents.forEach((tr, idx) => {
        tr.visible = gateOpen > 0.05;
        const pulse = 1 + Math.sin(t * 14 + idx * 1.7) * 0.08;
        tr.scale.set(0.6 + 0.4 * gateOpen, gateOpen * pulse, 0.5 + 0.65 * gateOpen);
      });

      mistPts.visible = spray > 0.02;
      mistMat.opacity = clamp(spray) * 0.48;
      if (mistPts.visible) {
        for (let i = 0; i < mN; i++) {
          const ph = ((t * 0.8 + rnd(i * 3.1)) % 1 + 1) % 1;
          mP[i * 3] = (rnd(i * 1.9) - 0.5) * 32;
          mP[i * 3 + 1] = 0.4 + ph * 5.8 * spray;
          mP[i * 3 + 2] = -5.5 + ph * 9.0;
        }
        mGeo.attributes.position.needsUpdate = true;
      }
      rainbow.material.opacity = clamp(spray * 0.85) * 0.65;

      // Distinct cheering poses for each villager!
      crowd[0].set({ mood: 'laugh', armL: [148 + Math.sin(t * 9) * 14, 24, 15], armR: [152 - Math.sin(t * 9) * 14, 28, 12], headPitch: -10 });
      crowd[1].set({ mood: 'happy', armL: [120, 22, 35], armR: [135 + Math.sin(t * 8 + 1) * 12, 20, 20], headPitch: -6 });
      crowd[2].set({ mood: 'laugh', armL: [160, 32, 10], armR: [160, 32, 10], walk: t * 11 });
      crowd[3].set({ mood: 'proud', armL: [40, 12, 45], armR: [115, 18, 25], headPitch: -8 });
      crowd[4].set({ mood: 'laugh', armL: [138, 18, 25], armR: [145 + Math.cos(t * 10) * 15, 25, 10] });
    },
  };
}

// ═══════════════════════════════════════════════════════════════════════
// 4. KONASEEMA DELTA AERIAL SET (Water Spread, Dalwa Plot-by-Plot, Full-Circle Morph)
// ═══════════════════════════════════════════════════════════════════════
export function makeDeltaSet(E) {
  textures();
  const scene = new THREE.Scene();
  const sky = richSkyDome(550);
  scene.add(sky);
  scene.environment = E.envMap;
  scene.fog = new THREE.FogExp2('#C8AE86', 0.0022);

  const sun = new THREE.DirectionalLight('#FFD48E', 3.6);
  sun.position.set(-45, 36, -35); sun.castShadow = true;
  const hemi = new THREE.HemisphereLight('#C4E0FA', '#4E442C', 0.95);
  scene.add(sun, hemi);

  // Ground delta plain
  const base = new THREE.Mesh(new THREE.PlaneGeometry(360, 360), std({ color: '#3E5E28', roughness: 0.92 }));
  base.rotation.x = -Math.PI / 2; base.position.y = -0.2;
  scene.add(base);

  // Main winding Godavari canal + branching channels
  const rip = TEX.ripple.clone(); rip.needsUpdate = true; rip.wrapS = rip.wrapT = THREE.RepeatWrapping; rip.repeat.set(24, 24);
  const canalMat = new THREE.MeshStandardMaterial({ color: '#1A7694', roughness: 0.06, metalness: 0.3, normalMap: rip, normalScale: new THREE.Vector2(0.18, 0.18), envMapIntensity: 2.3 });
  const mainCanal = new THREE.Mesh(new THREE.PlaneGeometry(9.5, 220), canalMat);
  mainCanal.rotation.x = -Math.PI / 2; mainCanal.position.set(0, 0.08, -20);
  scene.add(mainCanal);

  // Branching geometric canals + 72 individually controllable paddy plots + small sluice gates!
  const plots = [];
  const sluices = [];
  const bundMat = std({ color: '#5A4A34', roughness: 0.92 });
  const gateWood = std({ color: '#8C5828', roughness: 0.85 });

  for (let row = 0; row < 12; row++) {
    const z = 44 - row * 11.5;
    // Distributary channel running left & right from main canal
    const ch = new THREE.Mesh(new THREE.PlaneGeometry(130, 1.4), canalMat);
    ch.rotation.x = -Math.PI / 2; ch.position.set(0, 0.07, z - 5.2);
    scene.add(ch);

    for (let col = -3; col <= 3; col++) {
      if (col === 0) continue;
      const x = col * 14.5;
      const pMat = std({ color: '#387C2A', roughness: 0.55 });
      const plot = new THREE.Mesh(new THREE.PlaneGeometry(12.6, 9.4), pMat);
      plot.rotation.x = -Math.PI / 2; plot.position.set(x, 0.02, z);
      scene.add(plot);

      // Glossy water sheen overlay per plot (appears when flooded!)
      const wMat = new THREE.MeshStandardMaterial({ color: '#247E96', roughness: 0.05, metalness: 0.35, transparent: true, opacity: 0.0, envMapIntensity: 2.2 });
      const wPlane = new THREE.Mesh(new THREE.PlaneGeometry(12.2, 9.0), wMat);
      wPlane.rotation.x = -Math.PI / 2; wPlane.position.set(x, 0.06, z);
      scene.add(wPlane);

      // Bund border
      const b1 = new THREE.Mesh(new THREE.BoxGeometry(13.2, 0.32, 0.55), bundMat);
      b1.position.set(x, 0.14, z + 4.8);
      scene.add(b1);

      plots.push({ row, col, dist: Math.abs(col) + row * 0.65, pMat, wMat });

      // Small rhythmic sluice gate at the canal junction
      if (Math.abs(col) === 1) {
        const sg = new THREE.Group();
        sg.position.set(col * 5.2, 0.4, z - 5.2);
        const frame = new THREE.Mesh(new THREE.BoxGeometry(0.4, 1.3, 1.9), std({ color: '#8A8478' }));
        const shutter = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.9, 1.3), gateWood);
        sg.add(frame, shutter);
        scene.add(sg);
        sluices.push({ row, shutter });
      }
    }
  }

  // Instanced lush coconut palm tufts along the canal banks
  const pCount = 140;
  const trunkInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.14, 0.24, 5.2, 6), std({ color: '#6E563E' }), pCount);
  const crownInst = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1.85, 0), std({ color: '#2E6E24', roughness: 0.8 }), pCount);
  const dm = new THREE.Object3D();
  for (let i = 0; i < pCount; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const x = side * (6.2 + rnd(i * 3.1) * 42);
    const z = 48 - rnd(i * 5.7) * 138;
    const h = 0.8 + rnd(i * 2.3) * 0.5;
    dm.position.set(x, 2.5 * h, z); dm.scale.set(1, h, 1); dm.rotation.set(0, rnd(i) * TAU, 0); dm.updateMatrix();
    trunkInst.setMatrixAt(i, dm.matrix);
    dm.position.set(x, 5.2 * h, z); dm.scale.set(1.1, 0.62, 1.1); dm.updateMatrix();
    crownInst.setMatrixAt(i, dm.matrix);
  }
  scene.add(trunkInst, crownInst);

  // Rain streaks for the seasonal morph
  const rN = 520, rP = new Float32Array(rN * 6), rGeo = new THREE.BufferGeometry();
  rGeo.setAttribute('position', new THREE.BufferAttribute(rP, 3));
  const rLines = new THREE.LineSegments(rGeo, new THREE.LineBasicMaterial({ color: '#CBE4F8', transparent: true, opacity: 0.42 }));
  rLines.frustumCulled = false; rLines.visible = false;
  scene.add(rLines);

  const cDry = new THREE.Color('#9E8258');
  const cGreen = new THREE.Color('#2E8E2C');
  const cGold = new THREE.Color('#F0B828');
  const cLush = new THREE.Color('#3AA832');
  const tmpC = new THREE.Color();

  return {
    scene,
    update(t, { floodWave = 1.0, ripen = 0.0, skyMode = 'golden', rain = 0.0, dalwaSeq = -1 } = {}) {
      rip.offset.set(0, -t * 0.35);
      const u = sky.material.uniforms;
      u.uTime.value = t;
      if (skyMode === 'monsoon') {
        u.top.value.set('#182A3C'); u.hor.value.set('#4D667A'); u.bot.value.set('#304250');
        u.cloudAmt.value = 0.88; u.cloudDark.value = 0.55;
        sun.color.set('#B4CEE4'); sun.intensity = 1.8; scene.fog.color.set('#4D667A');
      } else if (skyMode === 'dalwa') {
        u.top.value.set('#1452AA'); u.hor.value.set('#8EC8F6'); u.bot.value.set('#C6E6FC');
        u.cloudAmt.value = 0.02; u.cloudDark.value = 0.0;
        sun.color.set('#FFF6D8'); sun.intensity = 3.9; scene.fog.color.set('#8EC8F6');
      } else {
        u.top.value.set('#1E467A'); u.hor.value.set('#F4BA68'); u.bot.value.set('#C28446');
        u.cloudAmt.value = 0.32; u.cloudDark.value = 0.08;
        sun.color.set('#FFCA74'); sun.intensity = 3.7; scene.fog.color.set('#DFB47C');
      }

      plots.forEach((pl) => {
        const filled = dalwaSeq >= 0
          ? clamp((dalwaSeq - pl.row * 0.08) * 3.5)
          : clamp((floodWave * 11 - pl.dist) * 0.55);
        pl.wMat.opacity = filled * (1 - ripen * 0.72) * 0.72;
        if (ripen > 0.01) {
          tmpC.copy(cGreen).lerp(cGold, clamp(ripen));
        } else {
          tmpC.copy(cDry).lerp(skyMode === 'dalwa' ? cLush : cGreen, filled);
        }
        pl.pMat.color.copy(tmpC);
      });

      sluices.forEach((s) => {
        const op = dalwaSeq >= 0 ? clamp((dalwaSeq - s.row * 0.08) * 4.0) : clamp(floodWave);
        s.shutter.position.y = lerp(0.0, 0.75, op);
      });

      rLines.visible = rain > 0.05;
      if (rLines.visible) {
        for (let i = 0; i < rN; i++) {
          const ph = ((t * 1.4 + rnd(i * 3.1)) % 1 + 1) % 1;
          const x = (rnd(i * 1.7) - 0.5) * 90, z = (rnd(i * 2.9) - 0.5) * 90;
          const y = 36 * (1 - ph);
          rP[i * 6] = x; rP[i * 6 + 1] = y; rP[i * 6 + 2] = z;
          rP[i * 6 + 3] = x + 0.6; rP[i * 6 + 4] = y + 1.8; rP[i * 6 + 5] = z;
        }
        rGeo.attributes.position.needsUpdate = true;
      }
    },
  };
}

// ═══════════════════════════════════════════════════════════════════════
// 5. STEAMING RICE ON BANANA LEAF + OPEN BOKEH PADDY + SMILING FAMILY (Scene 12)
// ═══════════════════════════════════════════════════════════════════════
export function makePlateSet(E) {
  textures();
  const scene = new THREE.Scene();
  const sky = richSkyDome(420);
  scene.add(sky);
  scene.environment = E.envMap;
  scene.fog = new THREE.FogExp2('#DFB880', 0.0085);

  const u = sky.material.uniforms;
  u.top.value.set('#224B82'); u.hor.value.set('#F8C276'); u.bot.value.set('#C88C4C');
  u.glow.value.set('#FFB44E'); u.sunDir.value.set(-0.65, 0.25, -0.7);
  u.cloudAmt.value = 0.25; u.cloudDark.value = 0.06;

  const sun = new THREE.DirectionalLight('#FFD28E', 2.2);
  sun.position.set(-10, 12, -10); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const fill = new THREE.DirectionalLight('#FFEED4', 0.65);
  fill.position.set(5, 6, 8);
  const hemi = new THREE.HemisphereLight('#FFE4BC', '#4E5C2E', 0.72);
  scene.add(sun, fill, hemi);

  // Open-air sunlit golden-green paddy field behind (NO walls or poles!)
  const bgField = new THREE.Mesh(new THREE.PlaneGeometry(180, 180), std({ color: '#6E9A32', roughness: 0.9 }));
  bgField.rotation.x = -Math.PI / 2; bgField.position.y = -0.92;
  scene.add(bgField);

  // Instanced golden-green paddy stalks in background bokeh
  const bN = 650;
  const stalkInst = new THREE.InstancedMesh(new THREE.ConeGeometry(0.08, 1.15, 5), std({ color: '#9CB836', roughness: 0.75 }), bN);
  const dm = new THREE.Object3D();
  for (let i = 0; i < bN; i++) {
    const x = (rnd(i * 1.9) - 0.5) * 26, z = -2.2 - rnd(i * 3.7) * 18;
    dm.position.set(x, -0.38, z); dm.scale.set(1, 0.7 + rnd(i * 5.1) * 0.6, 1); dm.rotation.set(0, rnd(i) * TAU, (rnd(i * 2) - 0.5) * 0.2);
    dm.updateMatrix(); stalkInst.setMatrixAt(i, dm.matrix);
  }
  scene.add(stalkInst);

  // Low rustic teak outdoor table right at origin
  const tableTop = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.65, 0.08, 28), std({ color: '#5A381E', roughness: 0.75 }));
  tableTop.position.set(0, -0.04, 0); tableTop.receiveShadow = true;
  scene.add(tableTop);

  // Vibrant sculpted fresh green banana leaf!
  const leafTex = canvasTex(512, 512, (c, w, h) => {
    c.fillStyle = '#2B7A2C'; c.fillRect(0, 0, w, h);
    c.strokeStyle = '#3E9A3C'; c.lineWidth = 4;
    for (let y = 0; y < h; y += 16) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y + 6); c.stroke(); }
    c.fillStyle = '#52B448'; c.fillRect(0, h / 2 - 5, w, 10);
  });
  const leaf = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.40, 0.015, 32), std({ map: leafTex, roughness: 0.28, metalness: 0.04 }));
  leaf.scale.set(1.18, 1, 0.92); leaf.position.set(0, 0.012, 0); leaf.receiveShadow = true;
  scene.add(leaf);

  // Steaming glistening mound of white cooked rice (3,600 instanced grains — natural ivory albedo so zero bloom blowout!)
  const coreMound = new THREE.Mesh(new THREE.SphereGeometry(0.24, 24, 16, 0, TAU, 0, Math.PI * 0.52), std({ color: '#DCD4C4', roughness: 0.62 }));
  coreMound.scale.set(1.05, 0.68, 1.05); coreMound.position.set(0, 0.015, 0); coreMound.castShadow = true;
  scene.add(coreMound);

  const gCount = 3600;
  const grainInst = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.0055, 0.016, 4, 6), std({ color: '#EAE4D6', roughness: 0.42, metalness: 0.02 }), gCount);
  for (let i = 0; i < gCount; i++) {
    const r = Math.sqrt(rnd(i * 1.7)) * 0.255;
    const th = rnd(i * 3.1) * TAU;
    const h = Math.max(0, 0.165 * (1 - (r / 0.265) ** 2)) + 0.02 + (rnd(i * 5.3) - 0.5) * 0.012;
    dm.position.set(Math.cos(th) * r, h, Math.sin(th) * r);
    dm.rotation.set(rnd(i * 7.1) * Math.PI, rnd(i * 9.3) * TAU, rnd(i * 11.7) * Math.PI);
    dm.scale.setScalar(0.85 + rnd(i * 4.3) * 0.35);
    dm.updateMatrix();
    grainInst.setMatrixAt(i, dm.matrix);
  }
  grainInst.castShadow = true;
  scene.add(grainInst);

  // Golden ghee drizzle / small brass katori on the banana leaf edge for richness
  const dalKatori = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.055, 0.048, 18), std({ color: '#D4A036', roughness: 0.25, metalness: 0.8 }));
  dalKatori.position.set(0.26, 0.044, -0.15); dalKatori.castShadow = true;
  const dalFill = new THREE.Mesh(new THREE.CircleGeometry(0.068, 18), std({ color: '#E89A20', roughness: 0.22 }));
  dalFill.rotation.x = -Math.PI / 2; dalFill.position.set(0.26, 0.066, -0.15);
  scene.add(dalKatori, dalFill);

  // Rising warm golden steam wisps
  const sN = 110, sP = new Float32Array(sN * 3), sGeo = new THREE.BufferGeometry();
  sGeo.setAttribute('position', new THREE.BufferAttribute(sP, 3));
  const steamMat = new THREE.PointsMaterial({ map: TEX.dot, color: '#FFF6E4', size: 0.19, transparent: true, opacity: 0.36, depthWrite: false });
  const steamPts = new THREE.Points(sGeo, steamMat);
  steamPts.frustumCulled = false;
  scene.add(steamPts);

  // Smiling 3D farmer family standing warmly in the soft-bokeh background!
  const fam = [
    new Person3D(CAST_LOOKS.farmer).at(-0.65, -0.92, -3.2).rotY(0.18),
    new Person3D(CAST_LOOKS.amma).at(0.15, -0.92, -3.35).rotY(-0.05),
    new Person3D(CAST_LOOKS.kid, { height: 1.18 }).at(-0.22, -0.92, -2.75).rotY(0.08),
    new Person3D(CAST_LOOKS.elder).at(0.88, -0.92, -3.15).rotY(-0.22),
  ];
  fam.forEach((p) => scene.add(p.group));

  return {
    scene, fam,
    update(t) {
      u.uTime.value = t;
      for (let i = 0; i < sN; i++) {
        const ph = ((t * 0.38 + rnd(i * 2.7)) % 1 + 1) % 1;
        const a = rnd(i * 4.3) * TAU + t * 0.6;
        const r = 0.04 + ph * 0.14;
        sP[i * 3] = Math.cos(a) * r;
        sP[i * 3 + 1] = 0.16 + ph * 0.58;
        sP[i * 3 + 2] = Math.sin(a) * r;
      }
      sGeo.attributes.position.needsUpdate = true;

      fam[0].set({ mood: 'proud', armL: [18, 12, 24], armR: [22, 14, 30], headYaw: 6, blink: ((t % 3.4) < 0.12 ? 1 : 0) });
      fam[1].set({ mood: 'happy', armL: [24, 14, 42], armR: [20, 12, 36], headYaw: -4, blink: (((t + 1.1) % 3.6) < 0.12 ? 1 : 0) });
      fam[2].set({ mood: 'laugh', armL: [115 + Math.sin(t * 6) * 14, 24, 16], armR: [32, 16, 22] });
      fam[3].set({ mood: 'proud', armL: [16, 10, 20], armR: [55, 16, 45], headYaw: -8 });
    },
  };
}
