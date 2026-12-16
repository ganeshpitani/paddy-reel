import * as THREE from 'three';

// ============================================================================
// ARTICULATED 3D KONASEEMA HUMAN CHARACTER SYSTEM
// Stylized 3D characters with painted expressive faces, woven cloth textures,
// true hierarchical limb joints, and natural human kinematic gestures.
// ============================================================================

function createFaceTexture(opts = {}) {
  const { skin = '#c88450', skinDark = '#94562c', female = false, mustache = false, elder = false, worry = false, child = false } = opts;
  const c = document.createElement('canvas'); c.width = 512; c.height = 512;
  const g = c.getContext('2d');

  // Base skin fill across full UV sphere (front of face sits at u = 0.5, v = 0.5)
  g.fillStyle = skin; g.fillRect(0, 0, 512, 512);
  // Subtle warm shading on sides/chin
  const rg = g.createRadialGradient(256, 240, 30, 256, 256, 210);
  rg.addColorStop(0, 'rgba(255,230,200,0.18)');
  rg.addColorStop(0.7, 'rgba(0,0,0,0)');
  rg.addColorStop(1, 'rgba(80,35,12,0.22)');
  g.fillStyle = rg; g.fillRect(0, 0, 512, 512);

  // Warm cheek blush
  g.fillStyle = 'rgba(205, 82, 58, 0.22)';
  g.beginPath(); g.ellipse(205, 280, 22, 13, 0, 0, Math.PI * 2); g.ellipse(307, 280, 22, 13, 0, 0, Math.PI * 2); g.fill();

  // Eyebrows
  const browCol = elder ? '#c8c4bc' : '#1e1612';
  g.strokeStyle = browCol; g.lineWidth = female ? 6.5 : 8.5; g.lineCap = 'round';
  const tilt = worry ? 10 : -4;
  g.beginPath(); g.moveTo(188, 218 - tilt * 0.4); g.quadraticCurveTo(212, 204 + tilt * 0.5, 236, 216 + tilt); g.stroke();
  g.beginPath(); g.moveTo(276, 216 + tilt); g.quadraticCurveTo(300, 204 + tilt * 0.5, 324, 218 - tilt * 0.4); g.stroke();

  // Traditional red bindi for female characters or white tilak for elder
  if (female) {
    g.fillStyle = '#cc2020'; g.beginPath(); g.arc(256, 214, child ? 6.5 : 8.5, 0, Math.PI * 2); g.fill();
  } else if (elder) {
    g.strokeStyle = '#faf6ea'; g.lineWidth = 5;
    g.beginPath(); g.moveTo(232, 196); g.lineTo(280, 196); g.moveTo(236, 206); g.lineTo(276, 206); g.stroke();
  }

  // Expressive eyes with white sclera, rich dark iris, crisp catchlights & upper lash line
  for (const ex of [214, 298]) {
    g.fillStyle = '#fcf8f0'; g.beginPath(); g.ellipse(ex, 244, 17, child ? 15 : 13, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#20130c'; g.beginPath(); g.arc(ex, 244, 9.5, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#ffffff'; g.beginPath(); g.arc(ex - 3.5, 240, 3.6, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#1a100a'; g.lineWidth = female ? 5.5 : 4.8;
    g.beginPath(); g.arc(ex, 246, 17.5, Math.PI * 1.10, Math.PI * 1.90); g.stroke();
  }

  // Soft nose contour
  g.strokeStyle = skinDark; g.lineWidth = 4.5;
  g.beginPath(); g.moveTo(256, 244); g.quadraticCurveTo(262, 268, 256, 278); g.quadraticCurveTo(250, 282, 244, 277); g.stroke();

  // Classic curved Telugu mustache for adult males
  if (mustache) {
    g.fillStyle = browCol;
    g.beginPath();
    g.moveTo(256, 288); g.bezierCurveTo(238, 282, 214, 288, 204, 304); g.quadraticCurveTo(224, 310, 240, 301);
    g.quadraticCurveTo(256, 298, 272, 301); g.quadraticCurveTo(288, 310, 308, 304); g.bezierCurveTo(298, 288, 274, 282, 256, 288);
    g.closePath(); g.fill();
  }

  // Warm smile or worried mouth
  g.strokeStyle = female ? '#8c2828' : '#3a1f14'; g.lineWidth = 5;
  if (worry) {
    g.beginPath(); g.moveTo(234, 318); g.quadraticCurveTo(256, 305, 278, 318); g.stroke();
  } else {
    g.fillStyle = '#faf5e8';
    g.beginPath(); g.moveTo(230, 308); g.quadraticCurveTo(256, 334, 282, 308); g.quadraticCurveTo(256, 313, 230, 308); g.fill(); g.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createPlaidTexture(baseHex, darkHex, stripeHex) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d');
  g.fillStyle = baseHex; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 256; i += 32) {
    g.fillStyle = darkHex; g.globalAlpha = 0.42; g.fillRect(i, 0, 12, 256); g.fillRect(0, i, 256, 12);
    g.fillStyle = stripeHex; g.globalAlpha = 0.65; g.fillRect(i + 18, 0, 3, 256); g.fillRect(0, i + 18, 256, 3);
  }
  const tex = new THREE.CanvasTexture(c); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(2, 1.5); tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSareeTexture(mainHex, borderHex) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d');
  g.fillStyle = mainHex; g.fillRect(0, 0, 256, 256);
  // Subtle vertical saree pleats
  for (let x = 0; x < 256; x += 22) { g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(x, 0, 5, 256); }
  // Rich woven gold zari border near bottom hem
  g.fillStyle = borderHex; g.fillRect(0, 206, 256, 28);
  g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(0, 214, 256, 5);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// ============================================================================
// 3D PROPS (Golden Paddy Sheaf, Green Naatlu Bundle, Sickle, Basket, Wrench, Stick)
// ============================================================================
function createGoldenSheaf3D() {
  const g = new THREE.Group();
  const stemMat = new THREE.MeshStandardMaterial({ color: 0xb88424, roughness: 0.78 });
  const grainMat = new THREE.MeshStandardMaterial({ color: 0xf4c848, roughness: 0.62 });
  for (let i = 0; i < 9; i++) {
    const a = ((i / 8) - 0.5) * 0.65;
    const stalk = new THREE.Group(); stalk.rotation.z = a; stalk.rotation.x = ((i % 3) - 1) * 0.14;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.018, 0.62, 5), stemMat);
    stem.position.y = 0.22; stalk.add(stem);
    const head = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.16, 4, 6), grainMat);
    head.position.set(0.02, 0.54, 0); head.rotation.z = -0.35; stalk.add(head);
    g.add(stalk);
  }
  const tie = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.07, 8), new THREE.MeshStandardMaterial({ color: 0x8a5814, roughness: 0.9 }));
  tie.position.y = 0.06; g.add(tie);
  return g;
}

function createNaatluBundle3D() {
  const g = new THREE.Group();
  const mudMat = new THREE.MeshStandardMaterial({ color: 0x5c422c, roughness: 0.92 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x58a832, roughness: 0.65 });
  const root = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), mudMat); root.position.y = -0.04; g.add(root);
  for (let i = 0; i < 10; i++) {
    const a = ((i / 9) - 0.5) * 0.85;
    const blade = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.48, 4), leafMat);
    blade.position.set(Math.sin(a) * 0.12, 0.22, ((i % 3) - 1) * 0.04); blade.rotation.z = -a; g.add(blade);
  }
  return g;
}

function createSickle3D() {
  const g = new THREE.Group();
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.028, 0.22, 7), new THREE.MeshStandardMaterial({ color: 0x7c4a24, roughness: 0.85 }));
  g.add(handle);
  const blade = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.018, 6, 14, Math.PI * 1.15), new THREE.MeshStandardMaterial({ color: 0xd2dce4, roughness: 0.3, metalness: 0.8 }));
  blade.position.set(0.11, 0.22, 0); blade.rotation.z = 0.65; g.add(blade);
  return g;
}

function createBasket3D() {
  const g = new THREE.Group();
  const bMat = new THREE.MeshStandardMaterial({ color: 0xb6823c, roughness: 0.85 });
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.20, 0.18, 14), bMat); bowl.castShadow = true; g.add(bowl);
  const sheaf1 = createGoldenSheaf3D(); sheaf1.scale.setScalar(0.8); sheaf1.position.set(-0.08, 0.06, 0); sheaf1.rotation.z = 0.55; g.add(sheaf1);
  const sheaf2 = createGoldenSheaf3D(); sheaf2.scale.setScalar(0.8); sheaf2.position.set(0.08, 0.06, 0); sheaf2.rotation.z = -0.55; g.add(sheaf2);
  return g;
}

function createWrench3D() {
  const g = new THREE.Group();
  const m = new THREE.MeshStandardMaterial({ color: 0xb8c4ce, roughness: 0.35, metalness: 0.8 });
  g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.42, 7), m).translateY(0.14));
  g.add(new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.02, 6, 12, Math.PI * 1.45), m).translateY(0.38));
  return g;
}

// ============================================================================
// BUILD ARTICULATED 3D HUMAN CHARACTER
// ============================================================================
export function createHuman3D(spec = {}) {
  const {
    scale = 1.0,
    skin = '#c88450', skinDark = '#94562c',
    female = false, mustache = false, elder = false, child = false, worry = false,
    hairColor = '#1e1612',
    topColor = '#f4ebd4',
    bottomType = 'lungi', // 'lungi' | 'saree' | 'dhoti' | 'trousers' | 'skirt'
    bottomColor = '#4e7692', bottomDark = '#2d4c62', bottomStripe = '#e8eff2',
    borderColor = '#f2c84b',
    kanduvaColor = null,
    talapaagaColor = null,
    capColor = null,
    hasJasmine = false,
  } = spec;

  const root = new THREE.Group();
  const skinMat = new THREE.MeshStandardMaterial({ color: skin, roughness: 0.72 });
  const topMat = new THREE.MeshStandardMaterial({ color: topColor, roughness: 0.82 });
  const hairMat = new THREE.MeshStandardMaterial({ color: hairColor, roughness: 0.85 });

  let bottomMat;
  if (bottomType === 'lungi') bottomMat = new THREE.MeshStandardMaterial({ map: createPlaidTexture(bottomColor, bottomDark, bottomStripe), roughness: 0.86 });
  else if (bottomType === 'saree' || bottomType === 'skirt' || bottomType === 'dhoti') bottomMat = new THREE.MeshStandardMaterial({ map: createSareeTexture(bottomColor, borderColor), roughness: 0.82 });
  else bottomMat = new THREE.MeshStandardMaterial({ color: bottomColor, roughness: 0.86 });

  // HIPS (pelvis anchor at y = 0.88m)
  const hips = new THREE.Group();
  hips.position.y = 0.88;
  root.add(hips);

  // SPINE & CHEST
  const spine = new THREE.Group();
  hips.add(spine);

  const torsoW = female ? 0.21 : 0.25;
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(torsoW, torsoW * 0.86, 0.50, 14), topMat);
  torso.position.y = 0.26; torso.scale.set(1.0, 1.0, 0.68); torso.castShadow = true; torso.receiveShadow = true;
  spine.add(torso);

  // Rounded shoulders
  const shoulderCap = new THREE.Mesh(new THREE.CapsuleGeometry(torsoW * 0.42, torsoW * 1.15, 6, 10).rotateZ(Math.PI / 2), topMat);
  shoulderCap.position.y = 0.47; shoulderCap.scale.set(1, 0.72, 0.72); shoulderCap.castShadow = true;
  spine.add(shoulderCap);

  // Traditional Terracotta Kanduva draped over left shoulder OR Diagonal Saree Pallu!
  let kanduvaMesh = null;
  if (kanduvaColor) {
    const kMat = new THREE.MeshStandardMaterial({ color: kanduvaColor, roughness: 0.82 });
    kanduvaMesh = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.56, 0.28), kMat);
    kanduvaMesh.position.set(0.15, 0.26, 0.02); kanduvaMesh.castShadow = true;
    spine.add(kanduvaMesh);
  }
  if (bottomType === 'saree') {
    const pallu = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.56, 0.24), bottomMat);
    pallu.position.set(0.02, 0.26, 0.02); pallu.rotation.z = -0.45; pallu.castShadow = true;
    spine.add(pallu);
  }

  // NECK & EXPRESSIVE 3D HEAD
  const neck = new THREE.Group(); neck.position.y = 0.53; spine.add(neck);
  neck.add(new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.078, 0.12, 10), skinMat).translateY(0.04));

  const head = new THREE.Group(); head.position.y = 0.20; neck.add(head);
  const faceTex = createFaceTexture({ skin, skinDark, female, mustache, elder, worry, child });
  const faceMat = new THREE.MeshStandardMaterial({
    map: faceTex,
    emissive: new THREE.Color(skin),
    emissiveMap: faceTex,
    emissiveIntensity: 0.22,
    roughness: 0.62,
  });
  const headSphere = new THREE.Mesh(new THREE.SphereGeometry(0.165, 22, 18), faceMat);
  headSphere.scale.set(0.95, 1.08, 0.96);
  headSphere.rotation.y = -Math.PI / 2; // Align UV u=0.5 front face toward +Z!
  headSphere.castShadow = true; headSphere.receiveShadow = true;
  head.add(headSphere);

  // Subtle 3D nose & ears for crisp 3D silhouette from side/orbit views
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 8), skinMat); nose.position.set(0, -0.01, 0.155); nose.scale.set(0.8, 1.2, 1.1); head.add(nose);
  for (const s of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), skinMat); ear.position.set(s * 0.152, -0.01, 0.0); ear.scale.set(0.55, 1.25, 0.8); head.add(ear);
  }

  // Hair cap / bun / braid / jasmine / cap / talapaaga
  const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.172, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.58), hairMat);
  hairCap.position.y = 0.02; hairCap.rotation.x = -0.25; hairCap.castShadow = true;
  head.add(hairCap);

  if (female) {
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.095, 12, 10), hairMat); bun.position.set(0, 0.01, -0.15); head.add(bun);
    const braid = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, 0.24, 5, 8), hairMat); braid.position.set(0.06, -0.16, -0.13); braid.rotation.z = 0.15; head.add(braid);
    if (hasJasmine) {
      const jasMat = new THREE.MeshStandardMaterial({ color: 0xfbf8ee, roughness: 0.5 });
      const jas = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.022, 6, 14, Math.PI * 1.1), jasMat);
      jas.position.set(0, 0.04, -0.13); jas.rotation.x = 0.3; head.add(jas);
    }
  }
  let talapaagaMesh = null;
  if (talapaagaColor) {
    const tMat = new THREE.MeshStandardMaterial({ color: talapaagaColor, roughness: 0.82 });
    talapaagaMesh = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.045, 8, 18), tMat);
    talapaagaMesh.position.set(0, 0.08, -0.01); talapaagaMesh.rotation.x = Math.PI * 0.45; talapaagaMesh.castShadow = true;
    talapaagaMesh.visible = false; // Toggled on dynamically in monsoon/cyclone shots!
    head.add(talapaagaMesh);
  }
  if (capColor) {
    const cMat = new THREE.MeshStandardMaterial({ color: capColor, roughness: 0.8 });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.176, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), cMat); dome.position.y = 0.04; head.add(dome);
    const visor = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.022, 16, 1, false, -0.9, 1.8), cMat); visor.position.set(0, 0.05, 0.08); head.add(visor);
  }

  // ARTICULATED ARMS (Shoulder -> Upper Arm -> Elbow -> Forearm -> Hand + Prop Anchor!)
  function buildArm(side) {
    const sh = new THREE.Group();
    sh.position.set(side * (torsoW + 0.05), 0.46, 0);
    spine.add(sh);

    // Half-sleeve + upper arm
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.062, 0.19, 10), topMat);
    sleeve.position.y = -0.09; sleeve.castShadow = true; sh.add(sleeve);
    const uArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.046, 0.18, 6, 10), skinMat);
    uArm.position.y = -0.18; uArm.castShadow = true; sh.add(uArm);

    const elbow = new THREE.Group(); elbow.position.y = -0.29; sh.add(elbow);
    const fArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.039, 0.21, 6, 10), skinMat);
    fArm.position.y = -0.12; fArm.castShadow = true; elbow.add(fArm);

    const hand = new THREE.Group(); hand.position.y = -0.26; elbow.add(hand);
    const palm = new THREE.Mesh(new THREE.SphereGeometry(0.046, 10, 8), skinMat); palm.scale.set(0.85, 1.15, 0.65); palm.castShadow = true; hand.add(palm);
    return { sh, elbow, hand };
  }
  const armL = buildArm(1);  // Character's Left (+X)
  const armR = buildArm(-1); // Character's Right (-X)

  // LOWER GARMENT (Lungi / Saree / Dhoti / Skirt) + ARTICULATED LEGS (Thigh -> Knee -> Shin -> Foot)
  let skirtMesh = null;
  if (bottomType === 'lungi' || bottomType === 'saree' || bottomType === 'dhoti' || bottomType === 'skirt') {
    const len = bottomType === 'lungi' ? 0.44 : (bottomType === 'skirt' ? 0.48 : 0.72);
    const rTop = torsoW * 0.90, rBot = bottomType === 'skirt' ? torsoW * 1.45 : torsoW * 1.05;
    skirtMesh = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, len, 16), bottomMat);
    skirtMesh.position.y = -len * 0.5 + 0.05; skirtMesh.scale.set(1.0, 1.0, 0.76);
    skirtMesh.castShadow = true; skirtMesh.receiveShadow = true;
    hips.add(skirtMesh);
  }

  function buildLeg(side) {
    const hip = new THREE.Group(); hip.position.set(side * 0.105, -0.02, 0); hips.add(hip);
    const legMat = bottomType === 'trousers' ? bottomMat : skinMat;
    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.064, 0.30, 6, 10), legMat);
    thigh.position.y = -0.18; thigh.castShadow = true; hip.add(thigh);

    const knee = new THREE.Group(); knee.position.y = -0.39; hip.add(knee);
    const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.050, 0.32, 6, 10), legMat);
    shin.position.y = -0.19; shin.castShadow = true; knee.add(shin);

    const footMat = bottomType === 'trousers' ? new THREE.MeshStandardMaterial({ color: 0x3d2818, roughness: 0.85 }) : skinMat;
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.065, 0.21), footMat);
    foot.position.set(0, -0.41, 0.05); foot.castShadow = true; knee.add(foot);
    return { hip, knee, foot };
  }
  const legL = buildLeg(1);
  const legR = buildLeg(-1);

  // Attach toggleable 3D props cleanly into hands/head!
  const props = {
    sheafL: createGoldenSheaf3D(),
    sheafR: createGoldenSheaf3D(),
    naatluL: createNaatluBundle3D(),
    naatluR: createNaatluBundle3D(),
    sickleR: createSickle3D(),
    basketHead: createBasket3D(),
    wrenchR: createWrench3D(),
    stickR: new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.024, 1.08, 7), new THREE.MeshStandardMaterial({ color: 0x6b3e1c, roughness: 0.88 })).translateY(-0.38),
  };
  props.sheafL.position.set(0, -0.04, 0.06); props.sheafL.rotation.z = -0.35; armL.hand.add(props.sheafL);
  props.sheafR.position.set(0, -0.04, 0.06); props.sheafR.rotation.z = 0.35; armR.hand.add(props.sheafR);
  props.naatluL.position.set(0, -0.04, 0.06); armL.hand.add(props.naatluL);
  props.naatluR.position.set(0, -0.04, 0.05); props.naatluR.scale.setScalar(0.62); armR.hand.add(props.naatluR);
  props.sickleR.position.set(0, -0.02, 0.06); props.sickleR.rotation.x = 0.4; armR.hand.add(props.sickleR);
  props.basketHead.position.set(0, 0.24, 0); head.add(props.basketHead);
  props.wrenchR.position.set(0, 0.0, 0.05); props.wrenchR.rotation.x = 0.3; armR.hand.add(props.wrenchR);
  armR.hand.add(props.stickR);

  for (const k of Object.keys(props)) props[k].visible = false;

  root.scale.setScalar(scale * 1.18);
  root.userData = {
    hips, spine, neck, head, armL, armR, legL, legR, props, kanduvaMesh, talapaagaMesh,
    setProps(list = []) {
      for (const k of Object.keys(props)) props[k].visible = list.includes(k);
    },
    setTalapaaga(on) {
      if (talapaagaMesh) talapaagaMesh.visible = on;
      if (kanduvaMesh) kanduvaMesh.visible = !on;
    },
  };
  return root;
}

// ============================================================================
// NATURAL HUMAN SKELETAL ANIMATION CONTROLLER
// Real joint kinematics: walking, planting, greeting, shielding, storm, harvest, jump!
// ============================================================================
export function animateHuman3D(rig, t, anim = 'idle', phase = 0) {
  if (!rig || !rig.visible) return;
  const { hips, spine, head, armL, armR, legL, legR } = rig.userData;

  // Reset neutral pose (arms hang naturally down at sides, NEVER T-posed!)
  hips.position.y = 0.88; hips.rotation.set(0, 0, 0);
  spine.rotation.set(0, 0, 0);
  head.rotation.set(0, 0, 0);
  armL.sh.rotation.set(0, 0, 0.08); armL.elbow.rotation.set(-0.22, 0, 0);
  armR.sh.rotation.set(0, 0, -0.08); armR.elbow.rotation.set(-0.22, 0, 0);
  legL.hip.rotation.set(0, 0, 0); legL.knee.rotation.set(0, 0, 0);
  legR.hip.rotation.set(0, 0, 0); legR.knee.rotation.set(0, 0, 0);

  const ph = t + phase;

  if (anim === 'walk') {
    const w = ph * 5.2, s = Math.sin(w), c = Math.cos(w);
    hips.position.y = 0.88 + Math.abs(c) * 0.036;
    hips.rotation.y = s * 0.08; spine.rotation.y = -s * 0.10; spine.rotation.x = 0.06;
    legL.hip.rotation.x = s * 0.44; legL.knee.rotation.x = Math.max(0, -c) * 0.58;
    legR.hip.rotation.x = -s * 0.44; legR.knee.rotation.x = Math.max(0, c) * 0.58;
    armL.sh.rotation.set(-s * 0.36, 0, 0.08); armL.elbow.rotation.set(-0.35 - Math.max(0, s) * 0.25, 0, 0);
    armR.sh.rotation.set(s * 0.36, 0, -0.08); armR.elbow.rotation.set(-0.35 - Math.max(0, -s) * 0.25, 0, 0);
    head.rotation.y = Math.sin(ph * 1.4) * 0.10;
  } else if (anim === 'walk_basket') {
    const w = ph * 4.6, s = Math.sin(w), c = Math.cos(w);
    hips.position.y = 0.88 + Math.abs(c) * 0.024;
    legL.hip.rotation.x = s * 0.36; legL.knee.rotation.x = Math.max(0, -c) * 0.48;
    legR.hip.rotation.x = -s * 0.36; legR.knee.rotation.x = Math.max(0, c) * 0.48;
    // Arms gracefully raised overhead holding basket rims!
    armL.sh.rotation.set(-2.55, 0, 0.28); armL.elbow.rotation.set(-0.55, 0, -0.35);
    armR.sh.rotation.set(-2.55, 0, -0.28); armR.elbow.rotation.set(-0.55, 0, 0.35);
  } else if (anim === 'greet') {
    const wave = Math.sin(ph * 5.2);
    hips.position.y = 0.88 + Math.sin(ph * 2.2) * 0.012;
    spine.rotation.z = Math.sin(ph * 1.6) * 0.03;
    head.rotation.y = Math.sin(ph * 1.5) * 0.14;
    // Natural warm right-hand wave raised in front & up!
    armR.sh.rotation.set(-2.05, 0, -0.35 + wave * 0.14);
    armR.elbow.rotation.set(-0.75, 0, wave * 0.22);
    // Left arm naturally cradling golden sheaf
    armL.sh.rotation.set(-0.55, 0, 0.12); armL.elbow.rotation.set(-0.95, 0, 0);
  } else if (anim === 'plant') {
    const dip = Math.sin(ph * 2.8) * 0.5 + 0.5;
    hips.position.y = 0.78 - dip * 0.06;
    legL.hip.rotation.x = -0.32; legL.knee.rotation.x = 0.55;
    legR.hip.rotation.x = -0.18; legR.knee.rotation.x = 0.42;
    spine.rotation.x = 0.38 + dip * 0.22; head.rotation.x = -0.25;
    armL.sh.rotation.set(-0.65, 0.22, 0.12); armL.elbow.rotation.set(-1.05, 0, 0);
    armR.sh.rotation.set(-0.75 - dip * 0.45, -0.15, -0.12); armR.elbow.rotation.set(-0.35 + dip * 0.25, 0, 0);
  } else if (anim === 'storm') {
    const gust = Math.sin(ph * 7.5) * 0.05;
    hips.position.y = 0.83;
    legL.hip.rotation.set(-0.18, 0, 0.16); legL.knee.rotation.x = 0.32;
    legR.hip.rotation.set(0.18, 0, -0.16); legR.knee.rotation.x = 0.28;
    spine.rotation.set(0.24 + gust, 0.10, -0.10 + gust); head.rotation.set(-0.15, -0.1, 0);
    // Right hand holding talapaaga/headscarf against wind, left arm braced forward naturally
    armR.sh.rotation.set(-2.15, 0, -0.18); armR.elbow.rotation.set(-1.15, 0, 0.25);
    armL.sh.rotation.set(-0.85, 0, 0.18); armL.elbow.rotation.set(-0.95, 0, 0);
  } else if (anim === 'shield') {
    hips.position.y = 0.88 + Math.sin(ph * 2.0) * 0.01;
    head.rotation.y = Math.sin(ph * 1.2) * 0.26; spine.rotation.y = Math.sin(ph * 1.2) * 0.08;
    // Right hand raised naturally to forehead shielding eyes from Dalwa sun!
    armR.sh.rotation.set(-2.15, 0.18, -0.15); armR.elbow.rotation.set(-1.25, 0, 0.32);
    armL.sh.rotation.set(-0.25, 0, 0.16); armL.elbow.rotation.set(-0.55, 0, 0);
  } else if (anim === 'harvest') {
    hips.position.y = 0.88 + Math.sin(ph * 2.6) * 0.015;
    spine.rotation.y = Math.sin(ph * 1.5) * 0.10; head.rotation.y = Math.sin(ph * 1.8) * 0.14;
    armL.sh.rotation.set(-0.75, 0.18, 0.14); armL.elbow.rotation.set(-1.05, 0, 0);
    armR.sh.rotation.set(-0.75, -0.18, -0.14); armR.elbow.rotation.set(-1.05, 0, 0);
  } else if (anim === 'jump') {
    // True human celebration jump (Chinna!): crouch -> spring upward with arms thrown UP overhead -> soft landing!
    const cyc = (ph * 1.35) % 1.0;
    if (cyc < 0.22) {
      const c = Math.sin((cyc / 0.22) * Math.PI);
      hips.position.y = 0.88 - c * 0.14;
      legL.hip.rotation.x = -c * 0.45; legL.knee.rotation.x = c * 0.85;
      legR.hip.rotation.x = -c * 0.45; legR.knee.rotation.x = c * 0.85;
      armL.sh.rotation.set(0.35, 0, 0.14); armR.sh.rotation.set(0.35, 0, -0.14);
    } else if (cyc < 0.72) {
      const arc = Math.sin(((cyc - 0.22) / 0.50) * Math.PI);
      hips.position.y = 0.88 + arc * 0.36;
      legL.hip.rotation.x = -arc * 0.25; legL.knee.rotation.x = arc * 0.48;
      legR.hip.rotation.x = -arc * 0.25; legR.knee.rotation.x = arc * 0.48;
      armL.sh.rotation.set(-2.55 * arc, 0, 0.24 * arc); armR.sh.rotation.set(-2.55 * arc, 0, -0.24 * arc);
    } else {
      const w = Math.sin(ph * 6.0);
      armL.sh.rotation.set(-2.35, 0, 0.28 + w * 0.12); armR.sh.rotation.set(-2.35, 0, -0.28 - w * 0.12);
    }
  } else if (anim === 'operate') {
    const s = Math.sin(ph * 2.4);
    head.rotation.y = Math.sin(ph * 1.3) * 0.26;
    armR.sh.rotation.set(-1.15 + s * 0.25, 0, -0.15); armR.elbow.rotation.set(-0.65, 0, 0);
    armL.sh.rotation.set(-0.45, 0, 0.14); armL.elbow.rotation.set(-0.85, 0, 0);
  } else {
    hips.position.y = 0.88 + Math.sin(ph * 2.0) * 0.01;
    head.rotation.y = Math.sin(ph * 1.1) * 0.12;
  }
}
