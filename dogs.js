/* ============================================================
   dogs.js — two yard dogs: a laika and a scruffy mongrel.
   Rigged with hips/shoulders/knees, a neck and head, ears and
   tail, and a small behaviour brain: wander, sniff, sit, follow
   the player, chase the football, bark, flee when hit.
   ============================================================ */

export function createDogs(C) {
  const { THREE, scene, gh, rand, TAU, resolve, canvasTex } = C;
  const dogs = [];
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const lam = (c) => new THREE.MeshLambertMaterial({ color: c });
  const BREEDS = {
    laika: { fur: 0xe4e1da, dark: 0x6f6a66, pale: 0xf7f5f0, nose: 0x15161a, ear: 'up', tail: 'curl', ruff: true, bark: 1.25, scale: 1.0 },
    mongrel: { fur: 0x9a6a3e, dark: 0x5a3a20, pale: 0xe9d6b4, nose: 0x15161a, ear: 'flop', tail: 'long', collar: 0xc0302a, bark: 0.85, scale: 1.05 },
  };

  // soft breath puff sprites
  const puffTex = canvasTex(64, 64, (g) => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(240,245,255,.55)'); r.addColorStop(1, 'rgba(240,245,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
  const puffs = [];
  function puff(pos, dir) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTex, transparent: true, depthWrite: false, opacity: 0.6 }));
    s.position.copy(pos); s.scale.setScalar(0.12); scene.add(s);
    puffs.push({ s, v: dir.clone().multiplyScalar(0.5).add(V(0, 0.25, 0)), life: 1.1 });
  }

  function makeDog(kind) {
    const b = BREEDS[kind];
    const fur = lam(b.fur), dark = lam(b.dark), pale = lam(b.pale), black = lam(b.nose), pink = lam(0xd8707a), white = lam(0xffffff);
    const add = (geo, mat, x, y, z, parent) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); parent.add(m); return m; };
    const S = (r, mat, x, y, z, parent, sx = 1, sy = 1, sz = 1, seg = 14) => { const m = add(new THREE.SphereGeometry(r, seg, (seg * 0.75) | 0), mat, x, y, z, parent); m.scale.set(sx, sy, sz); return m; };
    const g = new THREE.Group(); g.scale.setScalar(b.scale); scene.add(g);
    // torso pivots at the hips so the dog can sit
    const tor = new THREE.Group(); tor.position.set(-0.22, 0.44, 0); g.add(tor);
    S(0.155, fur, 0.02, 0.03, 0, tor, 1.15, 1.05, 0.95);                                   // hips
    const ribs = add(new THREE.CapsuleGeometry(0.145, 0.26, 4, 14), fur, 0.23, 0.03, 0, tor); ribs.rotation.z = Math.PI / 2; ribs.scale.set(1.05, 1, 0.92);
    S(0.17, fur, 0.43, 0.04, 0, tor, 1.15, 1.12, 0.9);                                     // chest
    S(0.12, pale, 0.24, -0.08, 0, tor, 2.0, 0.5, 0.8);                                     // belly
    S(0.11, pale, 0.55, -0.02, 0, tor, 0.6, 1.15, 0.78);                                   // chest blaze
    if (kind === 'laika') S(0.15, dark, 0.2, 0.09, 0, tor, 2.25, 0.55, 0.92);              // grey saddle
    else for (let i = 0; i < 4; i++) S(0.06, dark, rand(0.05, 0.4), rand(0.08, 0.13), rand(-0.1, 0.1), tor, 1.6, 0.5, 1);  // patches
    // neck + head
    const neck = new THREE.Group(); neck.position.set(0.52, 0.1, 0); tor.add(neck);
    const nk = add(new THREE.CapsuleGeometry(0.085, 0.13, 3, 10), fur, 0.05, 0.08, 0, neck); nk.rotation.z = -0.75;
    if (b.ruff) S(0.135, pale, 0.03, 0.05, 0, neck, 0.85, 1.1, 1.08);
    if (b.collar) { const c = add(new THREE.TorusGeometry(0.085, 0.018, 6, 14), lam(b.collar), 0.06, 0.07, 0, neck); c.rotation.y = Math.PI / 2; c.rotation.x = 0.75; }
    const head = new THREE.Group(); head.position.set(0.13, 0.19, 0); neck.add(head);
    S(0.115, fur, 0.02, 0.02, 0, head, 1.12, 0.98, 0.95);
    if (kind === 'laika') { S(0.09, pale, 0.05, -0.02, 0, head, 1.1, 0.9, 1.08); S(0.06, dark, -0.01, 0.07, 0, head, 1.4, 0.6, 1.3); }
    const muz = add(new THREE.CylinderGeometry(0.042, 0.064, 0.17, 12), kind === 'laika' ? pale : pale, 0.15, -0.035, 0, head); muz.rotation.z = -Math.PI / 2;
    S(0.03, black, 0.24, -0.018, 0, head, 1.1, 0.85, 1.2);
    S(0.045, pale, 0.13, -0.075, 0, head, 1.6, 0.5, 0.9);                                 // jaw
    const tongue = S(0.03, pink, 0.17, -0.105, 0, head, 1.3, 0.35, 0.8); tongue.visible = false;
    for (const s of [-1, 1]) {
      S(0.021, black, 0.105, 0.045, s * 0.068, head); S(0.007, white, 0.122, 0.054, s * 0.074, head);
    }
    const ears = [];
    for (const s of [-1, 1]) {
      const ep = new THREE.Group(); ep.position.set(0.0, 0.08, s * 0.065); head.add(ep);
      if (b.ear === 'up') {
        const e = add(new THREE.ConeGeometry(0.045, 0.12, 8), fur, 0, 0.055, 0, ep); e.scale.set(1, 1, 0.55);
        const inner = add(new THREE.ConeGeometry(0.028, 0.08, 6), pink, 0.012, 0.045, 0, ep); inner.scale.set(0.6, 1, 0.4);
        ep.rotation.x = s * 0.25;
      } else {
        const e = add(new THREE.CapsuleGeometry(0.038, 0.07, 3, 8), dark, 0, -0.055, 0, ep); e.scale.set(1, 1, 0.42);
        ep.rotation.x = s * 0.45; ep.position.z = s * 0.09;
      }
      ears.push({ ep, s });
    }
    // tail
    const tail = new THREE.Group(); tail.position.set(-0.13, 0.07, 0); tor.add(tail);
    if (b.tail === 'curl') {
      const crv = new THREE.CatmullRomCurve3([V(0, 0, 0), V(-0.08, 0.1, 0), V(-0.06, 0.22, 0.02), V(0.04, 0.25, 0.04), V(0.1, 0.18, 0.05)]);
      add(new THREE.TubeGeometry(crv, 16, 0.045, 8), fur, 0, 0, 0, tail);
      S(0.05, pale, 0.1, 0.18, 0.05, tail);
    } else {
      const crv = new THREE.CatmullRomCurve3([V(0, 0, 0), V(-0.1, 0.04, 0), V(-0.22, 0.02, 0), V(-0.32, -0.06, 0)]);
      add(new THREE.TubeGeometry(crv, 12, 0.03, 7), fur, 0, 0, 0, tail);
      S(0.035, pale, -0.32, -0.065, 0, tail);
    }
    // legs: upper pivot -> lower pivot -> paw
    const legs = [];
    function leg(x, y, z, up, low, hind, ph, rUp) {
      const u = new THREE.Group(); u.position.set(x, y, z); tor.add(u);
      add(new THREE.CapsuleGeometry(rUp, up - rUp, 3, 8), fur, 0, -up / 2, 0, u);
      const l = new THREE.Group(); l.position.set(0, -up, 0); u.add(l);
      add(new THREE.CapsuleGeometry(0.033, low - 0.03, 3, 8), hind ? fur : fur, 0, -low / 2, 0, l);
      S(0.042, pale, 0.022, -low - 0.005, 0, l, 1.5, 0.6, 1.1, 10);
      legs.push({ u, l, hind, ph, rest: hind ? [0.35, -0.7] : [0, 0] });
    }
    leg(0.45, -0.07, -0.085, 0.19, 0.19, false, 0, 0.048);
    leg(0.45, -0.07, 0.085, 0.19, 0.19, false, Math.PI, 0.048);
    leg(0.02, -0.04, -0.085, 0.2, 0.22, true, Math.PI, 0.065);
    leg(0.02, -0.04, 0.085, 0.2, 0.22, true, 0, 0.065);

    const d = {
      kind, b, m: g, tor, neck, head, tail, ears, legs, tongue,
      state: 'wander', timer: 0, target: V(rand(-25, 25), 0, rand(-20, 25)),
      speed: 0, yaw: rand(0, TAU), phase: rand(0, 6), sit: 0, sniff: 0, wagT: 0, puffT: 0, barkT: rand(3, 8),
      friendly: kind === 'mongrel' ? 0.7 : 0.4,
    };
    return d;
  }

  dogs.push(makeDog('laika'), makeDog('mongrel'));
  dogs.forEach((d, i) => { d.m.position.set(rand(-15, 15), 0, rand(-5, 15)); });

  const tmp = V(0, 0, 0);
  function pickTarget(d) { d.target.set(rand(-29, 29), 0, rand(-26, 31)); }
  function setState(d, s, t) { d.state = s; d.timer = t; if (s === 'wander') pickTarget(d); }

  function hit(d, sfx) {
    setState(d, 'flee', rand(1.6, 2.4)); d.sit = 0; d.sniff = 0;
    if (sfx) sfx.whine(d.b.bark);
  }

  function update(dt, ctx) {
    const { player, ball, sfx } = ctx;
    const t = performance.now() / 1000;
    for (const d of dogs) {
      const p = d.m.position;
      const toPx = player.x - p.x, toPz = player.z - p.z, dP = Math.hypot(toPx, toPz);
      const ballSpeed = Math.hypot(ball.vel.x, ball.vel.z), dBall = Math.hypot(ball.pos.x - p.x, ball.pos.z - p.z);
      d.timer -= dt;
      let want = 0, tx = d.target.x, tz = d.target.z, sitGoal = 0, sniffGoal = 0, wag = 0.25;

      if (d.state !== 'flee' && d.state !== 'ball' && ballSpeed > 2.5 && dBall < 26 && Math.random() < dt * 3) setState(d, 'ball', 9);

      switch (d.state) {
        case 'wander':
          want = 2.4;
          if (Math.hypot(tx - p.x, tz - p.z) < 0.7) {
            const r = Math.random();
            if (r < 0.35) setState(d, 'sniff', rand(2, 4)); else if (r < 0.6) setState(d, 'sit', rand(4, 8)); else pickTarget(d);
          }
          if (dP < 9 && Math.random() < dt * 0.25 * d.friendly) setState(d, 'follow', rand(8, 15));
          break;
        case 'sniff':
          want = 0.35; sniffGoal = 1; wag = 0.15;
          if (d.timer <= 0) setState(d, 'wander');
          break;
        case 'sit':
          sitGoal = 1; wag = dP < 8 ? 0.6 : 0.1;
          if (dP < 12) { tx = player.x; tz = player.z; }
          if (d.timer <= 0) setState(d, 'wander');
          break;
        case 'follow': {
          tx = player.x - (toPx / (dP || 1)) * 2.0; tz = player.z - (toPz / (dP || 1)) * 2.0;
          want = dP > 2.8 ? (dP > 7 ? 6.0 : 2.6) : 0; wag = 1;
          if (want === 0) { tx = player.x; tz = player.z; if (d.timer < 4) sitGoal = 1; }
          if (d.timer <= 0 || dP > 30) setState(d, 'wander');
          break;
        }
        case 'ball': {
          tx = ball.pos.x; tz = ball.pos.z; want = Math.min(6.3, 1.5 + dBall * 1.8); wag = 1;
          const mx = p.x + Math.cos(d.yaw) * 0.5, mz = p.z - Math.sin(d.yaw) * 0.5;   // muzzle
          if (Math.hypot(ball.pos.x - mx, ball.pos.z - mz) < 0.45 && ball.pos.y < 0.6) {
            const dx = ball.pos.x - p.x, dz = ball.pos.z - p.z, l = Math.hypot(dx, dz) || 1;
            ball.vel.x += (dx / l) * rand(3, 5) + rand(-1, 1); ball.vel.z += (dz / l) * rand(3, 5) + rand(-1, 1); ball.vel.y = Math.max(ball.vel.y, rand(0.5, 2));
            if (Math.random() < 0.4 && sfx) sfx.bark(d.b.bark);
          }
          if (d.timer <= 0 || (ballSpeed < 0.3 && dBall < 1.2 && Math.random() < dt * 0.6)) setState(d, Math.random() < 0.5 ? 'sniff' : 'wander', rand(2, 3));
          break;
        }
        case 'flee':
          tx = p.x - toPx * 3; tz = p.z - toPz * 3; want = 7; wag = 0;
          if (d.timer <= 0) setState(d, 'wander');
          break;
      }

      // barking at the player now and then
      d.barkT -= dt;
      if (d.barkT <= 0) {
        d.barkT = rand(5, 14);
        if (dP < 14 && d.state !== 'flee' && sfx) { sfx.bark(d.b.bark); if (Math.random() < 0.5) setTimeout(() => sfx.bark(d.b.bark), 220); d.wagT = 0.6; }
      }

      // steering: turn toward the goal, then move along the heading
      const goalYaw = Math.atan2(-(tz - p.z), tx - p.x);
      let dy = goalYaw - d.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
      const turnRate = d.speed > 3 ? 5 : 4;
      if (Math.hypot(tx - p.x, tz - p.z) > 0.15) d.yaw += clampAbs(dy, turnRate * dt);
      want *= Math.abs(dy) > 0.6 ? Math.max(0.25, Math.cos(dy)) : 1;   // slow down to turn
      if (sitGoal > 0.5 || d.sit > 0.3) want = 0;
      d.speed += (want - d.speed) * Math.min(1, dt * 4);
      p.x += Math.cos(d.yaw) * d.speed * dt; p.z -= Math.sin(d.yaw) * d.speed * dt;
      for (const o of dogs) if (o !== d) { const ox = p.x - o.m.position.x, oz = p.z - o.m.position.z, ol = Math.hypot(ox, oz); if (ol < 0.8 && ol > 1e-4) { p.x += ox / ol * (0.8 - ol) * 0.5; p.z += oz / ol * (0.8 - ol) * 0.5; } }
      resolve(p, 0.35);
      d.m.rotation.y = d.yaw;

      // pose
      d.sit += (sitGoal - d.sit) * Math.min(1, dt * 3);
      d.sniff += (sniffGoal - d.sniff) * Math.min(1, dt * 4);
      const s = d.speed, A = Math.min(1, s / 3) * (s > 4.5 ? 0.75 : 0.55);
      d.phase += dt * (s > 4.5 ? 11 : 8.5) * Math.min(1, s / 1.5 + 0.05);
      const bob = Math.abs(Math.sin(d.phase)) * 0.025 * Math.min(1, s / 2);
      p.y = gh(p.x, p.z);
      d.tor.position.y = 0.44 - 0.24 * d.sit + bob;
      d.tor.rotation.z = 0.55 * d.sit + (s > 4.5 ? Math.sin(d.phase * 2) * 0.04 : 0);
      for (const L of d.legs) {
        const ph = d.phase + L.ph, sw = Math.sin(ph) * A, lift = Math.max(0, Math.cos(ph)) * A;
        if (L.hind) {
          L.u.rotation.z = L.rest[0] + sw * (1 - d.sit);
          L.l.rotation.z = (L.rest[1] - lift * 0.9) * (1 - d.sit) + -2.4 * d.sit;
        } else {
          L.u.rotation.z = sw * (1 - d.sit) - 0.55 * d.sit;
          L.l.rotation.z = -lift * 1.1 * (1 - d.sit);
        }
      }
      d.neck.rotation.z = -0.95 * d.sniff + Math.sin(d.phase * 2) * 0.04 * A + 0.1 * d.sit;
      d.head.rotation.z = -0.35 * d.sniff + (d.sniff > 0.5 ? Math.sin(t * 9) * 0.08 : 0);
      d.head.rotation.x = d.sit > 0.5 && dP < 8 ? Math.sin(t * 0.8) * 0.25 : 0;   // head tilt
      d.wagT = Math.max(0, d.wagT - dt);
      const wagAmp = Math.max(wag, d.wagT > 0 ? 1 : 0);
      d.tail.rotation.y = Math.sin(t * (6 + wagAmp * 10)) * (0.15 + wagAmp * 0.45);
      d.tail.rotation.z = d.b.tail === 'long' ? (d.state === 'flee' ? -0.7 : 0.25 * wagAmp) : 0;
      for (const e of d.ears) {
        if (d.b.ear === 'flop') e.ep.rotation.x = e.s * (0.45 + Math.abs(Math.sin(d.phase)) * 0.5 * A + (d.state === 'flee' ? 0.4 : 0));
        else e.ep.rotation.z = d.state === 'flee' ? -0.6 : 0;   // laika ears flatten when scared
      }
      const panting = s > 3 || d.state === 'follow' || d.state === 'ball';
      d.tongue.visible = panting;
      // breath in the cold air
      d.puffT -= dt;
      if (d.puffT <= 0 && d.m.visible) {
        d.puffT = panting ? rand(0.35, 0.55) : rand(1.2, 2.2);
        d.head.updateWorldMatrix(true, false);
        const np = V(0.27, -0.03, 0).applyMatrix4(d.head.matrixWorld);
        puff(np, V(Math.cos(d.yaw), 0, -Math.sin(d.yaw)));
      }
    }
    for (let i = puffs.length - 1; i >= 0; i--) {
      const f = puffs[i]; f.life -= dt; f.s.position.addScaledVector(f.v, dt);
      f.s.scale.setScalar(0.12 + (1.1 - f.life) * 0.45); f.s.material.opacity = Math.max(0, f.life / 1.1) * 0.55;
      if (f.life <= 0) { scene.remove(f.s); f.s.material.dispose(); puffs.splice(i, 1); }
    }
  }
  function clampAbs(v, m) { return Math.max(-m, Math.min(m, v)); }

  return { dogs, update, hit };
}
