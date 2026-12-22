/* ============================================================
   gulls.js — Tallinn herring gulls. They circle over the yard,
   perch on lamps, garage roofs and the kiosk, cry, and poop.
   Droppings fall with gravity and leave white splats on the
   snow — or on the player's face.
   ============================================================ */

export function createGulls(C) {
  const { THREE, scene, gh, rand, TAU, canvasTex } = C;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const vcMat = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x4a505c });

  // merge a list of [geometry, color, matrix] into one vertex-coloured geometry
  function merged(parts) {
    let nPos = 0, nIdx = 0;
    for (const [geo] of parts) { nPos += geo.attributes.position.count; nIdx += geo.index ? geo.index.count : geo.attributes.position.count; }
    const pos = new Float32Array(nPos * 3), nor = new Float32Array(nPos * 3), col = new Float32Array(nPos * 3), idx = new Uint32Array(nIdx);
    const v = new THREE.Vector3(), nm = new THREE.Matrix3(), c = new THREE.Color(); let po = 0, io = 0;
    for (const [geo, hex, m] of parts) {
      nm.getNormalMatrix(m); c.setHex(hex);
      const gp = geo.attributes.position, gn = geo.attributes.normal;
      for (let i = 0; i < gp.count; i++) {
        v.fromBufferAttribute(gp, i).applyMatrix4(m); pos.set([v.x, v.y, v.z], (po + i) * 3);
        v.fromBufferAttribute(gn, i).applyMatrix3(nm).normalize(); nor.set([v.x, v.y, v.z], (po + i) * 3);
        col.set([c.r, c.g, c.b], (po + i) * 3);
      }
      if (geo.index) for (let i = 0; i < geo.index.count; i++) idx[io++] = geo.index.getX(i) + po; else for (let i = 0; i < gp.count; i++) idx[io++] = po + i;
      po += gp.count;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setIndex(new THREE.BufferAttribute(idx, 1)); return g;
  }
  const M = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(sx, sy, sz));

  /* ---------- gull model (faces +x) ---------- */
  const WHITE = 0xf4f6f8, GREY = 0xa9b2bd, BLACK = 0x1a1b1f, YELLOW = 0xf0c43a, RED = 0xd8342a, PINK = 0xd9a08a;
  const bodyGeo = merged([
    [new THREE.CapsuleGeometry(0.11, 0.28, 6, 12), WHITE, M(0, 0, 0, 0, 0, Math.PI / 2, 1, 1, 0.9)],
    [new THREE.SphereGeometry(0.1, 12, 10), WHITE, M(0.27, 0.07, 0)],
    [new THREE.ConeGeometry(0.03, 0.11, 8), YELLOW, M(0.4, 0.05, 0, 0, 0, -Math.PI / 2 - 0.15, 1, 1, 0.8)],
    [new THREE.SphereGeometry(0.012, 6, 5), RED, M(0.42, 0.03, 0)],
    [new THREE.SphereGeometry(0.016, 6, 5), BLACK, M(0.32, 0.1, 0.07)], [new THREE.SphereGeometry(0.016, 6, 5), BLACK, M(0.32, 0.1, -0.07)],
    [new THREE.SphereGeometry(0.11, 10, 8), GREY, M(-0.03, 0.05, 0, 0, 0, 0, 1.9, 0.5, 0.85)],
    [new THREE.ConeGeometry(0.07, 0.18, 4), WHITE, M(-0.26, 0.0, 0, 0, Math.PI / 4, Math.PI / 2, 1, 1, 0.35)],
    [new THREE.ConeGeometry(0.06, 0.12, 4), BLACK, M(-0.33, 0.01, 0, 0, Math.PI / 4, Math.PI / 2, 1, 1, 0.3)],
    [new THREE.CylinderGeometry(0.008, 0.008, 0.12, 4), PINK, M(0.0, -0.15, 0.04)], [new THREE.CylinderGeometry(0.008, 0.008, 0.12, 4), PINK, M(0.0, -0.15, -0.04)],
    [new THREE.BoxGeometry(0.06, 0.008, 0.05), PINK, M(0.02, -0.21, 0.04)], [new THREE.BoxGeometry(0.06, 0.008, 0.05), PINK, M(0.02, -0.21, -0.04)],
  ]);
  function wingGeo(side) {
    // inner + outer wing panels and black tips; extends along local ±z
    return merged([
      [new THREE.BoxGeometry(0.2, 0.025, 0.36), GREY, M(0, 0, side * 0.18)],
      [new THREE.BoxGeometry(0.15, 0.02, 0.3), GREY, M(-0.03, 0, side * 0.48, 0, side * 0.25, 0)],
      [new THREE.BoxGeometry(0.1, 0.021, 0.14), BLACK, M(-0.07, 0, side * 0.66, 0, side * 0.4, 0)],
      [new THREE.SphereGeometry(0.012, 5, 4), WHITE, M(-0.07, 0.013, side * 0.68)],
    ]);
  }
  const wingL = wingGeo(-1), wingR = wingGeo(1);

  /* ---------- perches ---------- */
  const perches = [];
  [[-20, -18], [20, -18], [-22, 12], [22, 12], [0, -8], [0, 26]].forEach(([x, z]) => {
    const yaw = Math.atan2(-x, -z), hx = x + Math.sin(yaw) * 0.9, hz = z + Math.cos(yaw) * 0.9;   // on the lamp arm
    perches.push(V(hx, gh(x, z) + 7.62, hz));
  });
  for (let i = 0; i < 12; i++) perches.push(V(-29.7 + i * 5.4 + rand(-1.5, 1.5), 3.08, rand(36, 39)));   // garage roofs
  perches.push(V(27.5, 2.84, 30.3), V(27, 2.84, 30.6));   // kiosk
  perches.push(V(-4, gh(-4, 14) + 2.4, 14));               // snowman's bucket hat
  perches.forEach((p) => { p.y += 0.24; });
  const taken = new Set();

  /* ---------- droppings ---------- */
  const dropGeo = new THREE.SphereGeometry(0.035, 6, 5), dropMat = new THREE.MeshBasicMaterial({ color: 0xf4f4ee });
  const splatTex = canvasTex(64, 64, (g) => {
    g.fillStyle = 'rgba(250,250,245,.95)';
    for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse(32 + rand(-14, 14), 32 + rand(-14, 14), rand(3, 9), rand(2, 6), rand(0, 3), 0, TAU); g.fill(); }
    g.beginPath(); g.arc(32, 32, 10, 0, TAU); g.fill();
    g.fillStyle = 'rgba(80,80,70,.7)'; g.beginPath(); g.arc(32 + rand(-3, 3), 32 + rand(-3, 3), 4, 0, TAU); g.fill();
  });
  const splatGeo = new THREE.PlaneGeometry(1, 1); splatGeo.rotateX(-Math.PI / 2);
  const MAXS = 150, splatIM = new THREE.InstancedMesh(splatGeo, new THREE.MeshLambertMaterial({ map: splatTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, emissive: 0x333333 }), MAXS);
  splatIM.count = 0; splatIM.frustumCulled = false; splatIM.renderOrder = 3; scene.add(splatIM);
  let splatNext = 0; const dmy = new THREE.Object3D();
  function addSplat(x, y, z) {
    const s = rand(0.18, 0.32); dmy.position.set(x, y, z); dmy.rotation.set(0, rand(0, TAU), 0); dmy.scale.set(s, 1, s); dmy.updateMatrix();
    splatIM.setMatrixAt(splatNext, dmy.matrix); splatIM.instanceMatrix.needsUpdate = true;
    splatNext = (splatNext + 1) % MAXS; splatIM.count = Math.min(MAXS, splatIM.count + 1);
  }
  const drops = [];
  const fr = { t: 0, pos: V(0, 0, 0), pieces: [] };   // the feeding frenzy
  function around(q, r0 = 0.4, r1 = 2.2) {
    const a = rand(0, TAU), r = rand(r0, r1), x = fr.pos.x + Math.cos(a) * r, z = fr.pos.z + Math.sin(a) * r;
    return q.spot.set(x, gh(x, z) + 0.21 * q.g.scale.x, z);
  }
  function moveTo(p, tgt, maxSp, dt) {
    const dx = tgt.x - p.x, dy = tgt.y - p.y, dz = tgt.z - p.z, d = Math.hypot(dx, dy, dz);
    if (d < 0.06) { p.copy(tgt); return 0; }
    const sp = Math.min(maxSp, 1.5 + d * 1.3) * dt, k = Math.min(1, sp / d);
    p.x += dx * k; p.y += dy * k; p.z += dz * k; return d;
  }

  /* ---------- the flock ---------- */
  const gulls = [];
  for (let i = 0; i < 9; i++) {
    const g = new THREE.Group(); scene.add(g);
    g.add(new THREE.Mesh(bodyGeo, vcMat));
    const wl = new THREE.Group(), wr = new THREE.Group(); wl.position.set(0.02, 0.06, -0.07); wr.position.set(0.02, 0.06, 0.07);
    wl.add(new THREE.Mesh(wingL, vcMat)); wr.add(new THREE.Mesh(wingR, vcMat)); g.add(wl, wr);
    g.scale.setScalar(rand(1.0, 1.25));
    const gull = {
      g, wl, wr, state: 'fly', cx: rand(-15, 15), cz: rand(-12, 18), R: rand(10, 26), h: rand(14, 30), w: rand(0.18, 0.35) * (Math.random() < 0.5 ? 1 : -1),
      ang: rand(0, TAU), flap: rand(0, 6), flapT: 0, poopT: rand(2, 8), cryT: rand(3, 15), perch: null, timer: 0, yaw: 0, prev: V(0, 0, 0), spook: 0, spot: V(0, 0, 0), peck: 0, peckT: 0,
    };
    g.position.set(gull.cx + Math.cos(gull.ang) * gull.R, gull.h, gull.cz + Math.sin(gull.ang) * gull.R);
    gulls.push(gull);
  }

  function pickPerch() {
    const free = perches.map((p, i) => i).filter((i) => !taken.has(i));
    if (!free.length) return null;
    const i = free[(Math.random() * free.length) | 0]; taken.add(i); return i;
  }

  function update(dt, ctx) {
    const { player, eye, sfx } = ctx;
    const t = performance.now() / 1000;
    for (const q of gulls) {
      const p = q.g.position; q.prev.copy(p);
      q.cryT -= dt; q.poopT -= dt; q.spook = Math.max(0, q.spook - dt);
      const feasting = q.state === 'dive' || q.state === 'ground' || q.state === 'steal';
      if (q.cryT <= 0) { q.cryT = feasting ? rand(0.7, 2.6) : rand(6, 20); if (sfx && sfx.gull && p.distanceTo(eye) < 45) sfx.gull(); }
      let flapping = false, dx = 0, dy = 0, dz = 0;
      if (q.state === 'fly') {
        q.ang += q.w * dt * (q.spook > 0 ? 2.5 : 1);
        const tx = q.cx + Math.cos(q.ang) * q.R, tz = q.cz + Math.sin(q.ang) * q.R, ty = q.h + Math.sin(t * 0.3 + q.flap) * 2;
        p.x += (tx - p.x) * Math.min(1, dt * 1.2); p.z += (tz - p.z) * Math.min(1, dt * 1.2); p.y += (ty - p.y) * Math.min(1, dt * 0.8);
        q.flapT -= dt; if (q.flapT <= -2.5) q.flapT = rand(0.8, 1.8);
        flapping = q.flapT > 0 || q.spook > 0;
        if (Math.random() < dt * 0.03) { const i = pickPerch(); if (i !== null) { q.perch = i; q.state = 'toPerch'; } }
        if (Math.random() < dt * 0.05) { q.cx = rand(-15, 15); q.cz = rand(-12, 18); q.h = rand(14, 30); }
        // droppings: random, plus a cheeky bombing run when over the player
        const over = Math.hypot(p.x - player.x, p.z - player.z) < 3.5;
        if (q.poopT <= 0 || (over && q.poopT < 4 && Math.random() < dt * 0.8)) {
          q.poopT = rand(5, 14);
          const v = V((p.x - q.prev.x) / Math.max(dt, 1e-3), 0, (p.z - q.prev.z) / Math.max(dt, 1e-3));
          const m = new THREE.Mesh(dropGeo, dropMat); m.position.copy(p); m.position.y -= 0.12; scene.add(m);
          drops.push({ m, v: V(v.x * 0.5, 0, v.z * 0.5) });
        }
      } else if (q.state === 'toPerch') {
        const tgt = perches[q.perch]; dx = tgt.x - p.x; dy = tgt.y - p.y; dz = tgt.z - p.z;
        const d = Math.hypot(dx, dy, dz), sp = Math.min(9, 2 + d * 0.8);
        if (d < 0.08) { p.copy(tgt); q.state = 'perched'; q.timer = rand(6, 22); }
        else { p.x += dx / d * sp * dt; p.y += dy / d * sp * dt; p.z += dz / d * sp * dt; }
        flapping = d < 4;
      } else if (q.state === 'dive') {
        const d = moveTo(p, q.spot, 14, dt);
        flapping = d < 5 || Math.sin(t * 3 + q.flap) > 0.3;
        if (d === 0) { q.state = 'ground'; q.timer = rand(0.8, 3); q.peckT = rand(0.2, 0.8); }
      } else if (q.state === 'steal') {
        const d = moveTo(p, q.spot, 10, dt); flapping = true;
        if (d === 0) { if (fr.t > 0 && fr.pieces.length) { around(q); q.state = 'dive'; } else { q.state = 'fly'; q.spook = 1.5; } }
      } else if (q.state === 'ground') {
        p.y = gh(p.x, p.z) + 0.21 * q.g.scale.x;
        q.timer -= dt; q.peckT -= dt;
        if (q.peckT <= 0) {
          q.peckT = rand(0.35, 0.9); q.peck = 1;
          // grab a scrap now and then and make off with it
          let best = -1, bd = 0.75;
          fr.pieces.forEach((m, i) => { const dd = Math.hypot(m.position.x - p.x, m.position.z - p.z); if (dd < bd) { bd = dd; best = i; } });
          if (best >= 0 && Math.random() < 0.3) {
            const m = fr.pieces.splice(best, 1)[0]; m.parent && m.parent.remove(m);
            const a = rand(0, TAU); q.spot.set(p.x + Math.cos(a) * rand(3, 7), p.y + rand(3, 7), p.z + Math.sin(a) * rand(3, 7)); q.state = 'steal';
            if (sfx && sfx.gull && p.distanceTo(eye) < 40) sfx.gull();
          }
        }
        q.peck = Math.max(0, q.peck - dt * 4);
        // hop about, squabble, keep away from dogs and the player
        const dogNear = (ctx.dogs || []).some((dp) => Math.hypot(dp.x - p.x, dp.z - p.z) < 1.4);
        const playerNear = Math.hypot(player.x - p.x, player.z - p.z) < 2.2;
        if (dogNear || playerNear) { const a = rand(0, TAU); q.spot.set(p.x + Math.cos(a) * 3, p.y + rand(2.5, 5), p.z + Math.sin(a) * 3); q.state = 'steal'; q.spook = 0.6; if (sfx && sfx.gull && Math.random() < 0.5) sfx.gull(); }
        else if (q.timer <= 0) { around(q); q.spot.y += 0.0; q.state = 'dive'; q.timer = 0; }
        if (fr.t <= 0 || !fr.pieces.length) { q.state = 'fly'; q.spook = 1.5; q.h = rand(14, 28); }
      } else if (q.state === 'perched') {
        q.timer -= dt;
        if (q.timer <= 0 || q.spook > 0 || Math.hypot(p.x - player.x, p.z - player.z) < 3) {
          taken.delete(q.perch); q.perch = null; q.state = 'fly'; q.ang = Math.atan2(p.z - q.cz, p.x - q.cx); q.spook = Math.max(q.spook, 1.2);
          if (sfx && sfx.gull && Math.random() < 0.6) sfx.gull();
        }
      }
      // orientation: face the direction of travel (or idle-turn when perched)
      const vx = p.x - q.prev.x, vz = p.z - q.prev.z;
      if (q.state !== 'perched' && Math.hypot(vx, vz) > 1e-4) {
        const want = Math.atan2(-vz, vx); let dyaw = want - q.yaw; dyaw = Math.atan2(Math.sin(dyaw), Math.cos(dyaw)); q.yaw += dyaw * Math.min(1, dt * 5);
        q.g.rotation.set(0, q.yaw, 0); q.g.rotateX(-dyaw * 0.8);   // bank into the turn
      } else if (q.state === 'perched') { if (Math.random() < dt * 0.3) q.yaw += rand(-1, 1); q.g.rotation.set(0, q.yaw, 0); }
      if (q.state === 'ground') {
        const want = Math.atan2(-(fr.pos.z - p.z), fr.pos.x - p.x) + Math.sin(t * 2 + q.flap) * 0.6;
        let dyaw = want - q.yaw; dyaw = Math.atan2(Math.sin(dyaw), Math.cos(dyaw)); q.yaw += dyaw * Math.min(1, dt * 6);
        q.g.rotation.set(0, q.yaw, 0); q.g.rotateZ(-0.75 * Math.sin(q.peck * Math.PI));
      }
      // wings
      if (q.state === 'perched' || (q.state === 'ground' && Math.sin(t * 5 + q.flap * 3) < 0.85)) { q.wl.rotation.x = -1.35; q.wr.rotation.x = 1.35; q.wl.scale.z = q.wr.scale.z = 0.45; }
      else {
        q.wl.scale.z = q.wr.scale.z = 1;
        q.flap += dt * (flapping ? 11 : 0);
        const a = flapping ? Math.sin(q.flap) * 0.65 : 0.08 + Math.sin(t * 2 + q.ang) * 0.05;
        q.wl.rotation.x = a; q.wr.rotation.x = -a;
      }
    }
    fr.t -= dt;
    // falling droppings
    for (let i = drops.length - 1; i >= 0; i--) {
      const d = drops[i], p = d.m.position;
      d.v.y -= 9.8 * dt; p.addScaledVector(d.v, dt);
      const head = Math.hypot(p.x - eye.x, p.z - eye.z) < 0.4 && p.y < eye.y + 0.25 && p.y > eye.y - 0.4;
      const g0 = gh(p.x, p.z);
      if (head) { scene.remove(d.m); drops.splice(i, 1); if (ctx.onHitPlayer) ctx.onHitPlayer(); continue; }
      if (p.y <= g0 + 0.03) { addSplat(p.x, g0 + 0.04 + (splatNext % 5) * 0.002, p.z); scene.remove(d.m); drops.splice(i, 1); if (sfx && sfx.drip && p.distanceTo(eye) < 10) sfx.drip(); }
    }
  }
  // snowballs can spook (or knock) gulls
  function hitTest(pos) {
    for (const q of gulls) if (q.g.position.distanceTo(pos) < 0.55) { q.spook = 2.5; if (q.state === 'ground' || q.state === 'dive') { const p = q.g.position; q.spot.set(p.x + rand(-4, 4), p.y + rand(4, 7), p.z + rand(-4, 4)); q.state = 'steal'; return true; } if (q.state !== 'fly') { if (q.perch !== null) taken.delete(q.perch); q.perch = null; q.state = 'fly'; } q.h = rand(20, 32); return true; }
    return false;
  }
  // the bag is on its way down: every gull in the sky starts screaming
  function alert() { for (const q of gulls) { q.cryT = rand(0, 0.8); q.spook = Math.max(q.spook, 1); } }
  // the rubbish has landed: everyone dives in
  function frenzy(pos, pieces) {
    fr.t = 30; fr.pos.copy(pos); fr.pieces = pieces;
    for (const q of gulls) { if (q.perch !== null) { taken.delete(q.perch); q.perch = null; } around(q); q.state = 'dive'; q.cryT = rand(0.2, 1.5); }
  }
  return { gulls, update, hitTest, alert, frenzy };
}
