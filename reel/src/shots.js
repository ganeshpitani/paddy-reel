// THOLAKARI & DALWA — Konaseema Two-Crop Cycle (v3 Cinematic Visual Storytelling)
// 12 emotional story beats across 33 dynamic cinematic shots (~2-3s per cut, zero floating info labels).
import * as THREE from 'three';
import { W as CW, H as CH, ctx, clamp, lerp, eio, softBack } from './core/lib.js';
import { V3 } from './world.js';
import { makePaddyStage } from './paddy_world.js';
import { Person3D, CAST_LOOKS } from './people3d.js';
import { addHarvestProps, makeMacroSet, makeBarrageSet, makeDeltaSet, makePlateSet } from './cinematic_sets.js';

const mix = (a, b, k) => a.clone().lerp(b, k);
const blink = (t, off = 0) => (((t + off) % 3.2) < 0.12 ? 1 : 0);
const talk = (t, on = 1) => (on ? 0.35 + 0.65 * Math.abs(Math.sin(t * 11)) : 0);

function drawSunFlare(xNorm, yNorm, intensity = 0.55) {
  if (intensity <= 0.01) return;
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  const x = CW * xNorm, y = CH * yNorm;
  const g1 = ctx.createRadialGradient(x, y, 10, x, y, 420);
  g1.addColorStop(0, `rgba(255,244,210,${0.72 * intensity})`);
  g1.addColorStop(0.28, `rgba(255,196,92,${0.36 * intensity})`);
  g1.addColorStop(0.65, `rgba(255,142,48,${0.12 * intensity})`);
  g1.addColorStop(1, 'rgba(255,120,30,0)');
  ctx.fillStyle = g1; ctx.fillRect(0, 0, CW, CH);
  // Subtle anamorphic streak
  const g2 = ctx.createLinearGradient(0, y, CW, y);
  g2.addColorStop(0, 'rgba(255,210,120,0)');
  g2.addColorStop(0.5, `rgba(255,228,164,${0.28 * intensity})`);
  g2.addColorStop(1, 'rgba(255,210,120,0)');
  ctx.fillStyle = g2; ctx.fillRect(0, y - 14, CW, 28);
  ctx.restore();
}

export function buildShots(E) {
  const S = [], cues = [], BEATS = new Set();
  window.OP._beats = () => [...BEATS].sort((a, b) => a - b);
  const cam = new THREE.PerspectiveCamera(36, 1080 / 1920, 0.05, 1200);
  const add = (id, at, note, draw, trans = 'cut') => {
    S.push({ id, at, note, draw, trans });
    BEATS.add(+at.toFixed(2));
  };

  // Build our 5 high-craft 3D stages once
  const PS = makePaddyStage(E);
  const HP = addHarvestProps(PS.scene);
  const MS = makeMacroSet(E);
  const BS = makeBarrageSet(E);
  const DS = makeDeltaSet(E);
  const PL = makePlateSet(E);

  // Cast of expressive 3D characters living in the main Paddy Stage
  const farmer = new Person3D(CAST_LOOKS.farmer);
  const amma   = new Person3D(CAST_LOOKS.amma);
  const amma2  = new Person3D(CAST_LOOKS.amma2);
  const youth  = new Person3D(CAST_LOOKS.youth);
  const elder  = new Person3D(CAST_LOOKS.elder);
  const kid    = new Person3D(CAST_LOOKS.kid, { height: 1.18 });
  const worker = new Person3D(CAST_LOOKS.worker);
  const cast = [farmer, amma, amma2, youth, elder, kid, worker];
  cast.forEach((p) => { p.group.visible = false; PS.scene.add(p.group); });

  const hideCast = () => cast.forEach((p) => { p.group.visible = false; });

  const shoot = (scene, from, to, at, at2, k, look = {}) => {
    const fov = look.fov || 36;
    if (cam.fov !== fov) { cam.fov = fov; cam.updateProjectionMatrix(); }
    cam.position.copy(mix(from, to, k));
    cam.lookAt(at2 ? mix(at, at2, k) : at);
    if (look.roll) cam.rotateZ(look.roll);
    if (look.shake) {
      cam.position.x += Math.sin(look.t * 53) * look.shake;
      cam.position.y += Math.cos(look.t * 67) * look.shake;
    }
    cam.updateMatrixWorld();
    E.render(scene, cam, look);
  };

  // ═══════════════════════════════════════════════════════════════════
  // SCENE 1 (0.00–6.90s): ONE CROP, ONE HOPE (struggle → emerald rebirth)
  // ═══════════════════════════════════════════════════════════════════
  add('s01a', 0.00, 'Drone over dry cracked earth', (lt, d, t, blit) => {
    hideCast();
    HP.update(t, { showDust: 0.45, showShafts: 0.15 });
    PS.update(t, { mood: 'dry', waterLevel: -0.22, grow: 0.0, ripen: 0, wind: 0.32, dry: 1.0, inletFlow: 0 });
    const k = eio(lt / d);
    shoot(PS.scene, V3(-5.5, 6.2, 11.5), V3(-1.2, 2.6, 5.2), V3(0, 0.2, -3.5), V3(0.4, 0.1, -1.5), k, {
      fov: 42, aperture: 0.0005, bloom: 0.28, warm: 0.08, sat: 1.08, tealGold: 0.24, t,
    });
    blit();
  });

  add('s01b', 2.20, 'Weathered farmer squinting at empty sky', (lt, d, t, blit) => {
    hideCast();
    farmer.group.visible = true;
    farmer.at(0, 0.24, 0).rotY(0.18).set({
      mood: 'squint', headPitch: -18, headYaw: -8 + Math.sin(lt * 1.4) * 6,
      armR: [128, 12, 92], armL: [14, 10, 22], blink: blink(t, 0.3),
    });
    HP.update(t, { showDust: 0.35 });
    PS.update(t, { mood: 'dry', waterLevel: -0.22, grow: 0.0, ripen: 0, wind: 0.28, dry: 1.0, inletFlow: 0 });
    const k = eio(lt / d);
    shoot(PS.scene, V3(0.55, 1.56, 2.05), V3(0.18, 1.62, 1.45), V3(0, 1.52, 0), V3(0, 1.56, 0), k, {
      fov: 32, focus: 1.8, aperture: 0.0022, maxblur: 0.009, bloom: 0.25, warm: 0.09, sat: 1.12, t,
    });
    blit();
  });

  add('s01c', 3.70, 'Macro of deep cracked dry soil', (lt, d, t, blit) => {
    const k = eio(lt / d);
    MS.update(t, 'cracked', k);
    shoot(MS.scene, V3(-0.75, 0.95, 1.65), V3(0.45, 0.58, 1.05), V3(0, 0.02, 0), V3(0.1, 0.0, -0.2), k, {
      fov: 34, focus: 1.5, aperture: 0.0028, maxblur: 0.010, bloom: 0.22, warm: 0.09, sat: 1.15, t,
    });
    blit();
  });

  add('s01d', 4.90, 'Time-lapse: water floods in, emerald rice rises', (lt, d, t, blit) => {
    hideCast();
    const k = clamp(lt / d);
    const wLvl = lerp(-0.18, 0.07, clamp(k * 1.5));
    const gr = clamp((k - 0.18) / 0.82);
    HP.update(t, { showShafts: k * 0.45 });
    PS.update(t, { mood: k < 0.38 ? 'dry' : 'golden', waterLevel: wLvl, grow: gr * 1.12, ripen: 0, wind: 0.22, dry: 1 - clamp(k * 1.6), inletFlow: 0.9 });
    shoot(PS.scene, V3(-3.2, 2.1, 7.6), V3(1.8, 3.4, 4.2), V3(0, 0.35, -3.5), V3(0, 0.65, -5.0), eio(k), {
      fov: 40, focus: 6.5, aperture: 0.0008, bloom: 0.36, warm: 0.04, sat: 1.24, tealGold: 0.32, t,
    });
    blit();
  }, 'leak');

  // ═══════════════════════════════════════════════════════════════════
  // SCENE 2 (6.90–14.80s): TWO SEASONS (360° orbit + dual macro sprouts)
  // ═══════════════════════════════════════════════════════════════════
  add('s02a', 6.90, '360 orbit around two farmers in knee-deep water (split calendar)', (lt, d, t, blit) => {
    hideCast();
    const k = clamp(lt / d);
    // Two farmers standing in knee-deep reflective water (y = -0.18)
    farmer.group.visible = true; youth.group.visible = true;
    farmer.at(-0.72, -0.18, -3.6).rotY(0.28).set({
      mood: 'awe', headPitch: -8, armL: [24, 18, 28], armR: [68, 22, 35], blink: blink(t, 0.1),
    });
    youth.at(0.76, -0.18, -3.4).rotY(-0.34).set({
      mood: 'happy', headPitch: -6, armL: [52, 20, 32], armR: [20, 14, 24], holdR: 'seedling', blink: blink(t, 1.4),
    });
    // Seamless mood transition halfway around the 360 orbit: monsoon → bright summer sun!
    const isMonsoon = k < 0.5;
    HP.update(t, { showShafts: isMonsoon ? 0 : 0.42 });
    PS.update(t, {
      mood: isMonsoon ? 'monsoon' : 'sunlit',
      waterLevel: 0.10, grow: lerp(0.55, 1.15, k), ripen: isMonsoon ? 0 : clamp((k - 0.65) * 1.2),
      wind: isMonsoon ? 0.36 : 0.14, rain: isMonsoon ? 0.65 : 0, dry: 0,
      rainCenter: V3(0, 0, -3.5),
    });
    // True 360-degree smooth orbital camera!
    const ang = lerp(-0.55, Math.PI * 1.45, eio(k));
    const r = 4.4;
    const cx = Math.sin(ang) * r, cz = -3.5 + Math.cos(ang) * r;
    cam.fov = 38; cam.updateProjectionMatrix();
    cam.position.set(cx, 1.65 + Math.sin(k * Math.PI) * 0.45, cz);
    cam.lookAt(0, 1.05, -3.5);
    cam.updateMatrixWorld();
    E.render(PS.scene, cam, {
      focus: r, aperture: 0.0014, maxblur: 0.006, bloom: 0.34,
      warm: isMonsoon ? -0.04 : 0.05, sat: 1.20, tealGold: 0.34, t,
    });
    blit();
  }, 'cut');

  add('s02b', 11.20, 'Macro of two rice sprouts: monsoon rain vs summer sun', (lt, d, t, blit) => {
    const k = eio(lt / d);
    MS.update(t, 'sprouts', k);
    shoot(MS.scene, V3(-0.22, 0.65, 2.85), V3(0.20, 0.54, 2.35), V3(0, 0.34, 0), V3(0, 0.38, 0), k, {
      fov: 34, focus: 2.55, aperture: 0.0024, maxblur: 0.009, bloom: 0.32, warm: 0.02, sat: 1.24, tealGold: 0.38, t,
    });
    blit();
  }, 'leak');

  // ═══════════════════════════════════════════════════════════════════
  // SCENE 3 (14.80–22.50s): THE GATES OPEN (release)
  // ═══════════════════════════════════════════════════════════════════
  add('s03a', 14.80, 'Low-angle hero shot of huge barrage gates rising', (lt, d, t, blit) => {
    const k = clamp(lt / d);
    BS.update(t, { gateOpen: eio(clamp(k * 1.15)), spray: clamp((k - 0.2) * 1.2) });
    shoot(BS.scene, V3(1.2, 2.2, 16.5), V3(3.8, 3.4, 10.5), V3(3.8, 4.6, -10), V3(3.8, 5.6, -10), eio(k), {
      fov: 44, focus: 18, aperture: 0.0003, bloom: 0.34, warm: 0.04, sat: 1.20, tealGold: 0.36, t,
    });
    blit();
    drawSunFlare(0.28, 0.20, 0.28 + k * 0.20);
  }, 'leak');

  add('s03b', 18.40, 'Slow-mo torrent bursting with mist and rainbow', (lt, d, t, blit) => {
    const k = clamp(lt / d);
    BS.update(t, { gateOpen: 1.0, spray: 1.0 });
    shoot(BS.scene, V3(5.2, 2.4, 12.8), V3(0.8, 3.0, 9.6), V3(2.4, 2.6, -6.5), V3(1.8, 3.2, -4.5), eio(k), {
      fov: 42, focus: 14, aperture: 0.0005, bloom: 0.36, warm: 0.03, sat: 1.22, shake: 0.02, t,
    });
    blit();
    drawSunFlare(0.22, 0.22, 0.32);
  }, 'cut');

  add('s03c', 20.60, 'Villagers cheering on bank + whip-pan to canal', (lt, d, t, blit) => {
    const k = clamp(lt / d);
    BS.update(t, { gateOpen: 1.0, spray: 0.85 });
    // Hold on cheering crowd, then whip-pan left along the rushing water at the last 0.35s!
    const whip = clamp((k - 0.78) / 0.22);
    const tg = mix(V3(8.8, 4.0, 4.0), V3(-14.0, 2.4, 18.0), whip * whip);
    shoot(BS.scene, V3(2.8, 4.4, 11.4), V3(4.2, 4.3, 10.2), V3(8.8, 4.0, 4.0), tg, eio(k), {
      fov: 38, focus: 8.5, aperture: 0.001, bloom: 0.30, warm: 0.05, sat: 1.20, t,
    });
    blit();
  }, 'cut');

  // ═══════════════════════════════════════════════════════════════════
  // SCENE 4 (22.50–30.20s): WATER SPREADS (life + match-cut droplet)
  // ═══════════════════════════════════════════════════════════════════
  add('s04a', 22.50, 'Drone follows water fanning into glowing delta', (lt, d, t, blit) => {
    const k = clamp(lt / d);
    DS.update(t, { floodWave: lerp(0.22, 1.0, eio(k)), ripen: 0, skyMode: 'golden' });
    shoot(DS.scene, V3(-10, 22, 46), V3(6, 30, 8), V3(0, 0, 12), V3(0, 0, -24), eio(k), {
      fov: 44, aperture: 0, bloom: 0.42, warm: 0.06, sat: 1.22, tealGold: 0.38, t,
    });
    blit();
    drawSunFlare(0.18, 0.16, 0.35);
  }, 'flash');

  add('s04b', 25.60, 'Child running along bank beside rushing water', (lt, d, t, blit) => {
    hideCast();
    const k = clamp(lt / d);
    const kx = lerp(-4.5, 4.2, k);
    kid.group.visible = true;
    kid.at(kx, 0.24, 0.1).rotY(Math.PI * 0.48).set({
      mood: 'laugh', walk: t * 12, lean: 10,
      armL: [35 + Math.sin(t * 12) * 38, 18, 55],
      armR: [35 - Math.sin(t * 12) * 38, 18, 55],
    });
    HP.update(t, { showShafts: 0.45 });
    PS.update(t, { mood: 'golden', waterLevel: 0.09, grow: 0.35, ripen: 0, wind: 0.20, inletFlow: 1.0 });
    shoot(PS.scene, V3(kx - 1.6, 1.05, 3.6), V3(kx + 1.2, 1.15, 3.1), V3(kx, 0.85, 0.1), V3(kx + 0.5, 0.88, 0.1), 0.5, {
      fov: 36, focus: 3.4, aperture: 0.0018, maxblur: 0.008, bloom: 0.40, warm: 0.06, sat: 1.22, t,
    });
    blit();
  }, 'cut');

  add('s04c', 28.20, 'Match cut: water drop leaps into first monsoon raindrop', (lt, d, t, blit) => {
    const k = clamp(lt / d);
    MS.update(t, 'drop', k);
    shoot(MS.scene, V3(0, 0.15, 1.55), V3(0.12, 0.05, 1.25), V3(0, 0.08, 0), V3(0, -0.05, 0), eio(k), {
      fov: 30, focus: 1.4, aperture: 0.0032, maxblur: 0.012, bloom: 0.48, warm: lerp(0.04, -0.06, k), sat: 1.20, t,
    });
    blit();
  }, 'cut');

  // ═══════════════════════════════════════════════════════════════════
  // SCENE 5 (30.20–37.90s): MONSOON JOY (celebration)
  // ═══════════════════════════════════════════════════════════════════
  add('s05a', 30.20, 'Farmers in slow-mo rain, arms wide, laughing', (lt, d, t, blit) => {
    hideCast();
    const k = clamp(lt / d);
    farmer.group.visible = true; youth.group.visible = true;
    farmer.at(-0.48, -0.14, -3.2).rotY(0.18).set({
      mood: 'laugh', headPitch: -18, armL: [122, 44, 18], armR: [128, 48, 16], blink: 0,
    });
    youth.at(0.62, -0.14, -3.7).rotY(-0.22).set({
      mood: 'laugh', headPitch: -16, armL: [112, 38, 24], armR: [135, 42, 14],
    });
    HP.update(t, {});
    PS.update(t, { mood: 'monsoon', waterLevel: 0.10, grow: 0.32, ripen: 0, wind: 0.34, rain: 0.85, rainCenter: V3(0, 0, -3.5) });
    shoot(PS.scene, V3(-0.3, 1.15, 1.5), V3(0.35, 1.32, 0.8), V3(0.05, 1.15, -3.4), V3(0.05, 1.22, -3.4), eio(k), {
      fov: 36, focus: 4.5, aperture: 0.0018, maxblur: 0.008, bloom: 0.28, warm: -0.06, sat: 1.18, tealGold: 0.32, t,
    });
    blit();
  }, 'cut');

  add('s05b', 32.60, 'Women transplanting seedlings in rhythm (35mm close-up)', (lt, d, t, blit) => {
    hideCast();
    const k = clamp(lt / d);
    const dip1 = 0.5 + 0.5 * Math.sin(t * 4.2);
    const dip2 = 0.5 + 0.5 * Math.sin(t * 4.2 + 1.4);
    amma.group.visible = true; amma2.group.visible = true;
    amma.at(-0.52, -0.14, -2.8).rotY(0.45).set({
      mood: 'happy', bend: 0.65 + dip1 * 0.25, headPitch: 16,
      armL: [68, 12, 22], armR: [75 + dip1 * 18, 10, 14], holdL: 'seedling', holdR: 'seedling',
    });
    amma2.at(0.58, -0.14, -3.3).rotY(-0.38).set({
      mood: 'happy', bend: 0.62 + dip2 * 0.25, headPitch: 14,
      armL: [72 + dip2 * 16, 12, 16], armR: [65, 14, 24], holdL: 'seedling', holdR: 'seedling',
    });
    HP.update(t, {});
    PS.update(t, { mood: 'monsoon', waterLevel: 0.09, grow: 0.42, ripen: 0, wind: 0.28, rain: 0.72, rainCenter: V3(0, 0, -2.8) });
    shoot(PS.scene, V3(-1.8, 1.05, 0.8), V3(1.3, 0.92, 0.7), V3(0.05, 0.65, -3.0), V3(0.05, 0.60, -3.0), eio(k), {
      fov: 36, focus: 3.8, aperture: 0.0020, maxblur: 0.008, bloom: 0.26, warm: -0.04, sat: 1.24, t,
    });
    blit();
  }, 'cut');

  add('s05c', 35.20, 'Sea of emerald green rises in time-lapse', (lt, d, t, blit) => {
    hideCast();
    const k = clamp(lt / d);
    HP.update(t, { showShafts: k * 0.25 });
    PS.update(t, { mood: k > 0.6 ? 'overcast' : 'monsoon', waterLevel: 0.06, grow: lerp(0.45, 1.25, eio(k)), ripen: 0, wind: 0.32, rain: (1 - k) * 0.5 });
    shoot(PS.scene, V3(-2.6, 1.2, 6.2), V3(2.2, 4.4, 2.2), V3(0, 0.55, -5.5), V3(0, 0.85, -8.5), eio(k), {
      fov: 42, focus: 8, aperture: 0.0006, bloom: 0.34, warm: -0.02, sat: 1.28, t,
    });
    blit();
  }, 'cut');

  // ═══════════════════════════════════════════════════════════════════
  // SCENE 6 (37.90–44.80s): THE STORM (fear)
  // ═══════════════════════════════════════════════════════════════════
  add('s06a', 37.90, 'Cyclone sky turns black, palms bend, sideways rain', (lt, d, t, blit) => {
    hideCast();
    const k = clamp(lt / d);
    const fl = (Math.abs(lt - 1.45) < 0.14 || Math.abs(lt - 2.1) < 0.09) ? 0.95 : 0;
    HP.update(t, {});
    PS.update(t, { mood: 'cyclone', waterLevel: 0.14, grow: 1.15, ripen: 0, wind: 1.35, rain: 1.25, flash: fl, rainCenter: V3(0, 0, -4) });
    shoot(PS.scene, V3(-3.4, 1.8, 7.2), V3(2.8, 2.8, 4.6), V3(0, 2.4, -8.0), V3(-1.2, 3.2, -9.0), eio(k), {
      fov: 46, aperture: 0.0006, bloom: 0.38 + fl * 0.4, warm: -0.10, sat: 0.78, contrast: 1.18, shake: 0.045, roll: -0.04, t,
    });
    blit();
  }, 'storm');

  add('s06b', 40.40, 'Close-up of farmer looking up in worry', (lt, d, t, blit) => {
    hideCast();
    const k = clamp(lt / d);
    const fl = Math.abs(lt - 0.95) < 0.09 ? 0.55 : 0;
    farmer.group.visible = true;
    farmer.at(0, 0.24, 0).rotY(0.12).set({
      mood: 'worried', headPitch: -10, headYaw: -6, lean: -3,
      armL: [28, 10, 58], armR: [68, 16, 65], blink: blink(t, 0.5),
    });
    HP.update(t, {});
    PS.update(t, { mood: 'cyclone', waterLevel: 0.14, grow: 1.15, ripen: 0, wind: 1.4, rain: 1.3, flash: fl, rainCenter: V3(0, 0, 0) });
    // Gently keep directional light illuminating the farmer's worried face
    PS.sun.position.set(16, 22, 24); PS.sun.intensity = 1.65 + fl * 1.1;
    shoot(PS.scene, V3(0.42, 1.54, 2.25), V3(-0.20, 1.60, 1.72), V3(0, 1.50, 0), V3(0, 1.54, 0), eio(k), {
      fov: 34, focus: 2.0, aperture: 0.0020, maxblur: 0.008, bloom: 0.22 + fl * 0.18, warm: -0.09, sat: 0.80, contrast: 1.16, shake: 0.018, t,
    });
    blit();
  }, 'cut');

  add('s06c', 42.60, 'Lightning reveals violently swaying paddy at risk', (lt, d, t, blit) => {
    hideCast();
    const k = clamp(lt / d);
    const fl = (Math.abs(lt - 0.45) < 0.12 || Math.abs(lt - 1.55) < 0.16) ? 1.0 : 0;
    HP.update(t, {});
    PS.update(t, { mood: 'cyclone', waterLevel: 0.16, grow: 1.12, ripen: 0, wind: 1.65, rain: 1.35, flash: fl, rainCenter: V3(0, 0, -4) });
    shoot(PS.scene, V3(4.2, 0.95, 4.8), V3(-2.6, 1.55, 2.2), V3(0, 0.4, -4.5), V3(-0.8, 0.5, -5.8), eio(k), {
      fov: 42, focus: 6.0, aperture: 0.001, bloom: 0.42 + fl * 0.55, warm: -0.12, sat: 0.72, contrast: 1.22, shake: 0.055, roll: 0.05, t,
    });
    blit();
  }, 'storm');

  // ═══════════════════════════════════════════════════════════════════
  // SCENE 7 (44.80–51.40s): GOLDEN HARVEST (relief — MUST BE RIPE GOLD!)
  // ═══════════════════════════════════════════════════════════════════
  add('s07a', 44.80, 'Storm breaks, warm light floods RIPE GOLDEN-YELLOW paddy', (lt, d, t, blit) => {
    hideCast();
    const k = clamp(lt / d);
    HP.update(t, { showShafts: 0.75, showDust: 0.85 });
    // CRITICAL CONTINUITY: ripen = 1.0 (rich golden-yellow, NOT green!)
    PS.update(t, { mood: 'golden', waterLevel: -0.09, grow: 1.18, ripen: 1.0, wind: 0.24, rain: 0, dry: 0 });
    shoot(PS.scene, V3(-4.2, 1.6, 6.8), V3(2.4, 2.8, 3.6), V3(0, 0.65, -4.5), V3(0.4, 0.85, -6.5), eio(k), {
      fov: 40, focus: 7.0, aperture: 0.001, bloom: 0.50, warm: 0.08, sat: 1.28, tealGold: 0.40, t,
    });
    blit();
    drawSunFlare(0.24, 0.18, 0.55);
  }, 'leak');

  add('s07b', 46.80, 'Backlit group harvesting golden paddy with sickles + grain dust', (lt, d, t, blit) => {
    hideCast();
    const k = clamp(lt / d);
    const cutSwing = Math.sin(t * 5.2) * 24;
    farmer.group.visible = true; amma.group.visible = true; worker.group.visible = true;
    farmer.at(-0.95, 0.0, -2.8).rotY(0.48).set({
      mood: 'happy', bend: 0.45, armL: [62, 14, 34], armR: [56 + cutSwing, 20, 28], holdL: 'sheaf', holdR: 'sickle',
    });
    amma.at(0.65, 0.0, -3.4).rotY(-0.38).set({
      mood: 'happy', bend: 0.35, armL: [72, 16, 48], armR: [66 - cutSwing * 0.7, 18, 22], holdL: 'sheaf', holdR: 'sickle',
    });
    worker.at(2.05, 0.0, -4.2).rotY(-0.62).set({
      mood: 'proud', armL: [95, 22, 42], armR: [95, 22, 42], holdR: 'sheaf',
    });
    HP.update(t, { showShafts: 0.68, showDust: 1.0 });
    PS.update(t, { mood: 'golden', waterLevel: -0.09, grow: 1.18, ripen: 1.0, wind: 0.20, rain: 0 });
    shoot(PS.scene, V3(-2.6, 1.25, 0.6), V3(1.8, 1.38, 0.2), V3(0, 0.92, -3.2), V3(0.3, 0.96, -3.4), eio(k), {
      fov: 35, focus: 3.6, aperture: 0.0020, maxblur: 0.009, bloom: 0.48, warm: 0.09, sat: 1.26, tealGold: 0.40, t,
    });
    blit();
    drawSunFlare(0.20, 0.16, 0.48);
  }, 'cut');

  add('s07c', 49.00, 'Sankranti village celebration: sacks, cheering boy, thatched house, rangoli', (lt, d, t, blit) => {
    hideCast();
    const k = clamp(lt / d);
    worker.group.visible = true; kid.group.visible = true; amma.group.visible = true; elder.group.visible = true;
    worker.at(-1.8 + k * 0.9, 0.22, -3.2).rotY(0.65).set({
      mood: 'happy', walk: t * 6.5, armL: [110, 14, 52], armR: [115, 16, 48], holdR: 'sack',
    });
    kid.at(0.15, 0.26, -2.5).rotY(0.05).set({
      mood: 'laugh', armL: [152 + Math.sin(t * 9) * 14, 28, 12], armR: [152 - Math.sin(t * 9) * 14, 28, 12], walk: t * 10,
    });
    amma.at(1.45, 0.24, -3.4).rotY(-0.45).set({
      mood: 'happy', armL: [42, 16, 48], armR: [88, 22, 32], holdL: 'sheaf',
    });
    elder.at(-0.7, 0.24, -4.1).rotY(0.18).set({
      mood: 'proud', armL: [24, 12, 32], armR: [112, 20, 22],
    });
    HP.update(t, { showShafts: 0.55, showDust: 0.65, showVillage: true });
    PS.update(t, { mood: 'golden', waterLevel: -0.09, grow: 1.05, ripen: 1.0, wind: 0.12 });
    shoot(PS.scene, V3(-1.4, 1.85, 2.8), V3(1.2, 1.48, 1.6), V3(0, 1.05, -3.6), V3(0, 1.15, -3.8), eio(k), {
      fov: 40, focus: 5.2, aperture: 0.0014, maxblur: 0.007, bloom: 0.44, warm: 0.09, sat: 1.24, t,
    });
    blit();
  }, 'leak');

  // ═══════════════════════════════════════════════════════════════════
  // SCENE 8 (51.40–56.60s): A BREATH OF REST (calm, intimate dawn)
  // ═══════════════════════════════════════════════════════════════════
  add('s08a', 51.40, 'Quiet dawn: farmer sits at field edge with tea', (lt, d, t, blit) => {
    hideCast();
    const k = clamp(lt / d);
    farmer.group.visible = true;
    farmer.at(-0.35, 0.24, 0.0).rotY(0.35).set({
      mood: 'calm', sit: 0.92, headPitch: -4, headYaw: 10,
      armL: [24, 14, 48], armR: [56, 12, 68], holdR: 'tea', blink: blink(t, 0.4),
    });
    HP.update(t, { showShafts: 0.35 });
    PS.update(t, { mood: 'mist', waterLevel: -0.10, grow: 0.14, ripen: 0.85, wind: 0.06, mist: 0.45 });
    shoot(PS.scene, V3(-2.4, 1.18, 2.4), V3(-1.4, 1.12, 1.95), V3(-0.35, 0.95, 0), V3(-0.2, 0.98, -0.4), eio(k), {
      fov: 34, focus: 2.5, aperture: 0.0020, maxblur: 0.008, bloom: 0.36, warm: 0.04, sat: 1.10, t,
    });
    blit();
  }, 'cut');

  add('s08b', 54.00, 'Elder puts hand on shoulder, points to glinting canal horizon', (lt, d, t, blit) => {
    hideCast();
    const k = clamp(lt / d);
    farmer.group.visible = true; elder.group.visible = true;
    farmer.at(-0.35, 0.24, 0.0).rotY(0.45).set({
      mood: 'awe', sit: 0.92, headYaw: 28, headPitch: -6,
      armL: [20, 12, 42], armR: [48, 12, 62], holdR: 'tea',
    });
    elder.at(-1.05, 0.24, -0.22).rotY(0.65).set({
      mood: 'proud', lean: 8, headYaw: 16,
      armR: [44, 22, 26], // reassuring hand toward farmer's shoulder
      armL: [88, 12, 12], // pointing toward the glinting horizon canal!
    });
    HP.update(t, { showShafts: 0.52 });
    PS.update(t, { mood: 'mist', waterLevel: 0.04, grow: 0.14, ripen: 0.85, wind: 0.08, mist: 0.35, inletFlow: 0.65 });
    shoot(PS.scene, V3(1.1, 1.32, 2.35), V3(1.85, 1.38, 1.95), V3(-0.6, 1.12, -0.1), V3(-0.4, 1.16, -0.3), eio(k), {
      fov: 35, focus: 2.8, aperture: 0.0018, maxblur: 0.008, bloom: 0.40, warm: 0.05, sat: 1.14, t,
    });
    blit();
    drawSunFlare(0.75, 0.24, 0.38);
  }, 'cut');

  // ═══════════════════════════════════════════════════════════════════
  // SCENE 9 (56.60–64.80s): DALWA BEGINS (second chance — clear blue sky)
  // ═══════════════════════════════════════════════════════════════════
  add('s09a', 56.60, 'Drone along gentle canal, small gates opening in rhythm', (lt, d, t, blit) => {
    const k = clamp(lt / d);
    DS.update(t, { dalwaSeq: lerp(0.05, 1.15, eio(k)), ripen: 0, skyMode: 'dalwa' });
    shoot(DS.scene, V3(-7.5, 14, 42), V3(5.5, 16, 10), V3(0, 0, 16), V3(0, 0, -18), eio(k), {
      fov: 42, aperture: 0, bloom: 0.34, warm: 0.02, sat: 1.24, tealGold: 0.28, t,
    });
    blit();
  }, 'leak');

  add('s09b', 59.80, 'New green Dalwa seedlings under crisp cloudless blue sky', (lt, d, t, blit) => {
    hideCast();
    const k = clamp(lt / d);
    HP.update(t, { showShafts: 0.25 });
    PS.update(t, { mood: 'sunlit', waterLevel: 0.08, grow: lerp(0.28, 0.72, eio(k)), ripen: 0, wind: 0.12, inletFlow: 0.85 });
    shoot(PS.scene, V3(-2.2, 0.78, 3.8), V3(1.8, 1.12, 1.8), V3(0, 0.25, -3.5), V3(0.4, 0.38, -5.2), eio(k), {
      fov: 38, focus: 4.5, aperture: 0.0016, maxblur: 0.008, bloom: 0.34, warm: 0.02, sat: 1.26, t,
    });
    blit();
  }, 'cut');

  add('s09c', 62.40, 'Farmers smiling with pure relief under clear blue sky', (lt, d, t, blit) => {
    hideCast();
    const k = clamp(lt / d);
    farmer.group.visible = true; amma.group.visible = true; youth.group.visible = true;
    farmer.at(-0.75, 0.24, 0).rotY(0.22).set({
      mood: 'happy', headPitch: -10, armL: [20, 14, 24], armR: [58, 22, 42], blink: blink(t, 0.2),
    });
    amma.at(0.55, 0.24, -0.35).rotY(-0.18).set({
      mood: 'laugh', headPitch: -8, armL: [62, 18, 38], armR: [28, 16, 30], holdL: 'seedling', blink: blink(t, 1.1),
    });
    youth.at(1.75, 0.24, -0.75).rotY(-0.36).set({
      mood: 'proud', headPitch: -12, armL: [115, 24, 25], armR: [22, 14, 28],
    });
    HP.update(t, { showShafts: 0.30 });
    PS.update(t, { mood: 'sunlit', waterLevel: 0.08, grow: 0.85, ripen: 0, wind: 0.10 });
    shoot(PS.scene, V3(-1.4, 1.38, 3.6), V3(1.1, 1.48, 3.1), V3(0.2, 1.28, -0.2), V3(0.3, 1.32, -0.3), eio(k), {
      fov: 36, focus: 3.5, aperture: 0.0018, maxblur: 0.008, bloom: 0.34, warm: 0.03, sat: 1.24, t,
    });
    blit();
  }, 'cut');

  // ═══════════════════════════════════════════════════════════════════
  // SCENE 10 (64.80–73.20s): SECOND HARVEST (pride + golden heaps + flare)
  // ═══════════════════════════════════════════════════════════════════
  add('s10a', 64.80, 'Bright summer sun, bumper golden Dalwa crop & glowing heaps', (lt, d, t, blit) => {
    hideCast();
    const k = clamp(lt / d);
    HP.update(t, { showShafts: 0.72, showDust: 0.9, showHeaps: true });
    PS.update(t, { mood: 'golden', waterLevel: -0.09, grow: 1.26, ripen: 1.0, wind: 0.16 });
    shoot(PS.scene, V3(-3.8, 1.8, 4.6), V3(2.8, 2.9, 1.8), V3(0, 1.1, -5.5), V3(0.2, 1.25, -6.2), eio(k), {
      fov: 40, focus: 7.2, aperture: 0.001, bloom: 0.54, warm: 0.09, sat: 1.28, tealGold: 0.42, t,
    });
    blit();
    drawSunFlare(0.22, 0.16, 0.62);
  }, 'leak');

  add('s10b', 67.60, 'Hero low-angle slow-mo: worker lifts golden grain basket against sun', (lt, d, t, blit) => {
    hideCast();
    const k = clamp(lt / d);
    const lift = eio(clamp(k * 1.1));
    worker.group.visible = true;
    worker.at(0, 0.24, 0).rotY(0.12).set({
      mood: 'proud', headPitch: -12,
      armL: [lerp(115, 158, lift), 14, lerp(48, 16, lift)],
      armR: [lerp(115, 158, lift), 14, lerp(48, 16, lift)],
      holdR: 'basket',
    });
    HP.update(t, { showShafts: 0.65, showDust: 0.85, showHeaps: true });
    PS.update(t, { mood: 'golden', waterLevel: -0.09, grow: 1.12, ripen: 1.0, wind: 0.14 });
    // Keep camera cleanly above the foreground paddy row so zero stalks block the lens!
    shoot(PS.scene, V3(-0.85, 1.32, 3.25), V3(0.65, 1.45, 2.65), V3(0, 1.45, 0), V3(0, 1.72, 0), eio(k), {
      fov: 38, focus: 3.0, aperture: 0.0014, maxblur: 0.006, bloom: 0.38, warm: 0.08, sat: 1.24, t,
    });
    blit();
    drawSunFlare(0.32, 0.18, 0.45);
  }, 'cut');

  add('s10c', 70.40, 'Farmer and wife share proud look, hands full of golden grain', (lt, d, t, blit) => {
    hideCast();
    const k = clamp(lt / d);
    farmer.group.visible = true; amma.group.visible = true;
    farmer.at(-0.38, 0.24, 0).rotY(0.36).set({
      mood: 'proud', headYaw: 14, headPitch: 4,
      armL: [52, 10, 62], armR: [58, 10, 66], holdL: 'grain', holdR: 'grain', blink: blink(t, 0.3),
    });
    amma.at(0.38, 0.24, 0.06).rotY(-0.36).set({
      mood: 'happy', headYaw: -16, headPitch: 4,
      armL: [56, 10, 64], armR: [54, 10, 62], holdL: 'grain', holdR: 'grain', blink: blink(t, 1.5),
    });
    HP.update(t, { showShafts: 0.55, showDust: 0.8, showHeaps: true });
    PS.update(t, { mood: 'golden', waterLevel: -0.09, grow: 1.15, ripen: 1.0, wind: 0.12 });
    shoot(PS.scene, V3(-0.35, 1.42, 2.85), V3(0.35, 1.48, 2.38), V3(0, 1.30, 0), V3(0, 1.34, 0), eio(k), {
      fov: 34, focus: 2.6, aperture: 0.0018, maxblur: 0.008, bloom: 0.36, warm: 0.08, sat: 1.24, t,
    });
    blit();
    drawSunFlare(0.20, 0.18, 0.32);
  }, 'cut');

  // ═══════════════════════════════════════════════════════════════════
  // SCENE 11 (73.20–82.60s): THE CYCLE (full-circle drone morph + grain macro)
  // ═══════════════════════════════════════════════════════════════════
  add('s11a', 73.20, 'Continuous drone rise: seamless seasonal morph across delta', (lt, d, t, blit) => {
    const k = clamp(lt / d);
    // Morph through rain (0–0.25) → green (0.25–0.5) → gold (0.5–0.75) → sunny green jewel (0.75–1.0)!
    let skyMode = 'monsoon', rain = 0, ripen = 0;
    if (k < 0.25) {
      skyMode = 'monsoon'; rain = 1 - k * 4; ripen = 0;
    } else if (k < 0.50) {
      skyMode = 'golden'; rain = 0; ripen = (k - 0.25) * 4;
    } else if (k < 0.75) {
      skyMode = 'dalwa'; rain = 0; ripen = 1 - (k - 0.50) * 4;
    } else {
      skyMode = 'golden'; rain = 0; ripen = 0.25 * Math.sin((k - 0.75) * 4 * Math.PI);
    }
    DS.update(t, { floodWave: 1.0, ripen, skyMode, rain });
    shoot(DS.scene, V3(-14, 18, 36), V3(12, 46, -12), V3(0, 0, 6), V3(0, 0, -28), eio(k), {
      fov: 46, aperture: 0, bloom: 0.44, warm: skyMode === 'monsoon' ? -0.05 : 0.06, sat: 1.28, tealGold: 0.40, t,
    });
    blit();
    if (skyMode !== 'monsoon') drawSunFlare(0.25, 0.15, 0.36);
  }, 'leak');

  add('s11b', 80.20, 'Match cut: hero rice grain tumbles into macro close-up', (lt, d, t, blit) => {
    const k = clamp(lt / d);
    MS.update(t, 'grain', eio(k));
    shoot(MS.scene, V3(0, 0.06, 1.85), V3(0, 0.0, 1.28), V3(0, 0, 0), V3(0, 0, 0.05), eio(k), {
      fov: 32, focus: 1.45, aperture: 0.0022, maxblur: 0.009, bloom: 0.24, bloomThreshold: 0.90, warm: 0.08, sat: 1.22, t,
    });
    blit();
  }, 'leak');

  // ═══════════════════════════════════════════════════════════════════
  // SCENE 12 (82.60–89.67s): ON YOUR PLATE (centred banana-leaf payoff + 1.5s end card)
  // ═══════════════════════════════════════════════════════════════════
  add('s12a', 82.60, 'Match cut to centred steaming rice on banana leaf + slow push-in', (lt, d, t, blit) => {
    const k = clamp(lt / d);
    PL.update(t);
    // Perfectly centred steaming plate in middle of 9:16 frame, crisp grains, open golden-green bokeh paddy behind!
    shoot(PL.scene, V3(0.0, 0.58, 1.48), V3(0.0, 0.46, 1.16), V3(0, 0.08, 0), V3(0, 0.09, 0), eio(k), {
      fov: 36, focus: 1.35, aperture: 0.0022, maxblur: 0.009, bloom: 0.14, bloomThreshold: 0.94, exposure: 0.92, warm: 0.05, sat: 1.22, tealGold: 0.34, t,
    });
    blit();
  }, 'flash');

  add('s12b', 85.40, 'Gentle pull-back revealing smiling farmer family behind centred plate', (lt, d, t, blit) => {
    const k = clamp(lt / d);
    PL.update(t);
    shoot(PL.scene, V3(0.0, 0.46, 1.16), V3(0.0, 0.52, 1.72), V3(0, 0.09, 0), V3(0, 0.24, -0.45), eio(k), {
      fov: 38, focus: 1.65, aperture: 0.0018, maxblur: 0.008, bloom: 0.14, bloomThreshold: 0.94, exposure: 0.92, warm: 0.06, sat: 1.22, tealGold: 0.36, t,
    });
    blit();
  }, 'cut');

  add('s12c', 88.15, 'Clean 1.5s cinematic title end card', (lt, d, t) => {
    const k = clamp(lt / 0.45);
    const gr = ctx.createRadialGradient(CW / 2, CH * 0.46, 40, CW / 2, CH * 0.5, CH * 0.72);
    gr.addColorStop(0, '#163038');
    gr.addColorStop(0.55, '#0B181E');
    gr.addColorStop(1, '#050A0D');
    ctx.fillStyle = gr; ctx.fillRect(0, 0, CW, CH);

    ctx.save();
    ctx.globalAlpha = eio(k);
    ctx.translate(CW / 2, CH * 0.47);
    const sc = 0.92 + 0.08 * softBack(k);
    ctx.scale(sc, sc);
    // Subtle golden rice-grain emblem
    ctx.fillStyle = '#F5B838';
    ctx.beginPath(); ctx.ellipse(0, -110, 12, 26, -0.35, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(22, -104, 12, 26, 0.35, 0, Math.PI * 2); ctx.fill();
    // Title
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '900 76px Inter';
    ctx.fillStyle = '#FFF9EC';
    ctx.fillText('KONASEEMA', 0, -10);
    ctx.font = '800 34px Inter';
    ctx.fillStyle = '#FF9A2E';
    ctx.fillText('THOLAKARI  ·  DALWA', 0, 62);
    ctx.restore();
  }, 'leak');

  return { shots: S, cues };
}
