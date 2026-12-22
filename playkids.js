/* ============================================================
   playkids.js — kids playing in the courtyard playgrounds all over
   the district: on the swings (which really swing), digging in the
   sandboxes, climbing up and whizzing down the slides, chasing each
   other, throwing snowballs at each other, and wandering off to the
   next playground. They're not part of the snowball challenge — but
   they don't like being hit either.
   ============================================================ */

export function createPlayKids(C) {
  const { THREE, scene, gh, rand, TAU, makePerson, playgrounds, resolve, throwBall, sfx, snow } = C;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const pick = (a) => a[(Math.random() * a.length) | 0];
  const vcMat = new THREE.MeshLambertMaterial({ vertexColors: true });

  // merge each node's plain-coloured meshes (textured ones — face, knitted hat, scarf — stay separate)
  function compact(node) {
    for (const c of [...node.children]) if (!c.isMesh) compact(c);
    const kids = node.children.filter((c) => c.isMesh && !c.material.map && !c.material.wireframe && c.material.isMeshLambertMaterial);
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

  const COATS = [0xc03a2f, 0x2e63b8, 0x3f9a58, 0xe0a02a, 0x8a3a8a, 0x2a8a8a, 0xd8762a, 0x5a5ab8, 0xb83a6a, 0x6a8a2a];
  const HATS = [0x3a3a40, 0xc0302a, 0xf2f2ee, 0x2c3a5a, 0x6a4a2a, 0x2a6a4a];
  const SCARVES = ['#f0f0f0', '#e8c43a', '#d02a4a', '#3f6aa0', '#3a8a4a', '#8a3a8a'];
  function randomKid() {
    const knit = Math.random() < 0.55;
    return {
      coat: pick(COATS), hat: pick(HATS), hatType: knit ? 'knit' : undefined, knit2: pick(['#ffffff', '#d02a4a', '#3f6aa0', '#f0c43a']), pompom: pick([0xffffff, 0xff7aa0, 0xf0c43a, 0x5ab8ff]),
      scarf: pick(SCARVES), scarf2: pick(SCARVES), hair: pick([0x6a4a2a, 0xd8b46a, 0x1a1a1a, 0xa0602a, 0x8a5a2a]), braids: Math.random() < 0.25, ribbon: pick([0xd02a4a, 0x3f6aa0, 0xf0c43a]),
      boots: Math.random() < 0.4 ? 'valenki' : undefined, bootColor: pick([0x5a5a60, 0x1c1c20, 0xa02a2a, 0x2a2a2e]), hood: Math.random() < 0.25, freckles: Math.random() < 0.2, glasses: Math.random() < 0.1,
      eye: pick(['#3a5a7a', '#4a7a5a', '#5a3a22', '#3a6aa0']), stripe: Math.random() < 0.3 ? 0xe8e8e8 : undefined, mouth: Math.random() < 0.15 ? 'o' : undefined, scale: rand(0.82, 1.02),
    };
  }

  const kids = [];
  if (!playgrounds.length) return { kids, update() {}, hitTest() { return null; } };
  const N = Math.min(42, playgrounds.length * 2);
  for (let i = 0; i < N; i++) {
    const pg = playgrounds[i % playgrounds.length], g = makePerson(randomKid());
    compact(g);
    const a = rand(0, TAU); g.position.set(pg.x + Math.cos(a) * 4, 0, pg.z + Math.sin(a) * 4);
    kids.push({ onSnowmanDone() { this.state = 'idle'; this.timer = rand(1, 3); }, g, u: g.userData, pg, state: 'idle', timer: rand(0, 2), target: V(0, 0, 0), speed: rand(2.4, 3.4), phase: rand(0, 6), yaw: rand(0, TAU), seat: -1, sl: null, laps: 0, armT: 0, throwT: rand(4, 15), flee: 0 });
  }

  function choose(k) {
    const pg = k.pg, r = Math.random();
    // build a snowman: join one nearby, or start one and call the others over
    if (snow && r < 0.09) {
      const p = k.g.position, open = snow.openNear(p, 25);
      if (open && snow.join(k, open)) { k.state = 'build'; return; }
      if (Math.random() < 0.6) {
        const pr = snow.start(k, pg.x, pg.z, 15);
        if (pr) { k.state = 'build'; for (const o of kids) if (o !== k && o.pg === pg && !o.build && (o.state === 'idle' || o.state === 'run') && Math.random() < 0.75 && snow.join(o, pr)) { leaveSeat(o); o.state = 'build'; } return; }
      }
    }
    const st = pg.swing, free = st.occ.indexOf(null);
    if (r < 0.28 && free >= 0) { st.occ[free] = k; k.seat = free; k.state = 'toSwing'; k.timer = 30; return; }
    if (r < 0.48) { k.state = 'toSand'; k.target.set(pg.sand.x + rand(-1, 1), 0, pg.sand.z + rand(-1, 1)); k.timer = 25; return; }
    if (r < 0.68) { k.via = null; k.state = 'toSlide'; k.laps = 1 + ((Math.random() * 3) | 0); k.timer = 25; return; }
    if (r < 0.93) { k.state = 'run'; k.timer = rand(5, 12); k.target.set(pg.x + rand(-7, 7), 0, pg.z + rand(-7, 7)); return; }
    // off to another playground nearby
    const near = playgrounds.filter((p) => p !== pg && Math.hypot(p.x - pg.x, p.z - pg.z) < 80);
    if (near.length) { k.pg = pick(near); k.state = 'walk'; k.target.set(k.pg.x + rand(-4, 4), 0, k.pg.z + rand(-4, 4)); k.timer = 60; k.speed = rand(1.8, 2.6); }
    else { k.state = 'run'; k.timer = 6; k.target.set(pg.x + rand(-7, 7), 0, pg.z + rand(-7, 7)); }
  }
  function leaveSeat(k) { if (k.seat >= 0) { k.pg.swing.occ[k.seat] = null; k.seat = -1; } }
  function walkTo(k, tx, tz, sp, dt) {
    const p = k.g.position, dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz);
    if (d > 0.05) { const s = Math.min(sp * dt, d); p.x += dx / d * s; p.z += dz / d * s; let w = Math.atan2(dx, dz) - k.yaw; w = Math.atan2(Math.sin(w), Math.cos(w)); k.yaw += w * Math.min(1, dt * 8); }
    return d;
  }
  const seatV = V(0, 0, 0);

  function update(dt, ctx) {
    const { eye, player, t } = ctx;
    for (const k of kids) {
      const g = k.g, p = g.position, u = k.u, sc = g.scale.x;
      const dEye = Math.hypot(p.x - eye.x, p.z - eye.z);
      k.timer -= dt; k.armT = Math.max(0, k.armT - dt * 3); k.flee = Math.max(0, k.flee - dt);
      let speed = 0, pose = 'stand', yOff = 0, pitch = 0;
      if (k.flee > 0 && k.state !== 'swing' && k.state !== 'slide') {
        const dx = p.x - player.x, dz = p.z - player.z, d = Math.hypot(dx, dz) || 1;
        walkTo(k, p.x + dx / d * 3, p.z + dz / d * 3, 4.2, dt); speed = 4.2; pose = 'walk';
      } else switch (k.state) {
        case 'idle': if (k.timer <= 0) choose(k); break;
        case 'build': {
          if (!k.build) { k.state = 'idle'; k.timer = 1; break; }
          const r = snow.step(k, dt, sfx); speed = r.speed;
          let w = r.face - k.yaw; w = Math.atan2(Math.sin(w), Math.cos(w)); k.yaw += w * Math.min(1, dt * 8);
          pose = r.pose === 'push' ? 'push' : r.pose === 'lift' ? 'lift' : r.pose === 'decorate' ? 'deco' : r.pose === 'wait' ? 'cheer' : speed > 0 ? 'walk' : 'stand';
          break;
        }
        case 'run':
          if (walkTo(k, k.target.x, k.target.z, k.speed, dt) < 0.5) k.target.set(k.pg.x + rand(-7, 7), 0, k.pg.z + rand(-7, 7));
          speed = k.speed; pose = 'walk';
          if (k.timer <= 0) { k.state = 'idle'; k.timer = rand(0.5, 2); }
          break;
        case 'walk':
          speed = k.speed; pose = 'walk';
          if (walkTo(k, k.target.x, k.target.z, k.speed, dt) < 0.8 || k.timer <= 0) { k.state = 'idle'; k.timer = 1; k.speed = rand(2.4, 3.4); }
          break;
        case 'toSwing': {
          const piv = k.pg.swing.pivots[k.seat]; seatV.set(0, -1.9, 0); piv.localToWorld(seatV);
          const st = k.pg.swing, bx = seatV.x - Math.sin(st.rot) * 0.6, bz = seatV.z - Math.cos(st.rot) * 0.6;
          speed = 2.6; pose = 'walk';
          if (walkTo(k, bx, bz, 2.6, dt) < 0.3) { k.state = 'swing'; k.timer = rand(10, 25); }
          if (k.timer <= 0) { leaveSeat(k); k.state = 'idle'; }
          break;
        }
        case 'swing': {
          const st = k.pg.swing, piv = st.pivots[k.seat];
          seatV.set(0, -1.9, 0); piv.localToWorld(seatV);
          p.set(seatV.x, 0, seatV.z); yOff = seatV.y - gh(seatV.x, seatV.z) - 0.6 * sc; pitch = piv.rotation.x; k.yaw = st.rot;
          st.pump = 0.5; pose = 'swing';
          if (k.timer <= 0) { leaveSeat(k); k.state = 'idle'; k.timer = 0.5; p.x -= Math.sin(st.rot) * 0.8; p.z -= Math.cos(st.rot) * 0.8; }
          break;
        }
        case 'toSand':
          speed = 2.4; pose = 'walk';
          if (walkTo(k, k.target.x, k.target.z, 2.4, dt) < 0.3) { k.state = 'sand'; k.timer = rand(8, 20); k.yaw = rand(0, TAU); }
          if (k.timer <= 0) k.state = 'idle';
          break;
        case 'sand': pose = 'dig'; yOff = -0.32 * sc; if (k.timer <= 0) { k.state = 'idle'; k.timer = 0.5; } break;
        case 'toSlide': {
          const s0 = k.pg.slide, f = s0.foot; speed = 2.6; pose = 'walk';
          // walk round the side of the slide rather than through it
          if (k.via === undefined || k.via === null) k.via = p.distanceTo(s0.side) < p.distanceTo(f) + 1.5 ? 1 : 0;
          if (k.via) { if (walkTo(k, s0.side.x, s0.side.z, 2.6, dt) < 0.6) k.via = 0; }
          else if (walkTo(k, f.x, f.z, 2.6, dt) < 0.7) { k.state = 'climb'; k.sl = 0; k.climbFrom = p.clone(); k.via = null; }
          if (k.timer <= 0) k.state = 'idle';
          break;
        }
        case 'climb': {
          const s = k.pg.slide; k.sl += dt / 1.6; const q = Math.min(1, k.sl);
          const f0 = k.climbFrom || s.foot; p.set(f0.x + (s.top.x - f0.x) * q, 0, f0.z + (s.top.z - f0.z) * q);
          yOff = (s.foot.y + (s.top.y - s.foot.y) * q) - gh(p.x, p.z); k.yaw = s.rot; pose = 'climb';
          if (q >= 1) { k.state = 'slide'; k.sl = 0; if (dEye < 30 && Math.random() < 0.5) sfx.yelp(); }
          break;
        }
        case 'slide': {
          const s = k.pg.slide, pts = s.chute; k.sl += dt / 1.3; const q = Math.min(0.999, k.sl) * (pts.length - 1), i = Math.floor(q), f = q - i;
          const a = pts[i], b = pts[Math.min(i + 1, pts.length - 1)];
          p.set(a.x + (b.x - a.x) * f, 0, a.z + (b.z - a.z) * f);
          yOff = a.y + (b.y - a.y) * f - gh(p.x, p.z) - 0.55 * sc; k.yaw = s.rot; pose = 'sit';
          if (k.sl >= 1) { p.set(s.end.x, 0, s.end.z); k.laps--; if (k.laps > 0) { k.state = 'toSlide'; k.via = null; k.timer = 20; } else { k.state = 'idle'; k.timer = 0.6; } }
          break;
        }
      }
      // the odd snowball at a friend
      k.throwT -= dt;
      if (k.throwT <= 0 && (k.state === 'run' || k.state === 'idle') && dEye < 70) {
        k.throwT = rand(5, 14);
        const others = kids.filter((o) => o !== k && o.state !== 'swing' && o.state !== 'slide' && o.state !== 'climb' && o.g.position.distanceTo(p) < 12 && o.g.position.distanceTo(p) > 2);
        if (others.length) { const o = pick(others); const to = o.g.position.clone(); to.y = gh(to.x, to.z) + 0.9; k.yaw = Math.atan2(to.x - p.x, to.z - p.z); k.armT = 1; throwBall(V(p.x, gh(p.x, p.z) + 1.2 * sc, p.z), to); }
      }
      if (pose === 'walk' || pose === 'push' || k.flee > 0) resolve(p, 0.35);
      p.y = gh(p.x, p.z) + yOff;
      g.rotation.order = 'YXZ'; g.rotation.set(pitch, k.yaw, 0);
      g.visible = dEye < 60;
      if (!g.visible) continue;
      // pose the body
      k.phase += dt * (speed * 3.4 + (pose === 'climb' ? 9 : 0));
      const sw = Math.sin(k.phase) * 0.8;
      u.armL.rotation.z = u.armR.rotation.z = 0;
      if (pose === 'walk') { u.legL.rotation.x = sw; u.legR.rotation.x = -sw; u.armL.rotation.x = -sw * 0.8; u.armR.rotation.x = sw * 0.8; }
      else if (pose === 'push') { u.legL.rotation.x = sw; u.legR.rotation.x = -sw; u.armL.rotation.x = u.armR.rotation.x = -1.25; }
      else if (pose === 'lift') { u.legL.rotation.x = u.legR.rotation.x = 0; u.armL.rotation.x = u.armR.rotation.x = -2.7; }
      else if (pose === 'deco') { u.legL.rotation.x = u.legR.rotation.x = 0; u.armR.rotation.x = -1.6 + Math.sin(t * 9 + k.phase) * 0.35; u.armL.rotation.x = -0.5; }
      else if (pose === 'cheer') { u.legL.rotation.x = u.legR.rotation.x = 0; u.armL.rotation.x = -0.3; u.armR.rotation.x = -2.6 + Math.sin(t * 6 + k.phase) * 0.4; }
      else if (pose === 'swing') { u.legL.rotation.x = u.legR.rotation.x = -1.35 + Math.sin(t * 2.3) * 0.35; u.armL.rotation.x = u.armR.rotation.x = -2.75; u.armL.rotation.z = -0.15; u.armR.rotation.z = 0.15; }
      else if (pose === 'sit') { u.legL.rotation.x = u.legR.rotation.x = -1.45; u.armL.rotation.x = u.armR.rotation.x = -1.1; u.armL.rotation.z = -0.5; u.armR.rotation.z = 0.5; }
      else if (pose === 'dig') { u.legL.rotation.x = u.legR.rotation.x = -1.3; u.armL.rotation.x = -0.9; u.armR.rotation.x = -1.2 + Math.sin(t * 7 + k.phase) * 0.6; }
      else if (pose === 'climb') { u.legL.rotation.x = sw * 0.6 - 0.4; u.legR.rotation.x = -sw * 0.6 - 0.4; u.armL.rotation.x = -2.2 + sw * 0.4; u.armR.rotation.x = -2.2 - sw * 0.4; }
      else { u.legL.rotation.x *= 0.8; u.legR.rotation.x *= 0.8; u.armL.rotation.x *= 0.8; u.armR.rotation.x *= 0.8; }
      if (k.armT > 0) u.armR.rotation.x = -2.4 * Math.sin(k.armT * Math.PI * 0.8);
    }
  }
  // a snowball reached a kid
  function hitTest(pos) {
    for (const k of kids) {
      if (!k.g.visible) continue;
      const p = k.g.position, dx = pos.x - p.x, dz = pos.z - p.z;
      if (dx * dx + dz * dz < 0.25 && pos.y > p.y && pos.y < p.y + 1.6 * k.g.scale.x) return k;
    }
    return null;
  }
  function hit(k, byPlayer) {
    if (k.state === 'build' && snow) { snow.abandon(k); k.state = 'idle'; k.timer = 1; }
    if (k.state === 'swing' || k.state === 'toSwing') leaveSeat(k);
    if (k.state === 'swing' || k.state === 'slide' || k.state === 'climb') { k.state = 'idle'; k.timer = 1; }
    if (byPlayer) k.flee = 3;
    sfx.yelp();
  }
  return { kids, update, hitTest, hit };
}
