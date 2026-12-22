/* ============================================================
   physics.js — rigid-body-ish physics for the things that can fly:
   parked cars and traffic thrown by blasts, rammed by your car or
   rocked by heavy shots; they tumble, bounce off the ground and the
   walls, knock into each other and settle on their wheels (or their
   roof). Also the snow kicker ramps you can jump cars off.
   ============================================================ */

export function createPhysics(C) {
  const { THREE, scene, gTerrain, boxes, rand, sfx, camera } = C;
  const GRAV = 15;
  const bodies = [];                       // awake bodies
  const _q = new THREE.Quaternion(), _e = new THREE.Euler(0, 0, 0, 'YXZ'), _m = new THREE.Matrix4(), _c = new THREE.Vector3();
  const wrapPi = (a) => Math.atan2(Math.sin(a), Math.cos(a));

  /* ---------- snow kicker ramps (part of the walkable ground) ---------- */
  const ramps = [], rampGrid = new Map(), CELL = 16;
  // sizes: length, width, lip height
  const SIZES = { yard: [12, 5.2, 2.4], big: [14, 6, 3.1], huge: [19, 7.5, 4.6] };
  function rampLocal(r, x, z) {
    const dx = x - r.x, dz = z - r.z, u = dx * r.fx + dz * r.fz + r.L / 2, v = dx * r.fz - dz * r.fx;
    if (u <= 0 || u >= r.L || Math.abs(v) >= r.W / 2) return 0;
    const side = Math.min(1, (r.W / 2 - Math.abs(v)) / r.edge);
    return r.H * Math.pow(u / r.L, 1.6) * side;
  }
  function rampH(x, z) {
    const list = rampGrid.get(Math.floor(x / CELL) * 4099 + Math.floor(z / CELL)); if (!list) return 0;
    let h = 0; for (const r of list) { const k = rampLocal(r, x, z); if (k > h) h = k; } return h;
  }
  const iceMat = new THREE.MeshLambertMaterial({ color: 0xa9c4e6, emissive: 0x18243a });
  const allPos = [], allIdx = [], flagParts = [];
  // after the ramps are placed: one mesh for all the ramps, one for all the flags
  function finishRamps() {
    if (allPos.length) { const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(allPos, 3)); geo.setIndex(allIdx); geo.computeVertexNormals(); const m = new THREE.Mesh(geo, iceMat); m.receiveShadow = true; scene.add(m); }
    if (flagParts.length) {
      const pos = [], nor = [], col = [], c = new THREE.Color();
      for (const [g0, hex] of flagParts) { const g = g0.index ? g0.toNonIndexed() : g0; c.setHex(hex); pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); for (let k = 0; k < g.attributes.position.count; k++) col.push(c.r, c.g, c.b); }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      scene.add(new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })));
    }
  }
  function addRamp(x, z, yaw, size = 'big') {
    const [RL, RW, RH] = SIZES[size] || SIZES.big;
    const r = { x, z, yaw, size, fx: Math.sin(yaw), fz: Math.cos(yaw), L: RL, W: RW, H: RH, edge: RH * 0.5 };
    ramps.push(r);
    const rad = RL / 2 + 1;
    for (let gx = Math.floor((x - rad) / CELL); gx <= Math.floor((x + rad) / CELL); gx++)
      for (let gz = Math.floor((z - rad) / CELL); gz <= Math.floor((z + rad) / CELL); gz++) {
        const k = gx * 4099 + gz; if (!rampGrid.has(k)) rampGrid.set(k, []); rampGrid.get(k).push(r);
      }
    // a mesh that follows the height function exactly, plus a vertical lip at the back
    const NU = Math.round(RL * 2), NV = 10, pos = [], idx = [];
    const P = (u, v, top) => { const wx = x + r.fx * (u - RL / 2) + r.fz * v, wz = z + r.fz * (u - RL / 2) - r.fx * v; return [wx, gTerrain(wx, wz) + (top ? rampLocal(r, wx, wz) : 0) + 0.01, wz]; };
    for (let i = 0; i <= NU; i++) for (let j = 0; j <= NV; j++) pos.push(...P(Math.min(RL - 0.001, i / NU * RL), (j / NV - 0.5) * (RW - 0.001), true));
    for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) { const a = i * (NV + 1) + j, b = a + NV + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
    const base = pos.length / 3;   // back face
    for (let j = 0; j <= NV; j++) { const v = (j / NV - 0.5) * (RW - 0.001); pos.push(...P(RL - 0.001, v, true), ...P(RL - 0.001, v, false)); }
    for (let j = 0; j < NV; j++) { const a = base + j * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    const off = allPos.length / 3; allPos.push(...pos); for (const k of idx) allIdx.push(k + off);
    // little red flags on the lip, like the kids put there
    for (const s of [-1, 1]) {
      const [px, py, pz] = P(RL - 0.25, s * (RW / 2 - 0.25), true);
      const ph = size === 'huge' ? 2.2 : 1.6;
      const pole = new THREE.CylinderGeometry(0.035, 0.035, ph, 5); pole.translate(px, py + ph / 2, pz); flagParts.push([pole, 0x5a4030]);
      const fl = new THREE.PlaneGeometry(0.6, 0.38); fl.rotateY(yaw + Math.PI / 2); fl.translate(px + r.fz * 0.3 * s, py + ph - 0.2, pz - r.fx * 0.3 * s); flagParts.push([fl, size === 'huge' ? 0xf0c43a : 0xd02a4a]);
    }
    return r;
  }

  /* ---------- bodies ---------- */
  // dims: L (length, along local z), W, H; the mesh origin sits at the bottom centre of the car
  function makeBody(o) {
    const m = o.obj; _e.setFromQuaternion(m.quaternion, 'YXZ'); m.rotation.order = 'YXZ'; _c.set(0, o.H / 2, 0).applyQuaternion(m.quaternion);   // start from however it's lying now
    const b = Object.assign({ x: m.position.x + _c.x, z: m.position.z + _c.z, y: m.position.y + _c.y, vx: 0, vy: 0, vz: 0, yaw: _e.y, pitch: _e.x, roll: _e.z, wy: 0, wp: 0, wr: 0, rest: 0, age: 0, air: true }, o);
    bodies.push(b); return b;
  }
  function wake(o) { return bodies.find((b) => b.obj === o.obj) || makeBody(o); }
  // velocity change (m/s) plus some spin
  function kick(o, vx, vy, vz, spin = 1) {
    const b = wake(o); b.vx += vx; b.vy += vy; b.vz += vz; b.rest = 0; b.air = true;
    const sp = Math.hypot(b.vx, b.vy, b.vz); if (sp > 22) { const k = 22 / sp; b.vx *= k; b.vy *= k; b.vz *= k; }   // stacked blasts can't launch a car into orbit
    const s = spin * Math.min(1, Math.hypot(vx, vy, vz) / 6);
    b.wp += rand(-3, 3) * s; b.wr += rand(-4, 4) * s; b.wy += rand(-2, 2) * s;
    if (o.onWake) o.onWake(b);
    return b;
  }
  // a small rock on the suspension, without lifting the car
  function wobble(o, dir, amt) {
    if (o.tv) return;   // moving traffic shrugs off small hits
    const b = wake(o); b.rest = 0;
    const fx = Math.sin(b.yaw), fz = Math.cos(b.yaw), lat = dir.x * fz - dir.z * fx, lon = dir.x * fx + dir.z * fz;
    b.wr += lat * amt * 0.5; b.wp -= lon * amt * 0.3; b.vx += dir.x * amt * 0.08; b.vz += dir.z * amt * 0.08;
    if (o.onWake) o.onWake(b);
  }
  // world-space extent below the centre (for an oriented box)
  function downExtent(b) {
    _e.set(b.pitch, b.yaw, b.roll); _m.makeRotationFromEuler(_e); const e = _m.elements;
    return Math.abs(e[1]) * b.W / 2 + Math.abs(e[5]) * b.H / 2 + Math.abs(e[9]) * b.L / 2;
  }
  function settleAngle(a) { const n = wrapPi(a); return Math.abs(n) > Math.PI / 2 ? (n > 0 ? Math.PI : -Math.PI) : 0; }

  function step(dt, gh) {
    for (let i = bodies.length - 1; i >= 0; i--) {
      const b = bodies[i]; b.age += dt;
      b.vy -= GRAV * dt;
      b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
      b.pitch += b.wp * dt; b.roll += b.wr * dt; b.yaw += b.wy * dt;
      // walls: push out of building footprints and bounce off them
      for (const bx of boxes) {
        const hw = Math.max(b.W, b.L) * 0.45;
        if (b.x > bx[0] - hw && b.x < bx[1] + hw && b.z > bx[2] - hw && b.z < bx[3] + hw && b.y - b.H / 2 < bx[4]) {
          const dl = b.x - (bx[0] - hw), dr = bx[1] + hw - b.x, dn = b.z - (bx[2] - hw), df = bx[3] + hw - b.z, mn = Math.min(dl, dr, dn, df);
          if (mn === dl) { b.x = bx[0] - hw; b.vx = -Math.abs(b.vx) * 0.35; } else if (mn === dr) { b.x = bx[1] + hw; b.vx = Math.abs(b.vx) * 0.35; }
          else if (mn === dn) { b.z = bx[2] - hw; b.vz = -Math.abs(b.vz) * 0.35; } else { b.z = bx[3] + hw; b.vz = Math.abs(b.vz) * 0.35; }
          if (Math.hypot(b.vx, b.vz) > 3) clank(b, 0.6);
          b.wy += rand(-1, 1);
        }
      }
      // ground
      const g = gh(b.x, b.z), ext = downExtent(b);
      if (b.y - ext <= g) {
        const imp = -b.vy;
        b.y = g + ext;
        if (imp > 2.5) { b.vy = imp * 0.32; clank(b, Math.min(1, imp / 12)); b.wp += rand(-1, 1) * imp * 0.12; b.wr += rand(-1, 1) * imp * 0.15; }
        else b.vy = Math.max(0, b.vy);
        const fr = Math.exp(-dt * 2.2); b.vx *= fr; b.vz *= fr;
        // gravity tips it over onto its wheels or its roof
        const tp = settleAngle(b.pitch), tr = settleAngle(b.roll);
        b.wp += wrapPi(tp - b.pitch) * 28 * dt; b.wr += wrapPi(tr - b.roll) * 28 * dt;
        const ad = Math.exp(-dt * 5); b.wp *= ad; b.wr *= ad; b.wy *= Math.exp(-dt * 3);
        b.air = false;
      } else b.air = true;
      // bodies knock into each other
      for (const o of bodies) if (o !== b) {
        const dx = o.x - b.x, dz = o.z - b.z, dy = o.y - b.y, rr = (b.W + o.W) * 0.55;
        if (Math.abs(dy) < (b.H + o.H) / 2 && dx * dx + dz * dz < rr * rr) {
          const d = Math.hypot(dx, dz) || 0.01, nx = dx / d, nz = dz / d, rv = (o.vx - b.vx) * nx + (o.vz - b.vz) * nz;
          const push = (rr - d) / 2; b.x -= nx * push; b.z -= nz * push; o.x += nx * push; o.z += nz * push;
          if (rv < 0) { b.vx += nx * rv * 0.6; b.vz += nz * rv * 0.6; o.vx -= nx * rv * 0.6; o.vz -= nz * rv * 0.6; o.rest = 0; }
        }
      }
      if (b.onCollide) b.onCollide(b);
      // put the mesh where the body is (rotating about the body's centre)
      _e.set(b.pitch, b.yaw, b.roll); _q.setFromEuler(_e);
      _c.set(0, b.H / 2, 0).applyQuaternion(_q);
      b.obj.position.set(b.x - _c.x, b.y - _c.y, b.z - _c.z); b.obj.rotation.copy(_e);
      if (b.onMove) b.onMove(b);
      // fall asleep once it's lying still
      const still = !b.air && Math.hypot(b.vx, b.vy, b.vz) < 0.4 && Math.abs(b.wp) + Math.abs(b.wr) + Math.abs(b.wy) < 0.4;
      b.rest = still ? b.rest + dt : 0;
      if (b.rest > 0.6 || b.age > 40) {
        b.pitch = settleAngle(b.pitch); b.roll = settleAngle(b.roll); b.y = gh(b.x, b.z) + b.H / 2;
        _e.set(b.pitch, b.yaw, b.roll); _q.setFromEuler(_e); _c.set(0, b.H / 2, 0).applyQuaternion(_q);
        b.obj.position.set(b.x - _c.x, b.y - _c.y, b.z - _c.z); b.obj.rotation.copy(_e);
        bodies.splice(i, 1); if (b.onMove) b.onMove(b); if (b.onSleep) b.onSleep(b);
      }
    }
  }
  function clank(b, k) {
    if (!sfx || !camera) return;
    const d = Math.hypot(b.x - camera.position.x, b.z - camera.position.z); if (d > 45) return;
    if (sfx.crash) sfx.crash(k * (1 - d / 45));
  }
  function isActive(obj) { return bodies.some((b) => b.obj === obj); }
  function release(obj) { const i = bodies.findIndex((b) => b.obj === obj); if (i >= 0) bodies.splice(i, 1); }
  // keep a person out of flying/fallen cars that have no collision circles of their own
  function pushOut(p, rad, filter) {
    for (const b of bodies) {
      if (filter && !filter(b)) continue;
      if (Math.abs((p.y || 0) + 0.9 - b.y) > b.H / 2 + 1) continue;
      const fx = Math.sin(b.yaw), fz = Math.cos(b.yaw), rx = p.x - b.x, rz = p.z - b.z, a = rx * fx + rz * fz, lat = rx * fz - rz * fx;
      const ha = b.L / 2 + rad, hl = b.W / 2 + rad;
      if (Math.abs(a) < ha && Math.abs(lat) < hl) { const s = Math.sign(lat) || 1, push = hl - Math.abs(lat); p.x += fz * s * push; p.z -= fx * s * push; return { dx: fz * s, dz: -fx * s, v: Math.hypot(b.vx, b.vz) }; }
    }
    return null;
  }
  return { ramps, addRamp, SIZES, finishRamps, rampH, kick, wobble, step, isActive, release, pushOut, bodies, wake };
}
