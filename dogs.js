/* ============================================================
   dogs.js — two yard dogs: a laika and a scruffy mongrel.
   Rigged with hips/shoulders/knees, a neck and head, ears and
   tail, and a small behaviour brain: wander, sniff, sit, follow
   the player, chase the football, bark, flee when hit.
   ============================================================ */

export function createDogs(C) {
  const { THREE, scene, gh, rand, TAU, resolve, canvasTex, circles } = C;
  const dogs = [];
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const lam = (c) => new THREE.MeshLambertMaterial({ color: c });
  const BREEDS = {
    laika: { fur: 0xe4e1da, dark: 0x6f6a66, pale: 0xf7f5f0, nose: 0x15161a, ear: 'up', tail: 'curl', ruff: true, bark: 1.25, scale: 1.0, skin: 0xd9aaa0 },
    mongrel: { fur: 0x9a6a3e, dark: 0x5a3a20, pale: 0xe9d6b4, nose: 0x15161a, ear: 'flop', tail: 'long', collar: 0xc0302a, bark: 0.85, scale: 1.05, skin: 0x6e4a36 },
    black: { fur: 0x26262b, dark: 0x111114, pale: 0xb07a4a, nose: 0x0c0c0e, ear: 'up', tail: 'long', bark: 0.8, scale: 1.1, skin: 0x4a3530, collar: 0x2a5ac0 },
    spotted: { fur: 0xefece4, dark: 0x1c1c20, pale: 0xfaf8f2, nose: 0x15161a, ear: 'flop', tail: 'long', bark: 1.0, scale: 0.95, skin: 0xd9aaa0 },
    ginger: { fur: 0xc0742e, dark: 0x8a4a1a, pale: 0xf2dcb4, nose: 0x15161a, ear: 'up', tail: 'curl', ruff: true, bark: 1.15, scale: 0.9, skin: 0xb07060 },
    shepherd: { fur: 0xa87c48, dark: 0x2a2420, pale: 0xd8b888, nose: 0x0c0c0e, ear: 'up', tail: 'long', bark: 0.7, scale: 1.25, skin: 0x6a4a3a },
    small: { fur: 0xd6c4a2, dark: 0x8a7050, pale: 0xf4ead4, nose: 0x15161a, ear: 'flop', tail: 'curl', bark: 1.6, scale: 0.7, skin: 0xd9aaa0, collar: 0xe0b02a },
  };
  const LOOK = { laika: { saddle: 1, mask: 1 }, shepherd: { saddle: 1, mask: 1 }, black: { mask: 0 }, spotted: { patches: 7 }, mongrel: { patches: 4 }, ginger: { mask: 1 }, small: { patches: 2 } };

  // collapse every node's mesh children into one vertex-coloured mesh (keeps draw calls low with many dogs)
  const vcMat = new THREE.MeshLambertMaterial({ vertexColors: true });
  function compact(node) {
    const kids = node.children.filter((c) => c.isMesh && !c.userData.keep);
    for (const c of [...node.children]) if (!c.isMesh) compact(c);
    if (kids.length < 1) return;
    let nPos = 0, nIdx = 0;
    for (const k of kids) { nPos += k.geometry.attributes.position.count; nIdx += k.geometry.index ? k.geometry.index.count : k.geometry.attributes.position.count; }
    const pos = new Float32Array(nPos * 3), nor = new Float32Array(nPos * 3), col = new Float32Array(nPos * 3), idx = new Uint32Array(nIdx);
    const v = new THREE.Vector3(), nm = new THREE.Matrix3(); let po = 0, io = 0;
    for (const k of kids) {
      k.updateMatrix(); nm.getNormalMatrix(k.matrix);
      const gp = k.geometry.attributes.position, gn = k.geometry.attributes.normal, c = k.material.color;
      for (let i = 0; i < gp.count; i++) {
        v.fromBufferAttribute(gp, i).applyMatrix4(k.matrix); pos.set([v.x, v.y, v.z], (po + i) * 3);
        v.fromBufferAttribute(gn, i).applyMatrix3(nm).normalize(); nor.set([v.x, v.y, v.z], (po + i) * 3);
        const j = 1 + (Math.sin(v.x * 91 + v.y * 57 + v.z * 133) * 0.5 + Math.sin(v.x * 211 - v.z * 173) * 0.5) * 0.05;
        col.set([c.r * j, c.g * j, c.b * j], (po + i) * 3);
      }
      if (k.geometry.index) for (let i = 0; i < k.geometry.index.count; i++) idx[io++] = k.geometry.index.getX(i) + po;
      else for (let i = 0; i < gp.count; i++) idx[io++] = po + i;
      po += gp.count; node.remove(k); k.geometry.dispose();
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geo.setIndex(new THREE.BufferAttribute(idx, 1));
    node.add(new THREE.Mesh(geo, vcMat));
  }

  // soft breath puff sprites
  const puffTex = canvasTex(64, 64, (g) => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(240,245,255,.55)'); r.addColorStop(1, 'rgba(240,245,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
  const puffs = [];
  function puff(pos, dir) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTex, transparent: true, depthWrite: false, opacity: 0.6 }));
    s.position.copy(pos); s.scale.setScalar(0.12); scene.add(s);
    puffs.push({ s, v: dir.clone().multiplyScalar(0.5).add(V(0, 0.25, 0)), life: 1.1 });
  }

  function makeDog(kind) {
    const b = Object.assign({}, BREEDS[kind]), look = LOOK[kind] || {};
    const tint = new THREE.Color(b.fur).offsetHSL(rand(-0.02, 0.02), rand(-0.05, 0.05), rand(-0.05, 0.05)); b.fur = tint.getHex();
    b.scale *= rand(0.9, 1.1);
    const fur = lam(b.fur), dark = lam(b.dark), pale = lam(b.pale), black = lam(b.nose), pink = lam(0xd8707a), white = lam(0xffffff);
    const add = (geo, mat, x, y, z, parent) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); parent.add(m); return m; };
    const S = (r, mat, x, y, z, parent, sx = 1, sy = 1, sz = 1, seg = 22) => { const m = add(new THREE.SphereGeometry(r, seg, (seg * 0.75) | 0), mat, x, y, z, parent); m.scale.set(sx, sy, sz); return m; };
    const g = new THREE.Group(); g.scale.setScalar(b.scale); scene.add(g);
    // torso pivots at the hips so the dog can sit
    const tor = new THREE.Group(); tor.position.set(-0.22, 0.44, 0); g.add(tor);
    S(0.155, fur, 0.02, 0.03, 0, tor, 1.15, 1.05, 0.95);                                   // hips
    const ribs = add(new THREE.CapsuleGeometry(0.145, 0.26, 6, 16), fur, 0.23, 0.03, 0, tor); ribs.rotation.z = Math.PI / 2; ribs.scale.set(1.05, 1, 0.92);
    S(0.17, fur, 0.43, 0.04, 0, tor, 1.15, 1.12, 0.9);                                     // chest
    S(0.13, fur, 0.22, 0.09, 0, tor, 2.1, 0.6, 1.0);                                       // back line
    S(0.12, fur, -0.06, 0.06, 0, tor, 1.0, 1.05, 1.1);                                     // rump
    S(0.12, pale, 0.24, -0.08, 0, tor, 2.0, 0.5, 0.8);                                     // belly
    S(0.11, pale, 0.55, -0.02, 0, tor, 0.6, 1.15, 0.78);                                   // chest blaze
    // male anatomy: furred sheath under the belly, testicles behind the hind legs
    const sheath = add(new THREE.CapsuleGeometry(0.026, 0.075, 6, 16), fur, 0.13, -0.14, 0, tor); sheath.rotation.z = Math.PI / 2 + 0.3;
    S(0.014, pink, 0.183, -0.158, 0, tor);
    const sk = lam(b.skin);
    for (const s2 of [-1, 1]) S(0.03, sk, -0.085, -0.1, s2 * 0.024, tor, 1, 1.2, 0.95, 10);
    if (look.saddle) S(0.15, dark, 0.2, 0.09, 0, tor, 2.25, 0.55, 0.92);                   // dark saddle
    for (let i = 0; i < (look.patches || 0); i++) S(rand(0.04, 0.07), dark, rand(-0.02, 0.45), rand(0.06, 0.13), rand(-0.12, 0.12), tor, 1.6, 0.5, 1);  // patches
    // neck + head
    const neck = new THREE.Group(); neck.position.set(0.52, 0.1, 0); tor.add(neck);
    const nk = add(new THREE.CapsuleGeometry(0.085, 0.13, 6, 16), fur, 0.05, 0.08, 0, neck); nk.rotation.z = -0.75;
    if (b.ruff) S(0.135, pale, 0.03, 0.05, 0, neck, 0.85, 1.1, 1.08);
    if (b.collar) { const c = add(new THREE.TorusGeometry(0.085, 0.018, 8, 22), lam(b.collar), 0.06, 0.07, 0, neck); c.rotation.y = Math.PI / 2; c.rotation.x = 0.75; }
    const head = new THREE.Group(); head.position.set(0.13, 0.19, 0); neck.add(head);
    S(0.115, fur, 0.02, 0.02, 0, head, 1.12, 0.98, 0.95);
    if (look.mask) { S(0.09, pale, 0.05, -0.02, 0, head, 1.1, 0.9, 1.08); S(0.06, dark, -0.01, 0.07, 0, head, 1.4, 0.6, 1.3); }
    const muz = add(new THREE.CylinderGeometry(0.042, 0.064, 0.17, 20, 2), kind === 'laika' ? pale : pale, 0.15, -0.035, 0, head); muz.rotation.z = -Math.PI / 2;
    S(0.03, black, 0.24, -0.018, 0, head, 1.1, 0.85, 1.2);
    S(0.045, pale, 0.13, -0.075, 0, head, 1.6, 0.5, 0.9);                                 // jaw
    const tongue = S(0.03, pink, 0.17, -0.105, 0, head, 1.3, 0.35, 0.8); tongue.visible = false; tongue.userData.keep = true;
    for (const s of [-1, 1]) {
      S(0.021, black, 0.105, 0.045, s * 0.068, head); S(0.007, white, 0.122, 0.054, s * 0.074, head);
    }
    const ears = [];
    for (const s of [-1, 1]) {
      const ep = new THREE.Group(); ep.position.set(0.0, 0.08, s * 0.065); head.add(ep);
      if (b.ear === 'up') {
        const e = add(new THREE.ConeGeometry(0.045, 0.12, 16), fur, 0, 0.055, 0, ep); e.scale.set(1, 1, 0.55);
        const inner = add(new THREE.ConeGeometry(0.028, 0.08, 12), pink, 0.012, 0.045, 0, ep); inner.scale.set(0.6, 1, 0.4);
        ep.rotation.x = s * 0.25;
      } else {
        const e = add(new THREE.CapsuleGeometry(0.038, 0.07, 6, 16), dark, 0, -0.055, 0, ep); e.scale.set(1, 1, 0.42);
        ep.rotation.x = s * 0.45; ep.position.z = s * 0.09;
      }
      ears.push({ ep, s });
    }
    // tail
    const tail = new THREE.Group(); tail.position.set(-0.13, 0.07, 0); tor.add(tail);
    if (b.tail === 'curl') {
      const crv = new THREE.CatmullRomCurve3([V(0, 0, 0), V(-0.08, 0.1, 0), V(-0.06, 0.22, 0.02), V(0.04, 0.25, 0.04), V(0.1, 0.18, 0.05)]);
      add(new THREE.TubeGeometry(crv, 28, 0.045, 12), fur, 0, 0, 0, tail);
      S(0.05, pale, 0.1, 0.18, 0.05, tail);
    } else {
      const crv = new THREE.CatmullRomCurve3([V(0, 0, 0), V(-0.1, 0.04, 0), V(-0.22, 0.02, 0), V(-0.32, -0.06, 0)]);
      add(new THREE.TubeGeometry(crv, 24, 0.03, 12), fur, 0, 0, 0, tail);
      S(0.035, pale, -0.32, -0.065, 0, tail);
    }
    // legs: upper pivot -> lower pivot -> paw
    const legs = [];
    function leg(x, y, z, up, low, hind, ph, rUp) {
      const side = Math.sign(z);
      const u = new THREE.Group(); u.position.set(x, y, z); tor.add(u);
      add(new THREE.CapsuleGeometry(rUp, up - rUp, 6, 16), fur, 0, -up / 2, 0, u);
      if (hind) S(0.075, fur, 0.015, -0.05, 0, u, 1.05, 1.45, 0.85); else S(0.055, fur, 0.01, -0.03, 0, u, 1, 1.4, 0.85);   // thigh / shoulder mass
      const l = new THREE.Group(); l.position.set(0, -up, 0); u.add(l);
      add(new THREE.CapsuleGeometry(0.033, low - 0.03, 6, 16), hind ? fur : fur, 0, -low / 2, 0, l);
      S(0.044, pale, 0.024, -low - 0.002, 0, l, 1.45, 0.62, 1.15, 18);
      legs.push({ u, l, hind, ph, side, rest: hind ? [0.35, -0.7] : [0, 0] });
    }
    leg(0.45, -0.07, -0.085, 0.19, 0.19, false, 0, 0.048);
    leg(0.45, -0.07, 0.085, 0.19, 0.19, false, Math.PI, 0.048);
    leg(0.02, -0.04, -0.085, 0.2, 0.22, true, Math.PI, 0.065);
    leg(0.02, -0.04, 0.085, 0.2, 0.22, true, 0, 0.065);

    const streamCurve = new THREE.QuadraticBezierCurve3(V(-0.03, 0.27, 0.02), V(0.0, 0.33, 0.3), V(-0.03, 0.0, 0.43));
    const stream = new THREE.Mesh(new THREE.TubeGeometry(streamCurve, 16, 0.008, 5), new THREE.MeshBasicMaterial({ color: 0xf0cf3a, transparent: true, opacity: 0.85 }));
    stream.visible = false; stream.userData.keep = true; g.add(stream);
    compact(g);
    const d = {
      stream, streamEnd: V(-0.03, 0.0, 0.43), squat: 0, lift: 0, peeCD: rand(0.5, 6), poopCD: rand(20, 90), spot: V(0, 0, 0), obj: V(0, 0, 0), peeYaw: 0, decal: null, dropped: false,
      kind, b, m: g, tor, neck, head, tail, ears, legs, tongue,
      state: 'wander', timer: 0, target: V(rand(-25, 25), 0, rand(-20, 25)),
      speed: 0, yaw: rand(0, TAU), phase: rand(0, 6), sit: 0, sniff: 0, wagT: 0, puffT: 0, barkT: rand(6, 30),
      friendly: rand(0.05, 0.35),
    };
    return d;
  }

  const KINDS = ['laika', 'mongrel', 'black', 'spotted', 'ginger', 'shepherd', 'small'];
  for (let i = 0; i < 20; i++) dogs.push(makeDog(KINDS[i % KINDS.length]));
  dogs.forEach((d) => { d.m.position.set(rand(-28, 28), 0, rand(-24, 30)); });

  const tmp = V(0, 0, 0);
  function pickTarget(d) { if (Math.random() < 0.3) d.target.set(rand(-170, 300), 0, rand(-300, 300)); else d.target.set(rand(-29, 29), 0, rand(-26, 31)); }
  const yellowTex = canvasTex(64, 64, (g) => {
    for (let i = 0; i < 6; i++) {
      const x = 32 + rand(-10, 10), y = 32 + rand(-10, 10), r = rand(10, 22);
      const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(226,190,40,.75)'); gr.addColorStop(0.6, 'rgba(232,205,80,.4)'); gr.addColorStop(1, 'rgba(240,220,120,0)');
      g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    }
  });
  const decalMat = new THREE.MeshLambertMaterial({ map: yellowTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 });
  const decalGeo = new THREE.CircleGeometry(1, 20); decalGeo.rotateX(-Math.PI / 2);
  const MAXD = 300, decals = [], poops = [];
  const decalIM = new THREE.InstancedMesh(decalGeo, decalMat, MAXD); decalIM.count = 0; decalIM.renderOrder = 2; decalIM.frustumCulled = false; scene.add(decalIM);
  let decalNext = 0; const dmy = new THREE.Object3D();
  function setDecal(i, x, y, z, rot, sc) { dmy.position.set(x, y, z); dmy.rotation.set(0, rot, 0); dmy.scale.set(sc, 1, sc); dmy.updateMatrix(); decalIM.setMatrixAt(i, dmy.matrix); decalIM.instanceMatrix.needsUpdate = true; }
  const poopMat = lam(0x4a2e1a), poopMat2 = lam(0x5a3a22);
  function findPeeSpot(d) {
    const p = d.m.position;
    const opts = circles.filter(([x, z, r]) => r >= 0.1 && r <= 1.0 && Math.hypot(x - p.x, z - p.z) < 20 && Math.abs(x) < 31 && z > -27 && z < 32);
    if (!opts.length) return false;
    const [x, z, r] = opts[(Math.random() * opts.length) | 0];
    let dx = p.x - x, dz = p.z - z, l = Math.hypot(dx, dz);
    if (l < 1e-3) { dx = 1; dz = 0; l = 1; }
    d.obj.set(x, 0, z); d.spot.set(x + dx / l * (r + 0.42), 0, z + dz / l * (r + 0.42));
    return true;
  }
  function dropPoop(d) {
    const w = V(-0.42, 0, 0); d.m.localToWorld(w); w.y = gh(w.x, w.z);
    const pg = new THREE.Group(); pg.position.copy(w); pg.rotation.y = rand(0, TAU); scene.add(pg); pg.userData.isPoop = true;
    const piece = (r, x, y, z, m, sx, sy, sz) => { const k = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 7), m); k.position.set(x, y, z); k.scale.set(sx, sy, sz); pg.add(k); };
    piece(0.055, 0, 0.02, 0, poopMat, 1.3, 0.55, 1.1); piece(0.045, 0.01, 0.05, 0.005, poopMat2, 1.1, 0.6, 1); piece(0.032, 0.005, 0.08, 0, poopMat, 1, 0.75, 1);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.04, 6), poopMat2); tip.position.set(0.004, 0.1, 0); pg.add(tip);
    compact(pg);
    poops.push({ g: pg, age: 0, steamT: 0, stepped: false });
    if (poops.length > 40) { const o = poops.shift(); scene.remove(o.g); }
  }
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
      let want = 0, tx = d.target.x, tz = d.target.z, sitGoal = 0, sniffGoal = 0, wag = 0.25, squatGoal = 0, liftGoal = 0, forceYaw = null;
      d.peeCD -= dt; d.poopCD -= dt;

      if (!['flee', 'ball', 'pee', 'peeGo', 'poop', 'scratch', 'trash'].includes(d.state) && ballSpeed > 2.5 && dBall < 14 && Math.random() < dt * 2) setState(d, 'ball', 9);

      switch (d.state) {
        case 'wander':
          want = 2.4;
          if (Math.hypot(tx - p.x, tz - p.z) < 0.7) {
            const r = Math.random();
            if (d.peeCD <= 0 && r < 0.85 && findPeeSpot(d)) setState(d, 'peeGo', 12);
            else if (d.poopCD <= 0 && r < 0.65) setState(d, 'poop', rand(3, 4));
            else if (r < 0.75) setState(d, 'sniff', rand(2, 4)); else if (r < 0.88) setState(d, 'sit', rand(4, 8)); else pickTarget(d);
          }
          if (d.peeCD <= 0 && Math.random() < dt * 0.6 && findPeeSpot(d)) setState(d, 'peeGo', 12);
          else if (dP < 9 && Math.random() < dt * 0.25 * d.friendly) setState(d, 'follow', rand(8, 15));
          break;
        case 'peeGo':
          tx = d.spot.x; tz = d.spot.z; want = Math.min(2.4, 0.6 + Math.hypot(tx - p.x, tz - p.z) * 1.5); sniffGoal = Math.hypot(tx - p.x, tz - p.z) < 1.5 ? 1 : 0;
          if (Math.hypot(tx - p.x, tz - p.z) < 0.22) { setState(d, 'pee', rand(3, 4)); d.peeYaw = Math.atan2(d.obj.x - p.x, d.obj.z - p.z); d.decal = null; }
          else if (d.timer <= 0) setState(d, 'wander');
          break;
        case 'pee': {
          forceYaw = d.peeYaw; want = 0; liftGoal = 1; wag = 0;
          if (d.lift > 0.75 && d.timer > 0.4) {
            if (!d.decal) {
              const e = d.streamEnd.clone(); d.m.localToWorld(e);
              d.decal = { i: decalNext, x: e.x, y: gh(e.x, e.z) + 0.035 + (decalNext % 7) * 0.002, z: e.z, rot: rand(0, TAU), s: 0.05, max: rand(0.32, 0.55) };
              decalNext = (decalNext + 1) % MAXD; decalIM.count = Math.min(MAXD, decalIM.count + 1);
              if (sfx && sfx.pee && dP < 15) sfx.pee();
            }
            d.decal.s = Math.min(d.decal.max, d.decal.s + dt * 0.16); setDecal(d.decal.i, d.decal.x, d.decal.y, d.decal.z, d.decal.rot, d.decal.s);
          }
          if (d.timer <= 0) { d.peeCD = rand(3, 7); setState(d, Math.random() < 0.5 ? 'sniff' : 'wander', rand(1, 2)); }
          break;
        }
        case 'poop':
          want = 0; squatGoal = 1; wag = 0;
          if (!d.dropped && d.timer < 1.0) { dropPoop(d); d.dropped = true; if (sfx && sfx.plop) sfx.plop(); }
          if (d.timer <= 0) { d.dropped = false; d.poopCD = rand(70, 130); setState(d, 'scratch', 1.2); }
          break;
        case 'scratch':
          want = 0; wag = 0.6;
          if (d.timer <= 0) setState(d, 'wander');
          break;
        case 'trash': {
          tx = d.spot.x; tz = d.spot.z; const dd = Math.hypot(tx - p.x, tz - p.z);
          want = dd > 0.4 ? Math.min(6, 1 + dd * 1.5) : 0.25; sniffGoal = dd < 1.2 ? 1 : 0; wag = 1;
          if (dd < 0.5 && Math.random() < dt * 0.8) d.spot.set(d.spot.x + rand(-0.8, 0.8), 0, d.spot.z + rand(-0.8, 0.8));
          if (dd < 3 && Math.random() < dt * 0.4 && sfx && dP < 25) sfx.bark(d.b.bark);
          if (d.timer <= 0) setState(d, 'wander');
          break;
        }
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
        if (dP < 12 && d.state !== 'flee' && sfx) { sfx.bark(d.b.bark); if (Math.random() < 0.5) setTimeout(() => sfx.bark(d.b.bark), 220); d.wagT = 0.6; }
      }

      // steering: turn toward the goal, then move along the heading
      const goalYaw = forceYaw !== null ? forceYaw : Math.atan2(-(tz - p.z), tx - p.x);
      let dy = goalYaw - d.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
      const turnRate = d.speed > 3 ? 5 : 4;
      if (forceYaw !== null || Math.hypot(tx - p.x, tz - p.z) > 0.15) d.yaw += clampAbs(dy, turnRate * dt);
      want *= Math.abs(dy) > 0.6 ? Math.max(0.25, Math.cos(dy)) : 1;   // slow down to turn
      if (sitGoal > 0.5 || d.sit > 0.3) want = 0;
      d.speed += (want - d.speed) * Math.min(1, dt * 4);
      p.x += Math.cos(d.yaw) * d.speed * dt; p.z -= Math.sin(d.yaw) * d.speed * dt;
      for (const o of dogs) if (o !== d) { const ox = p.x - o.m.position.x, oz = p.z - o.m.position.z, ol = Math.hypot(ox, oz); if (ol < 0.8 && ol > 1e-4) { p.x += ox / ol * (0.8 - ol) * 0.5; p.z += oz / ol * (0.8 - ol) * 0.5; } }
      resolve(p, 0.35);
      d.m.rotation.y = d.yaw;
      d.m.visible = dP < 70;

      // pose
      d.sit += (sitGoal - d.sit) * Math.min(1, dt * 3);
      d.squat += (squatGoal - d.squat) * Math.min(1, dt * 3);
      d.lift += ((forceYaw !== null && Math.abs(dy) < 0.25 ? liftGoal : 0) - d.lift) * Math.min(1, dt * 4);
      d.stream.visible = d.state === 'pee' && d.lift > 0.75 && d.timer > 0.4;
      if (d.stream.visible) d.stream.scale.set(1, 1 + Math.sin(t * 40) * 0.03, 1 + Math.sin(t * 33) * 0.04);
      d.sniff += (sniffGoal - d.sniff) * Math.min(1, dt * 4);
      const s = d.speed, A = Math.min(1, s / 3) * (s > 4.5 ? 0.75 : 0.55);
      d.phase += dt * (s > 4.5 ? 11 : 8.5) * Math.min(1, s / 1.5 + 0.05);
      const bob = Math.abs(Math.sin(d.phase)) * 0.025 * Math.min(1, s / 2);
      p.y = gh(p.x, p.z);
      d.tor.position.y = 0.44 - 0.24 * d.sit - 0.12 * d.squat + bob;
      d.tor.rotation.x = -0.09 * d.lift;
      d.tor.rotation.z = 0.55 * d.sit + 0.2 * d.squat + (s > 4.5 ? Math.sin(d.phase * 2) * 0.04 : 0);
      for (const L of d.legs) {
        const ph = d.phase + L.ph, sw = Math.sin(ph) * A, lift = Math.max(0, Math.cos(ph)) * A;
        if (L.hind) {
          const kick = d.state === 'scratch' ? Math.max(0, Math.sin(t * 18 + L.ph)) * 0.9 : 0;   // scratching snow back
          L.u.rotation.z = L.rest[0] + sw * (1 - d.sit) + 0.55 * d.squat - kick;
          L.l.rotation.z = (L.rest[1] - lift * 0.9) * (1 - d.sit) + -2.4 * d.sit - 0.75 * d.squat + kick * 0.4;
          const lifted = L.side > 0 ? d.lift : 0;                                                 // right hind leg up
          L.u.rotation.x = -L.side * 1.35 * lifted;
          L.u.rotation.z += 0.3 * lifted;
        } else {
          L.u.rotation.z = sw * (1 - d.sit) - 0.55 * d.sit - 0.18 * d.squat;
          L.l.rotation.z = -lift * 1.1 * (1 - d.sit);
        }
      }
      d.neck.rotation.z = -0.95 * d.sniff + Math.sin(d.phase * 2) * 0.04 * A + 0.1 * d.sit;
      d.head.rotation.z = -0.35 * d.sniff + (d.sniff > 0.5 ? Math.sin(t * 9) * 0.08 : 0);
      d.head.rotation.x = d.sit > 0.5 && dP < 8 ? Math.sin(t * 0.8) * 0.25 : 0;   // head tilt
      d.wagT = Math.max(0, d.wagT - dt);
      const wagAmp = Math.max(wag, d.wagT > 0 ? 1 : 0);
      d.tail.rotation.y = Math.sin(t * (6 + wagAmp * 10)) * (0.15 + wagAmp * 0.45);
      d.tail.rotation.z = (d.b.tail === 'long' ? (d.state === 'flee' ? -0.7 : 0.25 * wagAmp) : 0) + 0.7 * d.squat;
      for (const e of d.ears) {
        if (d.b.ear === 'flop') e.ep.rotation.x = e.s * (0.45 + Math.abs(Math.sin(d.phase)) * 0.5 * A + (d.state === 'flee' ? 0.4 : 0));
        else e.ep.rotation.z = d.state === 'flee' ? -0.6 : 0;   // laika ears flatten when scared
      }
      const panting = s > 3 || d.state === 'follow' || d.state === 'ball';
      d.tongue.visible = panting;
      // breath in the cold air
      d.puffT -= dt;
      if (d.puffT <= 0 && d.m.visible && dP < 22) {
        d.puffT = panting ? rand(0.35, 0.55) : rand(1.2, 2.2);
        d.head.updateWorldMatrix(true, false);
        const np = V(0.27, -0.03, 0).applyMatrix4(d.head.matrixWorld);
        puff(np, V(Math.cos(d.yaw), 0, -Math.sin(d.yaw)));
      }
    }
    for (const pp of poops) {
      pp.age += dt; pp.steamT -= dt;
      if (pp.age < 25 && pp.steamT <= 0 && Math.hypot(player.x - pp.g.position.x, player.z - pp.g.position.z) < 25) { pp.steamT = rand(0.5, 1.1); puff(pp.g.position.clone().add(V(0, 0.1, 0)), V(0, 0.4, 0)); }
      if (!pp.stepped && Math.hypot(player.x - pp.g.position.x, player.z - pp.g.position.z) < 0.35) { pp.stepped = true; pp.g.scale.set(1.4, 0.35, 1.4); if (ctx.onPoop) ctx.onPoop(); }
    }
    for (let i = puffs.length - 1; i >= 0; i--) {
      const f = puffs[i]; f.life -= dt; f.s.position.addScaledVector(f.v, dt);
      f.s.scale.setScalar(0.12 + (1.1 - f.life) * 0.45); f.s.material.opacity = Math.max(0, f.life / 1.1) * 0.55;
      if (f.life <= 0) { scene.remove(f.s); f.s.material.dispose(); puffs.splice(i, 1); }
    }
  }
  function clampAbs(v, m) { return Math.max(-m, Math.min(m, v)); }

  // debug helper: make a dog do something right away
  function force(d, what) {
    if (what === 'pee') { if (findPeeSpot(d)) setState(d, 'peeGo', 15); }
    if (what === 'poop') setState(d, 'poop', 3.5);
  }
  // something smells good: the nearest few dogs come running
  function attract(pos, n = 4) {
    dogs.filter((d) => d.state !== 'flee').sort((a, b) => a.m.position.distanceTo(pos) - b.m.position.distanceTo(pos)).slice(0, n)
      .forEach((d) => { setState(d, 'trash', rand(10, 16)); d.spot.set(pos.x + rand(-1, 1), 0, pos.z + rand(-1, 1)); d.stream.visible = false; });
  }
  return { dogs, update, hit, force, attract, poops, decals };
}
