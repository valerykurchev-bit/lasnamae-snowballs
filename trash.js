/* ============================================================
   trash.js — every so often a grandma opens her window, leans
   out with the enamel bucket and dumps the rubbish into the
   yard. The bag bursts on the snow and the gulls go berserk.
   ============================================================ */

export function createTrashEvent(C) {
  const { THREE, scene, gh, rand, TAU, canvasTex, makePerson, windows, gulls, dogs } = C;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const lam = (c, o) => new THREE.MeshLambertMaterial(Object.assign({ color: c }, o));

  /* ---------- the window rig (built once, moved to whichever window is chosen) ---------- */
  const rig = new THREE.Group(); rig.visible = false; scene.add(rig);
  const room = canvasTex(128, 144, (c) => {
    c.fillStyle = '#e8c48a'; c.fillRect(0, 0, 128, 144);
    c.fillStyle = 'rgba(160,90,60,.35)'; for (let x = 6; x < 128; x += 16) for (let y = 6; y < 144; y += 16) { c.beginPath(); c.arc(x + (y % 32 ? 8 : 0), y, 3, 0, TAU); c.fill(); }   // wallpaper
    c.fillStyle = '#6a4a2a'; c.fillRect(0, 108, 128, 36);                     // sideboard
    c.fillStyle = '#c9e0f0'; c.fillRect(14, 84, 34, 24); c.fillStyle = '#d8d0c0'; c.fillRect(70, 80, 40, 28);
    c.fillStyle = '#fff3c8'; c.beginPath(); c.arc(64, 22, 14, 0, Math.PI); c.fill(); c.fillRect(63, 0, 2, 22);   // lampshade
  });
  const interior = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.88), new THREE.MeshBasicMaterial({ map: room })); interior.position.z = 0.03; rig.add(interior);
  const sill = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.3, 0.55), lam(0x8f9196)); sill.position.set(0, -0.94 - 0.65, 0.275); rig.add(sill);
  const sillTop = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.05, 0.6), lam(0xe9f0fb)); sillTop.position.set(0, -0.92, 0.3); rig.add(sillTop);
  const leaves = [];
  for (const s of [-1, 1]) {
    const piv = new THREE.Group(); piv.position.set(s * 0.85, 0, 0.06); rig.add(piv);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.84, 1.86, 0.05), lam(0xd6d8d4)); frame.position.x = -s * 0.42; piv.add(frame);
    const glass = new THREE.Mesh(new THREE.BoxGeometry(0.68, 1.68, 0.055), lam(0x2c3c55, { emissive: 0x1a2030 })); glass.position.x = -s * 0.42; piv.add(glass);
    leaves.push({ piv, s });
  }
  const granny = makePerson({ babushka: true, coat: 0x5a6a8a, hat: [0x2a6a4a, 0x9a2630, 0x3a3a8a][(Math.random() * 3) | 0], pants: 0x5a4a3a, mitt: 0xe8c8a8, skin: 0xe8b8a0, scale: 1.1 });
  scene.remove(granny); rig.add(granny); granny.rotation.order = 'YXZ';
  granny.traverse((o) => { if (o.isMesh && (o.geometry.type === 'CylinderGeometry' || o.geometry.type === 'TorusGeometry') && o.parent && o.parent.parent === granny.userData.armL) o.visible = false; });   // no cane at the window
  // the enamel bucket with rubbish
  const bucket = new THREE.Group(); granny.add(bucket); bucket.position.set(0, 1.0, 0.45);
  const enamel = lam(0x3a7a9a);
  const bk = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.12, 0.28, 16, 1, true), lam(0x3a7a9a, { side: THREE.DoubleSide })); bucket.add(bk);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.012, 6, 18), lam(0xf2f2ee)); rim.rotation.x = Math.PI / 2; rim.position.y = 0.14; bucket.add(rim);
  const bottom = new THREE.Mesh(new THREE.CircleGeometry(0.12, 14), enamel); bottom.rotation.x = Math.PI / 2; bottom.position.y = -0.14; bucket.add(bottom);
  const bagInBucket = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), lam(0x1e2230)); bagInBucket.scale.set(1, 0.7, 1); bagInBucket.position.y = 0.15; bucket.add(bagInBucket);

  /* ---------- rubbish ---------- */
  const bagMat = lam(0x1e2230);
  const fallingBag = new THREE.Group(); fallingBag.visible = false; scene.add(fallingBag);
  { const b = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), bagMat); b.scale.set(1, 0.85, 1); fallingBag.add(b); const k = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.14, 8), bagMat); k.position.y = 0.2; fallingBag.add(k); }
  const PIECES = [
    () => { const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.1, 3, 8), lam(0xb07a3a)); m.rotation.z = Math.PI / 2; return m; },          // bread crust
    () => { const m = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.015, 5, 10, Math.PI), lam(0xf0902a)); m.rotation.x = -Math.PI / 2; return m; },   // orange peel
    () => { const g = new THREE.Group(); const w = lam(0xf2eee2); const sp = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.01, 0.01), w); g.add(sp); for (let i = 0; i < 5; i++) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.008, 0.08), w); r.position.x = -0.07 + i * 0.035; g.add(r); } const h = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.06, 5), lam(0xa0a8b0)); h.rotation.z = -Math.PI / 2; h.position.x = 0.12; g.add(h); return g; },   // herring skeleton
    () => new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.1, 10), lam(0xb8bcc4)),                     // tin can
    () => { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.12), lam(0xe8e2d0, { side: THREE.DoubleSide })); m.rotation.x = -Math.PI / 2 + rand(-0.3, 0.3); return m; },  // newspaper
    () => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 5, 0, TAU, 0, Math.PI / 2), lam(0xf4efe4, { side: THREE.DoubleSide })); return m; },   // egg shell
    () => { const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.012, 0.09, 2, 5), lam(0x9a7a4a)); m.rotation.z = Math.PI / 2; return m; },        // potato peel
    () => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), lam(0xd8c04a)); m.scale.set(1.4, 0.5, 1); return m; },                 // old pirukas
  ];
  let pile = null;   // { g, pieces[], pos }
  function burst(pos) {
    if (pile) scene.remove(pile.g);
    const g = new THREE.Group(); scene.add(g);
    const torn = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8, 0, TAU, 0, Math.PI * 0.6), lam(0x1e2230, { side: THREE.DoubleSide }));
    torn.position.set(pos.x, gh(pos.x, pos.z) + 0.02, pos.z); torn.scale.set(1.2, 0.35, 1.1); g.add(torn);
    const pieces = [];
    for (let i = 0; i < 26; i++) {
      const m = PIECES[i % PIECES.length](), a = rand(0, TAU), r = rand(0.15, 1.5);
      const x = pos.x + Math.cos(a) * r, z = pos.z + Math.sin(a) * r;
      m.position.set(x, gh(x, z) + 0.03, z); m.rotation.y = rand(0, TAU); g.add(m); pieces.push(m);
    }
    pile = { g, pieces, pos: pos.clone() };
    return pile;
  }

  /* ---------- the event ---------- */
  const ev = { phase: 'idle', timer: rand(18, 30), t: 0, win: null, bagV: V(0, 0, 0) };
  const n = V(0, 0, 0);
  function start() {
    // prefer a window the player can see from the yard (not behind them is fine too — the gulls will tell)
    ev.win = windows[(Math.random() * windows.length) | 0];
    const w = ev.win; n.set(w.nx, 0, w.nz);
    rig.position.copy(w.pos).addScaledVector(n, 0.0); rig.rotation.set(0, w.th, 0); rig.visible = true;
    granny.position.set(0, -0.94 - 1.84, 0.12); granny.rotation.set(0, 0, 0);
    bucket.visible = true; bucket.rotation.set(0, 0, 0); bucket.position.set(0, 1.0, 0.45); bagInBucket.visible = true;
    leaves.forEach((l) => { l.piv.rotation.y = 0; });
    ev.phase = 'open'; ev.t = 0;
  }
  function update(dt, ctx) {
    const { sfx, onThrow, gullSys, dogSys } = ctx;
    if (ev.phase === 'idle') { ev.timer -= dt; if (ev.timer <= 0) start(); return; }
    ev.t += dt;
    const k = (a, b) => Math.min(1, Math.max(0, (ev.t - a) / (b - a)));   // 0..1 progress between two times
    const ease = (x) => x * x * (3 - 2 * x);
    const open = ease(k(0, 1.0)) * (1 - ease(k(7.0, 8.0)));
    leaves.forEach((l) => { l.piv.rotation.y = -l.s * open * 1.35; });
    const rise = ease(k(1.0, 2.0)) * (1 - ease(k(5.0, 6.5)));
    granny.position.y = -0.94 - 1.84 + rise * 1.84 * 0.92;
    const lean = ease(k(2.0, 2.8)) * (1 - ease(k(3.6, 4.6)));
    granny.rotation.x = 0.35 * lean;
    const u = granny.userData;
    u.armL.rotation.x = u.armR.rotation.x = -1.25 * Math.max(rise * 0.8, lean);
    u.armL.rotation.z = -0.25; u.armR.rotation.z = 0.25;
    // tip the bucket
    if (bucket.visible) { const tip = ease(k(2.7, 3.2)); bucket.rotation.x = tip * 2.1; bucket.position.set(0, 1.0 + tip * 0.15, 0.45 + tip * 0.15); }
    if (ev.phase === 'open' && ev.t > 3.0) {
      ev.phase = 'falling'; bagInBucket.visible = false;
      bucket.updateWorldMatrix(true, false);
      fallingBag.position.copy(V(0, 0.2, 0).applyMatrix4(bucket.matrixWorld)); fallingBag.visible = true;
      ev.bagV.set(n.x * rand(2.2, 3.4) + rand(-0.5, 0.5), 1.2, n.z * rand(2.2, 3.4) + rand(-0.5, 0.5));
      if (onThrow) onThrow(ev.win.floor);
      if (gullSys) gullSys.alert();
    }
    if (ev.phase === 'falling') {
      ev.bagV.y -= 9.8 * dt; fallingBag.position.addScaledVector(ev.bagV, dt);
      fallingBag.rotation.x += dt * 4; fallingBag.rotation.z += dt * 3;
      const p = fallingBag.position, g0 = gh(p.x, p.z);
      if (p.y <= g0 + 0.15) {
        fallingBag.visible = false; ev.phase = 'landed';
        const pl = burst(V(p.x, 0, p.z));
        if (sfx) { sfx.thud(); sfx.splat(); }
        if (gullSys) gullSys.frenzy(pl.pos, pl.pieces);
        if (dogSys) dogSys.attract(pl.pos, 4);
      }
    }
    if (ev.t > 8.2 && ev.phase !== 'falling') { rig.visible = false; ev.phase = 'idle'; ev.timer = rand(45, 90); }
  }
  function trigger(delay = 0.5) { if (ev.phase === 'idle') ev.timer = delay; }
  return { update, trigger, get pile() { return pile; }, get win() { return ev.win; }, get phase() { return ev.phase; } };
}
