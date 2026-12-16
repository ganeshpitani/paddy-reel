import * as THREE from 'three';

const W = 1080;
const H = 1920;
const DURATION = 12.0;

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const smoothstep = (e0, e1, x) => {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
};
const lerp = (a, b, t) => a + (b - a) * t;

const canvas = document.getElementById('gl');
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  preserveDrawingBuffer: true,
  powerPreference: 'high-performance',
});
renderer.setSize(W, H, false);
renderer.setPixelRatio(1);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
// Preserve exact rich painted colors without blowing out to white
renderer.toneMapping = THREE.NoToneMapping;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0b120e);

const camera = new THREE.PerspectiveCamera(42, W / H, 0.1, 100);

// Warm sunlit lighting matching Shot 2 (sun from upper-left casting soft shadow down-right)
const ambientLight = new THREE.AmbientLight(0xfff6e5, 0.72);
scene.add(ambientLight);

const sunLight = new THREE.DirectionalLight(0xfff0d4, 0.78);
sunLight.position.set(-5.5, 7.5, 4.5);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(2048, 2048);
sunLight.shadow.camera.near = 1;
sunLight.shadow.camera.far = 25;
sunLight.shadow.camera.left = -4;
sunLight.shadow.camera.right = 4;
sunLight.shadow.camera.top = 4;
sunLight.shadow.camera.bottom = -4;
sunLight.shadow.bias = -0.0004;
sunLight.shadow.radius = 3.5;
scene.add(sunLight);

// ============================================================================
// Texture Loader
// ============================================================================
const loader = new THREE.TextureLoader();
function loadTex(url) {
  return new Promise((resolve, reject) => {
    loader.load(
      url,
      (t) => {
        t.colorSpace = THREE.SRGBColorSpace;
        t.minFilter = THREE.LinearMipmapLinearFilter;
        t.magFilter = THREE.LinearFilter;
        t.anisotropy = 8;
        resolve(t);
      },
      undefined,
      reject
    );
  });
}

// ============================================================================
// 2.5D Curved Panoramic World Backdrop with Live Wind-Sway & Water Shimmer GLSL
// ============================================================================
function createCurvedWorldMesh(tex, options = {}) {
  const {
    width = 10.6,
    height = 18.8,
    curveDepth = 1.15,
    swayStrength = 0.0018,
    waterSparkle = 0.0,
    heatHaze = 0.0,
  } = options;

  const geo = new THREE.PlaneGeometry(width, height, 48, 64);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const nx = x / (width * 0.5);
    const ny = y / (height * 0.5);
    // Gentle amphitheater curvature for true 3D depth parallax as the camera moves
    const zCurve = (nx * nx * 0.65 + ny * ny * 0.18) * curveDepth;
    pos.setZ(i, zCurve);
  }
  geo.computeVertexNormals();

  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: true,
    uniforms: {
      uMap: { value: tex },
      uTime: { value: 0 },
      uOpacity: { value: 1.0 },
      uSway: { value: swayStrength },
      uWaterSparkle: { value: waterSparkle },
      uHeatHaze: { value: heatHaze },
    },
    vertexShader: /* glsl */`
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */`
      uniform sampler2D uMap;
      uniform float uTime;
      uniform float uOpacity;
      uniform float uSway;
      uniform float uWaterSparkle;
      uniform float uHeatHaze;
      varying vec2 vUv;

      void main() {
        vec2 uv = vUv;

        // Subtle organic breeze ripple in foliage / mid-ground (never warps sky/ground edges)
        if (uSway > 0.0) {
          float midMask = smoothstep(0.08, 0.30, uv.y) * (1.0 - smoothstep(0.68, 0.88, uv.y));
          float wave = sin(uv.y * 22.0 + uv.x * 11.0 + uTime * 2.4) * 0.6
                     + cos(uv.x * 17.0 - uTime * 1.8) * 0.4;
          uv.x += wave * uSway * midMask;
        }

        // Subtle dry heat shimmer near horizon in Shot 1
        if (uHeatHaze > 0.0) {
          float hMask = smoothstep(0.28, 0.48, uv.y) * (1.0 - smoothstep(0.52, 0.68, uv.y));
          uv.x += sin(uv.y * 65.0 - uTime * 5.0) * 0.0009 * hMask * uHeatHaze;
        }

        vec4 texCol = texture2D(uMap, clamp(uv, 0.002, 0.998));
        vec3 col = texCol.rgb;

        // Live golden sunlit water sparkle on turquoise/blue water pixels (canal & flooded paddy)
        if (uWaterSparkle > 0.0) {
          float isWater = smoothstep(0.02, 0.14, col.b - col.r) * (1.0 - smoothstep(0.58, 0.72, uv.y));
          float glint1 = sin(uv.x * 95.0 + uTime * 3.8 + sin(uv.y * 40.0)) * 0.5 + 0.5;
          float glint2 = cos(uv.x * 130.0 - uv.y * 65.0 - uTime * 2.9) * 0.5 + 0.5;
          float spark = pow(glint1 * glint2, 7.0) * isWater * uWaterSparkle;
          col += vec3(1.0, 0.94, 0.76) * spark * 0.85;
        }

        // Subtle cinematic vignette (rich natural contrast, never dark)
        vec2 c = vUv - 0.5;
        float vig = 1.0 - dot(c, c) * 0.28;
        col *= vig;

        gl_FragColor = vec4(col, uOpacity);
      }
    `,
  });

  const mesh = new THREE.Mesh(geo, mat);
  return { mesh, mat };
}

// ============================================================================
// Live 3D Atmospheric Particles (Golden Dust Motes / Pollen)
// ============================================================================
function createDustParticles(count, spreadX, spreadY, zMin, zMax, colorHex, size) {
  const geo = new THREE.BufferGeometry();
  const positions = new Float32Array(count * 3);
  const phases = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    positions[i * 3 + 0] = (Math.random() - 0.5) * spreadX;
    positions[i * 3 + 1] = (Math.random() - 0.5) * spreadY;
    positions[i * 3 + 2] = zMin + Math.random() * (zMax - zMin);
    phases[i] = Math.random() * Math.PI * 2;
  }
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 1.0 },
      uColor: { value: new THREE.Color(colorHex) },
      uSize: { value: size },
    },
    vertexShader: /* glsl */`
      attribute float aPhase;
      uniform float uTime;
      uniform float uSize;
      varying float vAlpha;
      void main() {
        vec3 p = position;
        p.x += sin(uTime * 0.7 + aPhase) * 0.35;
        p.y += cos(uTime * 0.55 + aPhase * 1.3) * 0.28 + uTime * 0.06;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = uSize * (10.0 / max(-mv.z, 1.0));
        vAlpha = 0.45 + 0.55 * sin(uTime * 1.9 + aPhase * 2.0);
      }
    `,
    fragmentShader: /* glsl */`
      uniform vec3 uColor;
      uniform float uOpacity;
      varying float vAlpha;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        if (d > 0.5) discard;
        float soft = pow(1.0 - d * 2.0, 2.0);
        gl_FragColor = vec4(uColor, soft * vAlpha * uOpacity * 0.65);
      }
    `,
  });
  return { points: new THREE.Points(geo, mat), mat };
}

// ============================================================================
// Live 3D Gliding White Egrets
// ============================================================================
function createEgretFlock(count) {
  const group = new THREE.Group();
  const wingGeo = new THREE.BufferGeometry();
  wingGeo.setAttribute('position', new THREE.Float32BufferAttribute([
    0, 0, 0.04,    0.16, 0.02, -0.02,   0, 0, -0.04,
    0, 0, 0.04,    0, 0, -0.04,        -0.16, 0.02, -0.02,
  ], 3));
  wingGeo.computeVertexNormals();
  const mat = new THREE.MeshBasicMaterial({
    color: 0xfffdf5,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.92,
  });

  const birds = [];
  for (let i = 0; i < count; i++) {
    const b = new THREE.Mesh(wingGeo, mat);
    b.userData = {
      x0: -3.2 + i * 0.65,
      y0: 2.2 + (i % 3) * 0.45,
      z0: -4.5 - (i % 4) * 0.6,
      speed: 0.55 + (i % 3) * 0.12,
      phase: i * 1.35,
    };
    group.add(b);
    birds.push(b);
  }
  return { group, birds, mat };
}

// ============================================================================
// Soft Diagonal Golden Sunbeam Rays (Shot 2)
// ============================================================================
function createSunbeams() {
  const geo = new THREE.PlaneGeometry(8.0, 12.0);
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 1.0 },
    },
    vertexShader: /* glsl */`
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */`
      uniform float uTime;
      uniform float uOpacity;
      varying vec2 vUv;
      void main() {
        // Soft diagonal sun shafts from upper-left
        float diag = vUv.x * 1.15 + vUv.y * 0.65;
        float rays = pow(sin(diag * 11.0 + uTime * 0.4) * 0.5 + 0.5, 3.0) * 0.6
                   + pow(sin(diag * 19.0 - uTime * 0.25) * 0.5 + 0.5, 4.0) * 0.4;
        float fade = smoothstep(0.0, 0.35, vUv.y) * (1.0 - smoothstep(0.65, 1.0, vUv.x)) * (1.0 - smoothstep(0.8, 1.0, vUv.y));
        gl_FragColor = vec4(1.0, 0.90, 0.65, rays * fade * uOpacity * 0.14);
      }
    `,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(-0.6, 1.4, -2.5);
  return { mesh, mat };
}

// ============================================================================
// Soft Grounded Contact Shadow Sprite under Farmer's Bare Feet
// ============================================================================
function createContactShadow() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const ctx = c.getContext('2d');
  const grad = ctx.createRadialGradient(128, 128, 10, 128, 128, 120);
  grad.addColorStop(0.0, 'rgba(28, 18, 8, 0.52)');
  grad.addColorStop(0.45, 'rgba(28, 18, 8, 0.26)');
  grad.addColorStop(1.0, 'rgba(28, 18, 8, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c);
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    depthWrite: false,
    opacity: 0.9,
  });
  const geo = new THREE.PlaneGeometry(1.75, 0.72);
  geo.rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(0.18, 0.01, -0.05); // Slight offset toward lower-right matching upper-left sun
  return { mesh, mat };
}

// ============================================================================
// Build All 3 Shots + Composited 2D Farmer Character
// ============================================================================
let shot1, shot2, shot3;
let dust1, dust2, egrets2, egrets3, sunbeams2;
let farmerGroup, farmerMesh, farmerMat, farmerDepthMat, farmerShadowPlane, contactShadow;
let farmerTextures = [];

async function buildWorld() {
  const [tex1, tex2, tex3, fTex0, fTex1] = await Promise.all([
    loadTex('./assets/shot1_dry.jpg'),
    loadTex('./assets/shot2_bund.jpg'),
    loadTex('./assets/shot3_delta.jpg'),
    loadTex('../godot_character_test/assets/farmer_frame_0.png'),
    loadTex('../godot_character_test/assets/farmer_frame_1.png'),
  ]);
  farmerTextures = [fTex0, fTex1];

  // Shot 1: Dry Cracked Farmland (0.0s -> 3.3s)
  shot1 = createCurvedWorldMesh(tex1, {
    width: 11.2, height: 19.9, curveDepth: 1.1, swayStrength: 0.0008, waterSparkle: 0.0, heatHaze: 1.0,
  });
  shot1.mesh.position.set(0, 0, -10.5);
  scene.add(shot1.mesh);

  // Shot 2: Konaseema Hero Bund & Lush Paddy Paradise (3.3s -> 7.4s)
  shot2 = createCurvedWorldMesh(tex2, {
    width: 11.2, height: 19.9, curveDepth: 1.25, swayStrength: 0.0022, waterSparkle: 1.15, heatHaze: 0.0,
  });
  shot2.mesh.position.set(0, 0, -10.5);
  shot2.mesh.visible = false;
  scene.add(shot2.mesh);

  // Shot 3: Sweeping Konaseema Two-Crop Delta Reveal (7.4s -> 12.0s)
  shot3 = createCurvedWorldMesh(tex3, {
    width: 11.4, height: 20.2, curveDepth: 1.2, swayStrength: 0.0014, waterSparkle: 1.35, heatHaze: 0.0,
  });
  shot3.mesh.position.set(0, 0, -10.5);
  shot3.mesh.visible = false;
  scene.add(shot3.mesh);

  // 2D Animated Konaseema Farmer Standing Naturally on Shot 2's Sunlit Earthen Bund!
  farmerGroup = new THREE.Group();
  farmerGroup.position.set(0.05, -2.55, -2.65); // Standing cleanly on the lower-center dirt bund path
  farmerGroup.visible = false;
  scene.add(farmerGroup);

  const charH = 2.65;
  const charW = charH * (768 / 1024);
  const fGeo = new THREE.PlaneGeometry(charW, charH);
  fGeo.translate(0, charH * 0.5, 0); // Bottom-center feet pivot

  // Rich warm daylight integration (keeps painted colors vibrant, never dark or washed out!)
  farmerMat = new THREE.MeshStandardMaterial({
    map: fTex0,
    transparent: true,
    alphaTest: 0.35,
    side: THREE.DoubleSide,
    roughness: 0.92,
    metalness: 0.0,
    emissive: new THREE.Color(0xfff4e0),
    emissiveMap: fTex0,
    emissiveIntensity: 0.38,
    opacity: 1.0,
  });

  farmerDepthMat = new THREE.MeshDepthMaterial({
    depthPacking: THREE.RGBADepthPacking,
    map: fTex0,
    alphaTest: 0.45,
  });

  farmerMesh = new THREE.Mesh(fGeo, farmerMat);
  farmerMesh.castShadow = true;
  farmerMesh.customDepthMaterial = farmerDepthMat;
  farmerGroup.add(farmerMesh);

  // Real 3D Shadow Receiver Plane aligned right along the painted earthen bund!
  const shadowPlaneGeo = new THREE.PlaneGeometry(6.0, 6.0);
  shadowPlaneGeo.rotateX(-Math.PI / 2);
  const shadowPlaneMat = new THREE.ShadowMaterial({ opacity: 0.36 });
  farmerShadowPlane = new THREE.Mesh(shadowPlaneGeo, shadowPlaneMat);
  farmerShadowPlane.receiveShadow = true;
  farmerShadowPlane.position.set(0, 0.0, 0);
  farmerGroup.add(farmerShadowPlane);

  // Soft contact shadow directly under bare feet
  contactShadow = createContactShadow();
  farmerGroup.add(contactShadow.mesh);

  // Atmospheric Life
  dust1 = createDustParticles(65, 6.0, 8.0, -7.0, -1.5, 0xffd28a, 14.0);
  scene.add(dust1.points);

  dust2 = createDustParticles(80, 6.5, 9.0, -7.5, -1.2, 0xfff1b8, 16.0);
  dust2.points.visible = false;
  scene.add(dust2.points);

  sunbeams2 = createSunbeams();
  sunbeams2.mesh.visible = false;
  scene.add(sunbeams2.mesh);

  egrets2 = createEgretFlock(5);
  egrets2.group.visible = false;
  scene.add(egrets2.group);

  egrets3 = createEgretFlock(8);
  egrets3.group.visible = false;
  scene.add(egrets3.group);
}

// ============================================================================
// 12-Second Cinematic Choreography (3 Intentional Natural Film Shots)
// ============================================================================
// Shot 1 (0.0s - 3.3s): Low dramatic push-in over cracked dry Indian farmland
// Shot 2 (3.3s - 7.4s): Konaseema hero bund parallax dolly + waving 2D farmer with 3D shadow
// Shot 3 (7.4s - 12.0s): Majestic ascending aerial glide over emerald Tholakari & golden Dalwa delta

const T1 = 3.3;
const T2 = 7.4;
const XFADE = 0.45;

function updateAt(t) {
  // Compute clean cross-dissolve weights
  const w1 = 1.0 - smoothstep(T1 - XFADE * 0.5, T1 + XFADE * 0.5, t);
  const w2 = smoothstep(T1 - XFADE * 0.5, T1 + XFADE * 0.5, t) * (1.0 - smoothstep(T2 - XFADE * 0.5, T2 + XFADE * 0.5, t));
  const w3 = smoothstep(T2 - XFADE * 0.5, T2 + XFADE * 0.5, t);

  // Update shot visibility & render order for crisp crossfade
  shot1.mesh.visible = w1 > 0.001;
  shot2.mesh.visible = w2 > 0.001;
  shot3.mesh.visible = w3 > 0.001;

  shot1.mat.uniforms.uTime.value = t;
  shot1.mat.uniforms.uOpacity.value = w1;
  shot2.mat.uniforms.uTime.value = t;
  shot2.mat.uniforms.uOpacity.value = w2;
  shot3.mat.uniforms.uTime.value = t;
  shot3.mat.uniforms.uOpacity.value = w3;

  // Slightly offset Z during crossfade so active shots blend cleanly without z-fighting
  shot1.mesh.position.z = -10.6;
  shot2.mesh.position.z = -10.5;
  shot3.mesh.position.z = -10.4;

  // Camera choreography tailored to each shot!
  if (t < T1) {
    // Shot 1: Slow dramatic low push-in & gentle rise across dry cracked earth
    const u = clamp(t / T1, 0, 1);
    const ease = smoothstep(0, 1, u);
    camera.position.set(
      lerp(-0.35, 0.30, ease),
      lerp(-0.45, 0.25, ease),
      lerp(13.2, 10.6, ease)
    );
    camera.lookAt(lerp(0.15, -0.10, ease), lerp(-0.25, 0.15, ease), -10.5);
  } else if (t < T2) {
    // Shot 2: Cinematic 3D foreground-to-background parallax dolly + gentle arc around our Konaseema farmer!
    const u = clamp((t - T1) / (T2 - T1), 0, 1);
    const ease = smoothstep(0, 1, u);
    camera.position.set(
      lerp(-0.75, 0.72, ease),   // True 3D horizontal arc -> creates rich parallax between farmer & palms!
      lerp(-0.35, 0.05, ease),
      lerp(12.2, 9.8, ease)      // Smooth push-in toward the waving farmer
    );
    camera.lookAt(lerp(0.05, 0.02, ease), lerp(-0.45, -0.30, ease), -6.5);
  } else {
    // Shot 3: Sweeping high-delta push-in & subtle aerial tilt across emerald Tholakari & golden Dalwa
    const u = clamp((t - T2) / (DURATION - T2), 0, 1);
    const ease = smoothstep(0, 1, u);
    camera.position.set(
      lerp(-0.45, 0.45, ease),
      lerp(0.45, -0.35, ease),
      lerp(13.4, 10.2, ease)
    );
    camera.lookAt(0.0, lerp(0.15, -0.20, ease), -10.5);
  }

  // Farmer Character (Shot 2) — Y-Billboard + Wave Animation + Breathing + Real 3D Shadow
  farmerGroup.visible = w2 > 0.01;
  if (farmerGroup.visible) {
    const dx = camera.position.x - farmerGroup.position.x;
    const dz = camera.position.z - farmerGroup.position.z;
    farmerGroup.rotation.y = Math.atan2(dx, dz); // Y-Billboard

    const frameIdx = Math.floor((t - T1) * 3.0) % 2;
    const activeTex = farmerTextures[frameIdx < 0 ? 0 : frameIdx];
    if (farmerMat.map !== activeTex) {
      farmerMat.map = activeTex;
      farmerMat.emissiveMap = activeTex;
      farmerMat.needsUpdate = true;
      farmerDepthMat.map = activeTex;
      farmerDepthMat.needsUpdate = true;
    }

    farmerMat.opacity = w2;
    farmerShadowPlane.material.opacity = 0.36 * w2;
    contactShadow.mat.opacity = 0.88 * w2;

    const breath = Math.sin(t * 2.8) * 0.014;
    farmerMesh.scale.set(1.0 - breath * 0.35, 1.0 + breath, 1.0);
  }

  // Particles & Birds
  dust1.points.visible = w1 > 0.01;
  dust1.mat.uniforms.uTime.value = t;
  dust1.mat.uniforms.uOpacity.value = w1;

  dust2.points.visible = w2 > 0.01;
  dust2.mat.uniforms.uTime.value = t;
  dust2.mat.uniforms.uOpacity.value = w2;

  sunbeams2.mesh.visible = w2 > 0.01;
  sunbeams2.mat.uniforms.uTime.value = t;
  sunbeams2.mat.uniforms.uOpacity.value = w2;

  egrets2.group.visible = w2 > 0.01;
  egrets2.mat.opacity = 0.9 * w2;
  if (egrets2.group.visible) {
    const lt = t - T1;
    for (const b of egrets2.birds) {
      const d = b.userData;
      b.position.set(d.x0 + lt * d.speed, d.y0 + Math.sin(t * 1.8 + d.phase) * 0.14, d.z0);
      b.rotation.z = Math.sin(t * 8.0 + d.phase) * 0.28;
      b.scale.y = 0.7 + Math.abs(Math.sin(t * 6.5 + d.phase)) * 0.55;
    }
  }

  egrets3.group.visible = w3 > 0.01;
  egrets3.mat.opacity = 0.9 * w3;
  if (egrets3.group.visible) {
    const lt = t - T2;
    for (const b of egrets3.birds) {
      const d = b.userData;
      b.position.set(d.x0 + lt * d.speed * 0.9, d.y0 - 0.6 + Math.sin(t * 1.6 + d.phase) * 0.16, d.z0);
      b.rotation.z = Math.sin(t * 7.5 + d.phase) * 0.25;
      b.scale.y = 0.7 + Math.abs(Math.sin(t * 6.0 + d.phase)) * 0.55;
    }
  }
}

function renderAt(t, format = 'image/jpeg', quality = 0.95) {
  updateAt(t);
  renderer.render(scene, camera);
  return canvas.toDataURL(format, quality);
}

window.CINEMA_API = {
  ready: false,
  duration: DURATION,
  renderAt,
};

buildWorld().then(() => {
  window.CINEMA_API.ready = true;
  const isCapture = new URLSearchParams(location.search).has('capture');
  if (!isCapture) {
    const t0 = performance.now();
    function loop(now) {
      updateAt(((now - t0) * 0.001) % DURATION);
      renderer.render(scene, camera);
      requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);
  } else {
    updateAt(0);
    renderer.render(scene, camera);
  }
});
