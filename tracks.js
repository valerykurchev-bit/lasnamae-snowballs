/* ============================================================
   tracks.js — stunt tracks for cars: loop-the-loops (with a boost
   pad in front: you need the speed) and plywood half-pipes.
   On a track the car drives on a curved surface: it's steered and
   accelerated as usual in the surface's own 2D coordinates, gravity
   pulls along the surface, and on a loop it falls off if it's too
   slow at the top. Out of the half-pipe's lip it flies straight up,
   turns round in the air and drops back in.
   ============================================================ */

export function createTracks(C) {
  const { THREE, scene, gTerrain, canvasTex } = C;
  const G = 15, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0);
  const loops = [], pipes = [], pads = [], parts = [];   // parts: [geometry, colour] merged at the end
  const add = (geo, col) => parts.push([geo, col]);

  /* ---------- half-pipe ---------- */
  // axis-aligned; flat bottom F wide, quarter-circle walls of radius R ending vertical, decks on top
  const HP = { L: 22, F: 6, R: 4, deck: 1.5 };
  function addHalfpipe(x, z, alongX) {
    const A = alongX ? V(1, 0, 0) : V(0, 0, 1), S = A.clone().cross(UP);
    let h0 = -1e9; for (let p = -HP.L / 2; p <= HP.L / 2; p += 1) for (let l = -HP.F / 2 - HP.R; l <= HP.F / 2 + HP.R; l += 1) h0 = Math.max(h0, gTerrain(x + A.x * p + S.x * l, z + A.z * p + S.z * l));
    h0 += 0.06;   // sit on the highest bit of ground under it
    const hp = { type: 'pipe', x, z, h0, A, S, alongX, ...HP, qmax: HP.F / 2 + HP.R * Math.PI / 2 };
    pipes.push(hp);
    // surface: rows across the profile, extruded along the axis; plank stripes along the axis
    const NQ = 40, NP = 22, pos = [], col = [], idx = [], c1 = new THREE.Color(0xe2c08e), c2 = new THREE.Color(0xd2ad78);
    for (let i = 0; i <= NP; i++) for (let j = 0; j <= NQ; j++) {
      const p = -hp.L / 2 + i / NP * hp.L, q = -hp.qmax + j / NQ * 2 * hp.qmax, f = frame(hp, p, q);
      pos.push(f.X.x, f.X.y, f.X.z); const c = (i & 1) ? c1 : c2; col.push(c.r, c.g, c.b);
    }
    for (let i = 0; i < NP; i++) for (let j = 0; j < NQ; j++) { const a = i * (NQ + 1) + j, b = a + NQ + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
    parts.push([g, null]);
    const len = hp.L, top = h0 + hp.R, off = hp.F / 2 + hp.R;
    for (const s of [-1, 1]) {
      const ctr = V(x, 0, z).addScaledVector(S, s * (off + hp.deck / 2));
      // deck with a dusting of snow, back wall, coping pipe and a railing
      add(box(alongX ? len : hp.deck, 0.2, alongX ? hp.deck : len, ctr.x, top - 0.1, ctr.z), 0xeef2f8);
      const bw = V(x, 0, z).addScaledVector(S, s * (off + hp.deck));
      add(box(alongX ? len : 0.15, hp.R, alongX ? 0.15 : len, bw.x, h0 + hp.R / 2, bw.z), 0x8a6a44);
      const cp = V(x, 0, z).addScaledVector(S, s * off);
      const pipe = new THREE.CylinderGeometry(0.07, 0.07, len, 8); pipe.rotateZ(Math.PI / 2); if (!alongX) pipe.rotateY(Math.PI / 2); pipe.translate(cp.x, top, cp.z); add(pipe, 0xb8bcc4);
      const rl = V(x, 0, z).addScaledVector(S, s * (off + hp.deck - 0.1));
      const bar = new THREE.CylinderGeometry(0.04, 0.04, len, 6); bar.rotateZ(Math.PI / 2); if (!alongX) bar.rotateY(Math.PI / 2); bar.translate(rl.x, top + 1.0, rl.z); add(bar, 0xd02a4a);
      for (let k = 0; k <= 6; k++) { const pp = rl.clone().addScaledVector(A, -len / 2 + k * len / 6); const post = new THREE.CylinderGeometry(0.04, 0.04, 1.0, 6); post.translate(pp.x, top + 0.5, pp.z); add(post, 0xd02a4a); }
      // end panels under the curve
      for (const e of [-1, 1]) {
        const sh = new THREE.Shape(); sh.moveTo(hp.F / 2, 0);
        for (let k = 0; k <= 12; k++) { const th = k / 12 * Math.PI / 2; sh.lineTo(hp.F / 2 + hp.R * Math.sin(th), hp.R * (1 - Math.cos(th))); }
        sh.lineTo(off + hp.deck, hp.R); sh.lineTo(off + hp.deck, 0); sh.lineTo(hp.F / 2, 0);
        const pg = new THREE.ShapeGeometry(sh);   // in the (lateral, up) plane
        const m = new THREE.Matrix4().makeBasis(S.clone().multiplyScalar(s), UP, A);
        pg.applyMatrix4(m); pg.translate(x + A.x * e * len / 2, h0, z + A.z * e * len / 2); add(pg, 0x7a5c3a);
      }
    }
    // footprint of the walls for people and thrown cars: [x0,x1,z0,z1,top]
    hp.boxes = [-1, 1].map((s) => { const a = V(x, 0, z).addScaledVector(S, s * (hp.F / 2 + 0.6)), b = V(x, 0, z).addScaledVector(S, s * (off + hp.deck)).addScaledVector(A, len / 2), c = a.clone().addScaledVector(A, -len / 2); return [Math.min(b.x, c.x), Math.max(b.x, c.x), Math.min(b.z, c.z), Math.max(b.z, c.z), top]; });
    return hp;
  }

  /* ---------- loop-the-loop ---------- */
  // enters at (x,z) heading `yaw`, goes round a radius-R circle and comes out D to the side
  const LP = { R: 4.5, W: 4.2, D: 5 };
  function addLoop(x, z, yaw) {
    const f = V(Math.sin(yaw), 0, Math.cos(yaw)), Sl = UP.clone().cross(f);
    let h0 = -1e9; for (let a = -LP.R; a <= LP.R + 1; a += 1) for (let l = -LP.W / 2; l <= LP.D + LP.W / 2; l += 1) h0 = Math.max(h0, gTerrain(x + f.x * a + Sl.x * l, z + f.z * a + Sl.z * l));
    h0 += 0.04;
    const lp = { type: 'loop', x, z, yaw, f, Sl, h0, B: V(x, h0, z), ...LP, U: 2 * Math.PI * LP.R };
    loops.push(lp);
    const NU = 96, NW = 4, pos = [], col = [], idx = [], asphalt = new THREE.Color(0x4a4c52), line = new THREE.Color(0xf0c43a);
    for (let i = 0; i <= NU; i++) for (let j = 0; j <= NW; j++) {
      const q = i / NU * lp.U, p = (j / NW - 0.5) * lp.W, fr = frame(lp, p, q), X = fr.X.addScaledVector(fr.N, 0.03);
      pos.push(X.x, X.y, X.z); const c = j === 0 || j === NW ? line : asphalt; col.push(c.r, c.g, c.b);
    }
    for (let i = 0; i < NU; i++) for (let j = 0; j < NW; j++) { const a = i * (NW + 1) + j, b = a + NW + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
    parts.push([g, null]);
    // red-and-white side walls (rails) and the underside
    for (const s of [-1, 1]) {
      const pts = []; for (let i = 0; i <= NU; i++) { const fr = frame(lp, s * lp.W / 2, i / NU * lp.U); pts.push(fr.X.addScaledVector(fr.N, 0.45)); }
      const tube = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), NU, 0.09, 6); add(tube, s > 0 ? 0xd02a4a : 0xf2f2f2);
      for (let i = 0; i < NU; i += 4) { const fr = frame(lp, s * lp.W / 2, i / NU * lp.U); const a = fr.X, b = fr.X.clone().addScaledVector(fr.N, 0.45); add(rod(a, b, 0.04), 0xb8bcc4); }
    }
    { const pos2 = []; for (let i = 0; i <= NU; i++) for (let j = 0; j <= 1; j++) { const fr = frame(lp, (j - 0.5) * lp.W, i / NU * lp.U); const X = fr.X.addScaledVector(fr.N, -0.12); pos2.push(X.x, X.y, X.z); }
      const id2 = []; for (let i = 0; i < NU; i++) { const a = i * 2; id2.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
      const g2 = new THREE.BufferGeometry(); g2.setAttribute('position', new THREE.Float32BufferAttribute(pos2, 3)); g2.setIndex(id2); g2.computeVertexNormals(); add(g2, 0x8a8f99); }
    // steel supports: two legs under each side of the loop and an A-frame over the top
    for (const u of [0.25, 0.75]) {
      const fr = frame(lp, 0, u * lp.U), top = fr.X.clone().addScaledVector(fr.N, -0.15);
      for (const s of [-1, 1]) { const foot = top.clone().addScaledVector(Sl, s * 2.6); foot.y = gTerrain(foot.x, foot.z); add(rod(foot, top, 0.12), 0x6a7078); }
    }
    { const fr = frame(lp, 0, 0.5 * lp.U), top = fr.X.clone().addScaledVector(fr.N, -0.2);
      for (const s of [-1, 1]) for (const e of [-1, 1]) { const foot = top.clone().addScaledVector(Sl, s * 5.8).addScaledVector(f, e * (lp.R + 1.5)); foot.y = gTerrain(foot.x, foot.z); add(rod(foot, top, 0.1), 0x6a7078); } }
    lp.circles = [];
    for (const u of [0.25, 0.75]) { const fr = frame(lp, 0, u * lp.U); for (const s of [-1, 1]) { const p = fr.X.clone().addScaledVector(Sl, s * 2.6); lp.circles.push([p.x, p.z, 0.25]); } }
    { const fr = frame(lp, 0, 0.5 * lp.U); for (const s of [-1, 1]) for (const e of [-1, 1]) { const p = fr.X.clone().addScaledVector(Sl, s * 5.8).addScaledVector(f, e * (lp.R + 1.5)); lp.circles.push([p.x, p.z, 0.2]); } }
    // boost pad in front
    addPad(x - f.x * 13, z - f.z * 13, yaw, 10, lp.W);
    return lp;
  }

  /* ---------- boost pads ---------- */
  const padTex = canvasTex(64, 128, (g, w, h) => {
    g.fillStyle = '#2a2c32'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#ffb02a'; g.lineWidth = 9; g.lineCap = 'round';
    for (let k = 0; k < 3; k++) { const y = 20 + k * 40; g.beginPath(); g.moveTo(10, y + 22); g.lineTo(w / 2, y); g.lineTo(w - 10, y + 22); g.stroke(); }
  });
  const padMat = new THREE.MeshBasicMaterial({ map: padTex, transparent: false });
  function addPad(x, z, yaw, len, wid) {
    const pd = { x, z, yaw, f: V(Math.sin(yaw), 0, Math.cos(yaw)), len, wid };
    pads.push(pd);
    const geo = new THREE.PlaneGeometry(wid, len); geo.rotateX(-Math.PI / 2); geo.rotateY(yaw + Math.PI);
    const m = new THREE.Mesh(geo, padMat); m.position.set(x, gTerrain(x, z) + 0.04, z); scene.add(m);
    return pd;
  }

  /* ---------- geometry helpers ---------- */
  function box(w, h, d, x, y, z) { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); return g; }
  function rod(a, b, r) { const d = b.clone().sub(a), g = new THREE.CylinderGeometry(r, r, d.length(), 6); g.translate(0, d.length() / 2, 0); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.normalize())); g.translate(a.x, a.y, a.z); return g; }
  function finish() {
    const pos = [], nor = [], col = [], c = new THREE.Color();
    for (const [g0, hex] of parts) {
      const g = g0.index ? g0.toNonIndexed() : g0; if (!g.attributes.normal) g.computeVertexNormals();
      pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array);
      if (hex === null) col.push(...g.attributes.color.array); else { c.setHex(hex); for (let k = 0; k < g.attributes.position.count; k++) col.push(c.r, c.g, c.b); }
    }
    if (!pos.length) return;
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); m.receiveShadow = true; scene.add(m);
  }

  /* ---------- surface frames: position, axes (E1 × N = E2) and gravity along q ---------- */
  function frame(t, p, q) {
    if (t.type === 'pipe') {
      const aq = Math.abs(q), s = Math.sign(q) || 1;
      if (aq <= t.F / 2) return { X: V(t.x, t.h0, t.z).addScaledVector(t.A, p).addScaledVector(t.S, q), E1: t.A.clone(), E2: t.S.clone(), N: UP.clone(), gq: 0, k: 0 };
      const th = Math.min(Math.PI / 2, (aq - t.F / 2) / t.R), st = Math.sin(th), ct = Math.cos(th);
      return {
        X: V(t.x, t.h0 + t.R * (1 - ct), t.z).addScaledVector(t.A, p).addScaledVector(t.S, s * (t.F / 2 + t.R * st)),
        E1: t.A.clone(), E2: t.S.clone().multiplyScalar(ct).addScaledVector(UP, s * st), N: t.S.clone().multiplyScalar(-s * st).addScaledVector(UP, ct), gq: -G * s * st, k: 1 / t.R, nUp: ct,
      };
    }
    const ph = q / t.R, sp = Math.sin(ph), cp = Math.cos(ph);
    return {
      X: t.B.clone().addScaledVector(t.f, t.R * sp).addScaledVector(UP, t.R * (1 - cp)).addScaledVector(t.Sl, p + t.D * ph / (2 * Math.PI)),
      E1: t.Sl.clone(), E2: t.f.clone().multiplyScalar(cp).addScaledVector(UP, sp), N: t.f.clone().multiplyScalar(-sp).addScaledVector(UP, cp), gq: -G * sp, k: 1 / t.R, nUp: cp,
    };
  }

  /* ---------- getting on ---------- */
  // c: { x, z, y, vx, vz, yaw, grounded } → a track state or null
  function tryEnter(c) {
    if (!c.grounded) return null;
    const fwx = Math.sin(c.yaw), fwz = Math.cos(c.yaw);
    for (const t of loops) {
      const dx = c.x - t.x, dz = c.z - t.z, a = dx * t.f.x + dz * t.f.z, l = dx * t.Sl.x + dz * t.Sl.z, va = c.vx * t.f.x + c.vz * t.f.z;
      if (a > -1.2 && a < 0.4 && Math.abs(l) < t.W / 2 && va > 2) return start(t, l, Math.max(0, a), c, fwx, fwz);
    }
    for (const t of pipes) {
      const dx = c.x - t.x, dz = c.z - t.z, a = dx * t.A.x + dz * t.A.z, l = dx * t.S.x + dz * t.S.z, va = c.vx * t.A.x + c.vz * t.A.z;
      if (Math.abs(a) < t.L / 2 && Math.abs(a) > t.L / 2 - 2.5 && Math.abs(l) < t.F / 2 + 0.5 && va * a < 0) return start(t, a, Math.max(-t.F / 2, Math.min(t.F / 2, l)), c, fwx, fwz);
    }
    return null;
  }
  function start(t, p, q, c, fwx, fwz) {
    const fr = frame(t, p, q), fw = V(fwx, 0, fwz), v = V(c.vx, 0, c.vz);
    return { t, p, q, vp: v.dot(fr.E1), vq: v.dot(fr.E2), psi: Math.atan2(fw.dot(fr.E1), fw.dot(fr.E2)), steer: 0, air: false, h: 0, vh: 0, spin: 0 };
  }

  /* ---------- driving on a track ---------- */
  // returns null while still on it, or { exit: 'off' | 'fall', X, v, fwd } when leaving
  const _m = new THREE.Matrix4(), _x = V(), _y = V(), _z = V();
  function step(s, dt, inp, L, mesh) {
    const t = s.t;
    if (s.air) {   // above a half-pipe lip: straight up, turn round, back down
      s.vh -= G * dt; s.h += s.vh * dt; s.p += s.vp * dt; s.psi += s.spin * dt;
      if (Math.abs(s.p) > t.L / 2) { const fr = frame(t, s.p, s.q); const X = fr.X.addScaledVector(UP, s.h); return leave(s, 'off', X, fr.E1.multiplyScalar(s.vp).addScaledVector(UP, s.vh), fr, mesh); }
      if (s.h <= 0) { s.air = false; s.h = 0; s.vq = Math.sign(s.q) * s.vh; }
    } else {
      const fr0 = frame(t, s.p, s.q), sn = Math.sin(s.psi), cs = Math.cos(s.psi);
      let vf = s.vp * sn + s.vq * cs, vl = s.vp * cs - s.vq * sn;
      if (inp.fw > 0.1) vf += (vf < -0.5 ? 14 : 8) * inp.fw * dt; else if (inp.fw < -0.1) vf += (vf > 0.5 ? -14 : -4) * -inp.fw * dt; else vf *= Math.exp(-dt * 0.12);
      if (inp.hand) vf *= Math.exp(-dt * 2.2);
      vf = Math.max(-10, Math.min(t.type === 'pipe' ? 18 : 27, vf)); vl *= Math.exp(-dt * 5);
      s.steer += (inp.st - s.steer) * Math.min(1, dt * 6); s.psi -= s.steer * vf / (L * 0.62) * dt * (inp.hand ? 1.6 : 1);
      const n2 = Math.sin(s.psi), c2 = Math.cos(s.psi);
      s.vp = n2 * vf + c2 * vl; s.vq = c2 * vf - n2 * vl;
      s.vq += fr0.gq * dt;
      // on a loop: not enough speed to stick upside down → fall off
      if (t.type === 'loop' && fr0.nUp < 0.2 && s.vq * s.vq * fr0.k + G * fr0.nUp < 0) return leave(s, 'fall', fr0.X, fr0.E1.clone().multiplyScalar(s.vp).addScaledVector(fr0.E2, s.vq), fr0, mesh);
      s.p += s.vp * dt; s.q += s.vq * dt;
      if (t.type === 'loop') {
        if (Math.abs(s.p) > t.W / 2 - 0.9) { s.p = Math.sign(s.p) * (t.W / 2 - 0.9); s.vp *= -0.3; if (inp.bump) inp.bump(0.4); }   // the rails
        if (s.q >= t.U || s.q < 0) { const fr = frame(t, s.p, Math.max(0, Math.min(t.U, s.q))); return leave(s, 'off', fr.X, fr.E1.clone().multiplyScalar(s.vp).addScaledVector(fr.E2, s.vq), fr, mesh); }
      } else {
        if (Math.abs(s.q) > t.qmax) { s.air = true; s.h = (Math.abs(s.q) - t.qmax); s.q = Math.sign(s.q) * t.qmax; s.vh = Math.min(10.5, Math.abs(s.vq)); s.vq = 0; s.spin = Math.PI / Math.max(0.6, 2 * s.vh / G) * (Math.sign(s.vp) || 1); }
        if (Math.abs(s.p) > t.L / 2) { const fr = frame(t, s.p, s.q); return leave(s, 'off', fr.X, fr.E1.clone().multiplyScalar(s.vp).addScaledVector(fr.E2, s.vq), fr, mesh); }
      }
    }
    // pose the car on the surface
    const fr = frame(t, s.p, s.q), X = s.air ? fr.X.addScaledVector(UP, s.h) : fr.X;
    s.X = X; s.fr = fr;
    pose(mesh, X, fr, s.psi);
    return null;
  }
  function pose(mesh, X, fr, psi) {
    _z.copy(fr.E1).multiplyScalar(Math.sin(psi)).addScaledVector(fr.E2, Math.cos(psi)).normalize();   // forward
    _y.copy(fr.N); _x.crossVectors(_y, _z).normalize(); _y.crossVectors(_z, _x);
    _m.makeBasis(_x, _y, _z); mesh.quaternion.setFromRotationMatrix(_m); mesh.position.copy(X).addScaledVector(_y, 0.02);
  }
  function leave(s, exit, X, v, fr, mesh) {
    pose(mesh, X, fr, s.psi);
    return { exit, X: X.clone(), v: v.clone(), fwd: _z.clone(), up: _y.clone() };
  }
  function onPad(x, z, vx, vz) {
    for (const pd of pads) {
      const dx = x - pd.x, dz = z - pd.z, a = dx * pd.f.x + dz * pd.f.z, l = dx * pd.f.z - dz * pd.f.x;
      if (Math.abs(a) < pd.len / 2 && Math.abs(l) < pd.wid / 2 && vx * pd.f.x + vz * pd.f.z > 1) return pd;
    }
    return null;
  }
  return { loops, pipes, pads, addLoop, addHalfpipe, finish, tryEnter, start, step, onPad, frame, LP, HP };
}
