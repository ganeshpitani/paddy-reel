// Floating 3D labels that never break: every frame, measure each label's FULL-SIZE screen rectangle (after the pop
// spring settles) and, only if needed, (1) scale it up until it is readable, (2) scale it down if it is too wide / tall,
// (3) slide it in the camera plane back inside the safe area (off the frame edges and out of the caption band),
// (4) drop it below any label already placed this frame so two labels never stack on top of each other.
// Labels that already sit inside the safe area are left exactly where the shot put them.
//
// Born from Cotton Dora v2 -> v3: "the great famine", SIR ARTHUR COTTON, ISUKA, KALLANAI, "IDI DABBU WASTE!" ran off the
// frame edge, 1852 was off screen, TAMIL NADU / STILL STANDING were unreadably small, DOWLESWARAM sat on top of 1847.
//
// Usage (shots.js):
//   const FIT = makeLabelFitter(cam);                 // once, after the camera exists
//   const pop = (obj, k, base = 1) => { ...; obj.userData.popK = Math.max(0.001, k); return obj; };   // pop() MUST record popK
//   in shoot(): after cam.lookAt / roll / shake + cam.updateMatrixWorld():
//     FIT.begin(); labels.forEach((b) => { if (b.visible && b.parent === scene) { b.rotation.y = faceYaw(b); FIT.fit(b); } });
// Labels are WD.board() groups (child[0] = the PlaneGeometry mesh). Props held by people (a plan, a sign on a post)
// should NOT go through the fitter - skip them (pass { skip: true } in board userData or leave them out of the list).
// Shots must set label position + scale every frame (pop(...).position.set(...)), so nudges never accumulate.
import * as THREE from 'three';

export const SAFE = { x0: 84, x1: 996, y0: 135, y1: 1340, minH: 108, maxH: 200, maxW: 640, gap: 18, W: 1080, H: 1920 };

export function makeLabelFitter(cam, opts = {}) {
  const S = { ...SAFE, ...opts };
  const _v = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3(), _f = new THREE.Vector3();
  let placed = [];
  const rect = (b, m, gp) => {
    b.updateMatrixWorld(true); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      _v.set((sx * gp.width) / 2, (sy * gp.height) / 2, 0).applyMatrix4(m.matrixWorld).project(cam);
      const px = ((_v.x + 1) / 2) * S.W, py = ((1 - _v.y) / 2) * S.H;
      x0 = Math.min(x0, px); x1 = Math.max(x1, px); y0 = Math.min(y0, py); y1 = Math.max(y1, py);
    }
    const k = b.userData.popK || 1, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, hw = (x1 - x0) / 2 / k, hh = (y1 - y0) / 2 / k;
    return { w: hw * 2, h: hh * 2, x0: cx - hw, x1: cx + hw, y0: cy - hh, y1: cy + hh };
  };
  return {
    begin() { placed = []; },
    /** fit one label; returns the final full-size screen rect (or null if behind the camera / not a board) */
    fit(b) {
      const m = b.children[0], gp = m?.geometry?.parameters; if (!gp || b.userData.skip) return null;
      b.getWorldPosition(_v); cam.getWorldDirection(_f); const dz = _v.sub(cam.position).dot(_f); if (dz <= 0.1) return null;
      let r = rect(b, m, gp);
      const up = Math.max(1, S.minH / r.h), s = up * Math.min(1, S.maxW / (r.w * up), (S.maxH || (S.y1 - S.y0)) / (r.h * up));
      if (Math.abs(s - 1) > 0.01) { b.scale.multiplyScalar(s); r = rect(b, m, gp); }
      const dx = r.x0 < S.x0 ? S.x0 - r.x0 : r.x1 > S.x1 ? S.x1 - r.x1 : 0;
      let dy = r.y0 < S.y0 ? S.y0 - r.y0 : r.y1 > S.y1 ? S.y1 - r.y1 : 0;
      for (const q of placed) if (r.x0 + dx < q.x1 && r.x1 + dx > q.x0 && r.y0 + dy < q.y1 + S.gap && r.y1 + dy > q.y0) dy = q.y1 + S.gap - r.y0;
      const out = { x0: r.x0 + dx, x1: r.x1 + dx, y0: r.y0 + dy, y1: r.y1 + dy }; placed.push(out);
      if (dx || dy) {
        const wpp = (2 * dz * Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2)) / S.H;   // world units per pixel at the label's depth
        _r.set(1, 0, 0).applyQuaternion(cam.quaternion); _u.set(0, 1, 0).applyQuaternion(cam.quaternion);
        b.position.addScaledVector(_r, dx * wpp).addScaledVector(_u, -dy * wpp);
      }
      return out;
    },
  };
}
