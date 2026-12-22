/* ============================================================
   traffic.js — Žigulis, Moskviches and the Ikarus driving the
   streets of Lasnamäe. Each lane is a route (a polyline, with turns
   round the ring roads); cars keep their distance, give way at
   junctions, brake for pedestrians, dogs and the player (and honk at
   the player), and shove you aside if you walk into them. Laagna tee
   traffic runs down in its canal. Routes start and end far out in the
   fog, so cars never pop in near you.
   ============================================================ */

export function createTraffic(C) {
  const { THREE, scene, rand, carModel, bus, canvasTex } = C;
  const vcMat = new THREE.MeshLambertMaterial({ vertexColors: true });
  // driving on the right: heading +x keeps to +z, heading +z keeps to -x
  const routes = [
    { pts: [[330, -56.8], [-148.2, -56.8], [-148.2, -148.2], [330, -148.2]], n: 8 },      // Mustakivi tee west → Paekaare north → Läänemere tee east
    { pts: [[330, -151.8], [-151.8, -151.8], [-151.8, -53.2], [330, -53.2]], n: 8 },      // and the other way round
    { pts: [[330, 48.2], [-151.8, 48.2], [-151.8, 151.8], [330, 151.8]], n: 8 },          // Kärberi west → Paekaare south → Tähesaju tee east
    { pts: [[330, 148.2], [-148.2, 148.2], [-148.2, 51.8], [330, 51.8]], n: 8 },
    { pts: [[50.2, -330], [50.2, 330]], n: 4 }, { pts: [[53.8, 330], [53.8, -330]], n: 4 },          // Ümera
    { pts: [[148.2, -330], [148.2, 330]], n: 4 }, { pts: [[151.8, 330], [151.8, -330]], n: 4 },      // Kivila
    { pts: [[-61.6, -330], [-61.6, 330]], n: 4, y: -6.72 }, { pts: [[-64.6, -330], [-64.6, 330]], n: 3, y: -6.72 },   // Laagna tee, in the canal
    { pts: [[-58.4, 330], [-58.4, -330]], n: 4, y: -6.72 }, { pts: [[-55.4, 330], [-55.4, -330]], n: 3, y: -6.72 },
  ];
  for (const r of routes) {
    r.segs = []; let acc = 0;
    for (let i = 0; i < r.pts.length - 1; i++) {
      const [ax, az] = r.pts[i], [bx, bz] = r.pts[i + 1], len = Math.hypot(bx - ax, bz - az);
      r.segs.push({ ax, az, dx: (bx - ax) / len, dz: (bz - az) / len, s0: acc, len }); acc += len;
    }
    r.L = acc; r.y = r.y || 0;
  }
  // at-grade junctions (Laagna tee passes underneath everything)
  const junctions = [];
  for (const z of [-150, -55, 50, 150]) for (const x of [52, 150, -150]) junctions.push({ x, z, hx: x === -150 ? 5 : 5.5, hz: 6 });
  const inBox = (j, x, z, m = 0) => Math.abs(x - j.x) < j.hx + m && Math.abs(z - j.z) < j.hz + m;

  const COLORS = [0xe8e2d2, 0x2f5a3a, 0x7a8a9a, 0x6a2a3a, 0xc8a038, 0x3a3a40, 0x8a9a6a, 0xb04a2a, 0x5a7aa0, 0xd8c8a0, 0x9b2f2a, 0x3c5c8a];
  const models = COLORS.map((c, i) => carModel(c, i % 3 === 0 ? 'moskvich' : ''));
  const vehicles = [];
  routes.forEach((r, ri) => {
    for (let i = 0; i < r.n; i++) {
      const m = new THREE.Mesh(models[(Math.random() * models.length) | 0], vcMat); scene.add(m);
      vehicles.push({ lane: ri, s: (i + rand(0.1, 0.7)) * (r.L / r.n), v: rand(6, 11), vmax: rand(9, 14), len: 4.2, half: 0.85, m, honkT: 0, stopT: 0, yaw: null });
    }
  });
  vehicles.push({ lane: 1, s: 520, v: 8, vmax: 8.5, len: 11.6, half: 1.3, m: bus.g, isBus: true, honkT: 0, stopT: 0, yaw: null });

  // head- and tail-lights as two point clouds
  const dot = canvasTex(32, 32, (g) => { const r = g.createRadialGradient(16, 16, 0, 16, 16, 16); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.35, 'rgba(255,255,255,.45)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 32, 32); });
  const N = vehicles.length * 2;
  const mkPts = (color, size) => {
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
    const p = new THREE.Points(geo, new THREE.PointsMaterial({ color, size, map: dot, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    p.frustumCulled = false; scene.add(p); return p;
  };
  const heads = mkPts(0xfff2c8, 1.1), tails = mkPts(0xff2a2a, 0.6);

  // where a vehicle is on its route
  function place(v) {
    const r = routes[v.lane]; let sg = r.segs[r.segs.length - 1];
    for (const q of r.segs) if (v.s < q.s0 + q.len) { sg = q; break; }
    const t = v.s - sg.s0;
    v.x = sg.ax + sg.dx * t; v.z = sg.az + sg.dz * t; v.dx = sg.dx; v.dz = sg.dz; v.y0 = r.y;
  }

  function update(dt, ctx) {
    const { player, obstacles, sfx, eye } = ctx;
    for (const v of vehicles) place(v);
    const byLane = routes.map(() => []);
    for (const v of vehicles) byLane[v.lane].push(v);
    for (const list of byLane) list.sort((a, b) => b.s - a.s);
    const hp = heads.geometry.attributes.position.array, tp = tails.geometry.attributes.position.array;
    let k = 0;
    for (let li = 0; li < routes.length; li++) {
      const r = routes[li], list = byLane[li];
      for (let i = 0; i < list.length; i++) {
        const v = list[i], x = v.x, z = v.z, dx = v.dx, dz = v.dz, ew = Math.abs(dz) < 0.5;
        let target = v.vmax;
        // keep distance to the car ahead (the front car follows the last one round the loop)
        const ahead = list[i === 0 ? list.length - 1 : i - 1];
        if (ahead !== v) {
          let gap = (i === 0 ? ahead.s + r.L : ahead.s) - v.s - (ahead.len + v.len) / 2;
          if (gap < 0) gap += r.L;
          if (gap < 4) target = 0; else if (gap < 20) target = Math.min(target, ahead.v + (gap - 4) * 0.5);
        }
        // slow down for the turns
        for (const q of r.segs) { const d = q.s0 - v.s; if (q.s0 > 0 && d > 0 && d < 25) target = Math.min(target, 4 + d * 0.35); }
        // give way at junctions: N–S yields to anything in or near the box; E–W only to cars inside it
        if (r.y === 0) for (const j of junctions) {
          const along = (j.x - x) * dx + (j.z - z) * dz;
          const stopAt = along - (ew ? j.hx : j.hz) - v.len / 2 - 1;
          if (stopAt < 0 || stopAt > 14) continue;
          if (Math.abs((j.x - x) * dz - (j.z - z) * dx) > 8) continue;   // junction not on our line
          let busy = false;
          for (const o of vehicles) {
            if (o === v || o.y0 !== 0) continue;
            if ((Math.abs(o.dz) < 0.5) === ew) continue;
            if (inBox(j, o.x, o.z, ew ? 0 : 7)) { busy = true; break; }
          }
          if (busy) target = Math.min(target, Math.max(0, stopAt - 0.5) * 0.8);
        }
        // brake for people, dogs and the player in the lane ahead
        let blockedByPlayer = false;
        const check = (px, pz, isPlayer, py) => {
          if (Math.abs(py - r.y) > 2.5) return;
          const rx = px - x, rz = pz - z, a = rx * dx + rz * dz, lat = Math.abs(rx * dz - rz * dx);
          if (a > 0 && a < 12 + v.len / 2 && lat < v.half + 1.0) { target = Math.min(target, Math.max(0, a - v.len / 2 - 2.5) * 0.9); if (isPlayer) blockedByPlayer = true; }
        };
        check(player.x, player.z, true, player.y);
        if (Math.abs(x - eye.x) < 80 && Math.abs(z - eye.z) < 80) for (const o of obstacles) check(o.x, o.z, false, o.y);
        const dv = target - v.v; v.v += Math.max(-9 * dt, Math.min(2.6 * dt, dv)); if (v.v < 0) v.v = 0;
        v.s += v.v * dt; if (v.s > r.L) v.s -= r.L;
        v.honkT -= dt;
        if (blockedByPlayer && v.v < 0.5) { v.stopT += dt; if (v.stopT > 1.2 && v.honkT <= 0) { v.honkT = rand(2.5, 4.5); if (sfx && sfx.honk && Math.hypot(player.x - x, player.z - z) < 40) sfx.honk(v.isBus); } } else v.stopT = 0;
        // place the model, turning smoothly
        place(v);
        const far = Math.hypot(v.x - eye.x, v.z - eye.z) > 190;
        v.m.visible = !far;
        v.m.position.set(v.x, v.y0 + 0.02, v.z);
        const want = Math.atan2(v.dx, v.dz);
        if (v.yaw === null) v.yaw = want;
        let dyaw = want - v.yaw; dyaw = Math.atan2(Math.sin(dyaw), Math.cos(dyaw)); v.yaw += dyaw * Math.min(1, dt * 4);
        v.m.rotation.y = v.yaw - (v.isBus ? Math.PI / 2 : 0);
        const fdx = Math.sin(v.yaw), fdz = Math.cos(v.yaw);
        const fx = v.x + fdx * (v.len / 2 + 0.05), fz = v.z + fdz * (v.len / 2 + 0.05), bx = v.x - fdx * (v.len / 2 + 0.05), bz = v.z - fdz * (v.len / 2 + 0.05);
        const sx = -fdz * (v.half - 0.25), sz = fdx * (v.half - 0.25), y = far ? -100 : (v.isBus ? 0.8 : 0.6) + v.y0;
        hp.set([fx + sx, y, fz + sz, fx - sx, y, fz - sz], k * 6); tp.set([bx + sx, y + 0.05, bz + sz, bx - sx, y + 0.05, bz - sz], k * 6); k++;
      }
    }
    heads.geometry.attributes.position.needsUpdate = true; tails.geometry.attributes.position.needsUpdate = true;
  }
  // keep the player (or anything) out of the vehicles
  function pushOut(p, rad = 0.4) {
    for (const v of vehicles) {
      if (!v.m.visible || v.yaw === null || Math.abs((p.y || 0) - v.y0) > 2.5) continue;
      const fdx = Math.sin(v.yaw), fdz = Math.cos(v.yaw);
      const rx = p.x - v.x, rz = p.z - v.z, a = rx * fdx + rz * fdz, lat = rx * fdz - rz * fdx;
      const ha = v.len / 2 + rad, hl = v.half + rad;
      if (Math.abs(a) < ha && Math.abs(lat) < hl) {
        const side = Math.sign(lat) || 1, push = hl - Math.abs(lat);
        p.x += fdz * side * push; p.z -= fdx * side * push; return { dx: fdz * side, dz: -fdx * side, v: v.v };
      }
    }
    return null;
  }
  return { update, pushOut, vehicles };
}
