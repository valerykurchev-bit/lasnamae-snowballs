/* ============================================================
   traffic.js — Žigulis, Moskviches and the Ikarus driving the
   streets around the yard. Cars keep their distance, give way at
   junctions, brake for pedestrians, dogs and the player (and
   honk at the player), and shove you aside if you walk into them.
   Lanes run far past the walkable area so cars come and go in fog.
   ============================================================ */

export function createTraffic(C) {
  const { THREE, scene, rand, carModel, bus, canvasTex } = C;
  const vcMat = new THREE.MeshLambertMaterial({ vertexColors: true });
  const L = 660;
  // driving on the right: heading +x keeps to +z, heading +z keeps to -x
  const lanes = [
    { a: [-330, -53.2], d: [1, 0], road: 'R1' }, { a: [330, -56.8], d: [-1, 0], road: 'R1' },
    { a: [-330, 51.8], d: [1, 0], road: 'R2' }, { a: [330, 48.2], d: [-1, 0], road: 'R2' },
    { a: [50.2, -330], d: [0, 1], road: 'R3' }, { a: [53.8, 330], d: [0, -1], road: 'R3' },
    { a: [-61.6, -330], d: [0, 1], road: 'R4', y: -6.72 }, { a: [-64.6, -330], d: [0, 1], road: 'R4', y: -6.72 },      // down in the Laagna tee canal
    { a: [-58.4, 330], d: [0, -1], road: 'R4', y: -6.72 }, { a: [-55.4, 330], d: [0, -1], road: 'R4', y: -6.72 },
  ];
  // junction boxes (E–W roads have priority)
  const junctions = [];
  for (const z of [-55, 50]) junctions.push({ x: 52, z, hx: 5.5, hz: 6 });   // Laagna tee passes under on its own level
  const inBox = (j, x, z, m = 0) => Math.abs(x - j.x) < j.hx + m && Math.abs(z - j.z) < j.hz + m;

  const COLORS = [0xe8e2d2, 0x2f5a3a, 0x7a8a9a, 0x6a2a3a, 0xc8a038, 0x3a3a40, 0x8a9a6a, 0xb04a2a, 0x5a7aa0, 0xd8c8a0, 0x9b2f2a, 0x3c5c8a];
  const models = COLORS.map((c, i) => carModel(c, i % 3 === 0 ? 'moskvich' : ''));
  const vehicles = [];
  const perLane = [5, 5, 5, 5, 4, 4, 4, 4, 4, 4];
  lanes.forEach((ln, li) => {
    const n = perLane[li];
    for (let i = 0; i < n; i++) {
      const m = new THREE.Mesh(models[(Math.random() * models.length) | 0], vcMat); scene.add(m);
      vehicles.push({ lane: li, s: (i + rand(0.1, 0.7)) * (L / n), v: rand(6, 11), vmax: rand(9, 14), len: 4.2, half: 0.85, m, honkT: 0, stopT: 0 });
    }
  });
  // the bus joins the eastbound lane of Mustakivi tee
  vehicles.push({ lane: 0, s: 40, v: 8, vmax: 8.5, len: 11.6, half: 1.3, m: bus.g, isBus: true, honkT: 0, stopT: 0 });

  // head- and tail-lights as two point clouds
  const dot = canvasTex(32, 32, (g) => { const r = g.createRadialGradient(16, 16, 0, 16, 16, 16); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.35, 'rgba(255,255,255,.45)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 32, 32); });
  const N = vehicles.length * 2;
  const mkPts = (color, size) => {
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
    const p = new THREE.Points(geo, new THREE.PointsMaterial({ color, size, map: dot, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    p.frustumCulled = false; scene.add(p); return p;
  };
  const heads = mkPts(0xfff2c8, 1.1), tails = mkPts(0xff2a2a, 0.6);

  const pos = (v) => { const ln = lanes[v.lane]; return [ln.a[0] + ln.d[0] * v.s, ln.a[1] + ln.d[1] * v.s]; };

  function update(dt, ctx) {
    const { player, obstacles, sfx, eye } = ctx;
    // order each lane front to back
    const byLane = lanes.map(() => []);
    for (const v of vehicles) byLane[v.lane].push(v);
    for (const list of byLane) list.sort((a, b) => b.s - a.s);
    const hp = heads.geometry.attributes.position.array, tp = tails.geometry.attributes.position.array;
    let k = 0;
    for (let li = 0; li < lanes.length; li++) {
      const ln = lanes[li], list = byLane[li], dx = ln.d[0], dz = ln.d[1], ew = dz === 0;
      for (let i = 0; i < list.length; i++) {
        const v = list[i];
        let target = v.vmax;
        // keep distance to the car ahead (the front car looks at the last car, wrapping round)
        const ahead = list[i === 0 ? list.length - 1 : i - 1];
        if (ahead !== v) {
          let gap = (i === 0 ? ahead.s + L : ahead.s) - v.s - (ahead.len + v.len) / 2;
          if (gap < 0) gap += L;
          if (gap < 4) target = 0; else if (gap < 20) target = Math.min(target, ahead.v + (gap - 4) * 0.5);
        }
        const [x, z] = pos(v);
        // give way at junctions: N–S traffic yields to anything in or near the box; E–W only to cars inside it
        for (const j of junctions) {
          const along = (j.x - x) * dx + (j.z - z) * dz;               // distance to the junction centre
          const stopAt = along - (ew ? j.hx : j.hz) - v.len / 2 - 1;
          if (stopAt < 0 || stopAt > 14) continue;
          let busy = false;
          for (const o of vehicles) {
            if (o === v) continue;
            const ol = lanes[o.lane]; if ((ol.d[1] === 0) === ew) continue;   // only crossing traffic
            const [ox, oz] = pos(o);
            if (inBox(j, ox, oz, ew ? 0 : 7)) { busy = true; break; }
          }
          if (busy) target = Math.min(target, Math.max(0, stopAt - 0.5) * 0.8);
        }
        // brake for people, dogs and the player in the lane ahead
        let blockedByPlayer = false;
        const laneY = ln.y || 0;
        const check = (px, pz, isPlayer, py) => {
          if (Math.abs(py - laneY) > 2.5) return;   // on a bridge above (or below) this lane
          const rx = px - x, rz = pz - z, a = rx * dx + rz * dz, lat = Math.abs(rx * dz - rz * dx);
          if (a > 0 && a < 12 + v.len / 2 && lat < v.half + 1.0) { target = Math.min(target, Math.max(0, a - v.len / 2 - 2.5) * 0.9); if (isPlayer) blockedByPlayer = true; }
        };
        check(player.x, player.z, true, player.y);
        for (const o of obstacles) check(o.x, o.z, false, o.y);
        // accelerate / brake
        const dv = target - v.v; v.v += Math.max(-9 * dt, Math.min(2.6 * dt, dv)); if (v.v < 0) v.v = 0;
        v.s += v.v * dt; if (v.s > L) v.s -= L;
        // honk at a player standing in the road
        v.honkT -= dt;
        if (blockedByPlayer && v.v < 0.5) { v.stopT += dt; if (v.stopT > 1.2 && v.honkT <= 0) { v.honkT = rand(2.5, 4.5); if (sfx && sfx.honk && Math.hypot(player.x - x, player.z - z) < 40) sfx.honk(v.isBus); } } else v.stopT = 0;
        // place the model
        const [nx, nz] = pos(v), far = Math.hypot(nx - eye.x, nz - eye.z) > 170;
        v.m.visible = !far;
        const ly0 = ln.y || 0; v.m.position.set(nx, ly0 + 0.02, nz);
        v.m.rotation.y = Math.atan2(dx, dz) - (v.isBus ? Math.PI / 2 : 0);
        // lights
        const fx = nx + dx * (v.len / 2 + 0.05), fz = nz + dz * (v.len / 2 + 0.05), bx = nx - dx * (v.len / 2 + 0.05), bz = nz - dz * (v.len / 2 + 0.05);
        const sx = -dz * (v.half - 0.25), sz = dx * (v.half - 0.25), ly = (v.isBus ? 0.8 : 0.6) + ly0, y = far ? -100 : ly;
        hp.set([fx + sx, y, fz + sz, fx - sx, y, fz - sz], k * 6); tp.set([bx + sx, y + 0.05, bz + sz, bx - sx, y + 0.05, bz - sz], k * 6); k++;
      }
    }
    heads.geometry.attributes.position.needsUpdate = true; tails.geometry.attributes.position.needsUpdate = true;
  }
  // keep the player (or anything) out of the vehicles
  function pushOut(p, r = 0.4) {
    for (const v of vehicles) {
      if (!v.m.visible) continue;
      const ln = lanes[v.lane]; if (Math.abs((p.y || 0) - (ln.y || 0)) > 2.5) continue;
      const [x, z] = pos(v), dx = ln.d[0], dz = ln.d[1];
      const rx = p.x - x, rz = p.z - z, a = rx * dx + rz * dz, lat = rx * dz - rz * dx;
      const ha = v.len / 2 + r, hl = v.half + r;
      if (Math.abs(a) < ha && Math.abs(lat) < hl) {
        const side = Math.sign(lat) || 1; const push = hl - Math.abs(lat);
        p.x += dz * side * push; p.z -= dx * side * push; return { dx: dz * side, dz: -dx * side, v: v.v };
      }
    }
    return null;
  }
  return { update, pushOut, vehicles };
}
