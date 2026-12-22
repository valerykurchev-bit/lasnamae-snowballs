/* ============================================================
   snowmen.js — the kids build snowmen. A builder rolls a ball
   around the yard (it grows as it picks up snow and leaves a
   trail of bare grass), rolls two more, stacks them, then
   decorates: carrot, coal, buttons, stick arms, scarf, hat.
   A good snowball can knock a snowman's head off.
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
  const MAXT = 700, trail = new THREE.InstancedMesh(trailGeo, lam(0xffffff, { map: trailTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), MAXT);
  trail.count = 0; trail.frustumCulled = false; trail.renderOrder = 1; scene.add(trail);
  let trailNext = 0; const dmy = new THREE.Object3D();
  function addTrail(x, z, yaw, w) {
    dmy.position.set(x, gh(x, z) + 0.03, z); dmy.rotation.set(0, yaw, 0); dmy.scale.set(w, 1, 0.42); dmy.updateMatrix();
    trail.setMatrixAt(trailNext, dmy.matrix); trail.instanceMatrix.needsUpdate = true;
    trailNext = (trailNext + 1) % MAXT; trail.count = Math.min(MAXT, trail.count + 1);
  }

  const projects = [];   // { owner, spot, stage, ball, balls[], r, target, dir, rolled, wander, liftT, decoT, face, head, done }
  const SIZES = [0.55, 0.4, 0.27];
  const FREE_R = 2.4;

  function findSpot() {
    for (let n = 0; n < 40; n++) {
      const x = rand(-26, 26), z = rand(-22, 28);
      const sl = Math.hypot(gh(x + 0.5, z) - gh(x - 0.5, z), gh(x, z + 0.5) - gh(x, z - 0.5));
      if (sl > 0.08) continue;
      if (circles.some(([cx, cz, r]) => Math.hypot(cx - x, cz - z) < r + FREE_R)) continue;
      if (projects.some((p) => Math.hypot(p.spot.x - x, p.spot.z - z) < 4)) continue;
      return V(x, 0, z);
    }
    return null;
  }
  function newBall(r, p, yaw) { const m = new THREE.Mesh(ballGeo, snowMat); m.scale.setScalar(r); scene.add(m); const x = p.x + Math.sin(yaw) * (0.35 + r), z = p.z + Math.cos(yaw) * (0.35 + r); m.position.set(x, gh(x, z) + r * 0.92, z); return m; }

  function start(k) {
    if (projects.filter((p) => !p.done && p.owner).length >= 2) return false;
    const spot = findSpot(); if (!spot) return false;
    const pr = { owner: k, spot, stage: 0, balls: [], r: 0.14, rolled: 0, trailD: 0, wander: V(0, 0, 0), wanderT: 0, liftT: 0, decoT: 0, decoN: 0, face: 0, head: null, done: false, ys: [] };
    pr.ball = newBall(pr.r, k.m.position, k.m.rotation.y); pickWander(pr, k.m.position);
    projects.push(pr); k.build = pr; k.act = 'build';
    return true;
  }
  function pickWander(pr, from) {
    const a = rand(0, TAU), r = rand(1.5, 4.5);
    pr.wander.set(pr.spot.x + Math.cos(a) * r, 0, pr.spot.z + Math.sin(a) * r); pr.wanderT = rand(2, 4);
  }
  function stackY(pr, i) {
    let y = gh(pr.spot.x, pr.spot.z) + SIZES[0] * 0.88;
    for (let j = 1; j <= i; j++) y += SIZES[j - 1] * 0.82 + SIZES[j] * 0.78;
    return y;
  }
  function abandon(k) { if (k.build) { k.build.owner = null; k.build = null; } if (k.act === 'build') k.act = null; }

  /* ---- decorations, added one by one ---- */
  function decorate(pr, n) {
    const head = pr.head, mid = pr.balls[1], f = pr.face, fx = Math.sin(f), fz = Math.cos(f);
    const hr = SIZES[2], mr = SIZES[1];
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
        if (kind === 1) { const handle = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.012, 5, 10, Math.PI), lam(0x22252a)); handle.position.set(0, hr * 0.85, 0.19); hat.parent.add(handle); }
        break;
      }
    }
  }

  /* ---- per-frame work for a builder kid; returns how to pose the kid ---- */
  function step(k, dt, sfx) {
    const pr = k.build, p = k.m.position;
    if (!pr) { k.act = null; return { speed: 0, face: 0, pose: null }; }
    const res = { speed: 0, face: k.m.rotation.y, pose: 'push' };
    if (pr.stage <= 2 && pr.liftT === 0) {
      // rolling: walk about pushing the ball, then bring it home
      const goal = pr.r >= SIZES[pr.stage] * 0.98 ? (pr.stage === 0 ? pr.spot : V(pr.spot.x + Math.sin(pr.face) * 1.3, 0, pr.spot.z + Math.cos(pr.face) * 1.3)) : pr.wander;
      pr.wanderT -= dt; if (pr.wanderT <= 0 && goal === pr.wander) pickWander(pr, p);
      const off = 0.35 + pr.r;
      const tx = goal.x, tz = goal.z;   // where the BALL should go
      const bx = pr.ball.position.x, bz = pr.ball.position.z;
      let dx = tx - bx, dz = tz - bz; const dl = Math.hypot(dx, dz);
      const sp = 1.4;
      if (dl > 0.12) {
        dx /= dl; dz /= dl;
        // kid walks behind the ball
        const kx = bx - dx * off, kz = bz - dz * off;
        p.x += (kx - p.x) * Math.min(1, dt * 6); p.z += (kz - p.z) * Math.min(1, dt * 6);
        const mv = Math.min(sp * dt, dl);
        const nx = bx + dx * mv, nz = bz + dz * mv;
        const axis = V(dz, 0, -dx);
        pr.ball.rotateOnWorldAxis(axis, mv / pr.r);
        pr.ball.position.set(nx, gh(nx, nz) + pr.r * 0.92, nz);
        if (goal === pr.wander) { pr.r = Math.min(SIZES[pr.stage], pr.r + mv * 0.02 / Math.max(0.3, pr.r)); pr.ball.scale.setScalar(pr.r); }
        pr.trailD += mv; if (pr.trailD > 0.16) { pr.trailD = 0; addTrail(nx, nz, Math.atan2(dx, dz), pr.r * 1.5); }
        res.speed = sp; res.face = Math.atan2(dx, dz);
      } else if (goal !== pr.wander) {
        // arrived
        if (pr.stage === 0) {
          pr.ball.position.set(pr.spot.x, stackY(pr, 0), pr.spot.z); pr.balls.push(pr.ball); pr.ys.push(pr.ball.position.y);
          pr.face = Math.atan2(p.x - pr.spot.x, p.z - pr.spot.z);
          circles.push([pr.spot.x, pr.spot.z, SIZES[0] * 0.95]);
          pr.stage = 1; pr.r = 0.14; pr.ball = newBall(pr.r, p, pr.face + Math.PI); pickWander(pr, p);
        } else { pr.liftT = 0.001; pr.liftFrom = pr.ball.position.clone(); }
      } else pickWander(pr, p);
    } else if (pr.liftT > 0) {
      // heave the ball up onto the stack
      pr.liftT += dt; const t = Math.min(1, pr.liftT / 1.1);
      const to = V(pr.spot.x, stackY(pr, pr.stage), pr.spot.z);
      pr.ball.position.lerpVectors(pr.liftFrom, to, t); pr.ball.position.y += Math.sin(t * Math.PI) * 0.5;
      res.pose = 'lift'; res.face = Math.atan2(pr.spot.x - p.x, pr.spot.z - p.z);
      if (t >= 1) {
        pr.ys.push(to.y); pr.balls.push(pr.ball); pr.liftT = 0;
        if (sfx) sfx.plop();
        if (pr.stage === 2) {
          // the head becomes a group so the face and hat stay on it if it gets knocked off
          const head = new THREE.Group(); head.position.copy(pr.ball.position); scene.add(head);
          scene.remove(pr.ball); pr.ball.position.set(0, 0, 0); head.add(pr.ball); pr.head = head;
          pr.stage = 3; pr.decoT = 0; pr.decoN = 0; pr.extras = [];
        } else { pr.stage++; pr.r = 0.14; pr.ball = newBall(pr.r, p, k.m.rotation.y + Math.PI); pickWander(pr, p); }
      }
    } else if (pr.stage === 3) {
      // decorate, one thing every 0.5 s
      const fp = V(pr.spot.x + Math.sin(pr.face) * 1.05, 0, pr.spot.z + Math.cos(pr.face) * 1.05);
      p.x += (fp.x - p.x) * Math.min(1, dt * 3); p.z += (fp.z - p.z) * Math.min(1, dt * 3);
      res.face = Math.atan2(pr.spot.x - p.x, pr.spot.z - p.z); res.pose = 'decorate';
      pr.decoT += dt;
      if (pr.decoT > 0.55) { pr.decoT = 0; decorate(pr, pr.decoN++); }
      if (pr.decoN > 6) { pr.done = true; pr.owner = null; k.build = null; k.act = null; if (sfx) sfx.yelp(); }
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
        if (pr.owner) abandon(pr.owner);
        return 'head';
      }
      for (let i = 0; i < pr.balls.length; i++) { const b = pr.balls[i]; if (b.parent === scene && b.position.distanceTo(pos) < SIZES[i] + 0.06) return 'body'; }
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
  function abandonAll() { for (const pr of projects) pr.owner = null; }
  return { start, step, abandon, abandonAll, hitTest, update, projects };
}
