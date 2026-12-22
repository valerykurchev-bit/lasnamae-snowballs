/* ============================================================
   peds.js — grown-ups going about their evening: they come out of
   the entrances and walk to the shop, the kiosk, the bus stop or
   another stairwell. Men in ushankas with briefcases, women in
   fur hats or headscarves with string bags, a mother pushing a
   pram, an old man with a cane. Hit one and you'll hear about it.
   ============================================================ */

export function createPeds(C) {
  const { THREE, scene, gh, rand, TAU, canvasTex, resolve, boxes, pois } = C;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const vcMat = new THREE.MeshLambertMaterial({ vertexColors: true });
  const pick = (a) => a[(Math.random() * a.length) | 0];

  // a few shared painted faces
  const faces = [0, 1, 2, 3, 4, 5].map((i) => {
    const old = i >= 4, skin = ['#e8c0a4', '#f0c8aa', '#dcae90', '#e4b89c', '#e2b49a', '#d8a890'][i];
    const t = canvasTex(128, 64, (c) => {
      c.fillStyle = skin; c.fillRect(0, 0, 128, 64);
      for (const s of [-1, 1]) { c.fillStyle = '#2a2220'; c.beginPath(); c.ellipse(32 + s * 5, 30, 1.6, 1.3, 0, 0, TAU); c.fill(); c.strokeStyle = old ? '#a8a4a0' : '#4a3020'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(32 + s * 3, 26.5); c.lineTo(32 + s * 8, 26); c.stroke(); }
      c.strokeStyle = '#8a4a44'; c.lineWidth = 1; c.beginPath(); c.moveTo(29, 40); c.lineTo(35, 40); c.stroke();
      if (i === 1 || i === 4) { c.fillStyle = i === 4 ? '#c8c4c0' : '#4a3020'; c.fillRect(27, 36, 10, 2.2); }   // moustache
      const r = c.createRadialGradient(32, 36, 0, 32, 36, 12); r.addColorStop(0, 'rgba(220,110,100,.25)'); r.addColorStop(1, 'rgba(220,110,100,0)'); c.fillStyle = r; c.fillRect(18, 26, 28, 20);
    });
    return new THREE.MeshLambertMaterial({ map: t, emissive: 0x241a14 });
  });

  // merge a node's plain-coloured mesh children into one vertex-coloured mesh (textured ones stay)
  function compact(node) {
    for (const c of [...node.children]) if (!c.isMesh) compact(c);
    const kids = node.children.filter((c) => c.isMesh && !c.material.map);
    if (kids.length < 2) return;
    let nPos = 0, nIdx = 0;
    for (const k of kids) { nPos += k.geometry.attributes.position.count; nIdx += k.geometry.index ? k.geometry.index.count : k.geometry.attributes.position.count; }
    const pos = new Float32Array(nPos * 3), nor = new Float32Array(nPos * 3), col = new Float32Array(nPos * 3), idx = new Uint32Array(nIdx);
    const v = new THREE.Vector3(), nm = new THREE.Matrix3(); let po = 0, io = 0;
    for (const k of kids) {
      k.updateMatrix(); nm.getNormalMatrix(k.matrix); const gp = k.geometry.attributes.position, gn = k.geometry.attributes.normal, c = k.material.color;
      for (let i = 0; i < gp.count; i++) {
        v.fromBufferAttribute(gp, i).applyMatrix4(k.matrix); pos.set([v.x, v.y, v.z], (po + i) * 3);
        v.fromBufferAttribute(gn, i).applyMatrix3(nm).normalize(); nor.set([v.x, v.y, v.z], (po + i) * 3); col.set([c.r, c.g, c.b], (po + i) * 3);
      }
      if (k.geometry.index) for (let i = 0; i < k.geometry.index.count; i++) idx[io++] = k.geometry.index.getX(i) + po; else for (let i = 0; i < gp.count; i++) idx[io++] = po + i;
      po += gp.count; node.remove(k);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setIndex(new THREE.BufferAttribute(idx, 1));
    node.add(new THREE.Mesh(geo, vcMat));
  }

  function makeAdult(o) {
    const g = new THREE.Group();
    const M = (c) => new THREE.MeshLambertMaterial({ color: c });
    const add = (geo, c, x, y, z, parent = g) => { const m = new THREE.Mesh(geo, typeof c === 'number' ? M(c) : c); m.position.set(x, y, z); parent.add(m); return m; };
    const S = (r, c, x, y, z, parent, sx = 1, sy = 1, sz = 1, seg = 12) => { const m = add(new THREE.SphereGeometry(r, seg, (seg * 0.7) | 0), c, x, y, z, parent); m.scale.set(sx, sy, sz); return m; };
    const hip = o.woman ? 0.8 : 0.86;
    const legs = [-1, 1].map((s) => {
      const p = new THREE.Group(); p.position.set(s * 0.1, hip, 0); g.add(p);
      add(new THREE.CapsuleGeometry(0.07, hip - 0.2, 3, 8), o.legs, 0, -hip / 2 + 0.02, 0, p);
      S(0.08, o.boots, 0, -hip + 0.05, 0.05, p, 1, 0.65, 1.5); add(new THREE.CylinderGeometry(0.075, 0.08, 0.2, 10), o.boots, 0, -hip + 0.14, 0, p);
      return p;
    });
    // long winter coat
    const bottom = o.woman ? 0.42 : 0.6;
    const pts = [[0, bottom - 0.01], [o.woman ? 0.29 : 0.25, bottom], [0.25, bottom + 0.3], [0.24, 1.15], [0.235, 1.38], [0.17, 1.47], [0, 1.49]].map(([r, h]) => new THREE.Vector2(r, h));
    add(new THREE.LatheGeometry(pts, 18), o.coat, 0, 0, 0).scale.z = 0.78;
    add(new THREE.BoxGeometry(0.02, 1.47 - bottom - 0.1, 0.02), new THREE.Color(o.coat).multiplyScalar(0.7).getHex(), 0, (1.47 + bottom) / 2, 0.2);
    for (let i = 0; i < 4; i++) S(0.018, 0x1a1a1a, 0.05, 1.3 - i * 0.17, 0.195, g);
    if (o.collar) { const c = add(new THREE.TorusGeometry(0.15, 0.055, 6, 16), o.collar, 0, 1.45, 0); c.rotation.x = Math.PI / 2; }
    const sc = add(new THREE.TorusGeometry(0.11, 0.045, 6, 14), o.scarf, 0, 1.5, 0.01); sc.rotation.x = Math.PI / 2;
    const arms = [-1, 1].map((s) => {
      const p = new THREE.Group(); p.position.set(s * 0.27, 1.4, 0); g.add(p);
      add(new THREE.CapsuleGeometry(0.068, 0.44, 3, 8), o.coat, s * 0.01, -0.27, 0, p).rotation.z = -s * 0.06;
      S(0.055, o.gloves, s * 0.02, -0.55, 0, p);
      return p;
    });
    const head = new THREE.Group(); head.position.set(0, 1.64, 0); g.add(head);
    add(new THREE.SphereGeometry(0.12, 16, 12), faces[o.face], 0, 0, 0, head).scale.y = 1.08;
    S(0.022, 0xdcae90, 0, -0.01, 0.12, head);
    // hats
    if (o.hat === 'ushanka') { S(0.13, o.hatC, 0, 0.07, 0, head, 1.05, 0.75, 1.05); const b = add(new THREE.TorusGeometry(0.128, 0.035, 6, 16), o.hatC, 0, 0.04, 0, head); b.rotation.x = Math.PI / 2; for (const s of [-1, 1]) S(0.05, o.hatC, s * 0.125, -0.03, 0, head, 0.5, 1.1, 1); }
    else if (o.hat === 'fur') add(new THREE.CylinderGeometry(0.15, 0.13, 0.17, 16), o.hatC, 0, 0.1, 0, head);
    else if (o.hat === 'scarf') { S(0.132, o.hatC, 0, 0.02, -0.01, head, 1, 1, 1); S(0.03, o.hatC, 0, -0.12, 0.06, head); }
    else if (o.hat === 'cap') { S(0.125, o.hatC, 0, 0.06, -0.005, head, 1, 0.6, 1); add(new THREE.BoxGeometry(0.15, 0.015, 0.09), o.hatC, 0, 0.045, 0.12, head); }
    else { S(0.128, o.hatC, 0, 0.05, 0, head, 1, 0.85, 1); S(0.04, 0xf2f2ee, 0, 0.17, 0, head); }
    // things to carry
    const hand = arms[1];
    if (o.carry === 'briefcase') add(new THREE.BoxGeometry(0.09, 0.28, 0.36), 0x3a2618, 0.03, -0.72, 0, hand);
    if (o.carry === 'bag') { add(new THREE.SphereGeometry(0.13, 8, 6), new THREE.MeshBasicMaterial({ color: 0x8a7a4a, wireframe: true }), 0.02, -0.75, 0, hand).scale.set(0.8, 1.15, 0.8); add(new THREE.CapsuleGeometry(0.04, 0.12, 3, 6), 0x9a6a2a, 0.02, -0.72, 0, hand); }
    if (o.carry === 'handbag') add(new THREE.BoxGeometry(0.08, 0.18, 0.26), 0x6a2a2a, 0.03, -0.66, 0, hand);
    if (o.carry === 'cane') add(new THREE.CylinderGeometry(0.012, 0.012, 0.85, 6), 0x4a3020, 0, -0.95, 0.1, arms[0]);
    let pram = null;
    if (o.carry === 'pram') {
      pram = new THREE.Group(); pram.position.set(0, 0, 0.85); g.add(pram);
      const pc = pick([0x3a5a8a, 0x8a3a4a, 0x4a6a4a]);
      add(new THREE.BoxGeometry(0.42, 0.32, 0.72), pc, 0, 0.62, 0, pram);
      add(new THREE.SphereGeometry(0.24, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), pc, 0, 0.75, -0.22, pram).scale.set(0.95, 1, 0.9);
      for (const sx of [-0.2, 0.2]) for (const sz of [-0.28, 0.28]) { const w = add(new THREE.TorusGeometry(0.12, 0.02, 6, 14), 0x22252a, sx, 0.13, sz, pram); w.rotation.y = Math.PI / 2; }
      add(new THREE.CylinderGeometry(0.012, 0.012, 0.5, 6), 0xb8bcc4, 0, 0.9, -0.45, pram).rotation.z = Math.PI / 2;
      add(new THREE.BoxGeometry(0.4, 0.04, 0.68), 0xe8eef8, 0, 0.8, 0.02, pram);
    }
    compact(g);
    g.userData = { legs, arms, head, pram }; g.rotation.order = 'YXZ';
    scene.add(g);
    return g;
  }

  const MEN = { hat: ['ushanka', 'ushanka', 'cap', 'knit'], coat: [0x2a2c33, 0x3a3226, 0x4a4a52, 0x2a3a4a, 0x5a4a3a], carry: ['briefcase', 'bag', 'none', 'none', 'cane'] };
  const WOMEN = { hat: ['fur', 'fur', 'scarf', 'knit'], coat: [0x6a2a3a, 0x3a4a6a, 0x5a3a2a, 0x8a7a6a, 0x2a2a2e, 0x7a4a5a], carry: ['bag', 'handbag', 'pram', 'none', 'bag'] };
  function randomAdult() {
    const woman = Math.random() < 0.55, T = woman ? WOMEN : MEN;
    const hat = pick(T.hat);
    return {
      woman, hat, coat: pick(T.coat), carry: pick(T.carry), face: woman ? pick([0, 2, 3, 5]) : pick([1, 3, 4, 2]),
      legs: woman ? pick([0x3a2a24, 0x2a2a2e, 0x5a4a3a]) : pick([0x22252c, 0x2a2a2e, 0x3a3a40]), boots: pick([0x1a1a1c, 0x2a1e16, 0x3a3a3e]),
      hatC: hat === 'scarf' ? pick([0x9a2630, 0x2a6a4a, 0x3a3a8a, 0xc8a04a]) : hat === 'knit' ? pick([0xc0302a, 0x2a5a9a, 0xe8e2d0, 0x3a7a4a]) : pick([0x3a2a20, 0x2a2a2a, 0x6a5a4a, 0x8a8a8a]),
      collar: Math.random() < 0.5 ? pick([0x6a4a30, 0x3a2a20, 0xb0a090]) : null, scarf: pick([0x9a2630, 0xe8e2d0, 0x3a5a8a, 0x6a6a6a, 0xc8a04a]), gloves: pick([0x2a1e16, 0x1a1a1c, 0x6a2a2a]),
    };
  }

  /* ---------- walking between places ---------- */
  const inBox = (x, z, m) => boxes.some((b) => x > b[0] - m && x < b[1] + m && z > b[2] - m && z < b[3] + m);
  function clear(a, b) {
    const d = Math.hypot(b.x - a.x, b.z - a.z), n = Math.ceil(d / 1.5);
    for (let i = 1; i < n; i++) { const t = i / n; if (inBox(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t, 0.6)) return false; }
    return true;
  }
  let here0 = { x: 0, z: 0 };
  function route(from, dest) {
    here0 = from;
    if (clear(from, dest)) return [dest];
    for (let i = 0; i < 14; i++) {
      const via = { x: here0.x + rand(-60, 60), z: here0.z + rand(-60, 60) };
      if (!inBox(via.x, via.z, 1.5) && clear(from, via) && clear(via, dest)) return [via, dest];
    }
    return null;
  }
  function planTrip(p) {
    const here = { x: p.g.position.x, z: p.g.position.z };
    for (let i = 0; i < 12; i++) {
      const d = pick(pois); const dist = Math.hypot(d.x - here.x, d.z - here.z);
      if (dist < 12 || dist > 160) continue;
      const r = route(here, d); if (r) { p.path = r; p.dest = d; return true; }
    }
    return false;
  }

  const peds = [];
  for (let i = 0; i < 64; i++) {
    const o = randomAdult(), g = makeAdult(o);
    g.scale.setScalar(rand(0.95, 1.06));
    const p = { g, o, state: 'inside', timer: i < 36 ? 0 : rand(2, 40), path: [], dest: null, speed: o.carry === 'pram' || o.carry === 'cane' ? rand(0.8, 1.0) : rand(1.15, 1.55), phase: rand(0, 6), stuckT: 0, last: V(0, 0, 0), angry: 0, yaw: 0, hp: 60, flee: 0, stagger: 0, fall: 0, down: 0 };
    g.visible = false;
    if (i < 36) {   // many are already out and about
      const d = pick(pois); g.position.set(d.x + rand(-1, 1), 0, d.z + rand(-1, 1)); g.visible = true;
      if (planTrip(p)) p.state = 'walk'; else { g.visible = false; p.timer = rand(1, 5); }
    }
    peds.push(p);
  }

  const starTex = canvasTex(32, 32, (c) => { c.fillStyle = '#ffe27a'; c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 6 : 15; c.lineTo(16 + Math.cos(a) * r, 16 + Math.sin(a) * r); } c.fill(); });
  const starMat = new THREE.SpriteMaterial({ map: starTex, transparent: true, depthWrite: false });
  const moundGeo = new THREE.SphereGeometry(1, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), moundMat = new THREE.MeshLambertMaterial({ color: 0xf2f6fc });
  function knockDown(p, dir) {
    p.state = 'down'; p.down = 0; p.fall = 0;
    if (dir && (dir.x || dir.z)) p.yaw = Math.atan2(-dir.x, -dir.z);   // face where it came from, fall away from it
    p.stars = new THREE.Group(); for (let i = 0; i < 3; i++) { const s = new THREE.Sprite(starMat); s.scale.setScalar(0.22); p.stars.add(s); } scene.add(p.stars);
    p.mound = new THREE.Mesh(moundGeo, moundMat); p.mound.scale.set(0.01, 0.01, 0.01); scene.add(p.mound);
    if (C.onKnockDown) C.onKnockDown(p);
  }
  function updateDown(p, dt) {
    const g = p.g, u = g.userData, pos = g.position;
    p.down += dt;
    // 1) topple backwards with a little bounce, arms flung out
    const t = Math.min(1, p.down / 0.55), ease = t < 1 ? t * t * (3 - 2 * t) : 1, bounce = p.down > 0.55 && p.down < 0.8 ? Math.sin((p.down - 0.55) / 0.25 * Math.PI) * 0.08 : 0;
    g.rotation.set(-ease * (Math.PI / 2 - 0.06) + bounce, p.yaw, 0);
    pos.y = gh(pos.x, pos.z) + 0.12 * ease;
    u.arms[0].rotation.set(-0.4, 0, -1.2 * ease); u.arms[1].rotation.set(-0.4, 0, 1.2 * ease);
    u.legs[0].rotation.x = 0.25 * ease; u.legs[1].rotation.x = -0.1 * ease;
    // 2) dizzy stars over the head while they lie there
    const fx = -Math.sin(p.yaw), fz = -Math.cos(p.yaw), hx = pos.x + fx * 1.55, hz = pos.z + fz * 1.55;
    p.stars.visible = p.down > 0.6 && p.down < 4;
    p.stars.children.forEach((s, i) => { const a = p.down * 4 + i * 2.1; s.position.set(hx + Math.cos(a) * 0.3, gh(hx, hz) + 0.55 + Math.sin(p.down * 6 + i) * 0.05, hz + Math.sin(a) * 0.3); });
    // 3) the snow covers them up, then the mound melts away
    const mx = pos.x + fx * 0.8, mz = pos.z + fz * 0.8;
    if (p.down > 3) { const k = Math.min(1, (p.down - 3) / 1.6); p.mound.position.set(mx, gh(mx, mz), mz); p.mound.rotation.y = p.yaw; p.mound.scale.set(0.55 * k + 0.01, 0.5 * k + 0.01, 1.05 * k + 0.01); }
    if (p.down > 4.8) g.visible = false;
    if (p.down > 8) { const k = Math.max(0, 1 - (p.down - 8) / 2); p.mound.scale.y = 0.5 * k + 0.001; }
    if (p.down > 10) {
      scene.remove(p.stars); scene.remove(p.mound); p.stars = p.mound = null;
      g.rotation.set(0, 0, 0); u.arms.forEach((a) => a.rotation.set(0, 0, 0)); u.legs.forEach((l) => l.rotation.set(0, 0, 0));
      p.hp = 60; p.state = 'inside'; p.timer = rand(15, 40);
    }
  }
  function update(dt, ctx) {
    const { player, eye } = ctx;
    for (const p of peds) {
      const g = p.g, pos = g.position, u = g.userData;
      if (p.state === 'down') { updateDown(p, dt); continue; }
      if (p.state === 'inside') {
        p.timer -= dt;
        if (p.timer <= 0) {
          const d = pick(pois.filter((q) => q.type === 'door' || q.type === 'shop' || q.type === 'bus'));
          pos.set(d.x, 0, d.z);
          if (planTrip(p)) { p.state = 'walk'; g.visible = true; p.stuckT = 0; p.last.copy(pos); } else p.timer = rand(1, 4);
        }
        continue;
      }
      if (p.state === 'wait') {
        p.timer -= dt; u.legs.forEach((l) => (l.rotation.x *= 0.85)); u.arms.forEach((a) => (a.rotation.x *= 0.85));
        if (p.timer <= 0) { if (p.dest.type === 'bus') { p.state = 'inside'; g.visible = false; p.timer = rand(8, 30); } else if (planTrip(p)) p.state = 'walk'; else { p.state = 'inside'; g.visible = false; p.timer = rand(3, 10); } }
      } else if (p.state === 'walk') {
        const tgt = p.path[0];
        const dx = tgt.x - pos.x, dz = tgt.z - pos.z, d = Math.hypot(dx, dz);
        const sp = p.speed * (p.angry > 0 ? 1.6 : 1);
        if (d < 0.6) {
          p.path.shift();
          if (!p.path.length) {
            const t = p.dest.type;
            if (t === 'door') { p.state = 'inside'; g.visible = false; p.timer = rand(6, 40); }
            else { p.state = 'wait'; p.timer = t === 'bus' ? rand(10, 25) : t === 'shop' ? rand(2, 5) : rand(3, 7); if (t === 'shop') { p.state = 'inside'; g.visible = false; p.timer = rand(5, 15); } }
            continue;
          }
        } else {
          pos.x += dx / d * sp * dt; pos.z += dz / d * sp * dt;
          let wy = Math.atan2(dx, dz) - p.yaw; wy = Math.atan2(Math.sin(wy), Math.cos(wy)); p.yaw += wy * Math.min(1, dt * 6);
        }
        // step aside for the player
        const px = pos.x - player.x, pz = pos.z - player.z, pd = Math.hypot(px, pz);
        if (pd < 0.75 && pd > 1e-3) { pos.x += px / pd * (0.75 - pd); pos.z += pz / pd * (0.75 - pd); }
        resolve(pos, 0.32);
        // stuck? try another trip
        p.stuckT += dt;
        if (p.stuckT > 2.5) { if (p.last.distanceTo(pos) < 0.8) { if (!planTrip(p)) { p.state = 'inside'; g.visible = false; p.timer = rand(2, 8); } } p.stuckT = 0; p.last.copy(pos); }
        // walk cycle
        p.phase += dt * sp * 4.2;
        const s = Math.sin(p.phase) * 0.55;
        u.legs[0].rotation.x = s; u.legs[1].rotation.x = -s;
        if (u.pram) { u.arms[0].rotation.x = u.arms[1].rotation.x = -1.15; }
        else if (p.o.carry === 'cane') { u.arms[0].rotation.x = -0.35 + s * 0.3; u.arms[1].rotation.x = s * 0.4; }
        else { u.arms[0].rotation.x = -s * 0.6; u.arms[1].rotation.x = p.o.carry !== 'none' ? s * 0.2 : s * 0.6; }
      }
      p.angry = Math.max(0, p.angry - dt); p.stagger = Math.max(0, p.stagger - dt * 3);
      if (p.flee > 0 && p.state === 'walk') {   // run away from the shooter for a bit
        p.flee -= dt; const ax = pos.x - C.playerRef.x, az = pos.z - C.playerRef.z, al = Math.hypot(ax, az) || 1;
        pos.x += ax / al * 2.2 * dt; pos.z += az / al * 2.2 * dt; resolve(pos, 0.32); p.yaw = Math.atan2(ax, az);
      }
      if (p.angry > 1.2) { u.arms[1].rotation.x = -2.6 + Math.sin(p.angry * 18) * 0.25; }   // shaking a fist
      pos.y = gh(pos.x, pos.z);
      g.rotation.set(-Math.sin(p.stagger * Math.PI) * 0.35, p.yaw, Math.sin(p.stagger * 9) * 0.08 * p.stagger);
      g.visible = p.state !== 'inside' && Math.hypot(pos.x - eye.x, pos.z - eye.z) < 90;
    }
  }
  function hit(p, dmg = 0, dir = null) {
    if (p.state === 'down' || p.state === 'inside') return;
    p.hp -= dmg; p.stagger = 1;
    if (dir) { const l = Math.hypot(dir.x, dir.z) || 1; p.g.position.x += dir.x / l * Math.min(0.6, dmg * 0.02); p.g.position.z += dir.z / l * Math.min(0.6, dmg * 0.02); }
    if (p.hp <= 0) { knockDown(p, dir); return; }
    p.angry = 2.4; p.flee = dmg > 5 ? 3 : 0; p.yaw = Math.atan2(C.playerRef.x - p.g.position.x, C.playerRef.z - p.g.position.z);
    if (p.state === 'wait') p.state = 'walk';
  }
  const positions = () => peds.filter((p) => p.state !== 'inside' && p.state !== 'down').map((p) => p.g.position);
  return { peds, update, hit, positions };
}
