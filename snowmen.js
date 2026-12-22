/* ============================================================
   snowmen.js — the kids build snowmen, together. One kid starts a
   snowman and others join in: each rolls one of the three balls at
   the same time (the balls grow as they pick up snow and leave a
   trail of bare grass), helpers come over to heave the middle and the
   head up onto the stack, and then the whole gang decorates: carrot,
   coal eyes and smile, buttons, stick arms, scarf, a bucket or pot.
   Works for the four challenge kids in our yard and for the playground
   kids all over the district. A good snowball knocks the head off.
   ============================================================ */

export function createSnowmen(C) {
  const { THREE, scene, gh, rand, TAU, circles, canvasTex } = C;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const lam = (c, o) => new THREE.MeshLambertMaterial(Object.assign({ color: c }, o));
  const snowMat = lam(0xf4f8ff), coal = lam(0x15161a), carrot = lam(0xe8761a), wood = lam(0x4a3020);

  // a slightly lumpy, hand-rolled ball
  const ballGeo = new THREE.SphereGeometry(1, 20, 14);
  { const p = ballGeo.attributes.position; for (let i = 0; i < p.count; i++) { const v = V(p.getX(i), p.getY(i), p.getZ(i)); const n = 1 + 0.04 * Math.sin(v.x * 7 + v.y * 5) + 0.03 * Math.sin(v.z * 9 - v.y * 4); p.setXYZ(i, v.x * n, v.y * n, v.z * n); } ballGeo.computeVertexNormals(); }

  // bare-grass trail left by rolling balls
  const trailTex = canvasTex(64, 64, (g) => {
    for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(${90 + rand(-20, 20)},${100 + rand(-15, 25)},${60 + rand(-10, 10)},${rand(0.25, 0.6)})`; g.beginPath(); g.ellipse(32 + rand(-22, 22), 32 + rand(-10, 10), rand(3, 8), rand(2, 5), 0, 0, TAU); g.fill(); }
    const gr = g.createLinearGradient(0, 0, 64, 0); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(0.2, 'rgba(0,0,0,0)'); gr.addColorStop(0.8, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,1)');
    g.globalCompositeOperation = 'destination-out'; g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  });
  const trailGeo = new THREE.PlaneGeometry(1, 1); trailGeo.rotateX(-Math.PI / 2);
  const MAXT = 1400, trail = new THREE.InstancedMesh(trailGeo, lam(0xffffff, { map: trailTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), MAXT);
  trail.count = 0; trail.frustumCulled = false; trail.renderOrder = 1; scene.add(trail);
  let trailNext = 0; const dmy = new THREE.Object3D();
  function addTrail(x, z, yaw, w) {
    dmy.position.set(x, gh(x, z) + 0.03, z); dmy.rotation.set(0, yaw, 0); dmy.scale.set(w, 1, 0.42); dmy.updateMatrix();
    trail.setMatrixAt(trailNext, dmy.matrix); trail.instanceMatrix.needsUpdate = true;
    trailNext = (trailNext + 1) % MAXT; trail.count = Math.min(MAXT, trail.count + 1);
  }

  const projects = [];
  const SIZES = [0.55, 0.4, 0.27];
  const MAX_ACTIVE = 8, MAX_KEPT = 40;
  const posOf = (k) => (k.m || k.g).position;
  const slopeAt = (x, z) => Math.hypot(gh(x + 0.5, z) - gh(x - 0.5, z), gh(x, z + 0.5) - gh(x, z - 0.5));

  function findSpot(cx, cz, rad) {
    for (let n = 0; n < 50; n++) {
      const a = rand(0, TAU), r = rand(2, rad), x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r;
      if (slopeAt(x, z) > 0.08) continue;
      if (circles.some(([qx, qz, qr]) => Math.hypot(qx - x, qz - z) < qr + 2.4)) continue;
      if (C.blocked && C.blocked(x, z)) continue;
      if (projects.some((p) => Math.hypot(p.spot.x - x, p.spot.z - z) < 4.5)) continue;
      return V(x, 0, z);
    }
    return null;
  }
  function newBall(r, p, yaw) { const m = new THREE.Mesh(ballGeo, snowMat); m.scale.setScalar(r); scene.add(m); const x = p.x + Math.sin(yaw) * (0.35 + r), z = p.z + Math.cos(yaw) * (0.35 + r); m.position.set(x, gh(x, z) + r * 0.92, z); return m; }
  function stackY(pr, i) { let y = gh(pr.spot.x, pr.spot.z) + SIZES[0] * 0.88; for (let j = 1; j <= i; j++) y += SIZES[j - 1] * 0.82 + SIZES[j] * 0.78; return y; }
  const waitPos = (pr, i) => { const a = pr.face + (i === 1 ? 0.9 : -0.9); return V(pr.spot.x + Math.sin(a) * 1.7, 0, pr.spot.z + Math.cos(a) * 1.7); };
  const activeCount = () => projects.filter((p) => !p.done && p.workers.size).length;

  /* ---- starting, joining, leaving ---- */
  function start(k, cx = 0, cz = 0, rad = 26) {
    if (activeCount() >= MAX_ACTIVE) return null;
    const spot = findSpot(cx, cz, rad); if (!spot) return null;
    const pr = { spot, face: rand(0, TAU), slots: SIZES.map((s) => ({ size: s, r: 0.14, ball: null, state: 'free', by: null, t: 0 })), workers: new Set(), decoN: 0, decoT: 0, head: null, extras: [], done: false, ys: [], headless: false, lift: null, circle: null };
    projects.push(pr);
    if (projects.length > MAX_KEPT) removeOldest();
    join(k, pr);
    return pr;
  }
  function join(k, pr) { if (!pr || pr.done || pr.workers.size >= 4 || k.build) return false; pr.workers.add(k); k.build = pr; k.task = null; k.act = 'build'; return true; }
  function openNear(p, maxD) {
    let best = null, bd = maxD;
    for (const pr of projects) { if (pr.done || pr.workers.size >= 3 || !pr.workers.size) continue; const d = Math.hypot(pr.spot.x - p.x, pr.spot.z - p.z); if (d < bd) { bd = d; best = pr; } }
    return best;
  }
  function abandon(k) {
    const pr = k.build; if (!pr) { if (k.act === 'build') k.act = null; return; }
    pr.workers.delete(k);
    for (const s of pr.slots) if (s.by === k) { s.by = null; if (s.state === 'rolling') s.state = s.ball ? 'paused' : 'free'; }
    k.build = null; k.task = null; if (k.act === 'build') k.act = null;
  }
  function abandonAll() { for (const pr of projects) for (const k of [...pr.workers]) abandon(k); }
  function removeOldest() {
    const i = projects.findIndex((p) => p.done && !p.workers.size); if (i < 0) return;
    const pr = projects[i];
    for (const s of pr.slots) if (s.ball && s.ball.parent === scene) scene.remove(s.ball);
    if (pr.head) scene.remove(pr.head); for (const m of pr.extras) scene.remove(m);
    if (pr.circle) { const ci = circles.indexOf(pr.circle); if (ci >= 0) circles.splice(ci, 1); }
    projects.splice(i, 1);
  }

  /* ---- decorations, added one by one ---- */
  function decorate(pr, n) {
    const head = pr.head, f = pr.face, fx = Math.sin(f), fz = Math.cos(f), hr = SIZES[2], mr = SIZES[1];
    const onHead = (m, up, side, out) => { m.position.set(side * Math.cos(f) + out * fx, up, -side * Math.sin(f) + out * fz); head.add(m); return m; };
    const add = (m, x, y, z) => { m.position.set(x, y, z); scene.add(m); pr.extras.push(m); return m; };
    switch (n) {
      case 0: { const m = onHead(new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.28, 8), carrot), -0.01, 0, hr + 0.1); m.quaternion.setFromUnitVectors(V(0, 1, 0), V(fx, -0.05, fz).normalize()); break; }
      case 1: for (const s of [-1, 1]) onHead(new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 5), coal), 0.08, s * 0.09, hr * 0.92); break;
      case 2: for (let i = 0; i < 5; i++) { const a = -0.8 + i * 0.4; onHead(new THREE.Mesh(new THREE.SphereGeometry(0.02, 5, 4), coal), -0.1 + Math.abs(Math.sin(a)) * 0.04, Math.sin(a) * 0.12, hr * 0.9); } break;
      case 3: { const y0 = pr.ys[1]; for (let i = 0; i < 3; i++) add(new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 5), coal), pr.spot.x + fx * mr * 0.97, y0 + 0.18 - i * 0.16, pr.spot.z + fz * mr * 0.97); break; }
      case 4: for (const s of [-1, 1]) {
        const y0 = pr.ys[1] + 0.08, sx = Math.cos(f) * s, sz = -Math.sin(f) * s;
        const a = V(pr.spot.x + sx * mr * 0.8, y0, pr.spot.z + sz * mr * 0.8), b = V(pr.spot.x + sx * (mr + 0.6), y0 + 0.35, pr.spot.z + sz * (mr + 0.6));
        const d = b.clone().sub(a), stick = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.022, d.length(), 5), wood);
        stick.position.copy(a).add(b).multiplyScalar(0.5); stick.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); scene.add(stick); pr.extras.push(stick);
        const tw = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.012, 0.16, 4), wood); tw.position.copy(b).add(V(0, 0.02, 0)); tw.rotation.z = s * 0.6; tw.rotation.y = f; scene.add(tw); pr.extras.push(tw);
      } break;
      case 5: { const sc = new THREE.Mesh(new THREE.TorusGeometry(mr * 0.62, 0.05, 6, 16), lam([0xc0302a, 0x2a6ad8, 0x2aa85a, 0xf0c02a][(Math.random() * 4) | 0])); sc.rotation.x = Math.PI / 2; add(sc, pr.spot.x, pr.ys[1] + mr * 0.72, pr.spot.z); break; }
      case 6: {
        const kind = (Math.random() * 3) | 0, col = [0x6f8aa8, 0x8a8f99, 0xc0302a][kind];
        const hat = new THREE.Mesh(kind === 1 ? new THREE.CylinderGeometry(0.17, 0.17, 0.16, 14, 1, true) : new THREE.CylinderGeometry(0.15, 0.2, 0.26, 14, 1, true), lam(col, { side: THREE.DoubleSide }));
        hat.position.set(0, hr * 0.85, 0); hat.rotation.z = rand(-0.3, 0.3); head.add(hat);
        break;
      }
    }
  }

  /* ---- what a worker should do next ---- */
  function nextTask(k, pr) {
    // roll a ball that nobody is rolling (base first)
    for (let i = 0; i < 3; i++) {
      const s = pr.slots[i];
      if ((s.state === 'free' || s.state === 'paused') && (i === 0 || pr.slots[0].state !== 'free')) {
        s.state = 'rolling'; s.by = k; s.t = 0;
        if (!s.ball) { s.r = 0.14; s.ball = newBall(s.r, posOf(k), (k.m || k.g).rotation.y); }
        return { type: 'roll', slot: i, wander: wanderPt(pr), wt: rand(2, 4) };
      }
    }
    // help lift a ball that's waiting
    for (let i = 1; i < 3; i++) if (pr.slots[i].state === 'ready') return { type: 'help', slot: i };
    if (pr.slots.every((s) => s.state === 'placed')) return { type: 'decorate', ang: pr.face + rand(-1.2, 1.2) };
    return { type: 'wait', ang: pr.face + Math.PI + rand(-1, 1) };
  }
  function wanderPt(pr) { const a = rand(0, TAU), r = rand(1.8, 5); return V(pr.spot.x + Math.cos(a) * r, 0, pr.spot.z + Math.sin(a) * r); }

  /* ---- per-frame work for one builder kid; returns how to pose them ---- */
  function step(k, dt, sfx) {
    const pr = k.build, p = posOf(k), obj = k.m || k.g;
    const res = { speed: 0, face: obj.rotation.y, pose: 'wait' };
    if (!pr || pr.done) { if (pr) abandon(k); k.act = null; res.pose = null; return res; }
    if (!k.task || (k.task.type === 'wait' && Math.random() < dt * 2) || (k.task.type === 'help' && pr.slots[k.task.slot].state !== 'ready' && pr.slots[k.task.slot].state !== 'lifting')) k.task = nextTask(k, pr);
    const T = k.task;
    const walk = (tx, tz, sp) => { const dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz); if (d > 0.08) { const s = Math.min(sp * dt, d); p.x += dx / d * s; p.z += dz / d * s; res.speed = sp; res.face = Math.atan2(dx, dz); } return d; };

    if (T.type === 'roll') {
      const s = pr.slots[T.slot], ball = s.ball, grown = s.r >= s.size * 0.98;
      const goal = !grown ? T.wander : T.slot === 0 ? pr.spot : waitPos(pr, T.slot);
      T.wt -= dt; if (!grown && T.wt <= 0) { T.wander = wanderPt(pr); T.wt = rand(2, 4); }
      const off = 0.35 + s.r, bx = ball.position.x, bz = ball.position.z;
      let dx = goal.x - bx, dz = goal.z - bz; const dl = Math.hypot(dx, dz);
      if (dl > 0.12) {
        dx /= dl; dz /= dl;
        p.x += (bx - dx * off - p.x) * Math.min(1, dt * 6); p.z += (bz - dz * off - p.z) * Math.min(1, dt * 6);
        const mv = Math.min(1.4 * dt, dl), nx = bx + dx * mv, nz = bz + dz * mv;
        ball.rotateOnWorldAxis(V(dz, 0, -dx), mv / s.r);
        ball.position.set(nx, gh(nx, nz) + s.r * 0.92, nz);
        if (!grown) { s.r = Math.min(s.size, s.r + mv * 0.02 / Math.max(0.3, s.r)); ball.scale.setScalar(s.r); }
        s.t += mv; if (s.t > 0.16) { s.t = 0; addTrail(nx, nz, Math.atan2(dx, dz), s.r * 1.5); }
        res.speed = 1.4; res.face = Math.atan2(dx, dz); res.pose = 'push';
      } else if (grown) {
        if (T.slot === 0) {
          ball.position.set(pr.spot.x, stackY(pr, 0), pr.spot.z); s.state = 'placed'; s.by = null; pr.ys[0] = ball.position.y;
          pr.face = Math.atan2(p.x - pr.spot.x, p.z - pr.spot.z);
          pr.circle = [pr.spot.x, pr.spot.z, SIZES[0] * 0.95]; circles.push(pr.circle);
        } else { s.state = 'ready'; s.readyT = 0; }
        k.task = null;
      } else T.wander = wanderPt(pr);
    } else if (T.type === 'help' || (T.type === 'roll' && false)) {
      const s = pr.slots[T.slot], wp = waitPos(pr, T.slot);
      walk(wp.x + Math.sin(pr.face + Math.PI / 2) * 0.7, wp.z + Math.cos(pr.face + Math.PI / 2) * 0.7, 2.4);
      res.pose = s.state === 'lifting' ? 'lift' : 'wait'; if (res.speed === 0) res.face = Math.atan2(pr.spot.x - p.x, pr.spot.z - p.z);
    } else if (T.type === 'decorate') {
      const fp = V(pr.spot.x + Math.sin(T.ang) * 1.1, 0, pr.spot.z + Math.cos(T.ang) * 1.1);
      if (walk(fp.x, fp.z, 2.4) < 0.15) { res.face = Math.atan2(pr.spot.x - p.x, pr.spot.z - p.z); res.pose = 'decorate'; } else res.pose = null;
    } else {   // wait / cheer near the snowman
      const wp = V(pr.spot.x + Math.sin(T.ang) * 2.4, 0, pr.spot.z + Math.cos(T.ang) * 2.4);
      if (walk(wp.x, wp.z, 2.2) < 0.2) { res.face = Math.atan2(pr.spot.x - p.x, pr.spot.z - p.z); res.pose = 'wait'; } else res.pose = null;
    }
    // the person who rolled a ready ball stays with it and heaves it up (with a helper, or alone after a while)
    for (let i = 1; i < 3; i++) {
      const s = pr.slots[i];
      if (s.state === 'ready' && pr.slots[i - 1].state === 'placed') {
        s.readyT += dt / Math.max(1, pr.workers.size);
        const helper = [...pr.workers].some((w) => w.task && w.task.type === 'help' && w.task.slot === i && posOf(w).distanceTo(s.ball.position) < 2.2);
        if (helper || s.readyT > 3) { s.state = 'lifting'; s.liftT = 0; s.from = s.ball.position.clone(); }
      }
      if (s.state === 'lifting' && i === pr.liftingSlotTick) continue;
    }
    for (let i = 1; i < 3; i++) {
      const s = pr.slots[i]; if (s.state !== 'lifting' || pr.lastLiftFrame === s) continue;
      if (k !== [...pr.workers][0]) continue;   // advance the lift once per frame
      s.liftT += dt; const t = Math.min(1, s.liftT / 1.2), to = V(pr.spot.x, stackY(pr, i), pr.spot.z);
      s.ball.position.lerpVectors(s.from, to, t); s.ball.position.y += Math.sin(t * Math.PI) * 0.5;
      if (t >= 1) {
        s.state = 'placed'; pr.ys[i] = to.y; if (sfx) sfx.plop();
        if (i === 2) { const head = new THREE.Group(); head.position.copy(s.ball.position); scene.add(head); scene.remove(s.ball); s.ball.position.set(0, 0, 0); head.add(s.ball); pr.head = head; }
        for (const w of pr.workers) if (w.task && (w.task.type === 'help' || w.task.type === 'wait')) w.task = null;
      }
    }
    // anyone near a lifting ball lifts with both arms
    for (let i = 1; i < 3; i++) { const s = pr.slots[i]; if (s.state === 'lifting' && p.distanceTo(s.ball.position) < 2.5) { res.pose = 'lift'; res.face = Math.atan2(s.ball.position.x - p.x, s.ball.position.z - p.z); res.speed = 0; } }
    // decorating: one piece every half second while anyone is at it
    if (pr.slots.every((s) => s.state === 'placed') && k === [...pr.workers][0]) {
      pr.decoT += dt * Math.min(2, [...pr.workers].filter((w) => w.task && w.task.type === 'decorate').length * 0.7 + 0.3);
      if (pr.decoT > 0.55) { pr.decoT = 0; decorate(pr, pr.decoN++); }
      if (pr.decoN > 6) { pr.done = true; if (sfx) sfx.yelp(); for (const w of [...pr.workers]) { abandon(w); if (w.onSnowmanDone) w.onSnowmanDone(); } }
    }
    return res;
  }

  /* ---- knocked-off heads ---- */
  const falling = [];
  function hitTest(pos, vel) {
    for (const pr of projects) {
      if (pr.head && !pr.headless && pr.head.position.distanceTo(pos) < SIZES[2] + 0.1) {
        pr.headless = true; const v = vel ? vel.clone().multiplyScalar(0.25) : V(0, 0, 0); v.y = Math.max(v.y, 1.5);
        falling.push({ g: pr.head, v, spin: V(rand(-4, 4), rand(-2, 2), rand(-4, 4)), t: 0 });
        return 'head';
      }
      for (let i = 0; i < 3; i++) { const s = pr.slots[i]; if (s.ball && s.ball.parent === scene && s.ball.position.distanceTo(pos) < s.r + 0.06) return 'body'; }
    }
    return null;
  }
  function update(dt) {
    for (let i = falling.length - 1; i >= 0; i--) {
      const f = falling[i], p = f.g.position; f.t += dt;
      f.v.y -= 9.8 * dt; p.addScaledVector(f.v, dt);
      f.g.rotation.x += f.spin.x * dt; f.g.rotation.z += f.spin.z * dt;
      const g0 = gh(p.x, p.z) + SIZES[2] * 0.9;
      if (p.y < g0) { p.y = g0; f.v.y *= -0.25; f.v.x *= 0.7; f.v.z *= 0.7; f.spin.multiplyScalar(0.6); }
      if (f.t > 4) falling.splice(i, 1);
    }
  }
  return { start, join, openNear, step, abandon, abandonAll, hitTest, update, projects };
}
