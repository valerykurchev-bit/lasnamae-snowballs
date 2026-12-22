/* ============================================================
   destruct.js — shoot the yard to bits. Trees take damage and
   topple away from the hit; panel blocks get scorched, shed
   concrete and finally collapse into the ground in a cloud of dust,
   leaving a pile of rubble; parked cars and traffic burn out and
   blow up (setting off the ones next to them). Plus the smoke, fire,
   dust and debris for all of it.
   Static scenery is merged into big shared meshes, so each tree,
   block and car knows which vertices are its own (world.destr) and
   is moved by editing just those.
   ============================================================ */

export function createDestruction(C) {
  const { THREE, scene, world, boxes, gh, rand, phys, camera, cb } = C;
  const D = world.destr, TAU = Math.PI * 2;
  const anims = [], debris = [], puffs = [], emitters = [], decals = [], booms = [];
  const boxOwner = new Map(); for (const b of D.buildings) if (b.box) boxOwner.set(b.box, b);
  // ids for sharing over the network (everyone builds the same district), and gentler hit points
  D.buildings.forEach((b, i) => { b.idx = i; b.hp = Math.min(1000, Math.max(150, b.w * b.d * b.h / 30)); });
  D.trees.forEach((t, i) => { t.idx = i; if (t.kind === 'tree' && !t.chimney && !t.tower && !t.big) t.hp = Math.min(t.hp, 30); });
  D.cars.forEach((c, i) => { c.idx = i; c.hp = 60; });
  let remote = false;   // true while applying someone else's destruction (don't send it back)
  const tell = (ev) => { if (!remote && cb.onDestroy) cb.onDestroy(ev); };

  /* ---------- spatial grid for trees and static cars ---------- */
  const CELL = 10, grid = new Map(), key = (x, z) => Math.floor(x / CELL) * 8191 + Math.floor(z / CELL);
  for (const t of [...D.trees, ...D.cars]) { const k = key(t.x, t.z); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(t); }
  function near(x, z) { const out = []; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const l = grid.get(key(x + i * CELL, z + j * CELL)); if (l) out.push(...l); } return out; }

  /* ---------- editing an owner's vertices ---------- */
  function grab(o) {   // remember the original positions/normals once
    if (o.orig) return;
    o.orig = (o.ranges || []).map((r) => ({ p: r.geo.attributes.position.array.slice(r.start * 3, (r.start + r.count) * 3), n: r.geo.attributes.normal.array.slice(r.start * 3, (r.start + r.count) * 3) }));
  }
  function write(o, fn, normals = false) {
    (o.ranges || []).forEach((r, k) => {
      const pa = r.geo.attributes.position, na = r.geo.attributes.normal, P = pa.array, N = na.array, op = o.orig[k].p, on = o.orig[k].n, s = r.start * 3;
      for (let i = 0; i < r.count * 3; i += 3) fn(op, on, i, P, N, s + i);
      pa.addUpdateRange(s, r.count * 3); pa.needsUpdate = true;
      if (normals) { na.addUpdateRange(s, r.count * 3); na.needsUpdate = true; }
    });
  }
  function hide(o) { grab(o); write(o, (op, on, i, P, N, j) => { P[j] = op[i]; P[j + 1] = op[i + 1] - 1000; P[j + 2] = op[i + 2]; }); }

  /* ---------- effects ---------- */
  const softTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.5, 'rgba(255,255,255,.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); return t; })();
  const pool = [];
  function puff(pos, o = {}) {
    if (puffs.length > 260) return;
    const add = !!o.fire;
    let s = pool.find((p) => !p.visible && p.userData.add === add);
    if (!s) { s = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex, transparent: true, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending })); s.userData.add = add; pool.push(s); scene.add(s); }
    s.visible = true; s.material.color.setHex(o.color ?? 0x9a9690); s.position.copy(pos);
    const life = o.life ?? rand(1.5, 3);
    puffs.push({ s, v: o.v ? o.v.clone() : new THREE.Vector3(rand(-0.4, 0.4), rand(0.6, 1.4), rand(-0.4, 0.4)), life, t: 0, s0: o.size ?? 1, s1: o.grow ?? 3, a: o.alpha ?? 0.55 });
  }
  const chunkGeo = new THREE.BoxGeometry(1, 1, 1), chunkMats = [0x8a8c90, 0x6e7076, 0xa6a8ac, 0x5d6068].map((c) => new THREE.MeshLambertMaterial({ color: c }));
  const woodMat = new THREE.MeshLambertMaterial({ color: 0x4a3524 }), needleMat = new THREE.MeshLambertMaterial({ color: 0x1f4a2c });
  function chunk(pos, v, size = 0.4, mat = chunkMats[(Math.random() * 4) | 0], life = 6) {
    if (debris.length > 160) { const o = debris.shift(); scene.remove(o.m); }
    const m = new THREE.Mesh(chunkGeo, mat); m.scale.set(size * rand(0.6, 1.4), size * rand(0.5, 1), size * rand(0.6, 1.4)); m.position.copy(pos); scene.add(m);
    debris.push({ m, v: v.clone(), w: new THREE.Vector3(rand(-6, 6), rand(-6, 6), rand(-6, 6)), life, rest: false });
  }
  const scorchTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const gr = g.createRadialGradient(32, 32, 2, 32, 32, 32); gr.addColorStop(0, 'rgba(10,8,8,.95)'); gr.addColorStop(0.45, 'rgba(25,22,20,.7)'); gr.addColorStop(1, 'rgba(30,28,26,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  const scorchMat = new THREE.MeshBasicMaterial({ map: scorchTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 });
  const scorchGeo = new THREE.PlaneGeometry(1, 1);
  function scorch(b, pos, nrm, size) {
    const m = new THREE.Mesh(scorchGeo, scorchMat); m.position.copy(pos).addScaledVector(nrm, 0.03); m.lookAt(pos.clone().add(nrm)); m.scale.setScalar(size); m.rotation.z = rand(0, TAU); scene.add(m);
    decals.push({ m, b }); (b.decals = b.decals || []).push(m);
    if (decals.length > 150) { const o = decals.shift(); scene.remove(o.m); }
  }
  const charMat = new THREE.MeshLambertMaterial({ vertexColors: true, color: 0x302a26 });

  /* ---------- buildings ---------- */
  function boxNormal(bx, pos) {   // which face of a building box a point is nearest
    const d = [pos.x - bx[0], bx[1] - pos.x, pos.z - bx[2], bx[3] - pos.z], mn = Math.min(...d), i = d.indexOf(mn);
    return [new THREE.Vector3(-1, 0, 0), new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 0, -1), new THREE.Vector3(0, 0, 1)][i];
  }
  function onFace(bx, pos, nrm) {   // clamp onto the face
    const p = pos.clone();
    if (nrm.x < 0) p.x = bx[0]; else if (nrm.x > 0) p.x = bx[1]; else if (nrm.z < 0) p.z = bx[2]; else p.z = bx[3];
    return p;
  }
  function damageBuilding(b, dmg, pos, big) {
    if (!b || b.dead) return;
    b.hp0 = b.hp0 || b.hp;
    b.hp -= dmg;
    const nrm = boxNormal(b.box, pos), fp = onFace(b.box, pos, nrm);
    scorch(b, fp, nrm, big ? rand(2.5, 4) : rand(0.5, 0.9));
    if (!big) puff(fp.clone().addScaledVector(nrm, 0.3), { size: 0.5, grow: 1.6, life: 0.8, color: 0xb0aca6, alpha: 0.7 });
    const n = big ? 10 : 3;
    for (let i = 0; i < n; i++) chunk(fp.clone().addScaledVector(nrm, 0.3), nrm.clone().multiplyScalar(rand(2, 6)).add(new THREE.Vector3(rand(-2, 2), rand(1, 5), rand(-2, 2))), big ? rand(0.3, 0.8) : rand(0.15, 0.3));
    if (big) for (let i = 0; i < 4; i++) puff(fp.clone().addScaledVector(nrm, 0.8), { size: 2, grow: 5, life: rand(2, 3.5), color: 0x8a8680 });
    if (b.hp <= 0) collapse(b);
    else if (b.hp < b.hp0 * 0.4 && !b.smoking) { b.smoking = true; emitters.push({ pos: new THREE.Vector3(b.cx, b.h + 1, b.cz), t: 1e9, rate: 3, b, smoke: 0x5a5652 }); }
  }
  function collapse(b, quiet) {
    if (b.dead) return;
    b.dead = true; grab(b); tell({ k: 'b', i: b.idx });
    for (const k in b.bal) { const im = D.balIM[k]; if (!im) continue; b.balOrig = b.balOrig || {}; const [s, e] = b.bal[k]; const arr = []; for (let i = s; i < e; i++) { const m = new THREE.Matrix4(); im.getMatrixAt(i, m); arr.push(m); } b.balOrig[k] = arr; }
    if (b.onCollapse) b.onCollapse();
    for (const f of b.rails || []) if (!f.dead) { f.dead = true; hide(f); openFence(f); }
    if (b.bridge && cb.onBridge) cb.onBridge(b);
    for (const o of b.keep || []) o.userData.y0 = o.position.y;
    const T = b.small ? 2.2 + Math.min(2, b.h / 8) : 4.2;
    anims.push({ kind: 'collapse', b, t: quiet ? T : 0, T, quiet });
    if (b.box) { b.box[0] = b.box[1] = 1e7; b.box[2] = b.box[3] = 1e7; }
    for (const h of b.halos || []) { const p = h.geo.attributes.position; p.setY(h.i, -1000); p.needsUpdate = true; }
    for (let i = world.windows.length - 1; i >= 0; i--) if (world.windows[i].owner === b) world.windows.splice(i, 1);
    for (const m of b.decals || []) scene.remove(m);
    for (const e of emitters) if (e.b === b) e.t = 0;
    if (quiet) return;
    const d = Math.hypot(b.cx - camera.position.x, b.cz - camera.position.z);
    if (cb.rumble) cb.rumble(Math.max(0.15, 1 - d / 250));
    const ds = Math.max(0.3, Math.min(1, Math.sqrt(b.w * b.d) / 20));
    for (let i = 0; i < Math.round(8 + 18 * ds); i++) puff(new THREE.Vector3(b.cx + rand(-b.w / 2, b.w / 2), gh(b.cx, b.cz) + rand(0, 4 * ds), b.cz + rand(-b.d / 2, b.d / 2)), { size: 5 * ds, grow: 12 * ds, life: rand(3, 7) * (0.5 + ds / 2), color: 0xb0aaa2, alpha: 0.7, v: new THREE.Vector3(rand(-2, 2), rand(0.5, 2), rand(-2, 2)).multiplyScalar(0.5 + ds / 2) });
  }
  function rubble(b, quiet) {
    const g0 = gh(b.cx, b.cz), parts = [], n = Math.ceil(b.w * b.d / 40);
    for (let i = 0; i < n; i++) {
      const s = rand(1.5, 4.5), geo = new THREE.DodecahedronGeometry(s, 0), x = b.cx + rand(-b.w / 2, b.w / 2), z = b.cz + rand(-b.d / 2, b.d / 2);
      geo.scale(rand(0.8, 1.6), rand(0.25, 0.55), rand(0.8, 1.6)); geo.rotateY(rand(0, TAU)); geo.translate(x, g0 + rand(-0.6, 0.4), z); parts.push(geo);
    }
    for (const geo of parts) { const m = new THREE.Mesh(geo, chunkMats[(Math.random() * 4) | 0]); scene.add(m); }
    // a few slabs sticking out
    for (let i = 0; i < Math.ceil(n / 3); i++) { const m = new THREE.Mesh(chunkGeo, chunkMats[1]); m.scale.set(rand(2, 5), 0.25, rand(1, 2.5)); m.position.set(b.cx + rand(-b.w / 2, b.w / 2), g0 + rand(0.3, 1.4), b.cz + rand(-b.d / 2, b.d / 2)); m.rotation.set(rand(-0.6, 0.6), rand(0, TAU), rand(-0.6, 0.6)); scene.add(m); }
    if (!quiet) emitters.push({ pos: new THREE.Vector3(b.cx, g0 + 1.5, b.cz), t: 25, rate: 4, smoke: 0x8a8680, spread: Math.min(b.w, b.d) / 2 });
  }

  /* ---------- trees ---------- */
  function damageTree(t, dmg, dir) {
    if (!t || t.dead) return;
    t.hp -= dmg;
    for (let i = 0; i < 3; i++) puff(new THREE.Vector3(t.x + rand(-1, 1), t.y0 + rand(2, t.h), t.z + rand(-1, 1)), { color: 0xf4f8ff, size: 0.8, grow: 2, life: 0.9, alpha: 0.8 });
    if (t.hp <= 0) fell(t, dir);
  }
  function fell(t, dir, quiet) {
    if (t.dead) return; t.dead = true; grab(t);
    let dx = dir ? dir.x : rand(-1, 1), dz = dir ? dir.z : rand(-1, 1); const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
    if (t.kind === 'fence') {
      let nx = -(t.b[1] - t.a[1]), nz = t.b[0] - t.a[0]; const nl = Math.hypot(nx, nz) || 1; nx /= nl; nz /= nl;
      const s = Math.sign(dx * nx + dz * nz) || 1; dx = nx * s; dz = nz * s;
      openFence(t);
    }
    t.fd = [+dx.toFixed(2), +dz.toFixed(2)]; tell({ k: 't', i: t.idx, d: t.fd });
    for (const h of t.halos || []) { const p = h.geo.attributes.position; p.setY(h.i, -1000); p.needsUpdate = true; }
    if (t.onFall) t.onFall();
    anims.push(quiet ? { kind: 'fall', t, d: new THREE.Vector3(dx, 0, dz), a: Math.PI / 2 - (t.h > 20 ? 0.035 : 0.12), va: 0, time: 9, landed: true, quiet: true } : { kind: 'fall', t, d: new THREE.Vector3(dx, 0, dz), a: 0, va: 0, time: 0 });
    if (t.circle) { t.circle[0] = 1e7; t.circle[1] = 1e7; }
    if (quiet) return;
    if (cb.creak && t.kind !== 'fence') cb.creak(t);
    for (let i = 0; i < 6; i++) chunk(new THREE.Vector3(t.x, t.y0 + 0.6, t.z), new THREE.Vector3(rand(-2, 2), rand(2, 4), rand(-2, 2)), 0.18, woodMat, 4);
  }
  function openFence(t) {
    const x0 = Math.min(t.a[0], t.b[0]), x1 = Math.max(t.a[0], t.b[0]), z0 = Math.min(t.a[1], t.b[1]), z1 = Math.max(t.a[1], t.b[1]);
    for (const bx of boxes) {
      if (bx[4] > 1.6 || t.x < bx[0] - 0.1 || t.x > bx[1] + 0.1 || t.z < bx[2] - 0.1 || t.z > bx[3] + 0.1) continue;
      if (bx[3] - bx[2] > bx[1] - bx[0]) { const tail = [bx[0], bx[1], z1, bx[3], bx[4]]; bx[3] = z0; if (tail[3] > tail[2]) boxes.push(tail); }
      else { const tail = [x1, bx[1], bx[2], bx[3], bx[4]]; bx[1] = x0; if (tail[1] > tail[0]) boxes.push(tail); }
      break;
    }
  }
  function rotTree(o, d, ang) {
    const ax = new THREE.Vector3(d.z, 0, -d.x), q = new THREE.Quaternion().setFromAxisAngle(ax, ang), v = new THREE.Vector3(), px = o.x, py = o.y0, pz = o.z;
    write(o, (op, on, i, P, N, j) => {
      v.set(op[i] - px, op[i + 1] - py, op[i + 2] - pz).applyQuaternion(q); P[j] = v.x + px; P[j + 1] = v.y + py; P[j + 2] = v.z + pz;
      v.set(on[i], on[i + 1], on[i + 2]).applyQuaternion(q); N[j] = v.x; N[j + 1] = v.y; N[j + 2] = v.z;
    }, true);
  }

  /* ---------- cars ---------- */
  // static (baked) cars: swapped for a burnt-out physics body; cars stacked on top come down too
  function damageStatic(c, dmg, dir) {
    if (!c || c.dead) return;
    c.hp -= dmg;
    if (c.hp < 30 && !c.smoking) { c.smoking = true; emitters.push({ pos: new THREE.Vector3(c.x, c.y + 1.2, c.z), t: 1e9, rate: 3, smoke: 0x3a3634, c }); }
    if (c.hp <= 0) wreckStatic(c, true, dir);
  }
  function wreckStatic(c, burn, dir, quiet) {
    if (c.dead) return; c.dead = true; c.burnt = burn; hide(c); tell({ k: 'c', i: c.idx, b: burn ? 1 : 0 });
    for (const ci of c.circles || []) { ci[0] = 1e7; ci[1] = 1e7; }
    for (const e of emitters) if (e.c === c) e.t = 0;
    // anything parked on its roof falls
    for (const o of near(c.x, c.z)) if (o.kind === 'car' && !o.dead && o !== c && Math.hypot(o.x - c.x, o.z - c.z) < 1.6 && o.y > c.y + 0.5) wreckStatic(o, false, null, quiet);
    const body = cb.spawnCar(c, burn ? charMat : null);
    if (quiet) { phys.kick(body, 0, 0.1, 0, 0); return; }
    if (burn) { phys.kick(body, (dir ? dir.x : 0) * 2 + rand(-1.5, 1.5), rand(5, 8), (dir ? dir.z : 0) * 2 + rand(-1.5, 1.5), 1.2); burning(body.obj); booms.push({ pos: new THREE.Vector3(c.x, c.y + 0.8, c.z), t: 0.05 }); }
    else phys.kick(body, rand(-0.5, 0.5), 0.5, rand(-0.5, 0.5), 0.3);
  }
  // cars that are already meshes of their own (drivable parked cars, traffic, wrecks)
  function damageCar(o, dmg, dir, quiet) {
    if (!o || o.dead) return;
    o.hp = (o.hp ?? (o.tv ? 60 : 80)) - dmg;
    if (o.hp < 30 && !o.smoking) { o.smoking = true; emitters.push({ obj: o.obj, t: 1e9, rate: 3, smoke: 0x3a3634, o }); }
    if (o.hp > 0) return;
    o.dead = true; o.origMat = o.origMat || o.obj.material; o.obj.material = charMat;
    if (o.pc) { o.pc.wrecked = true; const i = cb.parkedIndex ? cb.parkedIndex(o) : -1; if (i >= 0) tell({ k: 'p', i }); }
    for (const e of emitters) if (e.o === o) e.t = 0;
    if (quiet) return;
    const body = phys.kick(o, (dir ? dir.x : 0) * 2 + rand(-1.5, 1.5), rand(5, 8), (dir ? dir.z : 0) * 2 + rand(-1.5, 1.5), 1.2);
    burning(o.obj);
    const p = o.obj.position; booms.push({ pos: new THREE.Vector3(p.x, p.y + 0.8, p.z), t: 0.05 });
    // traffic is simulated separately on each screen, so say exactly where this one was and how it flew
    if (o.tv) { const i = cb.trafficIndex ? cb.trafficIndex(o) : -1; if (i >= 0) tell({ k: 'v', i, p: [body.x, body.y, body.z].map((n) => +n.toFixed(2)), r: [body.yaw, body.pitch, body.roll].map((n) => +n.toFixed(3)), v: [body.vx, body.vy, body.vz].map((n) => +n.toFixed(2)), w: [body.wy, body.wp, body.wr].map((n) => +n.toFixed(2)) }); }
  }
  function repairCar(o) { if (o.origMat) o.obj.material = o.origMat; o.dead = false; o.smoking = false; o.hp = o.tv ? 60 : 80; for (const e of emitters) if (e.obj === o.obj) e.t = 0; }
  function burning(obj) { emitters.push({ obj, t: 20, rate: 9, fire: 16, smoke: 0x4a4642 }); }

  /* ---------- hits ---------- */
  function treeHit(pos) {
    for (const t of near(pos.x, pos.z)) {
      if (t.kind !== 'tree' || t.dead) continue;
      const y = pos.y - t.y0; if (y < 0 || y > t.h) continue;
      const rr = t.hitR ? t.hitR(y) : (t.r * (1 - y / t.h) + 0.35) * 0.85, dx = pos.x - t.x, dz = pos.z - t.z;
      if (dx * dx + dz * dz < rr * rr) return t;
    }
    return null;
  }
  function staticCarHit(pos) {
    for (const c of near(pos.x, pos.z)) {
      if (c.kind !== 'car' || c.dead) continue;
      const dx = pos.x - c.x, dz = pos.z - c.z, fx = Math.sin(c.rot), fz = Math.cos(c.rot);
      const a = dx * fx + dz * fz, l = dx * fz - dz * fx;   // along the car, across it
      if (Math.abs(a) < c.L / 2 && Math.abs(l) < c.W / 2 && pos.y > c.y + 0.1 && pos.y < c.y + c.H) return c;
    }
    return null;
  }
  // a shot hit a building box
  function groundHit(pos, dmg) {
    for (const b of D.buildings) {
      if ((!b.bridge && !b.wall) || b.dead) continue; const bx = b.box;
      if (pos.x > bx[0] - 1.2 && pos.x < bx[1] + 1.2 && pos.z > bx[2] - 0.5 && pos.z < bx[3] + 0.5) { damageBuilding(b, dmg, pos, false); return; }
    }
  }
  function hitBox(bx, pos, dmg) {
    const b = boxOwner.get(bx); if (b) { damageBuilding(b, dmg, pos, false); return; }
    let best = null, bd = 2; for (const f of near(pos.x, pos.z)) if (f.kind === 'fence' && !f.dead) { const d = Math.hypot(f.x - pos.x, f.z - pos.z); if (d < bd) { bd = d; best = f; } }
    if (best) damageTree(best, dmg, new THREE.Vector3(pos.x - best.x, 0, pos.z - best.z).multiplyScalar(-1));
  }
  // a blast: everything around takes damage
  function blast(pos, w, carBodies) {
    const R = Math.max(3, (w.splash || 3) * 1.6 + 0.5);
    for (const t of near(pos.x, pos.z)) {
      const d = Math.hypot(t.x - pos.x, t.z - pos.z); if (d > R + (t.kind === 'car' ? 1 : Math.max(1.5, t.r || 0))) continue;
      const f = Math.max(0.2, 1 - d / (R + 1)), dir = new THREE.Vector3(t.x - pos.x, 0, t.z - pos.z);
      if (t.kind === 'car') damageStatic(t, w.dmg * 1.3 * f, dir); else damageTree(t, w.dmg * 1.5 * f, dir);
    }
    for (const b of D.buildings) {
      if (b.dead || !b.box) continue; const bx = b.box;
      const cx = Math.max(bx[0], Math.min(bx[1], pos.x)), cz = Math.max(bx[2], Math.min(bx[3], pos.z)), d = Math.hypot(pos.x - cx, pos.z - cz);
      if (d < R && pos.y < b.h + 4) damageBuilding(b, w.dmg * 4.5 * (1 - d / R * 0.6), new THREE.Vector3(cx, Math.max(0.5, pos.y), cz), true);
    }
    for (const o of carBodies) {
      if (o.dead || !o.obj.visible || (o.tv && o.tv.yaw === null) || (cb.isDriven && cb.isDriven(o))) continue;
      const p = o.obj.position, d = Math.hypot(p.x - pos.x, p.z - pos.z, p.y + 0.7 - pos.y); if (d > R) continue;
      damageCar(o, w.dmg * 1.3 * (1 - d / R * 0.7), new THREE.Vector3(p.x - pos.x, 0, p.z - pos.z));
    }
  }
  // driving into a tree knocks it over
  function ramTree(x, z, r, dir) {
    for (const t of near(x, z)) if ((t.kind === 'tree' || t.kind === 'fence') && !t.dead && !t.tower && Math.hypot(t.x - x, t.z - z) < r + (t.kind === 'fence' ? 1.3 : 0.5)) { fell(t, dir); return t; }
    return null;
  }

  /* ---------- per frame ---------- */
  const _v = new THREE.Vector3(), _c2 = new THREE.Vector3();
  function update(dt) {
    for (let i = booms.length - 1; i >= 0; i--) { const b = booms[i]; b.t -= dt; if (b.t <= 0) { booms.splice(i, 1); if (b.fx) cb.boomFx(b.pos); else cb.boom(b.pos); for (let k = 0; k < 6; k++) puff(b.pos, { fire: true, color: [0xffb040, 0xff7a20, 0xffe080][k % 3], size: 1.5, grow: 4, life: 0.6, alpha: 0.9, v: new THREE.Vector3(rand(-3, 3), rand(1, 4), rand(-3, 3)) }); } }
    for (let i = anims.length - 1; i >= 0; i--) {
      const a = anims[i];
      if (a.kind === 'fall') {
        const kk = Math.min(1, Math.sqrt(9 / a.t.h)); a.time += dt; a.va += (1.2 + Math.sin(a.a) * 9) * kk * kk * dt; a.a += a.va * dt;
        const max = Math.PI / 2 - (a.t.h > 20 ? 0.035 : 0.12);
        if (a.a >= max) { a.a = max; if (!a.landed) { a.landed = true; a.va = -a.va * 0.15; const tip = new THREE.Vector3(a.t.x + a.d.x * a.t.h * 0.7, a.t.y0 + 0.5, a.t.z + a.d.z * a.t.h * 0.7); const big = a.t.h > 20; for (let k = 0; k < (big ? 30 : a.t.kind === 'fence' ? 2 : 8); k++) { const u = big ? rand(0.15, 1) : 0.7, q = new THREE.Vector3(a.t.x + a.d.x * a.t.h * u, a.t.y0 + 0.5, a.t.z + a.d.z * a.t.h * u); puff(big ? q : tip.clone().add(new THREE.Vector3(rand(-1.5, 1.5), 0, rand(-1.5, 1.5))), { color: big ? 0xb0aaa2 : 0xf4f8ff, size: big ? 4 : 1.5, grow: big ? 10 : 4, life: big ? 4 : 1.6, alpha: 0.85 }); } if (cb.thump) cb.thump(tip); if (big && cb.rumble) cb.rumble(0.8);
          if (big && !a.quiet && cb.getCars) for (let u = 4; u < a.t.h; u += 4) blast(new THREE.Vector3(a.t.x + a.d.x * u, a.t.y0 + 1.5, a.t.z + a.d.z * u), { dmg: 110, splash: 2.6 }, cb.getCars()); } else a.va = 0; }
        rotTree(a.t, a.d, a.a);
        if (a.landed && a.va === 0 && a.time > 2.5 + (a.t.h > 20 ? 6 : 0)) anims.splice(i, 1);
      } else if (a.kind === 'collapse') {
        a.t += dt; const b = a.b, k = Math.min(1, a.t / a.T), sink = (b.h + 6) * k * k, sh = (1 - k) * 0.25;
        const jx = Math.sin(a.t * 37) * sh, jz = Math.cos(a.t * 29) * sh;
        write(b, (op, on, i, P, N, j) => { P[j] = op[i] + jx; P[j + 1] = op[i + 1] - sink; P[j + 2] = op[i + 2] + jz; });
        for (const o of b.keep || []) o.position.y = o.userData.y0 - sink;
        for (const key in b.balOrig || {}) { const im = D.balIM[key], [s] = b.bal[key]; b.balOrig[key].forEach((m, n) => { _m.copy(m); _m.elements[13] -= sink; _m.elements[12] += jx; _m.elements[14] += jz; im.setMatrixAt(s + n, _m); }); im.instanceMatrix.needsUpdate = true; }
        if (!a.quiet && Math.random() < (b.small ? 0.25 : 0.6)) puff(new THREE.Vector3(b.cx + rand(-b.w / 2 - 2, b.w / 2 + 2), gh(b.cx, b.cz) + rand(0, 3), b.cz + rand(-b.d / 2 - 2, b.d / 2 + 2)), { size: 4, grow: 10, life: rand(3, 6), color: 0xa8a29a, alpha: 0.6, v: new THREE.Vector3(rand(-3, 3), rand(0.5, 2.5), rand(-3, 3)) });
        if (!a.quiet && Math.random() < (b.small ? 0.2 : 0.5)) chunk(new THREE.Vector3(b.cx + rand(-b.w / 2, b.w / 2), Math.max(1, b.h - sink + rand(-3, 0)), b.cz + (Math.random() < 0.5 ? -1 : 1) * (b.d / 2 + 0.5)), new THREE.Vector3(rand(-3, 3), rand(0, 3), rand(-3, 3)), rand(0.4, 1.1));
        if (k >= 1) { anims.splice(i, 1); rubble(b, a.quiet); }
      }
    }
    for (let i = debris.length - 1; i >= 0; i--) {
      const o = debris[i]; o.life -= dt;
      if (!o.rest) {
        o.v.y -= 15 * dt; o.m.position.addScaledVector(o.v, dt); o.m.rotation.x += o.w.x * dt; o.m.rotation.y += o.w.y * dt; o.m.rotation.z += o.w.z * dt;
        const g = gh(o.m.position.x, o.m.position.z);
        if (o.m.position.y < g + 0.1) { o.m.position.y = g + 0.1; if (Math.abs(o.v.y) < 2) o.rest = true; o.v.y *= -0.3; o.v.x *= 0.5; o.v.z *= 0.5; o.w.multiplyScalar(0.5); }
      }
      if (o.life <= 0) { o.m.scale.multiplyScalar(0.9); if (o.life < -1) { scene.remove(o.m); debris.splice(i, 1); } }
    }
    for (let i = emitters.length - 1; i >= 0; i--) {
      const e = emitters[i]; e.t -= dt; if (e.t <= 0) { emitters.splice(i, 1); continue; }
      const p = e.obj ? _v.copy(e.obj.position).setY(e.obj.position.y + 1.1) : e.pos;
      if (p.distanceTo(camera.position) > 160) continue;
      e.acc = (e.acc || 0) + dt * e.rate;
      while (e.acc >= 1) { e.acc--; const sp = e.spread || 0.5; puff(p.clone().add(new THREE.Vector3(rand(-sp, sp), 0, rand(-sp, sp))), { color: e.smoke, size: 1.5, grow: 6, life: rand(2.5, 4.5), alpha: 0.65 }); }
      if (e.fire && (e.facc = (e.facc || 0) + dt * e.fire) >= 1) { e.facc = 0; puff(p.clone().add(new THREE.Vector3(rand(-0.6, 0.6), -0.3, rand(-0.6, 0.6))), { fire: true, color: Math.random() < 0.5 ? 0xff8a2a : 0xffc050, size: 1.4, grow: 2.2, life: 0.55, alpha: 0.95, v: new THREE.Vector3(0, 2.2, 0) }); }
    }
    for (let i = puffs.length - 1; i >= 0; i--) {
      const p = puffs[i]; p.t += dt; const k = p.t / p.life;
      if (k >= 1) { p.s.visible = false; puffs.splice(i, 1); continue; }
      p.s.position.addScaledVector(p.v, dt); p.v.multiplyScalar(Math.exp(-dt * 0.8));
      p.s.scale.setScalar(p.s0 + (p.s1 - p.s0) * k); p.s.material.opacity = p.a * (k < 0.15 ? k / 0.15 : 1 - (k - 0.15) / 0.85);
    }
  }
  const _m = new THREE.Matrix4();
  /* ---------- sharing ---------- */
  function state() {
    const s = { t: [], b: [], c: [], p: [] };
    for (const t of D.trees) if (t.dead) s.t.push([t.idx, ...(t.fd || [1, 0])]);
    for (const b of D.buildings) if (b.dead) s.b.push(b.idx);
    for (const c of D.cars) if (c.dead) s.c.push([c.idx, c.burnt ? 1 : 0]);
    for (let i = 0; cb.parkedBody && cb.parkedBody(i); i++) if (cb.parkedBody(i).dead) s.p.push(i);
    return s;
  }
  // isState: a snapshot from someone's hello (apply without the show); otherwise a live event
  function applyRemote(d, isState) {
    remote = true;
    try {
      if (isState) {
        for (const [i, dx, dz] of d.t || []) if (D.trees[i] && !D.trees[i].dead) fell(D.trees[i], { x: dx, z: dz }, true);
        for (const i of d.b || []) if (D.buildings[i] && !D.buildings[i].dead) collapse(D.buildings[i], true);
        for (const [i, burn] of d.c || []) if (D.cars[i] && !D.cars[i].dead) wreckStatic(D.cars[i], !!burn, null, true);
        for (const i of d.p || []) { const o = cb.parkedBody && cb.parkedBody(i); if (o && !o.dead) damageCar(o, 1e6, null, true); }
      } else if (d.k === 't' && D.trees[d.i]) fell(D.trees[d.i], d.d ? { x: d.d[0], z: d.d[1] } : null);
      else if (d.k === 'b' && D.buildings[d.i]) collapse(D.buildings[d.i]);
      else if (d.k === 'c' && D.cars[d.i]) wreckStatic(D.cars[d.i], !!d.b, null);
      else if (d.k === 'p') { const o = cb.parkedBody && cb.parkedBody(d.i); if (o) damageCar(o, 1e6, null); }
      else if (d.k === 'v') {   // someone else's burnt-out traffic car: same car, same place, same flight
        const o = cb.trafficBody && cb.trafficBody(d.i);
        if (o && !o.dead) {
          phys.release(o.obj); o.dead = true; o.hp = 0; o.origMat = o.origMat || o.obj.material; o.obj.material = charMat;
          for (const e of emitters) if (e.o === o) e.t = 0;
          const m = o.obj; m.visible = true; m.rotation.order = 'YXZ'; m.rotation.set(d.r[1], d.r[0], d.r[2]);
          _c2.set(0, o.H / 2, 0).applyQuaternion(m.quaternion); m.position.set(d.p[0] - _c2.x, d.p[1] - _c2.y, d.p[2] - _c2.z);
          const b = phys.kick(o, d.v[0], d.v[1], d.v[2], 0); b.wy = d.w[0]; b.wp = d.w[1]; b.wr = d.w[2];
          burning(m); booms.push({ pos: new THREE.Vector3(d.p[0], d.p[1] + 0.3, d.p[2]), t: 0.05, fx: true });
        }
      }
    } finally { remote = false; }
  }
  return { state, applyRemote, groundHit, treeHit, staticCarHit, hitBox, blast, damageTree, damageCar, damageStatic, damageBuilding, repairCar, ramTree, update, puff, D };
}
