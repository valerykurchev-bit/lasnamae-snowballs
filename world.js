/* ============================================================
   world.js — the Lasnamäe courtyard and the Tallinn around it.
   Static props are built as normal three.js hierarchies under
   `root`, then baked (merged per material) to keep draw calls low.
   ============================================================ */

export function buildWorld(C) {
  const { THREE, scene, circles, boxes, gh, canvasTex, rand, TAU, CANAL, KLINT } = C;
  const root = new THREE.Group(); scene.add(root);
  const SNOW = 0xe9f0fb;

  /* ---------- helpers ---------- */
  // things that can be destroyed: every mesh made while OWNER is set belongs to it, and bake() remembers where
  // each one's vertices end up in the merged geometry
  let OWNER = null;
  const destr = { buildings: [], trees: [], cars: [], balIM: {}, halos: [] };
  const cache = new Map();
  const M = (c) => { const k = 'l' + c; if (!cache.has(k)) cache.set(k, new THREE.MeshLambertMaterial({ color: c })); return cache.get(k); };
  const B = (c, fog = true) => { const k = 'b' + c + fog; if (!cache.has(k)) cache.set(k, new THREE.MeshBasicMaterial({ color: c, fog })); return cache.get(k); };
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const UP = V(0, 1, 0);
  function mesh(geo, mat, x = 0, y = 0, z = 0, parent = root) {
    const m = new THREE.Mesh(geo, typeof mat === 'number' ? M(mat) : mat); m.position.set(x, y, z); parent.add(m); if (OWNER) m.userData.owner = OWNER; return m;
  }
  const box = (w, h, d, mat, x, y, z, parent) => mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z, parent);
  const cyl = (r1, r2, h, mat, x, y, z, parent, seg = 12) => mesh(new THREE.CylinderGeometry(r1, r2, h, seg), mat, x, y, z, parent);
  const sph = (r, mat, x, y, z, parent, sx = 1, sy = 1, sz = 1, seg = 14) => {
    const m = mesh(new THREE.SphereGeometry(r, seg, Math.max(6, (seg * 0.7) | 0)), mat, x, y, z, parent); m.scale.set(sx, sy, sz); return m;
  };
  function rod(a, b, r, mat, parent = root, seg = 8) {
    const d = new THREE.Vector3().subVectors(b, a), len = d.length();
    const m = mesh(new THREE.CylinderGeometry(r, r, len, seg), mat, (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2, parent);
    m.quaternion.setFromUnitVectors(UP, d.normalize()); return m;
  }
  function group(x, z, rot = 0, parent = root, y = null) {
    const g = new THREE.Group(); g.position.set(x, y === null ? gh(x, z) : y, z); g.rotation.y = rot; parent.add(g); if (OWNER) g.userData.owner = OWNER; return g;
  }
  function toWorld(g, x, y, z) { g.updateMatrixWorld(true); return V(x, y, z).applyMatrix4(g.matrixWorld); }
  function circleAt(g, x, z, r) { const p = toWorld(g, x, 0, z); circles.push([p.x, p.z, r]); }

  const glowTex = canvasTex(128, 128, (g) => {
    const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(255,180,90,.9)'); gr.addColorStop(0.25, 'rgba(255,160,70,.35)'); gr.addColorStop(1, 'rgba(255,140,50,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  });
  const whiteGlow = canvasTex(64, 64, (g) => {
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.3, 'rgba(255,255,255,.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  });
  const haloTex = canvasTex(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,.95)'); gr.addColorStop(0.25, 'rgba(255,255,255,.4)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
  const haloBuckets = new Map();
  function haloS(pos, size, color = 0xffb46a, map, opacity = 1) {
    const k = Math.round(size * 2) / 2; if (!haloBuckets.has(k)) haloBuckets.set(k, { p: [], c: [], o: [] });
    const b = haloBuckets.get(k), c = new THREE.Color(color).multiplyScalar(opacity); b.p.push(pos.x, pos.y, pos.z); b.c.push(c.r, c.g, c.b); b.o.push(OWNER);
  }
  function buildHalos() {
    for (const [size, b] of haloBuckets) {
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(b.c, 3));
      const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size: size * 1.35, map: haloTex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
      pts.frustumCulled = false; scene.add(pts);
      // halos with no owner that sit on a building (entrance lamps, stairwell windows) belong to it
      b.o.forEach((o, i) => { const own = o || buildingAt(b.p[i * 3], b.p[i * 3 + 2], 2.5); if (own) (own.halos = own.halos || []).push({ geo, i }); });
    }
  }
  // shared bits for lamps: light pools on the snow, light cones in the falling snow, contact shadows
  const poolMat = new THREE.MeshBasicMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.45, polygonOffset: true, polygonOffsetFactor: -1 });
  const coneTex = canvasTex(8, 64, (g) => { const gr = g.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0.02)'); g.fillStyle = gr; g.fillRect(0, 0, 8, 64); });
  const coneMat = new THREE.MeshBasicMaterial({ map: coneTex, color: 0xffa860, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, opacity: 0.16 });
  const blobTex = canvasTex(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(20,18,26,.55)'); gr.addColorStop(0.6, 'rgba(20,18,26,.25)'); gr.addColorStop(1, 'rgba(20,18,26,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
  const blobMat = new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  const blobGeo = new THREE.PlaneGeometry(1, 1); blobGeo.rotateX(-Math.PI / 2);
  function blob(x, z, sx, sz = sx, rot = 0) { const m = mesh(blobGeo, blobMat, x, gh(x, z) + 0.035, z); m.scale.set(sx, 1, sz); m.rotation.y = rot; if (OWNER && OWNER.kind === 'tree') m.userData.owner = null; return m; }
  function halo(pos, size, color = 0xffffff, map = glowTex, opacity = 1) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, color, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity }));
    s.scale.set(size, size, 1); s.position.copy(pos); scene.add(s); return s;
  }
  function textTex(w, h, draw) { return canvasTex(w, h, draw); }

  /* merge many geometries (with world matrices) into one */
  function mergeGeos(list) {
    let nPos = 0, nIdx = 0;
    for (const { geo } of list) { nPos += geo.attributes.position.count; nIdx += geo.index ? geo.index.count : geo.attributes.position.count; }
    const pos = new Float32Array(nPos * 3), nor = new Float32Array(nPos * 3), uv = new Float32Array(nPos * 2), idx = new Uint32Array(nIdx);
    const hasCol = list.every(({ geo }) => geo.attributes.color), col = hasCol ? new Float32Array(nPos * 3) : null;
    const v = new THREE.Vector3(), nm = new THREE.Matrix3();
    let po = 0, io = 0;
    for (const it of list) {
      const { geo, matrix } = it;
      const p = geo.attributes.position, n = geo.attributes.normal, u = geo.attributes.uv; it.start = po; it.count = p.count;
      nm.getNormalMatrix(matrix);
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i).applyMatrix4(matrix); pos[(po + i) * 3] = v.x; pos[(po + i) * 3 + 1] = v.y; pos[(po + i) * 3 + 2] = v.z;
        if (n) { v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); nor[(po + i) * 3] = v.x; nor[(po + i) * 3 + 1] = v.y; nor[(po + i) * 3 + 2] = v.z; }
        if (col) { const ca = geo.attributes.color; col[(po + i) * 3] = ca.getX(i); col[(po + i) * 3 + 1] = ca.getY(i); col[(po + i) * 3 + 2] = ca.getZ(i); }
        if (u) { uv[(po + i) * 2] = u.getX(i); uv[(po + i) * 2 + 1] = u.getY(i); }
      }
      if (geo.index) for (let i = 0; i < geo.index.count; i++) idx[io++] = geo.index.getX(i) + po;
      else for (let i = 0; i < p.count; i++) idx[io++] = po + i;
      po += p.count;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(new THREE.BufferAttribute(idx, 1));
    if (col) g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return g;
  }
  function bake(r) {
    r.updateMatrixWorld(true);
    const inv = new THREE.Matrix4().copy(r.matrixWorld).invert();
    const groups = new Map(), keep = [];
    r.traverse((o) => {
      if (o === r) return;
      if (o.isMesh && !o.isInstancedMesh && !Array.isArray(o.material) && !o.userData.keep) {
        const k = o.material.uuid;
        if (!groups.has(k)) groups.set(k, { mat: o.material, list: [] });
        let own = null; for (let p = o; p && p !== r; p = p.parent) if (p.userData.owner !== undefined) { own = p.userData.owner; break; }
        if (!own && o.geometry) {   // loose bits right against a building (entrances, canopies, roof clutter) go down with it
          if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
          const c = o.geometry.boundingSphere.center.clone().applyMatrix4(o.matrixWorld), rad = o.geometry.boundingSphere.radius * o.matrixWorld.getMaxScaleOnAxis();
          if (rad < 6) own = buildingAt(c.x, c.z, 2.4, c.y);
        }
        groups.get(k).list.push({ geo: o.geometry, matrix: new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld), owner: own });
      } else if (o.isSprite || o.isLight || o.isPoints || o.isMesh) keep.push(o);
    });
    for (const o of keep) {
      r.attach(o);
      if (o.isMesh) { const p = new THREE.Vector3(); o.getWorldPosition(p); let own = null; for (let q = o; q && q !== r; q = q.parent) if (q.userData.owner !== undefined) { own = q.userData.owner; break; } own = own || buildingAt(p.x, p.z, 2.4, p.y); if (own) (own.keep = own.keep || []).push(o); }
    }
    for (const c of [...r.children]) if (!keep.includes(c)) r.remove(c);
    for (const { mat, list } of groups.values()) { const g = mergeGeos(list); r.add(new THREE.Mesh(g, mat)); for (const it of list) if (it.owner) (it.owner.ranges = it.owner.ranges || []).push({ geo: g, start: it.start, count: it.count }); }
  }

  function buildingAt(x, z, m = 0, y = 0) {
    let best = null, bd = 1e9;
    for (const b of destr.buildings) {
      if (y > b.h + 8) continue;
      const dx = Math.max(Math.abs(x - b.cx) - b.w / 2, 0), dz = Math.max(Math.abs(z - b.cz) - b.d / 2, 0), d = Math.hypot(dx, dz);
      if (d <= Math.min(m, b.small ? 1.2 : m) && d < bd) { bd = d; best = b; if (d === 0) break; }
    }
    return best;
  }
  // a fence built as short sections, each its own destructible piece (a post and its rails)
  function fenceSections(x1, z1, x2, z2, h, step, col, rails, opts = {}) {
    const L = Math.hypot(x2 - x1, z2 - z1), n = Math.max(1, Math.round(L / step)), dx = (x2 - x1) / n, dz = (z2 - z1) / n, base = opts.base || 0, pr = opts.post || 0.03, rr = opts.rail || 0.022;
    for (let i = 0; i < n; i++) {
      const ax = x1 + dx * i, az = z1 + dz * i, bx = ax + dx, bz = az + dz, mx = (ax + bx) / 2, mz = (az + bz) / 2;
      const prev = OWNER, own = { kind: 'fence', x: mx, z: mz, y0: base, h, r: 0.4, hp: 12, a: [ax, az], b: [bx, bz] };
      destr.trees.push(own); OWNER = own;
      rod(V(ax, base, az), V(ax, h, az), pr, col, root, 5);
      for (const y of rails) rod(V(ax, y, az), V(bx, y, bz), rr, col, root, 5);
      OWNER = prev;
    }
    rod(V(x2, base, z2), V(x2, h, z2), pr, col, root, 5);
  }
  /* ================= PANEL BLOCKS ================= */
  const facade = (() => {
    const W = 512, H = 384;
    const col = document.createElement('canvas'); col.width = W; col.height = H;
    const em = document.createElement('canvas'); em.width = W; em.height = H;
    const bm = document.createElement('canvas'); bm.width = W; bm.height = H; const bg = bm.getContext('2d');
    const g = col.getContext('2d'), e = em.getContext('2d');
    g.fillStyle = '#8a8c90'; g.fillRect(0, 0, W, H); e.fillStyle = '#000'; e.fillRect(0, 0, W, H); bg.fillStyle = '#909090'; bg.fillRect(0, 0, W, H);
    const garland = ['#ff4a4a', '#ffd54a', '#4aa8ff', '#6cff7a'];
    for (let r = 0; r < 6; r++) for (let c = 0; c < 8; c++) {
      const x = c * 64, y = r * 64, tone = 128 + Math.floor(Math.random() * 14);
      g.fillStyle = `rgb(${tone},${tone + 2},${tone + 6})`; g.fillRect(x + 1, y + 1, 62, 62);
      // exposed aggregate speckle on the panels
      for (let k = 0; k < 40; k++) { const v = tone + rand(-18, 18); g.fillStyle = `rgb(${v},${v},${v + 4})`; g.fillRect(x + rand(1, 62), y + rand(1, 62), 1.5, 1.5); }
      g.fillStyle = '#d6d6d2'; g.fillRect(x + 11, y + 9, 42, 46);
      const lit = Math.random() < 0.42;
      const warm = ['#ffd58a', '#ffc46b', '#fff0b8', '#ffb877', '#ffe3a8'][Math.floor(Math.random() * 5)];
      g.fillStyle = lit ? warm : '#1a2133'; g.fillRect(x + 14, y + 12, 36, 40);
      if (lit) {
        e.fillStyle = warm; e.fillRect(x + 14, y + 12, 36, 40);
        const curt = ['#a2453d', '#3d6a8a', '#7a9a4a', '#c9a36a', '#8a5a9a'][Math.floor(Math.random() * 5)];
        const ch = 10 + Math.random() * 12;
        g.fillStyle = curt; g.fillRect(x + 14, y + 12, 9, 40); g.fillRect(x + 41, y + 12, 9, 40); g.fillRect(x + 14, y + 12, 36, ch * 0.4);
        e.fillStyle = curt; e.globalAlpha = 0.5; e.fillRect(x + 14, y + 12, 9, 40); e.fillRect(x + 41, y + 12, 9, 40); e.globalAlpha = 1;
        if (Math.random() < 0.3) { // New Year garland in the window
          for (let k = 0; k < 7; k++) { const cc = garland[k % 4]; const gx = x + 16 + k * 5, gy = y + 16 + Math.sin(k) * 2; g.fillStyle = cc; e.fillStyle = cc; g.fillRect(gx, gy, 2.5, 2.5); e.fillRect(gx, gy, 2.5, 2.5); }
        }
        if (Math.random() < 0.12) { // a little tree on the sill
          g.fillStyle = '#1f5a34'; e.fillStyle = '#2f7a44';
          g.beginPath(); g.moveTo(x + 32, y + 26); g.lineTo(x + 26, y + 50); g.lineTo(x + 38, y + 50); g.fill();
          e.beginPath(); e.moveTo(x + 32, y + 26); e.lineTo(x + 26, y + 50); e.lineTo(x + 38, y + 50); e.fill();
        }
      } else if (Math.random() < 0.25) { e.fillStyle = 'rgba(80,110,200,.35)'; e.fillRect(x + 14, y + 12, 36, 40); } // TV flicker
      g.fillStyle = '#5b5e63'; g.fillRect(x + 31, y + 12, 2, 40); g.fillRect(x + 14, y + 26, 17, 2);
      g.fillStyle = '#b9bcc2'; g.fillRect(x + 10, y + 54, 44, 3); // sill
      for (let k = 0; k < 60; k++) { const v = 130 + rand(-30, 30); bg.fillStyle = `rgb(${v},${v},${v})`; bg.fillRect(x + rand(1, 62), y + rand(1, 62), 2, 2); }
      bg.fillStyle = '#d0d0d0'; bg.fillRect(x + 11, y + 9, 42, 46); bg.fillStyle = '#3a3a3a'; bg.fillRect(x + 14, y + 12, 36, 40); bg.fillStyle = '#e0e0e0'; bg.fillRect(x + 10, y + 54, 44, 3);
    }
    g.strokeStyle = 'rgba(40,42,48,.55)'; g.lineWidth = 2;
    for (let x = 0; x <= W; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
    for (let y = 0; y <= H; y += 64) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
    bg.strokeStyle = '#2a2a2a'; bg.lineWidth = 3;
    for (let x = 0; x <= W; x += 64) { bg.beginPath(); bg.moveTo(x, 0); bg.lineTo(x, H); bg.stroke(); }
    for (let y = 0; y <= H; y += 64) { bg.beginPath(); bg.moveTo(0, y); bg.lineTo(W, y); bg.stroke(); }
    const mk = (cv) => { const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; };
    const bump = mk(bm); bump.colorSpace = THREE.NoColorSpace;
    return { map: mk(col), emap: mk(em), bump };
  })();
  // every panel block shares one facade material: tint comes from vertex colours, repeat and window variety from the UVs
  const facadeShared = new THREE.MeshLambertMaterial({ map: facade.map, emissiveMap: facade.emap, emissive: 0xffffff, emissiveIntensity: 1.1, bumpMap: facade.bump, bumpScale: 1.2, vertexColors: true });
  const capMat = M(0x8f939b);
  function subGeo(geo, gis) {
    const g2 = new THREE.BufferGeometry(); for (const k in geo.attributes) g2.setAttribute(k, geo.attributes[k]);
    const arr = []; for (const gi of gis) { const gr = geo.groups[gi]; for (let k = gr.start; k < gr.start + gr.count; k++) arr.push(geo.index.getX(k)); }
    g2.setIndex(arr); return g2;
  }
  function blockMesh(cx, cz, w, h, d, tint, rotY = 0, baseY = 0, parent = root) {
    const geo = new THREE.BoxGeometry(w, h, d), uv = geo.attributes.uv, idx = geo.index;
    const ou = Math.floor(rand(0, 8)) / 8, ov = Math.floor(rand(0, 6)) / 6, reps = [d / 24, d / 24, 0, 0, w / 24, w / 24];
    geo.groups.forEach((gr, gi) => {
      if (!reps[gi]) return; const seen = new Set();
      for (let k = gr.start; k < gr.start + gr.count; k++) { const vi = idx.getX(k); if (seen.has(vi)) continue; seen.add(vi); uv.setXY(vi, uv.getX(vi) * reps[gi] + ou, uv.getY(vi) * h / 18 + ov); }
    });
    const c = new THREE.Color(tint), cols = new Float32Array(uv.count * 3); for (let i = 0; i < uv.count; i++) cols.set([c.r, c.g, c.b], i * 3);
    geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    const a = mesh(subGeo(geo, [0, 1, 4, 5]), facadeShared, cx, baseY + h / 2, cz, parent); a.rotation.y = rotY;
    const b = mesh(subGeo(geo, [2, 3]), capMat, cx, baseY + h / 2, cz, parent); b.rotation.y = rotY;
  }
  function facadeMat(rx, ry, tint = 0xffffff) {
    const m = facade.map.clone(), e = facade.emap.clone();
    m.needsUpdate = e.needsUpdate = true; m.repeat.set(rx, ry); e.repeat.set(rx, ry);
    return new THREE.MeshLambertMaterial({ color: tint, map: m, emissiveMap: e, emissive: 0xffffff, emissiveIntensity: 1.1 });
  }

  const windows = [];   // yard-facing windows without balconies (for the rubbish-throwing grandmas)
  const BAL = { slab: [], rail: [], railC: [], side: [], sideC: [], snow: [], glass: [], glassC: [] };
  const RAIL_COLORS = [0x9a9da3, 0x9a9da3, 0x7d9fb8, 0x6f8f6a, 0x8a6a48, 0xb8b2a0, 0x9a9da3];
  const dummy = new THREE.Object3D();
  function pushM(list, p, rotY, sx = 1, sy = 1, sz = 1) {
    dummy.position.copy(p); dummy.rotation.set(0, rotY, 0); dummy.scale.set(sx, sy, sz); dummy.updateMatrix(); list.push(dummy.matrix.clone());
  }
  function panelBlock(cx, cz, w, d, h, tint, nx, nz, balconies = true, opts = {}) {
    const prev = OWNER, own = { kind: 'building', cx, cz, w, d, h, hp: Math.min(3000, Math.max(500, w * d * h / 10)), bal: {} };
    destr.buildings.push(own); OWNER = own;
    const before = {}; for (const k in BAL) before[k] = BAL[k].length;
    panelBlockRaw(cx, cz, w, d, h, tint, nx, nz, balconies, opts);
    own.box = boxes[boxes.indexOf(own._box)];
    for (const k of ['slab', 'rail', 'side', 'snow', 'glass']) own.bal[k] = [before[k], BAL[k].length];
    OWNER = prev;
  }
  function panelBlockRaw(cx, cz, w, d, h, tint, nx, nz, balconies = true, opts = {}) {
    blockMesh(cx, cz, w, h, d, tint);
    boxes.push([cx - w / 2 - 0.15, cx + w / 2 + 0.15, cz - d / 2 - 0.15, cz + d / 2 + 0.15, h + 3]); if (OWNER) OWNER._box = boxes[boxes.length - 1];
    box(w + 0.3, 0.9, d + 0.3, 0x5d6068, cx, 0.45, cz); // plinth
    // roof: parapet, snow, lift machine rooms, TV antennas
    box(w + 0.2, 0.6, 0.25, 0x7d8088, cx, h + 0.3, cz - d / 2); box(w + 0.2, 0.6, 0.25, 0x7d8088, cx, h + 0.3, cz + d / 2);
    box(0.25, 0.6, d, 0x7d8088, cx - w / 2, h + 0.3, cz); box(0.25, 0.6, d, 0x7d8088, cx + w / 2, h + 0.3, cz);
    box(w - 0.4, 0.18, d - 0.4, SNOW, cx, h + 0.1, cz);
    const alongX = w > d;
    for (const s of [-0.28, 0.28]) {
      const mx = alongX ? cx + w * s : cx, mz = alongX ? cz : cz + d * s;
      box(3.4, 2.4, 3.4, 0x858890, mx, h + 1.2, mz); box(3.5, 0.15, 3.5, SNOW, mx, h + 2.47, mz);
    }
    for (let k = 0; k < 4; k++) {
      const ax = cx + rand(-w / 2 + 1.5, w / 2 - 1.5), az = cz + rand(-d / 2 + 1.5, d / 2 - 1.5), top = h + rand(2.5, 4.2), yaw = rand(0, Math.PI);
      rod(V(ax, h, az), V(ax, top, az), 0.035, 0x3a3d44);
      for (let j = 0; j < 3; j++) {
        const yy = top - 0.15 - j * 0.45, L = 1.4 - j * 0.3;
        rod(V(ax - Math.cos(yaw) * L / 2, yy, az - Math.sin(yaw) * L / 2), V(ax + Math.cos(yaw) * L / 2, yy, az + Math.sin(yaw) * L / 2), 0.015, 0x3a3d44, root, 4);
      }
    }
    if (!balconies) return;
    faceBalconies(cx, cz, w, d, h, nx, nz, opts.windows !== false);
    if (opts.both) faceBalconies(cx, cz, w, d, h, -nx, -nz, false);
  }
  function faceBalconies(cx, cz, w, d, h, nx, nz, withWindows) {
    // balconies on one long side
    const along = nx === 0 ? w : d, fcx = cx + nx * w / 2, fcz = cz + nz * d / 2, th = Math.atan2(nx, nz);
    const c = Math.cos(th), s = Math.sin(th);
    const W = (u, y, out) => V(fcx + u * c + out * s, y, fcz - u * s + out * c);
    const cols = Math.round(along / 3);
    for (let i = 0; i < cols; i++) {
      if (i % 3 !== 1) {
        if (withWindows && i > 0 && i < cols - 1) for (let f = 2; f <= 7; f++) windows.push({ pos: W(-along / 2 + 1.5 + 3 * i, f * 3 + 1.5, 0), nx, nz, th, floor: f + 1, owner: OWNER });
        continue;
      }
      const u = -along / 2 + 1.5 + 3 * i;
      for (let f = 1; f < Math.round(h / 3); f++) {
        const y0 = f * 3, rc = new THREE.Color(RAIL_COLORS[(Math.random() * RAIL_COLORS.length) | 0]);
        pushM(BAL.slab, W(u, y0 + 0.06, 0.55), th);
        pushM(BAL.rail, W(u, y0 + 0.62, 1.08), th); BAL.railC.push(rc);
        pushM(BAL.side, W(u - 1.27, y0 + 0.62, 0.55), th); BAL.sideC.push(rc);
        pushM(BAL.side, W(u + 1.27, y0 + 0.62, 0.55), th); BAL.sideC.push(rc);
        pushM(BAL.snow, W(u, y0 + 1.15, 1.08), th);
        if (Math.random() < 0.3) { // glazed-in balcony
          pushM(BAL.glass, W(u, y0 + 1.62, 0.56), th);
          BAL.glassC.push(new THREE.Color(Math.random() < 0.45 ? 0xffd9a0 : 0x2a3348));
        }
      }
    }
  }
  function buildBalconies() {
    const mk = (geo, mat, mats, cols, name = Object.keys(BAL).find((k) => BAL[k] === mats)) => {
      if (!mats.length) return;
      const im = new THREE.InstancedMesh(geo, mat, mats.length); destr.balIM[name] = im;
      mats.forEach((m, i) => { im.setMatrixAt(i, m); if (cols) im.setColorAt(i, cols[i]); });
      scene.add(im);
    };
    mk(new THREE.BoxGeometry(2.6, 0.12, 1.1), M(0x8d9096), BAL.slab);
    mk(new THREE.BoxGeometry(2.6, 1.0, 0.06), new THREE.MeshLambertMaterial({ color: 0xffffff }), BAL.rail, BAL.railC);
    mk(new THREE.BoxGeometry(0.06, 1.0, 1.1), new THREE.MeshLambertMaterial({ color: 0xffffff }), BAL.side, BAL.sideC);
    mk(new THREE.BoxGeometry(2.64, 0.08, 0.16), M(SNOW), BAL.snow);
    mk(new THREE.BoxGeometry(2.56, 0.95, 1.0), new THREE.MeshBasicMaterial({ color: 0xffffff }), BAL.glass, BAL.glassC);
  }

  panelBlock(-23.5, -36, 33, 12, 27, 0xffffff, 0, 1);   // north A
  panelBlock(23.5, -36, 33, 12, 27, 0xf6ead8, 0, 1);    // north B (beige panels)
  panelBlock(-40, -13, 12, 18, 27, 0xe8eef8, 1, 0);     // west A
  panelBlock(-40, 17, 12, 18, 27, 0xf2ece2, 1, 0);      // west B
  panelBlock(40, -4, 12, 48, 27, 0xeeeeee, -1, 0);      // east
  // the neighbourhood around our yard: more courtyards to walk through
  const NB = [
    [-90, -80, 36, 12, 27, 0xeef0f4, 0, 1], [-39, -80, 26, 12, 27, 0xf2ece2, 0, 1], [-40, -98, 12, 12, 48, 0xe6e6ea, 0, 1],   // north-west, across Mustakivi tee
    [37, -80, 20, 12, 27, 0xf4ecdf, 0, 1], [84, -80, 50, 12, 27, 0xe9eef6, 0, 1], [37, -98, 12, 12, 48, 0xeeeeee, 0, 1],      // north-east
    [75, -32, 12, 34, 27, 0xe9eef6, -1, 0], [84, 22, 56, 12, 27, 0xf2ece2, 0, -1], [105, -20, 12, 36, 48, 0xe6e6ea, -1, 0],    // east courtyard + tower
    [-3, 72, 86, 12, 27, 0xf6ead8, 0, -1],                                                                                    // the long block
    [82, 95, 52, 12, 27, 0xeef0f4, 0, -1], [-90, 95, 36, 12, 27, 0xe8eef8, 0, -1], [-15, 100, 60, 12, 27, 0xf2ece2, 0, -1],
    [38, 96, 12, 12, 48, 0xe6e6ea, 0, -1],                                                                                    // tower south
    [-85, 70, 12, 26, 15, 0xf2ece2, 1, 0], [82, 66, 50, 12, 15, 0xe9e6de, 0, -1],                                             // five-storey
  ];
  for (const b of NB) panelBlock(...b, true, { both: true, windows: false });
  // the wider microdistrict: blocks placed around courtyards, kept off the roads, the canal and the reserved sites
  const ROADS_EW = [-150, -55, 50, 150], ROADS_NS = [52, 150, 260];
  const RESERVED = [[-186, -72, -40, 40], [-25, 25, -200, -60], [158, 194, -140, -100], [55, 170, -131, -121], [84, 136, 118, 142], [-142, -78, 116, 142], [-62, 48, -44, 44]];
  function freeRect(x1, x2, z1, z2) {
    if (x1 < -178 || x2 > 316 || z1 < -316 || z2 > 316) return false;
    for (const b of boxes) if (x1 < b[1] + 10 && x2 > b[0] - 10 && z1 < b[3] + 10 && z2 > b[2] - 10) return false;
    for (const z of ROADS_EW) if (z1 < z + 9 && z2 > z - 9) return false;
    for (const x of ROADS_NS) if (x1 < x + 9 && x2 > x - 9) return false;
    if (x1 < -141 && x2 > -159 && z1 < 160 && z2 > -160) return false;          // Paekaare (x = -150)
    if (x1 < CANAL.x + 16 && x2 > CANAL.x - 16) return false;
    for (const r of RESERVED) if (x1 < r[1] && x2 > r[0] && z1 < r[3] && z2 > r[2]) return false;
    return true;
  }
  const TINTS = [0xffffff, 0xf2ece2, 0xe8eef8, 0xf6ead8, 0xeef0f4, 0xe6e6ea, 0xf4ecdf];
  for (let t = 0, placed = 0; t < 16000 && placed < 120; t++) {
    const k = Math.random(); let w, h;
    if (k < 0.55) { w = rand(45, 90); h = 27; } else if (k < 0.8) { w = rand(27, 45); h = Math.random() < 0.5 ? 15 : 27; } else { w = 15; h = 48; }
    w = Math.round(w / 3) * 3;
    const alongX = Math.random() < 0.5, x = rand(-176, 314), z = rand(-314, 314), W = alongX ? w : 12, D = alongX ? 12 : w;
    if (!freeRect(x - W / 2, x + W / 2, z - D / 2, z + D / 2)) continue;
    const nx = alongX ? 0 : (Math.random() < 0.5 ? 1 : -1), nz = alongX ? (Math.random() < 0.5 ? 1 : -1) : 0, tint = TINTS[(Math.random() * TINTS.length) | 0];
    NB.push([x, z, W, D, h, tint, nx, nz]); panelBlock(x, z, W, D, h, tint, nx, nz, Math.hypot(x, z) < 230, { both: false, windows: false }); placed++;
  }
  buildBalconies();

  // backdrop: the rest of Lasnamäe beyond the walkable area
  for (let i = 0; i < 46; i++) {
    const a = (i / 46) * TAU + rand(-0.05, 0.05), r = rand(370, 440);
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (Math.abs(x) < 40 && z < -60) continue;     // TV-tower view
    if (x < -150) continue;                        // beyond the klint: the lower city
    const w = rand(40, 90), d = 12, h = [15, 27, 27, 27, 48][(Math.random() * 5) | 0];
    blockMesh(x, z, Math.round(w / 3) * 3, h, d, [0xffffff, 0xf2ece2, 0xe8eef8][(Math.random() * 3) | 0], Math.atan2(x, z) + Math.PI / 2 + rand(-0.15, 0.15));
  }

  /* ================= TV TOWER (north) ================= */
  const tvBeacon = (() => {
    const dark = B(0x3a4670, false), z = -560;
    // destructible: it topples like a 322 m tree (the pod is wider than the shaft)
    const prevO = OWNER, tower = { kind: 'tree', tower: true, x: 0, z, y0: 0, h: 322, r: 15, hp: 1500, hitR: (y) => (y < 177 ? 8 - 4 * y / 190 : y < 205 ? 15 : 2.4) };
    destr.trees.push(tower); OWNER = tower;
    cyl(4, 8, 190, dark, 0, 95, z, root, 12);
    cyl(15, 9, 26, dark, 0, 190, z, root, 16);
    cyl(15.2, 15.2, 5, B(0xffd27a, false), 0, 192, z, root, 16);
    cyl(0.6, 2.4, 130, dark, 0, 257, z, root, 8);
    const red = new THREE.Mesh(new THREE.SphereGeometry(3.2, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff2a2a, fog: false }));
    red.position.set(0, 322, z); scene.add(red);
    OWNER = prevO; tower.onFall = () => { red.visible = false; red.userData.dead = true; };
    return red;
  })();

  /* ================= OLD TOWN SKYLINE (west) ================= */
  const flags = [];
  const estFlagTex = canvasTex(96, 64, (g) => { g.fillStyle = '#0072ce'; g.fillRect(0, 0, 96, 22); g.fillStyle = '#000'; g.fillRect(0, 21, 96, 22); g.fillStyle = '#fff'; g.fillRect(0, 42, 96, 22); });
  function makeFlag(w, h, mat, amp) {
    const geo = new THREE.PlaneGeometry(w, h, 14, 6); geo.translate(w / 2, 0, 0);
    const m = new THREE.Mesh(geo, mat); scene.add(m);
    flags.push({ m, base: geo.attributes.position.array.slice(), w, amp, ph: rand(0, 6) });
    return m;
  }
  {
    const firstOld = root.children.length;
    const X = -390;
    const sil = B(0x1a2038, false), stone = B(0x59618a, false), roofC = B(0x2a2236, false);
    const winTex = canvasTex(64, 64, (g) => {
      g.fillStyle = '#151b31'; g.fillRect(0, 0, 64, 64);
      for (let k = 0; k < 12; k++) { g.fillStyle = Math.random() < 0.5 ? '#ffcf7a' : '#e6a85a'; g.fillRect(rand(4, 58) | 0, rand(4, 58) | 0, 4, 6); }
    });
    winTex.wrapS = winTex.wrapT = THREE.RepeatWrapping;
    const winMat = new THREE.MeshBasicMaterial({ map: winTex, fog: false });
    const tr = (r, h, seg, mat, x, y, z) => cyl(0.01, r, h, mat, x, y, z, root, seg); // spire
    // Toompea hill with castle, Pikk Hermann, Dome church, Nevsky cathedral
    const hill = mesh(new THREE.SphereGeometry(1, 18, 8, 0, TAU, 0, Math.PI / 2), sil, X - 10, 0, -95); hill.scale.set(55, 30, 80);
    box(14, 14, 64, winMat, X, 37, -100);
    box(10, 50, 10, stone, X + 3, 55, -128); box(11.5, 2.5, 11.5, stone, X + 3, 81, -128);
    rod(V(X + 3, 82, -128), V(X + 3, 96, -128), 0.3, sil);
    const hf = makeFlag(10, 6.5, new THREE.MeshBasicMaterial({ map: estFlagTex, fog: false, side: THREE.DoubleSide }), 0.9);
    hf.position.set(X + 3, 92.5, -128); hf.rotation.y = Math.PI / 2;
    box(9, 22, 9, sil, X, 41, -72); tr(5.5, 30, 8, stone, X, 67, -72);
    box(16, 14, 18, sil, X + 6, 37, -48);
    const onion = (s) => { const pts = [[0, 0], [0.9, 0], [1.05, 0.45], [1.12, 0.95], [0.9, 1.45], [0.5, 1.9], [0.15, 2.4], [0.05, 2.9], [0, 3]].map(([a, b]) => new THREE.Vector2(a * s, b * s)); return new THREE.LatheGeometry(pts, 14); };
    cyl(3, 3, 5, sil, X + 6, 46.5, -48); mesh(onion(3.6), sil, X + 6, 49, -48);
    for (const [dx, dz] of [[-5, -6], [5, -6], [-5, 6], [5, 6]]) { cyl(1.6, 1.6, 3, sil, X + 6 + dx, 45.5, -48 + dz); mesh(onion(2.1), sil, X + 6 + dx, 47, -48 + dz); }
    // lower town: gabled merchant houses
    for (let i = 0; i < 38; i++) {
      const z = rand(-25, 150), x = X + rand(-30, 25), w = rand(7, 12), h = rand(9, 17), d = rand(9, 12);
      const hb = box(d, h, w, winMat, x, h / 2, z);
      const sh = new THREE.Shape(); sh.moveTo(-w / 2, 0); sh.lineTo(w / 2, 0); sh.lineTo(0, w * rand(0.55, 0.85)); sh.lineTo(-w / 2, 0);
      const rg = new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: false }); rg.translate(0, 0, -d / 2); rg.rotateY(Math.PI / 2);
      mesh(rg, roofC, x, h, z);
    }
    // St Olaf's — the tall one
    box(16, 60, 16, stone, X - 12, 30, 135); box(17, 4, 17, stone, X - 12, 62, 135); tr(8.5, 64, 8, stone, X - 12, 96, 135);
    // St Nicholas
    box(14, 22, 30, sil, X + 6, 11, 40); box(10, 48, 10, stone, X + 6, 24, 22);
    cyl(4.5, 4.5, 8, stone, X + 6, 52, 22, root, 8); tr(4.2, 10, 8, stone, X + 6, 61, 22); cyl(2, 2, 6, stone, X + 6, 69, 22, root, 8); tr(2, 30, 8, stone, X + 6, 87, 22);
    // Town Hall
    box(12, 16, 32, winMat, X + 10, 8, 2); box(5, 40, 5, stone, X + 10, 20, -12); cyl(2.7, 2.7, 6, stone, X + 10, 43, -12, root, 8); tr(2.7, 22, 8, stone, X + 10, 57, -12);
    // wall towers with pointed roofs, Fat Margaret
    for (const z of [-20, 62, 95, 118]) { cyl(4, 4.4, 20, sil, X + 18, 10, z); mesh(new THREE.ConeGeometry(4.9, 10, 12), roofC, X + 18, 25, z); }
    cyl(10, 10.5, 16, sil, X - 14, 8, 155, root, 18);
    // squeeze the old town north–south so it fits the view through the gap
    const ot = new THREE.Group(); ot.scale.z = 0.6; ot.position.y = -22; ot.add(...root.children.slice(firstOld)); root.add(ot);
    hf.position.z *= 0.6;
    // Hotel Viru, closer and lit up
    const viruTex = canvasTex(128, 256, (g) => {
      g.fillStyle = '#1b2034'; g.fillRect(0, 0, 128, 256);
      for (let r = 0; r < 23; r++) for (let c = 0; c < 16; c++) if (Math.random() < 0.55) { g.fillStyle = Math.random() < 0.7 ? '#ffd38a' : '#c9e0ff'; g.fillRect(c * 8 + 2, r * 11 + 3, 5, 6); }
    });
    box(18, 74, 34, new THREE.MeshBasicMaterial({ map: viruTex, fog: false }), -330, 15, 105);
    const sign = mesh(new THREE.PlaneGeometry(14, 4), new THREE.MeshBasicMaterial({ fog: false, transparent: true, map: textTex(256, 72, (g) => { g.fillStyle = '#ff3b3b'; g.font = 'bold 60px sans-serif'; g.textAlign = 'center'; g.fillText('VIRU', 128, 60); }) }), -320.9, 55, 105);
    sign.rotation.y = Math.PI / 2; sign.userData.keep = true;
  }

  /* ================= ROAD + BUS beyond the north gap ================= */
  const slushTex = canvasTex(128, 32, (g) => {
    g.fillStyle = '#4a4f5c'; g.fillRect(0, 0, 128, 32);
    for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(${200 + rand(0, 55)},${210 + rand(0, 45)},235,${rand(0.1, 0.5)})`; g.fillRect(rand(0, 128), rand(0, 32), rand(1, 6), 1); }
    g.fillStyle = 'rgba(230,236,248,.9)'; g.fillRect(0, 0, 128, 3); g.fillRect(0, 29, 128, 3);
  });
  slushTex.wrapS = THREE.RepeatWrapping; slushTex.repeat.set(30, 1);
  /* Mustakivi tee is laid with the other roads below */
  for (let x = -110; x <= 110; x += 22) {
    if (Math.abs(x - CANAL.x) < 13 || Math.abs(x - 52) < 6) continue;
    rod(V(x, 0, -60.5), V(x, 8, -60.5), 0.1, 0x6b6f78); rod(V(x, 8, -60.5), V(x, 8, -59), 0.05, 0x6b6f78);
    haloS(V(x, 7.8, -59), 4.5); mesh(new THREE.ConeGeometry(2.4, 7.7, 16, 1, true), coneMat, x, 3.95, -59); const p = mesh(new THREE.PlaneGeometry(16, 16), poolMat, x, 0.15, -57);
    p.rotation.x = -Math.PI / 2;
  }
  const bus = (() => {
    const g = new THREE.Group(); scene.add(g); g.position.set(-200, 0, -55);
    const L = 11.5, H = 2.9, Wd = 2.5;
    const sh = new THREE.Shape(); const r = 0.35;
    sh.moveTo(-L / 2, 0.35); sh.lineTo(L / 2 - r, 0.35); sh.quadraticCurveTo(L / 2, 0.35, L / 2, 0.35 + r); sh.lineTo(L / 2, H - r); sh.quadraticCurveTo(L / 2, H, L / 2 - r, H);
    sh.lineTo(-L / 2 + r, H); sh.quadraticCurveTo(-L / 2, H, -L / 2, H - r); sh.lineTo(-L / 2, 0.35);
    const bg = new THREE.ExtrudeGeometry(sh, { depth: Wd, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.06, bevelSegments: 2 }); bg.translate(0, 0, -Wd / 2);
    const body = new THREE.Mesh(bg, M(0xd9882c)); g.add(body);
    box(L + 0.1, 0.45, Wd + 0.14, 0xeae6dc, 0, 0.75, 0, g); // pale stripe
    const winT = canvasTex(256, 32, (c) => {
      c.fillStyle = '#ffe2a8'; c.fillRect(0, 0, 256, 32);
      for (let i = 0; i < 9; i++) { c.fillStyle = '#5a4a3a'; c.fillRect(i * 28 + 26, 0, 3, 32); if (Math.random() < 0.6) { c.fillStyle = 'rgba(40,30,30,.75)'; c.beginPath(); c.arc(i * 28 + 12, 26, 7, Math.PI, 0); c.fill(); c.fillRect(i * 28 + 5, 26, 14, 6); } }
    });
    const winM = new THREE.MeshBasicMaterial({ map: winT });
    for (const s of [-1, 1]) { const p = mesh(new THREE.PlaneGeometry(L - 1.6, 1.05), winM, -0.4, 2.05, s * (Wd / 2 + 0.07), g); if (s < 0) p.rotation.y = Math.PI; }
    const ws = mesh(new THREE.PlaneGeometry(Wd - 0.3, 1.2), B(0x6a6040), L / 2 + 0.07, 2.0, 0, g); ws.rotation.y = Math.PI / 2;
    const dest = mesh(new THREE.PlaneGeometry(1.6, 0.28), new THREE.MeshBasicMaterial({ map: textTex(128, 24, (c) => { c.fillStyle = '#111'; c.fillRect(0, 0, 128, 24); c.fillStyle = '#ffb020'; c.font = 'bold 18px monospace'; c.textAlign = 'center'; c.fillText('67 MUSTAKIVI', 64, 18); }) }), L / 2 + 0.08, 2.72, 0, g);
    dest.rotation.y = Math.PI / 2;
    for (const x of [-L / 2 + 2, L / 2 - 2.4]) for (const s of [-1, 1]) { const w = cyl(0.5, 0.5, 0.3, 0x15161a, x, 0.5, s * (Wd / 2 - 0.05), g, 14); w.rotation.x = Math.PI / 2; }
    const lights = [];
    for (const s of [-0.9, 0.9]) {
      const hl = new THREE.Sprite(new THREE.SpriteMaterial({ map: whiteGlow, color: 0xfff2c8, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); hl.scale.set(1.6, 1.6, 1); hl.position.set(L / 2 + 0.1, 0.8, s); g.add(hl);
      const tl = new THREE.Sprite(new THREE.SpriteMaterial({ map: whiteGlow, color: 0xff3030, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); tl.scale.set(0.8, 0.8, 1); tl.position.set(-L / 2 - 0.1, 0.9, s); g.add(tl);
    }
    return { g, x: -200, dir: 1, wait: 0 };
  })();

  /* ================= STREET LAMPS ================= */
  function streetLamp(x, z, real, rot = null, pool = true) {
    const g = group(x, z, rot === null ? Math.atan2(-x, -z) : rot);
    cyl(0.07, 0.14, 7.0, 0x7f8289, 0, 3.5, 0, g, 10);
    box(0.32, 0.5, 0.32, 0x6a6d74, 0, 0.25, 0, g);
    const curve = new THREE.QuadraticBezierCurve3(V(0, 6.9, 0), V(0, 7.7, 0.15), V(0, 7.35, 1.3));
    mesh(new THREE.TubeGeometry(curve, 12, 0.045, 6), 0x50545d, 0, 0, 0, g);
    sph(0.2, 0x3b3f48, 0, 7.32, 1.55, g, 0.9, 0.42, 1.7);
    sph(0.18, B(0xffd08a), 0, 7.23, 1.55, g, 0.78, 0.22, 1.5);
    const hp = toWorld(g, 0, 7.15, 1.55);
    haloS(hp, 5);
    { const ch = hp.y - gh(hp.x, hp.z); const cone = mesh(new THREE.ConeGeometry(2.6, ch, 18, 1, true), coneMat, hp.x, gh(hp.x, hp.z) + ch / 2, hp.z); }
    if (pool) { const pm = new THREE.Mesh(new THREE.PlaneGeometry(24, 24), poolMat);
    pm.rotation.x = -Math.PI / 2; pm.position.set(hp.x, gh(hp.x, hp.z) + 0.12, hp.z); root.add(pm); }
    if (real) { const l = new THREE.PointLight(0xffa850, 95, 0, 2); l.position.copy(hp); scene.add(l); }
    circles.push([x, z, 0.3]);
  }
  [[-20, -18, 1], [20, -18, 1], [-22, 12, 1], [22, 12, 1], [0, -8, 0], [0, 26, 0]].forEach((l) => streetLamp(...l));

  /* ================= ENTRANCES ================= */
  const doors = [
    { x: -22, z: -29.85, rot: 0, n: '15' }, { x: 22, z: -29.85, rot: 0, n: '17' },
    { x: -33.85, z: 17, rot: Math.PI / 2, n: '13' }, { x: 33.85, z: -6, rot: -Math.PI / 2, n: '19' },
    { x: -33.85, z: -13, rot: Math.PI / 2, n: '11' },
  ];
  const stairLit = B(0xffcf8a), stairDark = B(0x2a3040);
  function entrance(d, h = 27) {
    const g = group(d.x, d.z, d.rot);
    for (let f = 1; f < Math.round(h / 3); f++) { const lit = Math.random() < 0.8; box(1.1, 0.55, 0.04, lit ? stairLit : stairDark, 0, f * 3 + 0.25, 0.04, g); box(1.3, 0.08, 0.1, 0xb9bcc2, 0, f * 3 - 0.05, 0.06, g); }
    box(2.3, 2.6, 0.3, 0x6e7079, 0, 1.3, 0, g);
    for (const s of [-1, 1]) {
      box(0.86, 2.1, 0.08, 0x5a3b26, s * 0.45, 1.07, 0.17, g);
      box(0.5, 0.36, 0.03, B(0xffcf8a), s * 0.45, 1.72, 0.22, g);
      box(0.04, 0.22, 0.05, 0xb8bcc4, s * 0.1, 1.05, 0.24, g);
    }
    box(3.3, 0.2, 1.7, 0x8b8e96, 0, 2.78, 0.85, g);
    sph(1, SNOW, 0, 2.88, 0.85, g, 1.6, 0.13, 0.82, 16);
    rod(V(-1.5, 0, 1.55), V(-1.5, 2.7, 1.55), 0.05, 0x4a4f5a, g); rod(V(1.5, 0, 1.55), V(1.5, 2.7, 1.55), 0.05, 0x4a4f5a, g);
    box(2.8, 0.15, 1.3, 0xc6cedd, 0, 0.075, 0.85, g); box(2.3, 0.15, 0.85, 0xc6cedd, 0, 0.225, 0.6, g);
    box(0.34, 0.18, 0.12, B(0xfff0c8), 0, 2.5, 0.22, g);
    haloS(toWorld(g, 0, 2.48, 0.4), 3.4);
    const plate = mesh(new THREE.PlaneGeometry(0.62, 0.32), new THREE.MeshBasicMaterial({ map: textTex(96, 50, (c) => {
      c.fillStyle = '#1f4f8f'; c.fillRect(0, 0, 96, 50); c.strokeStyle = '#fff'; c.lineWidth = 3; c.strokeRect(3, 3, 90, 44);
      c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = 'bold 13px sans-serif'; c.fillText('MUSTAKIVI TEE', 48, 20); c.font = 'bold 20px sans-serif'; c.fillText(d.n, 48, 42);
    }) }), 1.55, 2.15, 0.16, g);
    sph(0.7, SNOW, -2.0, 0, 1.0, g, 1.1, 0.55, 1.0); sph(0.6, SNOW, 2.1, 0, 1.1, g, 1.2, 0.5, 0.9);
    circleAt(g, -1.5, 1.55, 0.12); circleAt(g, 1.5, 1.55, 0.12);
  }
  doors.forEach(entrance);

  /* ================= TREES ================= */
  function tierGeo(r, h, wob, seed) {
    const geo = new THREE.ConeGeometry(r, h, 28, 4);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), y = p.getY(i), t = (h / 2 - y) / h;
      if (t <= 0.001) continue;
      const ang = Math.atan2(z, x);
      const f = 1 + wob * t * (0.6 * Math.sin(ang * 5 + seed) + 0.4 * Math.sin(ang * 9 + seed * 2.3));
      const droop = -wob * 0.9 * t * t * (0.5 + 0.5 * Math.sin(ang * 7 + seed * 1.7)) - 0.12 * h * t * t;
      p.setXYZ(i, x * f, y + droop, z * f);
    }
    geo.computeVertexNormals(); return geo;
  }
  const GREENS = [0x1b4631, 0x1f4d36, 0x23533a];
  const bulbMats = [0xff3b3b, 0xffd23b, 0x3b8cff, 0x5bff7a].map((c) => new THREE.MeshBasicMaterial({ color: c }));
  function fir(x, z, s = 1, decorated = false) {
    const prev = OWNER, own = { kind: 'tree', x, z, y0: gh(x, z), h: 7.6 * s, r: 2.1 * s, hp: 35 };
    destr.trees.push(own); OWNER = own; firRaw(x, z, s, decorated); own.circle = circles[circles.length - 1]; OWNER = prev;
  }
  function firRaw(x, z, s = 1, decorated = false) {
    blob(x, z, 4.6 * s);
    const g = group(x, z, rand(0, TAU)); g.scale.setScalar(s); g.rotation.x = rand(-0.03, 0.03);
    cyl(0.16, 0.28, 1.6, 0x3b2a1f, 0, 0.8, 0, g, 10);
    const N = 7;
    for (let i = 0; i < N; i++) {
      const r = 2.1 - i * 0.28, h = 1.75 - i * 0.08, y = 0.9 + i * 0.85, seed = Math.random() * 10;
      const t = mesh(tierGeo(r, h, 0.16, seed), GREENS[i % 3], 0, y + h / 2, 0, g); t.rotation.y = rand(0, TAU);
      const c = mesh(tierGeo(r * 0.8, h * 0.62, 0.22, seed + 3), SNOW, 0, y + h * 0.5 + h * 0.31 - 0.05, 0, g); c.rotation.y = t.rotation.y + rand(-0.3, 0.3);
    }
    mesh(new THREE.ConeGeometry(0.16, 0.7, 8), GREENS[0], 0, 0.9 + N * 0.85 + 0.15, 0, g);
    if (decorated) {
      for (let i = 0; i < 90; i++) {
        const y = rand(1.1, 6.4), rr = (2.1 - ((y - 0.9) / 0.85) * 0.28) * 0.78, a = rand(0, TAU);
        mesh(new THREE.SphereGeometry(0.055, 6, 4), bulbMats[i % 4], Math.cos(a) * rr, y, Math.sin(a) * rr, g);
      }
      const star = mesh(new THREE.OctahedronGeometry(0.22), B(0xffe27a), 0, 0.9 + N * 0.85 + 0.6, 0, g); star.scale.set(1, 1.3, 0.4);
      haloS(toWorld(g, 0, 0.9 + N * 0.85 + 0.6, 0), 2.2, 0xffe9a0);
    }
    circles.push([x, z, 0.7 * s]);
  }
  [[8, -15, 1.2], [26, -12, 1.3], [-28, -20, 1.1], [29, 18, 1], [-29, 24, 1.2], [4, -24, 0.9]].forEach((f) => fir(...f));
  fir(-10, 5, 1.05, true); // the yard's New Year tree

  const barkTex = canvasTex(64, 256, (g) => {
    g.fillStyle = '#e9e7e1'; g.fillRect(0, 0, 64, 256);
    for (let i = 0; i < 70; i++) { g.fillStyle = `rgba(25,25,28,${rand(0.5, 0.95)})`; g.fillRect(rand(-5, 60), rand(0, 256), rand(4, 22), rand(1, 3.5)); }
    for (let i = 0; i < 8; i++) { g.fillStyle = 'rgba(20,20,22,.9)'; g.beginPath(); g.ellipse(rand(0, 64), rand(0, 256), rand(4, 9), rand(2, 4), 0, 0, TAU); g.fill(); }
  });
  barkTex.wrapS = barkTex.wrapT = THREE.RepeatWrapping;
  const barkMat = new THREE.MeshLambertMaterial({ map: barkTex });
  function birch(x, z, s = 1) {
    const prev = OWNER, own = { kind: 'tree', x, z, y0: gh(x, z) - 0.2, h: 8.5 * s, r: 2.2 * s, hp: 25 };
    destr.trees.push(own); OWNER = own; birchRaw(x, z, s); own.circle = circles[circles.length - 1]; OWNER = prev;
  }
  function birchRaw(x, z, s = 1) {
    blob(x, z, 2.2 * s);
    function branch(p, dir, len, r, depth) {
      const end = p.clone().addScaledVector(dir, len);
      const m = mesh(new THREE.CylinderGeometry(r * 0.72, r, len, depth >= 2 ? 6 : 3, 1, depth < 2), depth >= 2 ? barkMat : 0x4a3d36, (p.x + end.x) / 2, (p.y + end.y) / 2, (p.z + end.z) / 2);
      m.quaternion.setFromUnitVectors(UP, dir);
      if (depth >= 2 && dir.y > 0.5) sph(r * 1.05, SNOW, end.x, end.y, end.z, root, 1, 0.5, 1, 6);
      if (depth === 0) return;
      const n = depth === 3 ? 6 : depth === 2 ? 4 : 3;
      for (let i = 0; i < n; i++) {
        const leader = depth === 3 && i === 0;
        const t = leader ? 1 : rand(depth === 3 ? 0.4 : 0.3, 0.95);
        const sp = p.clone().addScaledVector(dir, len * t);
        const ax = new THREE.Vector3().crossVectors(dir, V(rand(-1, 1), rand(-1, 1), rand(-1, 1))).normalize();
        const nd = dir.clone().applyAxisAngle(ax, leader ? rand(0.05, 0.2) : rand(0.5, 0.95));
        nd.y += depth === 1 ? -0.35 : 0.2; nd.normalize();
        branch(sp, nd, len * (leader ? 0.7 : rand(0.42, 0.6)), r * (leader ? 0.7 : 0.5), depth - 1);
      }
    }
    branch(V(x, gh(x, z) - 0.2, z), V(rand(-0.06, 0.06), 1, rand(-0.06, 0.06)).normalize(), 5.2 * s, 0.17 * s, 3);
    circles.push([x, z, 0.3]);
  }
  [[-13, -26, 1.1], [13, 27.5, 1], [31, 6, 1.15], [-31, -6.5, 1], [-20, 26, 0.95], [30.5, -25, 1.05], [-31, 4, 0.9]].forEach((b) => birch(...b));

  /* ================= CARS ================= */
  /* ---- cars: one parametric builder, many period-typical shapes (generic — no badges or logos) ---- */
  // type: sedan | hatch | wagon | suv | van | fastback. Lengths in metres, x along the car (front = +).
  const CAR_SPECS = {
    zhiguli:    { L: 4.17, W: 1.61, clear: 0.30, belt: 0.84, hood: 1.02, ws: 0.62, roofH: 1.37, rear: 0.48, trunk: 0.84, wb: 2.42, fo: 0.82, wr: 0.30, lights: 'round2', grille: 'bar', colors: [0xd8c8a0, 0x9b2f2a, 0x3c5c8a, 0x2f5a3a, 0xe8e2d2, 0x7a8a9a] },
    moskvich:   { L: 4.25, W: 1.55, clear: 0.30, belt: 0.84, hood: 1.0, ws: 0.52, roofH: 1.40, rear: 0.35, trunk: 0.85, wb: 2.40, fo: 0.85, wr: 0.30, lights: 'round1', grille: 'bar', colors: [0x3c5c8a, 0x6a2a3a, 0xc8a038, 0xe8e2d2] },
    volga:      { L: 4.73, W: 1.80, clear: 0.32, belt: 0.88, hood: 1.25, ws: 0.62, roofH: 1.45, rear: 0.55, trunk: 1.05, wb: 2.80, fo: 0.88, wr: 0.33, lights: 'round1', grille: 'chrome', colors: [0x1a1a1e, 0xe8e2d2, 0x5a6a5a] },
    bmw:        { L: 4.72, W: 1.75, clear: 0.28, belt: 0.80, hood: 1.30, ws: 0.72, roofH: 1.38, rear: 0.55, trunk: 0.90, wb: 2.76, fo: 0.82, wr: 0.32, lights: 'round2', grille: 'twin', sporty: true, colors: [0x1a1a1e, 0xf2f2f2, 0x1f2f5a, 0xa8acb4, 0x5a1a1e] },
    merc:       { L: 4.74, W: 1.74, clear: 0.30, belt: 0.86, hood: 1.30, ws: 0.70, roofH: 1.44, rear: 0.50, trunk: 0.98, wb: 2.80, fo: 0.82, wr: 0.32, lights: 'rect', grille: 'upright', colors: [0xa8acb4, 0x1a1a1e, 0xd8d0b8, 0x2a3a4a, 0xf2f2f2] },
    audi:       { L: 4.40, W: 1.70, clear: 0.28, belt: 0.82, hood: 1.15, ws: 0.70, roofH: 1.39, rear: 0.50, trunk: 0.85, wb: 2.55, fo: 0.80, wr: 0.31, lights: 'rect', grille: 'slot', sporty: true, colors: [0x4a1a2a, 0xa8acb4, 0x2a4a3a, 0x1a1a1e] },
    toyota:     { L: 4.37, W: 1.68, clear: 0.28, belt: 0.82, hood: 1.10, ws: 0.70, roofH: 1.38, rear: 0.50, trunk: 0.85, wb: 2.43, fo: 0.85, wr: 0.30, lights: 'rect', grille: 'slot', colors: [0xe8e2d2, 0xa8acb4, 0x8a1e22, 0x2a4a7a] },
    nissan:     { L: 4.22, W: 1.66, clear: 0.28, belt: 0.82, hood: 1.05, ws: 0.68, roofH: 1.38, rear: 0.48, trunk: 0.82, wb: 2.43, fo: 0.80, wr: 0.30, lights: 'rect', grille: 'bar', colors: [0xd8d8dc, 0x3a5a8a, 0x7a2a2a, 0x2a2a2e] },
    skoda:      { L: 3.82, W: 1.62, clear: 0.30, belt: 0.84, hood: 0.95, ws: 0.62, roofH: 1.42, rear: 0.25, trunk: 0.0, wb: 2.45, fo: 0.72, wr: 0.29, lights: 'rect', grille: 'bar', colors: [0xc8301e, 0xe8e2d2, 0x3a6a8a, 0xd8b030, 0x2a5a3a] },
    golf:       { L: 3.98, W: 1.66, clear: 0.28, belt: 0.84, hood: 1.00, ws: 0.62, roofH: 1.41, rear: 0.30, trunk: 0.0, wb: 2.47, fo: 0.75, wr: 0.29, lights: 'round1', grille: 'bar', colors: [0x1a1a1e, 0xc8301e, 0xf2f2f2, 0x2a4a7a, 0x5a6a5a] },
    opel:       { L: 4.00, W: 1.66, clear: 0.28, belt: 0.82, hood: 1.00, ws: 0.70, roofH: 1.38, rear: 0.40, trunk: 0.0, wb: 2.52, fo: 0.72, wr: 0.29, lights: 'rect', grille: 'slot', colors: [0xf2f2f2, 0xb03020, 0x3a3a40, 0x2a6a8a] },
    civic:      { L: 4.00, W: 1.68, clear: 0.26, belt: 0.80, hood: 1.05, ws: 0.78, roofH: 1.35, rear: 0.50, trunk: 0.0, wb: 2.50, fo: 0.78, wr: 0.29, lights: 'rect', grille: 'slot', sporty: true, colors: [0xc8301e, 0xf2f2f2, 0x2a4a9a, 0x1a1a1e] },
    sierra:     { L: 4.43, W: 1.70, clear: 0.28, belt: 0.82, hood: 1.20, ws: 0.78, roofH: 1.38, rear: 1.00, trunk: 0.25, wb: 2.61, fo: 0.82, wr: 0.30, lights: 'rect', grille: 'none', colors: [0x2a4a7a, 0xa8acb4, 0x8a1e22, 0xe8e2d2] },
    passat:     { L: 4.57, W: 1.70, clear: 0.30, belt: 0.84, hood: 1.10, ws: 0.70, roofH: 1.44, rear: 0.20, trunk: 0.0, wb: 2.62, fo: 0.85, wr: 0.30, lights: 'rect', grille: 'none', wagon: true, roofRack: true, colors: [0x2a4a3a, 0xa8acb4, 0x6a1e2a, 0xd8d0b8] },
    volvo:      { L: 4.79, W: 1.71, clear: 0.32, belt: 0.86, hood: 1.25, ws: 0.55, roofH: 1.46, rear: 0.12, trunk: 0.0, wb: 2.64, fo: 0.88, wr: 0.31, lights: 'square', grille: 'chrome', wagon: true, roofRack: true, colors: [0x2a3a5a, 0xd8d0b8, 0x7a2a2a, 0xe8e2d2] },
    tesla:      { L: 4.97, W: 1.90, clear: 0.26, belt: 0.78, hood: 1.35, ws: 0.95, roofH: 1.42, rear: 1.55, trunk: 0.25, wb: 2.96, fo: 0.95, wr: 0.34, lights: 'slim', grille: 'none', glassRoof: true, sporty: true, colors: [0xf2f2f2, 0xb01e24, 0x6a6e76, 0x1a1a1e, 0x2a4aa0] },
    landcruiser:{ L: 4.82, W: 1.90, clear: 0.46, belt: 1.10, hood: 1.15, ws: 0.42, roofH: 1.86, rear: 0.10, trunk: 0.0, wb: 2.85, fo: 0.82, wr: 0.40, lights: 'rect', grille: 'chrome', suv: true, roofRack: true, spare: true, colors: [0xf2f2f2, 0xc8b898, 0x2a3a2a, 0x1a1a1e, 0x8a1e22] },
    pajero:     { L: 4.60, W: 1.70, clear: 0.44, belt: 1.06, hood: 1.05, ws: 0.45, roofH: 1.82, rear: 0.12, trunk: 0.0, wb: 2.72, fo: 0.80, wr: 0.38, lights: 'square', grille: 'bar', suv: true, spare: true, colors: [0x8a1e22, 0xe8e2d2, 0x3a4a6a, 0xa8acb4] },
    niva:       { L: 3.74, W: 1.68, clear: 0.42, belt: 1.02, hood: 0.95, ws: 0.45, roofH: 1.70, rear: 0.12, trunk: 0.0, wb: 2.20, fo: 0.72, wr: 0.36, lights: 'round1', grille: 'bar', suv: true, spare: true, colors: [0xc8b030, 0x2a5a3a, 0xe8e2d2, 0x8a2a1e] },
    samara:     { L: 4.00, W: 1.65, clear: 0.28, belt: 0.80, hood: 1.05, ws: 0.78, roofH: 1.40, rear: 0.25, trunk: 0.0, wb: 2.46, fo: 0.75, wr: 0.29, lights: 'rect', grille: 'slot', sporty: true, colors: [0xa8acb4, 0xc8301e, 0xe8e2d2, 0x2a3a5a, 0x6a8a2a] },
    zaporozhets:{ L: 3.73, W: 1.57, clear: 0.30, belt: 0.82, hood: 0.95, ws: 0.55, roofH: 1.40, rear: 0.40, trunk: 0.90, wb: 2.16, fo: 0.70, wr: 0.28, lights: 'round1', grille: 'none', colors: [0xd8b030, 0x5a7a9a, 0xe8e2d2, 0x8a2a1e] },
    uaz:        { L: 4.03, W: 1.80, clear: 0.48, belt: 1.08, hood: 1.00, ws: 0.30, roofH: 2.00, rear: 0.05, trunk: 0.0, wb: 2.38, fo: 0.70, wr: 0.40, lights: 'round1', grille: 'bar', suv: true, spare: true, colors: [0x4a5a3a, 0x5a6a4a, 0x2a3a2a] },
    latvija:    { L: 4.98, W: 1.95, clear: 0.32, belt: 1.05, hood: 0.45, ws: 0.60, roofH: 2.00, rear: 0.08, trunk: 0.0, wb: 2.62, fo: 0.95, wr: 0.33, lights: 'round1', grille: 'bar', van: true, colors: [0xe8e2d2, 0xd8b030, 0xc8301e] },
    e30:        { L: 4.33, W: 1.65, clear: 0.28, belt: 0.80, hood: 1.15, ws: 0.70, roofH: 1.36, rear: 0.50, trunk: 0.80, wb: 2.57, fo: 0.75, wr: 0.30, lights: 'round2', grille: 'twin', sporty: true, colors: [0xc8301e, 0x1a1a1e, 0xf2f2f2, 0x2a4a7a] },
    gwagon:     { L: 4.66, W: 1.76, clear: 0.45, belt: 1.10, hood: 1.00, ws: 0.25, roofH: 1.95, rear: 0.05, trunk: 0.0, wb: 2.85, fo: 0.80, wr: 0.38, lights: 'round1', grille: 'chrome', suv: true, spare: true, colors: [0x1a1a1e, 0xf2f2f2, 0x2a3a2a, 0x8a8a80] },
    polo:       { L: 3.65, W: 1.58, clear: 0.28, belt: 0.82, hood: 0.90, ws: 0.65, roofH: 1.37, rear: 0.30, trunk: 0.0, wb: 2.33, fo: 0.70, wr: 0.28, lights: 'rect', grille: 'bar', colors: [0xe0b030, 0xc8301e, 0x2a6a3a, 0xf2f2f2] },
    uno:        { L: 3.65, W: 1.55, clear: 0.28, belt: 0.82, hood: 0.90, ws: 0.60, roofH: 1.43, rear: 0.15, trunk: 0.0, wb: 2.36, fo: 0.68, wr: 0.28, lights: 'rect', grille: 'slot', colors: [0xf2f2f2, 0xc8301e, 0x2a4a7a] },
    peugeot:    { L: 4.40, W: 1.69, clear: 0.28, belt: 0.82, hood: 1.15, ws: 0.72, roofH: 1.40, rear: 0.52, trunk: 0.85, wb: 2.67, fo: 0.82, wr: 0.30, lights: 'rect', grille: 'slot', colors: [0x6a1e2a, 0xa8acb4, 0x1a1a1e, 0xe8e2d2] },
    escort:     { L: 4.27, W: 1.69, clear: 0.28, belt: 0.83, hood: 1.05, ws: 0.68, roofH: 1.40, rear: 0.20, trunk: 0.0, wb: 2.52, fo: 0.78, wr: 0.29, lights: 'rect', grille: 'slot', wagon: true, roofRack: true, colors: [0x2a4a7a, 0xe8e2d2, 0x5a1e1e] },
    saab:       { L: 4.69, W: 1.69, clear: 0.28, belt: 0.84, hood: 1.25, ws: 0.62, roofH: 1.42, rear: 1.00, trunk: 0.30, wb: 2.52, fo: 0.90, wr: 0.30, lights: 'rect', grille: 'slot', sporty: true, colors: [0x1a1a1e, 0x6a1e2a, 0xa8acb4, 0x2a3a5a] },
    hilux:      { L: 4.70, W: 1.69, clear: 0.42, belt: 1.00, hood: 1.15, ws: 0.50, roofH: 1.72, rear: 0.10, trunk: 1.90, wb: 2.85, fo: 0.82, wr: 0.36, lights: 'rect', grille: 'bar', suv: true, pickup: true, colors: [0xc8301e, 0xf2f2f2, 0x2a3a5a, 0x6a6a6a] },
    vwbus:      { L: 4.57, W: 1.84, clear: 0.34, belt: 1.05, hood: 0.18, ws: 0.32, roofH: 1.95, rear: 0.08, trunk: 0.0, wb: 2.46, fo: 0.95, wr: 0.32, lights: 'square', grille: 'bar', van: true, colors: [0xe8e2d2, 0x8a2a1e, 0x3a5a8a, 0xd8b030] },
  };
  const CAR_MIX = { zhiguli: 14, moskvich: 5, volga: 4, bmw: 9, merc: 9, audi: 6, toyota: 6, nissan: 6, skoda: 8, golf: 7, opel: 5, civic: 4, sierra: 4, passat: 5, volvo: 4, tesla: 4, landcruiser: 5, pajero: 3, niva: 5, vwbus: 3, samara: 8, zaporozhets: 4, uaz: 3, latvija: 2, e30: 4, gwagon: 2, polo: 3, uno: 3, peugeot: 3, escort: 3, saab: 2, hilux: 2 };
  function randomCar() {
    let tot = 0; for (const k in CAR_MIX) tot += CAR_MIX[k];
    let r = Math.random() * tot; for (const k in CAR_MIX) { r -= CAR_MIX[k]; if (r <= 0) { const sp = CAR_SPECS[k]; return { model: k, color: sp.colors[(Math.random() * sp.colors.length) | 0] }; } }
    return { model: 'zhiguli', color: 0xd8c8a0 };
  }
  const parkedCars = [];
  function car(x, z, rot, color, opts = {}) {
    if (opts.free || opts.dynamic) return carRaw(x, z, rot, color, opts);
    const sp = CAR_SPECS[opts.model] || CAR_SPECS.zhiguli, prev = OWNER, nc = circles.length;
    const own = { kind: 'car', x, z, rot, y: opts.y !== undefined ? opts.y : gh(x, z), roll: opts.roll || 0, pitch: opts.pitch || 0, model: CAR_SPECS[opts.model] ? opts.model : 'zhiguli', color: opts.buried ? 0xe9f0fb : color, L: sp.L, W: sp.W, H: sp.roofH, hp: 70, buried: !!opts.buried };
    destr.cars.push(own); OWNER = own; const r = carRaw(x, z, rot, color, opts); own.circles = circles.slice(nc); OWNER = prev; return r;
  }
  function carRaw(x, z, rot, color, opts = {}) {
    if (opts.dynamic) return dynamicCar(x, z, rot, color, opts.model);
    const sp = CAR_SPECS[opts.model] || CAR_SPECS.zhiguli;
    const g = opts.free ? new THREE.Group() : group(x, z, rot, root, opts.y !== undefined ? opts.y : null);
    if (opts.roll) { g.rotation.z = opts.roll; g.rotation.x = opts.pitch || 0; }
    if (!opts.free && opts.y === undefined) blob(x, z, sp.W + 1, sp.L + 1, rot);
    const block = opts.stacked || opts.free ? () => {} : circleAt;
    const buried = opts.buried, body = buried ? SNOW : color, L = sp.L, W = sp.W, hl = L / 2;
    const ext = (pts, depth, mat, bevel = 0.04) => {
      const sh = new THREE.Shape(); sh.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) sh.lineTo(pts[i][0], pts[i][1]);
      const geo = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: 4 });
      geo.translate(0, 0, -depth / 2); geo.rotateY(-Math.PI / 2); return mesh(geo, mat, 0, 0, 0, g);
    };
    const c0 = sp.clear, b = sp.belt, xf = hl, xr = -hl;
    // lower body: nose, bonnet, (boot), tail
    const bodyPts = [[xr + 0.05, c0], [xf - 0.05, c0], [xf + 0.03, c0 + 0.2], [xf, b - (sp.sporty ? 0.12 : 0.07)], [xf - sp.hood, b]];
    if (sp.trunk > 0) bodyPts.push([xr + sp.trunk, b + 0.02], [xr, b - 0.05]); else bodyPts.push([xr + 0.02, b + 0.02]);
    bodyPts.push([xr - 0.03, c0 + 0.22]);
    ext(bodyPts, W - 0.08, body, sp.suv || sp.van ? 0.08 : 0.05);
    if (sp.pickup && !buried) {   // open load bed behind the cab
      const bz = xr + sp.trunk / 2;
      for (const sx of [-1, 1]) box(0.07, 0.42, sp.trunk, body, sx * (W / 2 - 0.05), b + 0.21, bz, g);
      box(W - 0.1, 0.42, 0.07, body, 0, b + 0.21, xr + 0.05, g);
      box(W - 0.22, 0.03, sp.trunk - 0.12, 0x2a2c30, 0, b + 0.02, bz, g);
    }
    // greenhouse
    const ws0 = xf - sp.hood, rf = ws0 - sp.ws, rb = (sp.trunk > 0 ? xr + sp.trunk : xr + 0.02) + sp.rear;
    const cab = [[ws0, b], [rf, sp.roofH], [rb, sp.roofH - 0.02], [sp.trunk > 0 ? xr + sp.trunk : xr + 0.04, b + 0.02]];
    ext(cab, W - (sp.suv || sp.van ? 0.18 : 0.26), buried ? SNOW : 0x1b2433, 0.02);
    ext([[cab[1][0] - 0.02, cab[1][1] - 0.02], [cab[2][0] + 0.02, cab[2][1] - 0.02], [cab[2][0] + 0.04, cab[2][1] + 0.05], [cab[1][0] - 0.04, cab[1][1] + 0.04]], W - (sp.suv || sp.van ? 0.16 : 0.24), sp.glassRoof && !buried ? 0x141a24 : body, 0.03);
    const pw = W / 2 - (sp.suv || sp.van ? 0.08 : 0.13);
    for (const sx of [-1, 1]) {
      const xw = sx * pw;
      rod(V(xw, cab[0][1], cab[0][0]), V(xw, cab[1][1], cab[1][0]), 0.035, body, g);
      rod(V(xw, cab[3][1], cab[3][0]), V(xw, cab[2][1], cab[2][0]), sp.trunk > 0 && !sp.wagon ? 0.05 : 0.06, body, g);
      if (!sp.glassRoof) { const mz = (cab[1][0] + cab[2][0]) / 2 + 0.05; rod(V(xw, b + 0.02, mz), V(xw, sp.roofH - 0.02, mz), 0.035, body, g); }
      if (sp.wagon || sp.suv || sp.van) { const mz = cab[2][0] + 0.55; rod(V(xw, b + 0.02, mz), V(xw, sp.roofH - 0.03, mz), 0.035, body, g); }
    }
    const zf = xf - sp.fo, zr = zf - sp.wb, wr = sp.wr;
    if (buried) {
      sph(1, SNOW, 0, c0 + 0.25, 0, g, W * 0.72, 0.6, L * 0.58, 16);
      sph(1, SNOW, 0, sp.roofH - 0.1, (cab[1][0] + cab[2][0]) / 2, g, W * 0.53, 0.35, Math.abs(cab[1][0] - cab[2][0]) / 2 + 0.3, 14);
      for (const z of [zf, zr]) for (const sx of [-1, 1]) sph(0.45, SNOW, sx * W * 0.53, 0.2, z, g, 1, 0.6, 1.3);
      block(g, 0, -1.2, 1.0); block(g, 0, 0, 1.0); block(g, 0, 1.2, 1.0);
      return;
    }
    const chrome = 0xbfc3ca, dark = 0x22252a, fy = (c0 + b) / 2 + 0.04;
    // bumpers
    const bumpC = sp.sporty || sp.grille === 'none' ? body : sp.suv ? 0x2a2c30 : chrome;
    box(W + 0.06, 0.12, 0.12, bumpC, 0, c0 + 0.1, xf + 0.08, g); box(W + 0.06, 0.12, 0.12, bumpC, 0, c0 + 0.1, xr - 0.08, g);
    // grille (generic shapes)
    if (sp.grille === 'bar') box(W * 0.65, 0.16, 0.04, 0x3e4248, 0, fy, xf + 0.02, g);
    else if (sp.grille === 'slot') box(W * 0.5, 0.07, 0.04, 0x2a2d33, 0, fy + 0.03, xf + 0.02, g);
    else if (sp.grille === 'chrome') { box(W * 0.6, 0.2, 0.04, chrome, 0, fy, xf + 0.02, g); box(W * 0.56, 0.15, 0.05, 0x2a2d33, 0, fy, xf + 0.025, g); }
    else if (sp.grille === 'upright') { box(0.42, 0.28, 0.05, chrome, 0, fy + 0.02, xf + 0.03, g); box(0.36, 0.22, 0.06, 0x2a2d33, 0, fy + 0.02, xf + 0.035, g); }
    else if (sp.grille === 'twin') for (const sx of [-1, 1]) { box(0.16, 0.2, 0.05, chrome, sx * 0.11, fy + 0.02, xf + 0.03, g); box(0.12, 0.16, 0.06, 0x2a2d33, sx * 0.11, fy + 0.02, xf + 0.035, g); }
    // lights
    for (const sx of [-1, 1]) {
      if (sp.lights === 'round2') for (const k of [W * 0.27, W * 0.39]) { const hlm = cyl(0.075, 0.075, 0.04, 0xe8e2c8, sx * k, fy + 0.03, xf + 0.02, g, 10); hlm.rotation.x = Math.PI / 2; }
      else if (sp.lights === 'round1') { const hlm = cyl(0.09, 0.09, 0.04, 0xe8e2c8, sx * W * 0.36, fy + 0.03, xf + 0.02, g, 10); hlm.rotation.x = Math.PI / 2; }
      else if (sp.lights === 'rect') box(0.36, 0.14, 0.04, 0xe8e2c8, sx * W * 0.34, fy + 0.03, xf + 0.02, g);
      else if (sp.lights === 'square') box(0.2, 0.2, 0.04, 0xe8e2c8, sx * W * 0.37, fy + 0.03, xf + 0.02, g);
      else if (sp.lights === 'slim') box(0.42, 0.05, 0.04, 0xf4f4ff, sx * W * 0.33, b - 0.08, xf - 0.02, g);
      if (sp.lights === 'slim') box(0.5, 0.05, 0.04, 0xb01e1e, sx * W * 0.26, b - 0.02, xr - 0.02, g);
      else box(sp.suv || sp.van ? 0.16 : 0.38, sp.suv || sp.van ? 0.3 : 0.15, 0.04, 0x9a1f1f, sx * W * (sp.suv || sp.van ? 0.43 : 0.33), sp.suv || sp.van ? b - 0.12 : fy + 0.03, xr - 0.04, g);
      box(0.04, 0.1, 0.18, dark, sx * (W / 2 + 0.03), b + 0.09, ws0 - 0.1, g);   // mirror
    }
    box(0.5, 0.11, 0.02, 0xf2f2f2, 0, c0 + 0.12, xf + 0.15, g); box(0.5, 0.11, 0.02, 0xf2f2f2, 0, c0 + 0.12, xr - 0.15, g);
    // wheels with hubs (alloys on the newer cars)
    for (const z of [zf, zr]) for (const sx of [-1, 1]) {
      const w = cyl(wr, wr, 0.22, 0x141518, sx * (W / 2 - 0.06), wr, z, g, 12); w.rotation.z = Math.PI / 2;
      const hub = cyl(wr * (sp.sporty ? 0.62 : 0.45), wr * (sp.sporty ? 0.62 : 0.45), 0.03, sp.sporty ? 0x9aa0a8 : chrome, sx * (W / 2 + 0.06), wr, z, g, 8); hub.rotation.z = Math.PI / 2;
      if (sp.suv) box(0.12, 0.14, wr * 2.6, 0x2a2c30, sx * (W / 2 + 0.02), wr + wr * 0.85, z, g);   // wheel-arch flares
    }
    if (sp.roofRack) for (const sx of [-1, 1]) rod(V(sx * (W / 2 - 0.2), sp.roofH + 0.06, cab[1][0] - 0.1), V(sx * (W / 2 - 0.2), sp.roofH + 0.06, cab[2][0] + 0.1), 0.025, dark, g);
    if (sp.spare) { const sw = cyl(wr * 0.95, wr * 0.95, 0.22, 0x141518, 0, (c0 + sp.roofH) / 2, xr - 0.16, g, 12); sw.rotation.x = Math.PI / 2; }
    // snow lying on the car
    sph(1, SNOW, 0, sp.roofH + 0.02, (cab[1][0] + cab[2][0]) / 2, g, W * 0.42, 0.09, Math.abs(cab[1][0] - cab[2][0]) / 2 + 0.1, 10);
    if (sp.hood > 0.5) sph(1, SNOW, 0, b + 0.01, (xf + ws0) / 2, g, W * 0.44, 0.05, sp.hood / 2 - 0.05, 8);
    if (sp.trunk > 0.5) sph(1, SNOW, 0, b + 0.02, xr + sp.trunk / 2, g, W * 0.44, 0.05, sp.trunk / 2 - 0.05, 8);
    const q = L / 2 - 0.9; block(g, 0, -q, W / 2 + 0.15); block(g, 0, 0, W / 2 + 0.15); block(g, 0, q, W / 2 + 0.15);
    if (opts.free) { const geo = colourMerge(g); geo.userData = { L, W, lightY: fy + 0.03 }; return geo; }
  }
  // collapse a free-standing model into one vertex-coloured geometry (one draw call per car)
  const vcMat = new THREE.MeshLambertMaterial({ vertexColors: true });
  function colourMerge(g) {
    const parts = []; g.updateMatrixWorld(true);
    g.traverse((o) => { if (o.isMesh) parts.push(o); });
    let nPos = 0, nIdx = 0;
    for (const k of parts) { nPos += k.geometry.attributes.position.count; nIdx += k.geometry.index ? k.geometry.index.count : k.geometry.attributes.position.count; }
    const pos = new Float32Array(nPos * 3), nor = new Float32Array(nPos * 3), col = new Float32Array(nPos * 3), idx = new Uint32Array(nIdx);
    const v = new THREE.Vector3(), nm = new THREE.Matrix3(); let po = 0, io = 0;
    for (const k of parts) {
      nm.getNormalMatrix(k.matrixWorld); const gp = k.geometry.attributes.position, gn = k.geometry.attributes.normal, c = k.material.color;
      for (let i = 0; i < gp.count; i++) {
        v.fromBufferAttribute(gp, i).applyMatrix4(k.matrixWorld); pos.set([v.x, v.y, v.z], (po + i) * 3);
        v.fromBufferAttribute(gn, i).applyMatrix3(nm).normalize(); nor.set([v.x, v.y, v.z], (po + i) * 3); col.set([c.r, c.g, c.b], (po + i) * 3);
      }
      if (k.geometry.index) for (let i = 0; i < k.geometry.index.count; i++) idx[io++] = k.geometry.index.getX(i) + po; else for (let i = 0; i < gp.count; i++) idx[io++] = po + i;
      po += gp.count;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setIndex(new THREE.BufferAttribute(idx, 1));
    return geo;
  }
  const carModel = (color, model) => car(0, 0, 0, color, { free: true, model });
  // parked cars you can get into and drive: a real mesh each, with collision circles that move with it
  function dynamicCar(x, z, rot, color, model) {
    const geo = carModel(color, model || 'zhiguli'), m = new THREE.Mesh(geo, vcMat);
    scene.add(m);
    const pc = { mesh: m, model: model || 'zhiguli', color, L: geo.userData.L, W: geo.userData.W, x, z, yaw: rot, circ: [[0, 0, 0], [0, 0, 0], [0, 0, 0]] };
    for (const c of pc.circ) circles.push(c);
    setCarPose(pc, x, z, rot); parkedCars.push(pc); return pc;
  }
  function setCarPose(pc, x, z, yaw) {
    pc.x = x; pc.z = z; pc.yaw = yaw;
    pc.mesh.position.set(x, gh(x, z) + 0.02, z); pc.mesh.rotation.y = yaw;
    const q = pc.L / 2 - 0.9, fx = Math.sin(yaw), fz = Math.cos(yaw);
    [-q, 0, q].forEach((o, i) => { pc.circ[i][0] = x + fx * o; pc.circ[i][1] = z + fz * o; pc.circ[i][2] = pc.W / 2 + 0.15; });
  }
  car(-29, 14, 0.05, 0xd8c8a0);                       // beige Žiguli
  car(29, -14, Math.PI - 0.1, 0x3c5c8a, { model: 'moskvich', dynamic: true });
  car(-15, 30, Math.PI / 2, 0x9b2f2a);                // red Žiguli
  car(29.5, 25, 0.03, 0, { buried: true });           // snowed-in since November
  // more of the yard's cars, nose to tail along the blocks and the garages
  const CAR_COLORS = [0xe8e2d2, 0x2f5a3a, 0x7a8a9a, 0x6a2a3a, 0xc8a038, 0x3a3a40, 0x8a9a6a, 0xb04a2a, 0x5a7aa0, 0xd8d0b0];
  const pick = () => CAR_COLORS[(Math.random() * CAR_COLORS.length) | 0];
  const parked = [
    [-29.5, -24.5, 0.04], [-29.5, -8.5, -0.03], [-29.6, 8.6, 0.06], [29.5, -20.6, Math.PI + 0.05], [29.4, 0, Math.PI - 0.04],
    [29.5, 10.8, Math.PI + 0.02], [-6.5, 31.4, Math.PI / 2 + 0.03], [8.8, 31.3, -Math.PI / 2], [17.4, 31.4, Math.PI / 2 - 0.05],
  ];
  const underStack = (x, z) => (Math.abs(x - 29.4) < 0.5 && Math.abs(z) < 0.5) || (Math.abs(x - 8.8) < 0.5 && Math.abs(z - 31.3) < 0.5);
  for (const [x, z, r] of parked) { const rc = underStack(x, z) ? { model: 'zhiguli', color: pick() } : randomCar(); car(x, z, r, rc.color, { model: rc.model, dynamic: !underStack(x, z) }); }
  // ...and the ones somebody parked on top of another car
  const roof = (x, z) => gh(x, z) + 1.43;
  car(-29, 14, 0.2, pick(), { y: roof(-29, 14), roll: 0.05, pitch: -0.04, stacked: true });
  car(29.4, 0.1, Math.PI - 0.3, pick(), { y: roof(29.4, 0), roll: -0.06, pitch: 0.05, stacked: true, model: 'moskvich' });
  car(8.8, 31.3, -Math.PI / 2 + 0.12, pick(), { y: roof(8.8, 31.3), roll: 0.04, stacked: true });
  car(8.75, 31.35, -Math.PI / 2 - 0.15, pick(), { y: roof(8.8, 31.3) + 1.43, roll: -0.07, pitch: 0.06, stacked: true, model: 'moskvich' });   // three high
  car(-15, 30, Math.PI / 2 + 0.25, pick(), { y: roof(-15, 30), roll: 0.03, stacked: true });

  /* ================= PLAYGROUND ================= */
  // slide with a curved chute
  const slides = [], domes = [];
  function slideAt(x, z, rot, red = 0xc2453a, yel = 0xe0b22a) {
    const g = group(x, z, rot), steel = 0x9aa1ab;
    box(1.1, 0.07, 1.1, 0x8a6a3a, 0, 2.0, 0, g); box(1.0, 0.05, 1.0, SNOW, 0, 2.06, 0, g);
    for (const [a, b] of [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]]) rod(V(a, 0, b), V(a, 2.9, b), 0.045, red, g);
    for (const s of [-0.5, 0.5]) { rod(V(s, 2.9, -0.5), V(s, 2.9, 0.5), 0.04, red, g); rod(V(s, 2.5, -0.5), V(s, 2.5, 0.5), 0.03, red, g); }
    rod(V(-0.5, 2.9, -0.5), V(0.5, 2.9, -0.5), 0.04, red, g);
    mesh(new THREE.ConeGeometry(0.95, 0.7, 4), yel, 0, 3.25, 0, g).rotation.y = Math.PI / 4;
    for (const s of [-0.32, 0.32]) rod(V(s, 0, -1.6), V(s, 2.05, -0.5), 0.04, red, g);
    for (let k = 1; k < 7; k++) { const t = k / 7; rod(V(-0.32, 2.05 * t, -1.6 + 1.1 * t), V(0.32, 2.05 * t, -1.6 + 1.1 * t), 0.025, steel, g); }
    const path = new THREE.CatmullRomCurve3([V(0, 2.02, 0.5), V(0, 1.55, 1.4), V(0, 0.85, 2.5), V(0, 0.35, 3.4), V(0, 0.28, 3.95)]);
    const u = new THREE.Shape();
    u.moveTo(-0.42, -0.22); u.lineTo(-0.42, 0); u.lineTo(0.42, 0); u.lineTo(0.42, -0.22); u.lineTo(0.36, -0.22); u.lineTo(0.36, -0.05); u.lineTo(-0.36, -0.05); u.lineTo(-0.36, -0.22);
    mesh(new THREE.ExtrudeGeometry(u, { steps: 40, bevelEnabled: false, extrudePath: path }), steel, 0, 0, 0, g);
    rod(V(-0.4, 0, 3.6), V(-0.4, 0.3, 3.6), 0.04, red, g); rod(V(0.4, 0, 3.6), V(0.4, 0.3, 3.6), 0.04, red, g);
    for (const [a, b, r] of [[0, 0, 0.9], [0, 1.6, 0.7], [0, 2.8, 0.6], [0, 3.7, 0.5], [0, -1.4, 0.5]]) circleAt(g, a, b, r);
    const info = { side: toWorld(g, 1.9, 0, 0.6), foot: toWorld(g, 0, 0, -2.6), top: toWorld(g, 0, 2.08, 0.1), chute: path.getSpacedPoints(16).map((p) => toWorld(g, p.x, p.y + 0.05, p.z)), end: toWorld(g, 0, 0, 4.6), rot };
    slides.push(info); return info;
  }
  slideAt(14, -8, 0);
  // swings (pivots are dynamic, frame is static)
  const swingSets = [];
  function swingSet(x, z, rot, c = 0x4a6f9a) {
    const g = group(x, z, rot), set = { pivots: [], amp: 0.12, x, z, rot, occ: [null, null], pump: 0, ph: rand(0, 6) };
    for (const sx of [-1, 1]) { rod(V(sx * 2.0, 0, -0.95), V(sx * 1.85, 2.6, 0), 0.05, c, g); rod(V(sx * 2.0, 0, 0.95), V(sx * 1.85, 2.6, 0), 0.05, c, g); }
    rod(V(-2.0, 2.6, 0), V(2.0, 2.6, 0), 0.06, c, g);
    for (const px of [-0.7, 0.7]) {
      const piv = new THREE.Group(); piv.position.copy(toWorld(g, px, 2.6, 0)); piv.rotation.order = 'YXZ'; piv.rotation.y = rot; scene.add(piv);
      for (const s of [-0.2, 0.2]) rod(V(s, 0, 0), V(s, -1.85, 0), 0.012, 0x2a2d33, piv, 4);
      const seat = mesh(new THREE.CapsuleGeometry(0.06, 0.42, 3, 8), 0x8a5a2b, 0, -1.9, 0, piv); seat.rotation.z = Math.PI / 2; seat.scale.set(1, 1, 2.2);
      set.pivots.push(piv);
    }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) circleAt(g, sx * 2.0, sz * 0.95, 0.15);
    swingSets.push(set); return set;
  }
  const swingState = swingSet(6, 8, 0);
  // dome climbing frame
  function domeClimber(x, z) {
    const g = group(x, z, 0), R = 1.8, cols = [0xd23b3b, 0xe0b22a, 0x3b6fd2];
    const ico = new THREE.IcosahedronGeometry(R, 1), edges = new THREE.EdgesGeometry(ico), p = edges.attributes.position;
    for (let i = 0; i < p.count; i += 2) {
      const a = V(p.getX(i), p.getY(i), p.getZ(i)), b = V(p.getX(i + 1), p.getY(i + 1), p.getZ(i + 1));
      if (a.y < -0.05 || b.y < -0.05) continue;
      rod(a, b, 0.035, cols[(i / 2) % 3], g, 6);
      if (a.y > 0.3) sph(0.06, SNOW, a.x, a.y + 0.04, a.z, g, 1, 0.6, 1, 6);
    }
    circles.push([x, z, 1.9]); domes.push({ x, z, top: gh(x, z) + 1.8 });
  }
  domeClimber(-4, -21);
  // carousel (dynamic)
  const carousel = (() => {
    const x = -5, z = -3, y = gh(x, z);
    cyl(0.3, 0.4, 0.3, 0x5a5d66, x, y + 0.15, z);
    const g = new THREE.Group(); g.position.set(x, y + 0.32, z); scene.add(g);
    const wedge = canvasTex(256, 256, (c) => { const cl = ['#d23b3b', '#f0c43a', '#3b6fd2', '#3fa85a']; for (let i = 0; i < 8; i++) { c.fillStyle = cl[i % 4]; c.beginPath(); c.moveTo(128, 128); c.arc(128, 128, 128, i * Math.PI / 4, (i + 1) * Math.PI / 4); c.fill(); } });
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.35, 0.1, 32), [M(0x8a8d93), new THREE.MeshLambertMaterial({ map: wedge }), M(0x8a8d93)]); g.add(disc);
    cyl(0.07, 0.07, 1.0, 0xb8bcc4, 0, 0.5, 0, g);
    const ring = mesh(new THREE.TorusGeometry(1.05, 0.035, 6, 32), 0xb8bcc4, 0, 0.95, 0, g); ring.rotation.x = Math.PI / 2;
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; rod(V(0, 1.0, 0), V(Math.cos(a) * 1.05, 0.95, Math.sin(a) * 1.05), 0.03, 0xb8bcc4, g); rod(V(Math.cos(a) * 1.05, 0.05, Math.sin(a) * 1.05), V(Math.cos(a) * 1.05, 0.95, Math.sin(a) * 1.05), 0.03, 0xb8bcc4, g); }
    sph(0.5, SNOW, 0.6, 0.05, -0.4, g, 1, 0.12, 0.7, 10);
    circles.push([x, z, 1.4]);
    return { g, x, z, spin: 0.3 };
  })();
  // sandbox with a fly-agaric mushroom shade
  function sandboxAt(x, z, rot, mushroom = true, cap = 0xc0302a) {
    const g = group(x, z, rot);
    for (const [w, d, px, pz] of [[3.4, 0.14, 0, -1.6], [3.4, 0.14, 0, 1.6], [0.14, 3.4, -1.6, 0], [0.14, 3.4, 1.6, 0]]) box(w, 0.35, d, 0x7a5a38, px, 0.2, pz, g);
    sph(1, SNOW, 0, 0.18, 0, g, 1.6, 0.2, 1.6, 16);
    if (!mushroom) { circles.push([x, z, 0.1]); return { x, z }; }
    cyl(0.07, 0.09, 2.2, 0xe8e2d0, 0, 1.1, 0, g);
    mesh(new THREE.SphereGeometry(1.25, 18, 8, 0, TAU, 0, Math.PI / 2.2), cap, 0, 1.95, 0, g).scale.set(1, 0.55, 1);
    sph(1, SNOW, 0, 2.38, 0, g, 0.95, 0.18, 0.95, 16);
    for (let i = 0; i < 10; i++) { const a = rand(0, TAU), rr = rand(0.7, 1.15); sph(0.09, 0xf2f2ea, Math.cos(a) * rr, 1.95 + 0.55 * Math.sqrt(Math.max(0, 1 - (rr / 1.25) ** 2)) * 1.25 - 0.02, Math.sin(a) * rr, g, 1, 0.4, 1, 6); }
    circles.push([x, z, 0.15]);
    return { x, z };
  }
  sandboxAt(-10, 18, 0.2);
  // carpet-beating frame with a rug draped over it
  {
    const g = group(-27, -2, Math.PI / 2), c = 0x6a2f2a;
    for (const s of [-1.6, 1.6]) rod(V(s, 0, 0), V(s, 2.6, 0), 0.06, c, g);
    rod(V(-1.65, 2.55, 0), V(1.65, 2.55, 0), 0.05, c, g); rod(V(-1.6, 1.6, 0), V(1.6, 1.6, 0), 0.04, c, g);
    const rug = canvasTex(128, 192, (cx) => {
      cx.fillStyle = '#8a1e22'; cx.fillRect(0, 0, 128, 192); cx.strokeStyle = '#e0b060'; cx.lineWidth = 6; cx.strokeRect(8, 8, 112, 176);
      cx.strokeStyle = '#1f2a55'; cx.lineWidth = 4; cx.strokeRect(18, 18, 92, 156);
      for (let i = 0; i < 4; i++) { cx.fillStyle = ['#e0b060', '#1f2a55', '#f2e6c8', '#2f6a4a'][i]; cx.beginPath(); cx.moveTo(64, 30 + i * 12); cx.lineTo(100 - i * 8, 96); cx.lineTo(64, 162 - i * 12); cx.lineTo(28 + i * 8, 96); cx.fill(); }
    });
    const rm = new THREE.MeshLambertMaterial({ map: rug, side: THREE.DoubleSide });
    for (const s of [-1, 1]) { const p = mesh(new THREE.PlaneGeometry(2.2, 1.3), rm, 0, 2.0, s * 0.18, g); p.rotation.x = s * 0.28; }
    circleAt(g, -1.6, 0, 0.2); circleAt(g, 1.6, 0, 0.2); circleAt(g, 0, 0, 0.45);
  }
  // a wooden sledge at the foot of the hill
  {
    const g = group(-11, -4.5, 0.6, root, gh(-11, -4.5) + 0.02);
    for (const s of [-0.22, 0.22]) {
      const run = new THREE.CatmullRomCurve3([V(s, 0.03, -0.55), V(s, 0.03, 0.45), V(s, 0.12, 0.62), V(s, 0.26, 0.6)]);
      mesh(new THREE.TubeGeometry(run, 12, 0.02, 5), 0x8a8f99, 0, 0, 0, g);
      for (const z of [-0.4, 0, 0.35]) rod(V(s, 0.03, z), V(s, 0.18, z), 0.018, 0x7a5030, g, 5);
    }
    for (const z of [-0.45, -0.25, -0.05, 0.15, 0.35]) box(0.56, 0.03, 0.13, 0x9a6a3a, 0, 0.2, z, g);
    rod(V(-0.22, 0.26, 0.6), V(0.22, 0.26, 0.6), 0.02, 0x8a8f99, g, 5);
  }
  // snowman with a bucket hat
  {
    const g = group(-4, 14, 0.4), w = 0xf4f8ff;
    sph(0.6, w, 0, 0.5, 0, g, 1, 0.9, 1); sph(0.43, w, 0, 1.25, 0, g); sph(0.3, w, 0, 1.86, 0, g);
    const nose = mesh(new THREE.ConeGeometry(0.05, 0.32, 8), 0xe8761a, 0, 1.86, 0.4, g); nose.rotation.x = Math.PI / 2;
    for (const s of [-0.1, 0.1]) sph(0.035, 0x15161a, s, 1.95, 0.26, g);
    for (let i = 0; i < 5; i++) { const a = -0.9 + i * 0.45; sph(0.025, 0x15161a, Math.sin(a) * 0.22, 1.72 + Math.cos(a) * 0.05 - 0.06, 0.25 - Math.abs(Math.sin(a)) * 0.05, g); }
    for (const y of [1.38, 1.22, 1.06]) sph(0.045, 0x15161a, 0, y, 0.42, g);
    const sc = mesh(new THREE.TorusGeometry(0.27, 0.06, 6, 16), 0xc0302a, 0, 1.6, 0, g); sc.rotation.x = Math.PI / 2;
    mesh(new THREE.CylinderGeometry(0.17, 0.22, 0.32, 14, 1, true), new THREE.MeshLambertMaterial({ color: 0x6f8aa8, side: THREE.DoubleSide }), 0.04, 2.22, 0, g).rotation.z = 0.25;
    for (const s of [-1, 1]) {
      rod(V(s * 0.36, 1.35, 0), V(s * 0.95, 1.7, 0.05), 0.022, 0x4a3020, g, 5);
      rod(V(s * 0.8, 1.61, 0.04), V(s * 0.95, 1.5, 0.12), 0.014, 0x4a3020, g, 4);
    }
    circles.push([-4, 14, 0.65]);
  }

  /* ================= BENCHES, BINS, KIOSK ================= */
  function bench(x, z, rot) {
    blob(x, z, 2.4, 1.1, rot);
    const g = group(x, z, rot);
    for (const s of [-0.8, 0.8]) { box(0.06, 0.46, 0.08, 0x23252a, s, 0.23, 0.15, g); box(0.06, 0.46, 0.08, 0x23252a, s, 0.23, -0.18, g); box(0.06, 0.5, 0.06, 0x23252a, s, 0.72, -0.26, g); box(0.06, 0.05, 0.45, 0x23252a, s, 0.44, 0, g); }
    for (const zz of [-0.15, 0, 0.15]) box(1.85, 0.04, 0.12, 0x7a5232, 0, 0.48, zz, g);
    for (const yy of [0.68, 0.86]) box(1.85, 0.12, 0.035, 0x7a5232, 0, yy, -0.27, g);
    sph(1, SNOW, 0, 0.5, 0, g, 0.85, 0.05, 0.2, 10);
    circles.push([x, z, 1.0]);
  }
  bench(18.5, -27.6, 0); bench(-18.5, -27.6, 0); bench(-13.5, 18.5, Math.PI / 2);
  {
    const g = group(-24, 31.5, 0);
    box(1.7, 1.15, 1.05, 0x2f5a3a, 0, 0.7, 0, g); box(1.8, 0.08, 1.12, 0x264a30, 0, 1.3, -0.05, g).rotation.x = -0.12;
    sph(1, SNOW, 0, 1.36, 0, g, 0.85, 0.08, 0.5, 10);
    for (const s of [-0.65, 0.65]) for (const t of [-0.4, 0.4]) { const w = cyl(0.08, 0.08, 0.06, 0x15161a, s, 0.1, t, g, 10); w.rotation.z = Math.PI / 2; }
    circles.push([-24, 31.5, 1.0]);
  }
  // kiosk ("putka")
  {
    const x = 27.5, z = 30.3, g = group(x, z, Math.PI);
    box(2.8, 2.5, 2.0, 0xd9c27a, 0, 1.25, 0, g);
    box(3.0, 0.18, 2.3, 0x8a5a3a, 0, 2.6, 0.12, g); sph(1, SNOW, 0, 2.72, 0.1, g, 1.45, 0.1, 1.1, 12);
    const shelves = canvasTex(256, 128, (c) => {
      c.fillStyle = '#ffe9b8'; c.fillRect(0, 0, 256, 128);
      for (let r = 0; r < 3; r++) { c.fillStyle = '#8a6a48'; c.fillRect(0, 40 + r * 42, 256, 4); for (let i = 0; i < 20; i++) { c.fillStyle = ['#2f7a44', '#c0302a', '#f0c43a', '#3b6fd2', '#e8e2d0', '#6a3a8a'][(Math.random() * 6) | 0]; const hh = rand(14, 30); c.fillRect(6 + i * 12.5, 40 + r * 42 - hh, 8, hh); } }
      c.fillStyle = 'rgba(255,255,255,.3)'; c.fillRect(0, 0, 256, 128);
    });
    box(2.4, 1.2, 0.06, new THREE.MeshBasicMaterial({ map: shelves }), 0, 1.55, 1.02, g);
    box(0.6, 0.5, 0.04, 0x3a2a1a, 0.6, 0.75, 1.03, g);
    const sign = mesh(new THREE.PlaneGeometry(2.4, 0.42), new THREE.MeshBasicMaterial({ map: textTex(256, 46, (c) => {
      c.fillStyle = '#1d3f7a'; c.fillRect(0, 0, 256, 46); c.fillStyle = '#ffe27a'; c.font = 'bold 22px sans-serif'; c.textAlign = 'center'; c.fillText('KIOSK · AJALEHED · KOHV', 128, 31);
    }) }), 0, 2.85, 1.2, g);
    haloS(toWorld(g, 0, 1.6, 1.6), 5, 0xffd9a0);
    const kl = new THREE.PointLight(0xffd9a0, 25, 0, 2); kl.position.copy(toWorld(g, 0, 1.8, 2.0)); scene.add(kl);
    boxes.push([x - 1.45, x + 1.45, z - 1.05, z + 1.05, 2.8]);
  }

  /* ================= GARAGES ================= */
  {
    const cols = [0x4a6b4f, 0x7a4b3a, 0x3f5a7a, 0x6b6b70, 0x8a6a3a, 0x5a4a6a];
    const graffiti = (txt, col) => new THREE.MeshBasicMaterial({ transparent: true, map: textTex(256, 96, (c) => { c.fillStyle = col; c.font = 'bold italic 54px sans-serif'; c.textAlign = 'center'; c.fillText(txt, 128, 66); }) });
    for (let i = 0; i < 12; i++) {
      const x = -29.7 + i * 5.4, c = cols[i % cols.length], g = group(x, 38, Math.PI, root, 0);
      const dc = new THREE.Color(c).multiplyScalar(0.72).getHex();
      box(5.0, 2.6, 5.5, 0x8d8f94, 0, 1.3, 0, g);
      box(5.3, 0.2, 5.9, 0x6a6d74, 0, 2.7, 0, g); box(5.25, 0.24, 5.8, SNOW, 0, 2.92, 0, g);
      sph(1, SNOW, 0, 2.95, 2.85, g, 2.6, 0.16, 0.2, 10);
      for (const s of [-1, 1]) { box(2.05, 2.2, 0.08, dc, s * 1.06, 1.1, 2.78, g); box(0.05, 0.25, 0.06, 0x2a2d33, s * 0.12, 1.1, 2.84, g); }
      box(0.04, 2.2, 0.1, 0x22252a, 0, 1.1, 2.79, g);
      if (Math.random() < 0.4) box(0.12, 0.18, 0.08, 0x3a3d44, 0.2, 1.0, 2.86, g);
      for (let k = 0; k < 7; k++) { const h = rand(0.15, 0.55); const ic = mesh(new THREE.ConeGeometry(rand(0.03, 0.06), h, 5), 0xdfeaff, rand(-2.5, 2.5), 2.6 - h / 2, 2.95, g); ic.rotation.x = Math.PI; }
      sph(1, SNOW, rand(-1.5, 1.5), 0, 3.2, g, rand(1.2, 2.2), rand(0.3, 0.5), 0.8, 10);
      if (i === 3 || i === 8) { const gr = mesh(new THREE.PlaneGeometry(3.4, 1.25), graffiti(i === 3 ? 'TSOI ELAB' : 'KINO', i === 3 ? '#e8e8e8' : '#d9542a'), 0, 1.25, 2.83, g); gr.userData.keep = true; }
      boxes.push([x - 2.5, x + 2.5, 35.2, 40.8, 3.0]);
    }
  }

  /* ================= STREET SIGN + FLAG ================= */
  {
    const g = group(-31, 28, 0);
    rod(V(0, 0, 0), V(0, 3.0, 0), 0.04, 0x33363e, g);
    mesh(new THREE.PlaneGeometry(1.4, 0.52), new THREE.MeshLambertMaterial({ emissive: 0x223355, map: textTex(256, 96, (c) => {
      c.fillStyle = '#1f4f8f'; c.fillRect(0, 0, 256, 96); c.strokeStyle = '#fff'; c.lineWidth = 4; c.strokeRect(5, 5, 246, 86);
      c.fillStyle = '#fff'; c.font = 'bold 30px sans-serif'; c.textAlign = 'center'; c.fillText('MUSTAKIVI TEE', 128, 46); c.font = 'bold 22px sans-serif'; c.fillText('Lasnamäe', 128, 78);
    }) }), 0, 2.9, 0.05, g);
    circles.push([-31, 28, 0.2]);
  }
  {
    // flag on a balcony of block B
    rod(V(21.5, 6.5, -28.9), V(21.5, 9.2, -28.9), 0.025, 0xc9ccd2);
    const f = makeFlag(1.3, 0.85, new THREE.MeshLambertMaterial({ map: estFlagTex, side: THREE.DoubleSide, emissive: 0x222222 }), 0.12);
    f.position.set(21.5, 8.7, -28.9);
  }

  /* ================= SNOW PILES + TRODDEN PATHS ================= */
  {
    const piles = [];
    for (let x = -30; x <= 30; x += rand(2.5, 4.5)) piles.push([x, rand(33.6, 34.6), rand(0.7, 1.4)]);
    for (let k = 0; k < 40; k++) {
      const side = (Math.random() * 4) | 0; let x, z;
      if (side === 0) { x = rand(-32, 32); z = rand(-29.3, -28.6); } else if (side === 1) { x = rand(-32.6, -32); z = rand(-28, 30); }
      else if (side === 2) { x = rand(32, 32.6); z = rand(-28, 30); } else { x = rand(-31, 31); z = rand(31.5, 33); }
      if (doors.some((d) => Math.hypot(d.x - x, d.z - z) < 3)) continue;
      piles.push([x, z, rand(0.5, 1.1)]);
    }
    for (const [x, z, s] of piles) sph(1, SNOW, x, gh(x, z) - 0.15 * s, z, root, rand(1.0, 1.8) * s, rand(0.35, 0.55) * s, rand(0.9, 1.4) * s, 10);
  }
  const pathTex = canvasTex(128, 256, (c) => {
    const img = c.createLinearGradient(0, 0, 128, 0);
    img.addColorStop(0, 'rgba(170,182,206,0)'); img.addColorStop(0.25, 'rgba(178,190,214,.55)'); img.addColorStop(0.75, 'rgba(178,190,214,.55)'); img.addColorStop(1, 'rgba(170,182,206,0)');
    c.fillStyle = img; c.fillRect(0, 0, 128, 256);
    for (let i = 0; i < 26; i++) { c.fillStyle = 'rgba(130,142,170,.28)'; c.beginPath(); c.ellipse(64 + (i % 2 ? 9 : -9) + rand(-10, 10), i * 10 + 5, 4, 6.5, rand(-0.3, 0.3), 0, TAU); c.fill(); }
  });
  pathTex.wrapT = THREE.RepeatWrapping;
  const pathMat = new THREE.MeshLambertMaterial({ map: pathTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  function path(pts, w = 1.8) {
    for (let i = 0; i < pts.length - 1; i++) {
      const [x1, z1] = pts[i], [x2, z2] = pts[i + 1], len = Math.hypot(x2 - x1, z2 - z1), n = Math.max(2, Math.ceil(len / 1.2));
      const geo = new THREE.PlaneGeometry(w, len, 1, n); geo.rotateX(-Math.PI / 2); geo.rotateY(Math.atan2(x2 - x1, z2 - z1)); geo.translate((x1 + x2) / 2, 0, (z1 + z2) / 2);
      const p = geo.attributes.position, uv = geo.attributes.uv;
      for (let k = 0; k < p.count; k++) { p.setY(k, gh(p.getX(k), p.getZ(k)) + 0.04); uv.setY(k, uv.getY(k) * len / 5); }
      geo.computeVertexNormals();
      const m = new THREE.Mesh(geo, pathMat); m.renderOrder = 1; m.userData.keep = true; scene.add(m);
    }
  }
  path([[-22, -28.6], [-14, -18], [-3, -6], [0, 4]]); path([[22, -28.6], [12, -16], [3, -6]]);
  path([[-32.6, 17], [-18, 13], [-3, 6]]); path([[32.6, -6], [16, -3], [3, -2]]); path([[-32.6, -13], [-24, -12]]);
  path([[0, 4], [1, 20], [0, 33]]); path([[1, 28], [25.5, 28.5]]); path([[1, 20], [-12, 26], [-22, 30]]);

  /* ================= FIREWORKS ================= */
  const fwDot = canvasTex(32, 32, (g) => { const r = g.createRadialGradient(16, 16, 0, 16, 16, 16); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.4, 'rgba(255,255,255,.5)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 32, 32); });
  const fireworks = { list: [], timer: 4 };
  function spawnFirework(hooks, at) {
    const a = rand(0, TAU), r = rand(140, 320), cx = at ? at.x : Math.cos(a) * r, cz = at ? at.z : Math.sin(a) * r, cy = at ? at.y : rand(55, 115);
    const n = at ? 110 : 160, pos = new Float32Array(n * 3), vel = new Float32Array(n * 3);
    const sp = at ? rand(8, 13) : rand(14, 24), ring = at && Math.random() < 0.3, rx = rand(-0.6, 0.6), rz = rand(-0.6, 0.6);
    for (let i = 0; i < n; i++) {
      pos[i * 3] = cx; pos[i * 3 + 1] = cy; pos[i * 3 + 2] = cz;
      let u = rand(-1, 1), th = rand(0, TAU); if (ring) u = rand(-0.08, 0.08);   // some bursts are rings
      const s = Math.sqrt(1 - u * u), k = sp * rand(0.85, 1);
      let vx = s * Math.cos(th) * k, vy = u * k, vz = s * Math.sin(th) * k;
      if (ring) { const y2 = vy * Math.cos(rx) - vz * Math.sin(rx); vz = vy * Math.sin(rx) + vz * Math.cos(rx); vy = y2; const x2 = vx * Math.cos(rz) - vy * Math.sin(rz); vy = vx * Math.sin(rz) + vy * Math.cos(rz); vx = x2; }
      vel[i * 3] = vx; vel[i * 3 + 1] = vy; vel[i * 3 + 2] = vz;
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const col = [0xff5a5a, 0xffd25a, 0x5ab4ff, 0x7aff8a, 0xff7ae0, 0xffffff, 0xffa030][(Math.random() * 7) | 0];
    const mat = new THREE.PointsMaterial({ color: col, size: at ? 2.2 : 3.2, map: fwDot, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
    const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; scene.add(pts);
    const fl = halo(V(cx, cy, cz), 60, col, whiteGlow, 0.9); fl.material.fog = false;
    fireworks.list.push({ pts, vel, life: 2.4, max: 2.4, fl, size: at ? 2.2 : 3.2 });
    if (hooks && hooks.boom) hooks.boom(at ? 0.12 : Math.hypot(cx, cz) / 340);
  }

  /* ================= THE NEIGHBOURHOOD ================= */
  // winter road: packed snow and grit with two dark tyre tracks per lane
  function roadTexture(lanes) {
    const t = canvasTex(256, 128, (c) => {
      c.fillStyle = '#9da2ae'; c.fillRect(0, 0, 256, 128);
      for (let i = 0; i < 900; i++) { const v = 140 + rand(-40, 60); c.fillStyle = `rgba(${v},${v + 4},${v + 12},${rand(0.15, 0.5)})`; c.fillRect(rand(0, 256), rand(0, 128), rand(2, 14), rand(1, 3)); }
      for (let l = 0; l < lanes; l++) {
        const cy = (l + 0.5) / lanes * 128;
        for (const off of [-0.19, 0.19]) {
          const y = cy + off * 128 / lanes * 2.2;
          for (let k = 0; k < 60; k++) { c.fillStyle = `rgba(${50 + rand(0, 25)},${52 + rand(0, 25)},${60 + rand(0, 25)},${rand(0.35, 0.8)})`; c.fillRect(rand(-10, 256), y - rand(3, 6), rand(20, 60), rand(5, 11)); }
        }
      }
      c.fillStyle = 'rgba(235,238,246,.85)'; c.fillRect(0, 0, 256, 5); c.fillRect(0, 123, 256, 5);   // snowy kerbs
    });
    t.wrapS = THREE.RepeatWrapping; return new THREE.MeshLambertMaterial({ map: t });
  }
  const roadMat = roadTexture(2), roadMat4 = roadTexture(4);
  const dashTex = canvasTex(64, 8, (c) => { c.clearRect(0, 0, 64, 8); c.fillStyle = 'rgba(235,238,245,.85)'; c.fillRect(0, 2, 36, 4); });
  dashTex.wrapS = THREE.RepeatWrapping;
  const dashMat = new THREE.MeshBasicMaterial({ map: dashTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  function road(x1, z1, x2, z2, w = 8, y = 0.09, lanes = 2) {
    const len = Math.hypot(x2 - x1, z2 - z1), ang = -Math.atan2(z2 - z1, x2 - x1);
    const geo = new THREE.PlaneGeometry(len, w);
    const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * len / 10);
    geo.rotateX(-Math.PI / 2); geo.rotateY(ang);
    const m = mesh(geo, lanes === 4 ? roadMat4 : roadMat, (x1 + x2) / 2, y, (z1 + z2) / 2); m.userData.keep = true;
    const offs = lanes === 4 ? [-w / 4, 0, w / 4] : [0];
    for (const o of offs) {
      const dg = new THREE.PlaneGeometry(len, o === 0 ? 0.22 : 0.14); const du = dg.attributes.uv; for (let i = 0; i < du.count; i++) du.setX(i, du.getX(i) * len / (o === 0 ? 4 : 6));
      dg.rotateX(-Math.PI / 2); dg.translate(0, 0, o); dg.rotateY(ang);
      const d = mesh(dg, dashMat, (x1 + x2) / 2, y + 0.01, (z1 + z2) / 2); d.userData.keep = true; d.renderOrder = 1;
    }
  }
  road(-156, -55, 450, -55, 8, 0.09); road(-156, 50, 450, 50, 8, 0.095); road(52, -450, 52, 450, 7, 0.1);
  road(-156, -150, 450, -150, 8, 0.087); road(-156, 150, 450, 150, 8, 0.092); road(150, -450, 150, 450, 7, 0.097); road(260, -450, 260, 450, 7, 0.099); road(-150, -156, -150, 156, 7, 0.102);
  road(CANAL.x, -450, CANAL.x, 450, 12, -CANAL.depth + 0.07, 4);   // Laagna tee, down in its trench
  { // zebra crossing by the bus stop
    const zt = canvasTex(64, 64, (c) => { c.clearRect(0, 0, 64, 64); c.fillStyle = 'rgba(240,242,248,.9)'; for (let i = 0; i < 4; i++) c.fillRect(i * 16 + 2, 0, 10, 64); });
    const zm = mesh(new THREE.PlaneGeometry(8, 3.2), new THREE.MeshBasicMaterial({ map: zt, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }), 6, 0.12, -55);
    zm.rotation.x = -Math.PI / 2; zm.rotation.z = Math.PI / 2; zm.userData.keep = true; zm.renderOrder = 2;
  }
  const pois = doors.map((d) => ({ x: d.x + Math.sin(d.rot) * 1.8, z: d.z + Math.cos(d.rot) * 1.8, type: 'door' }));
  // entrances on the new blocks
  let hn = 21;
  for (const [cx, cz, w, d, h, , nx, nz] of NB) {
    const along = nx === 0 ? w : d, th = Math.atan2(nx, nz), c = Math.cos(th), sn = Math.sin(th);
    const fx = cx + nx * (w / 2 + 0.15), fz = cz + nz * (d / 2 + 0.15);
    for (const u of along > 40 ? [-along / 3, 0, along / 3] : along > 14 ? [-along / 4, along / 4] : [0]) { const ex = fx + u * c, ez = fz - u * sn; entrance({ x: ex, z: ez, rot: th, n: String(hn += 2) }, h); pois.push({ x: ex + nx * 1.8, z: ez + nz * 1.8, type: 'door' }); }
  }
  // street lamps along the new streets (glow only — real lights stay in our yard)
  for (let x = -100; x <= 100; x += 25) if (Math.abs(x + 6 - CANAL.x) > 13) streetLamp(x + 6, 55.2, false, Math.PI, Math.abs(x) < 60);
  for (let z = -38; z <= 38; z += 25) streetLamp(57.2, z, false, -Math.PI / 2, true);
  streetLamp(88, -2, false, null, true); streetLamp(-73, -20, false, Math.PI / 2, false); streetLamp(-73, 20, false, Math.PI / 2, false); streetLamp(-47, 0, false, -Math.PI / 2, false);
  // parked cars along the streets
  const CAR_COLORS2 = [0xe8e2d2, 0x2f5a3a, 0x7a8a9a, 0x6a2a3a, 0xc8a038, 0x3a3a40, 0x8a9a6a, 0xb04a2a, 0x5a7aa0];
  const cc = () => CAR_COLORS2[(Math.random() * CAR_COLORS2.length) | 0];
  pois.push({ x: 25, z: 55.2, type: 'shop' }, { x: 14, z: -47.2, type: 'bus' }, { x: 27.5, z: 28.6, type: 'kiosk' }, { x: 12, z: -50.2, type: 'bus' });
  for (const x of [-96, -88, -46, -30, 14, 22, 30, 61, 69, 93]) { const rc = x === -88 ? { model: 'zhiguli', color: 0x7a8a9a } : randomCar(); car(x + rand(-1, 1), 44.3, Math.PI / 2 + rand(-0.05, 0.05), rc.color, { model: rc.model, dynamic: x !== -88 }); }
  for (const z of [-36, -27, 4, 30]) { const rc = randomCar(); car(58.6, z + rand(-1, 1), rand(-0.05, 0.05), rc.color, { model: rc.model, dynamic: true }); }
  car(-88, 44.3, Math.PI / 2 + 0.3, cc(), { y: gh(-88, 44.3) + 1.43, roll: 0.05, stacked: true });
  car(95, -1, 0.2, 0, { buried: true }); car(-58, 58, 1.2, 0, { buried: true });
  // a second playground in the east courtyard
  domeClimber(90, 4); bench(84, -8, Math.PI / 2); bench(95, 9, -Math.PI / 2);
  fir(86, -14, 1.2); fir(93, 12, 1.0);
  // grocery pavilion ("Toidukaubad") on the south street
  {
    const x = 25, z = 60, g = group(x, z, Math.PI);
    box(22, 4.2, 8, 0xc9c6bc, 0, 2.1, 0, g); box(22.4, 0.3, 8.4, 0x8a8d93, 0, 4.35, 0, g); box(22, 0.25, 8, SNOW, 0, 4.6, 0, g);
    const shelves = canvasTex(512, 96, (c) => {
      c.fillStyle = '#fff6d8'; c.fillRect(0, 0, 512, 96);
      for (let r = 0; r < 2; r++) { c.fillStyle = '#9a8a6a'; c.fillRect(0, 44 + r * 44, 512, 4); for (let i = 0; i < 60; i++) { c.fillStyle = ['#2f7a44', '#c0302a', '#f0c43a', '#3b6fd2', '#e8e2d0', '#8a5a2a'][(Math.random() * 6) | 0]; const hh = rand(12, 30); c.fillRect(4 + i * 8.5, 44 + r * 44 - hh, 6, hh); } }
      for (let i = 1; i < 8; i++) { c.fillStyle = '#6a6d74'; c.fillRect(i * 64, 0, 4, 96); }
    });
    mesh(new THREE.PlaneGeometry(20, 2.6), new THREE.MeshBasicMaterial({ map: shelves }), 0, 1.8, 4.02, g);
    box(1.6, 2.3, 0.1, 0x3a4a5a, -7, 1.15, 4.05, g);
    const sign = mesh(new THREE.PlaneGeometry(12, 1.3), new THREE.MeshBasicMaterial({ transparent: true, map: textTex(512, 56, (c) => { c.fillStyle = '#ff3b3b'; c.font = 'bold 48px sans-serif'; c.textAlign = 'center'; c.shadowColor = '#ff6060'; c.shadowBlur = 12; c.fillText('TOIDUKAUBAD', 256, 46); }) }), 0, 5.4, 3.6, g);
    sign.userData.keep = true;
    haloS(toWorld(g, 0, 5.4, 4.2), 9, 0xff6060, null, 0.6); haloS(toWorld(g, 0, 2, 6), 10, 0xffe0b0, null, 0.7);
    boxes.push([x - 11.2, x + 11.2, z - 4.2, z + 4.2, 4.6]);
  }
  // bus stop on Mustakivi tee, right outside the gap
  {
    const g = group(14, -48.6, Math.PI);
    box(4, 0.1, 1.6, 0x5a5d66, 0, 2.5, 0, g); box(4.1, 0.14, 1.7, SNOW, 0, 2.6, 0, g);
    box(4, 2.2, 0.06, new THREE.MeshLambertMaterial({ color: 0x9fc4dc, transparent: true, opacity: 0.35 }), 0, 1.3, -0.75, g);
    for (const sx of [-1.95, 1.95]) rod(V(sx, 0, -0.75), V(sx, 2.5, -0.75), 0.04, 0x5a5d66, g);
    box(2.6, 0.06, 0.4, 0x7a5232, 0, 0.5, -0.45, g);
    rod(V(2.6, 0, 0.6), V(2.6, 2.7, 0.6), 0.04, 0x5a5d66, g);
    const bs = mesh(new THREE.PlaneGeometry(0.7, 0.7), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, map: textTex(96, 96, (c) => { c.fillStyle = '#1f5fbf'; c.fillRect(0, 0, 96, 96); c.fillStyle = '#fff'; c.fillRect(8, 8, 80, 80); c.fillStyle = '#1f5fbf'; c.font = 'bold 60px sans-serif'; c.textAlign = 'center'; c.fillText('A', 48, 70); }) }), 2.6, 2.4, 0.62, g);
    const nm = mesh(new THREE.PlaneGeometry(1.6, 0.3), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, map: textTex(160, 30, (c) => { c.fillStyle = '#fff'; c.fillRect(0, 0, 160, 30); c.fillStyle = '#111'; c.font = 'bold 20px sans-serif'; c.textAlign = 'center'; c.fillText('MUSTAKIVI', 80, 22); }) }), 0, 2.25, -0.71, g);
    boxes.push([12, 16, -49.5, -47.7, 2.6]);
  }
  // playgrounds in the courtyards between the blocks: sandbox, swings, slide, climber, benches, a lamp
  const playgrounds = [];
  {
    const nearRoad = (x, z, m) => [-150, -55, 50, 150].some((rz) => Math.abs(z - rz) < m) || [52, 150, 260].some((rx) => Math.abs(x - rx) < m) || (Math.abs(x + 150) < m && Math.abs(z) < 160) || Math.abs(x - CANAL.x) < m + 8;
    const clearAt = (x, z, hw, hd) => {
      if (x - hw < KLINT + 6 || x + hw > 316 || z - hd < -316 || z + hd > 316) return false;
      if (Math.abs(x) < 50 && z > -46 && z < 46) return false;                          // our own yard has its playground
      if (((x + 115) / 30) ** 2 + (z / 24) ** 2 < 1) return false;                       // Pae park pond
      if (x > 50 && x < 196 && z > -142 && z < -98) return false;                         // boiler house + heating mains
      for (const b of boxes) if (x - hw < b[1] + 2.5 && x + hw > b[0] - 2.5 && z - hd < b[3] + 2.5 && z + hd > b[2] - 2.5) return false;
      for (const [cx, cz, r] of circles) if (Math.abs(cx - x) < hw + r + 1 && Math.abs(cz - z) < hd + r + 1) return false;
      for (let gx = -hw; gx <= hw; gx += 3) for (let gz = -hd; gz <= hd; gz += 3) if (nearRoad(x + gx, z + gz, 6)) return false;
      return boxes.some((b) => Math.hypot(Math.max(b[0] - x, 0, x - b[1]), Math.max(b[2] - z, 0, z - b[3])) < 22);   // between buildings
    };
    const W2L = (x, z, rot) => (lx, lz) => [x + lx * Math.cos(rot) + lz * Math.sin(rot), z - lx * Math.sin(rot) + lz * Math.cos(rot)];
    const PAL = [[0xc2453a, 0xe0b22a, 0x4a6f9a], [0x3a7a4a, 0xe0b22a, 0xc2453a], [0x3b6fd2, 0xf0c43a, 0x3a7a4a], [0xd8762a, 0x3b6fd2, 0x8a3a8a]];
    for (let t = 0; t < 9000 && playgrounds.length < 34; t++) {
      const x = rand(-170, 312), z = rand(-312, 312), rot = Math.round(rand(0, 3)) * Math.PI / 2 + rand(-0.2, 0.2);
      if (!clearAt(x, z, 9.5, 9.5)) continue;
      const at = W2L(x, z, rot), pal = PAL[(Math.random() * PAL.length) | 0];
      const [sx, sz] = at(-4.5, 3.5), [wx, wz] = at(3.5, 3.5), [lx, lz] = at(-3.5, -4.5), [cx2, cz2] = at(4.5, -3.5);
      const sand = sandboxAt(sx, sz, rot + rand(-0.3, 0.3), Math.random() < 0.55, pal[0]);
      const swing = swingSet(wx, wz, rot, pal[2]);
      const slide = slideAt(lx, lz, rot + Math.PI / 2, pal[0], pal[1]);
      if (Math.random() < 0.6) domeClimber(cx2, cz2);
      else { const g = group(cx2, cz2, rot); for (const k of [-0.9, 0.9]) rod(V(k, 0, 0), V(k, 2.4, 0), 0.05, pal[1], g); for (let k = 1; k < 7; k++) rod(V(-0.9, k * 0.35, 0), V(0.9, k * 0.35, 0), 0.03, pal[2], g); circles.push([cx2, cz2, 1.1]); }   // ladder frame
      const [b1x, b1z] = at(0, 8), [b2x, b2z] = at(-8, 0); bench(b1x, b1z, rot + Math.PI); bench(b2x, b2z, rot + Math.PI / 2);
      const [lpx, lpz] = at(7.5, 7.5); rod(V(lpx, gh(lpx, lpz), lpz), V(lpx, gh(lpx, lpz) + 4, lpz), 0.06, 0x2a2e36); sph(0.26, B(0xfff0d8), lpx, gh(lpx, lpz) + 4.2, lpz, root); haloS(V(lpx, gh(lpx, lpz) + 4.2, lpz), 3, 0xffe8c8);
      { const pl = new THREE.Mesh(new THREE.PlaneGeometry(12, 12), poolMat); pl.rotation.x = -Math.PI / 2; pl.position.set(lpx, gh(lpx, lpz) + 0.1, lpz); root.add(pl); circles.push([lpx, lpz, 0.2]); }
      for (let k = 0; k < 4; k++) { const [px2, pz2] = at(rand(-9, 9), rand(-9, 9)); sph(1, SNOW, px2, gh(px2, pz2) - 0.15, pz2, root, rand(0.8, 1.5), rand(0.3, 0.5), rand(0.8, 1.5), 8); }
      playgrounds.push({ x, z, rot, sand, swing, slide });
    }
  }

  // trees and snow piles scattered over the new ground
  {
    const blocked = (x, z, m) => boxes.some((b) => x > b[0] - m && x < b[1] + m && z > b[2] - m && z < b[3] + m)
      || (Math.abs(x) < 35 && z > -31 && z < 42) || [-150, -55, 50, 150].some((rz) => Math.abs(z - rz) < 6) || Math.abs(x - 52) < 5.5 || Math.abs(x - 150) < 5.5 || Math.abs(x - 260) < 5.5 || (Math.abs(x + 150) < 5.5 && Math.abs(z) < 158) || Math.abs(x - CANAL.x) < 13
      || x < KLINT + 4 || ((x + 115) / 23) ** 2 + (z / 17) ** 2 < 1 || (x > 55 && x < 170 && z > -131 && z < -121)
      || circles.some(([cx, cz, r]) => Math.hypot(cx - x, cz - z) < r + 2.5);
    let nb = 0, nf = 0, tries = 0;
    while ((nb < 120 || nf < 40) && tries++ < 12000) {
      const x = rand(-180, 318), z = rand(-318, 318);
      if (blocked(x, z, 3)) continue;
      if (nb < 120) { birch(x, z, rand(0.85, 1.25)); nb++; } else { fir(x, z, rand(0.9, 1.3)); nf++; }
    }
    for (let k = 0; k < 280; k++) { const x = rand(-180, 318), z = rand(-318, 318); if (blocked(x, z, 1)) continue; sph(1, SNOW, x, gh(x, z) - 0.2, z, root, rand(1, 2.4), rand(0.3, 0.6), rand(1, 2)); }
  }

  /* ================= LAAGNA TEE CANAL ================= */
  {
    const lime = canvasTex(256, 128, (c) => {
      // layered Ordovician limestone, the stuff Lasnamäe stands on
      let y = 0;
      while (y < 128) { const h = rand(5, 16), v = 150 + rand(-25, 30); c.fillStyle = `rgb(${v + 8},${v + 2},${v - 12})`; c.fillRect(0, y, 256, h); c.fillStyle = 'rgba(60,55,50,.5)'; c.fillRect(0, y + h - 1, 256, 1.5); y += h; }
      for (let i = 0; i < 40; i++) { c.strokeStyle = 'rgba(70,65,60,.5)'; c.lineWidth = 1; c.beginPath(); const x = rand(0, 256), y0 = rand(0, 128); c.moveTo(x, y0); c.lineTo(x + rand(-3, 3), y0 + rand(4, 14)); c.stroke(); }
      for (let i = 0; i < 25; i++) { c.fillStyle = 'rgba(90,80,70,.25)'; c.fillRect(rand(0, 256), rand(0, 128), rand(1, 3), rand(10, 40)); }   // drip stains
      c.fillStyle = 'rgba(240,244,252,.9)'; c.fillRect(0, 0, 256, 6);
    });
    lime.wrapS = THREE.RepeatWrapping;
    const limeMat = new THREE.MeshLambertMaterial({ map: lime });
    const H = CANAL.depth + 0.3, L = 900;
    for (const s of [-1, 1]) {
      // the retaining walls, in 10 m sections that can each be blown out
      const cx = CANAL.x + s * (CANAL.half + 0.4);
      for (let z0 = -L / 2; z0 < L / 2; z0 += 10) {
        const prev = OWNER, own = { kind: 'building', small: true, wall: true, cx, cz: z0 + 5, w: 0.8, d: 10, h: 1.2, hp: 250, bal: {} };
        own.box = [cx - 0.6, cx + 0.6, z0, z0 + 10, 0.4]; destr.buildings.push(own); OWNER = own;
        const geo = new THREE.BoxGeometry(0.8, H, 10), uv = geo.attributes.uv;
        for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * 10 / 9);
        mesh(geo, limeMat, cx, -CANAL.depth + H / 2, z0 + 5);
        OWNER = prev;
      }
      // snowbank along the foot of the wall
      for (let z = -440; z < 440; z += 7) sph(1, 0xd6dbe6, CANAL.x + s * (CANAL.half - 0.8), -CANAL.depth, z + rand(-1, 1), root, 1.2, rand(0.5, 0.8), rand(3.5, 4.5), 8);
    }
    // fences along the top, with gaps for the bridges; they also stop anyone falling in
    const bz = [...CANAL.bridges].sort((a, b) => a - b), segs = [];
    let z0 = -450; for (const b of bz) { segs.push([z0, b - 5]); z0 = b + 5; } segs.push([z0, 450]);
    for (const s of [-1, 1]) {
      const fx = CANAL.x + s * (CANAL.half + 0.5);
      for (const [z1, z2] of segs) {
        fenceSections(fx, z1, fx, z2, 1.15, 2.5, 0x4a5058, [0.55, 1.1]);
        boxes.push([fx - 0.25, fx + 0.25, Math.max(z1, -330), Math.min(z2, 330), 1.2]);
      }
    }
    // bridges carrying Mustakivi tee and the south street over the trench
    for (const bz of CANAL.bridges) {
      const span = CANAL.half * 2 + 3;
      const prevB = OWNER, bridge = { kind: 'building', small: true, bridge: true, bz, cx: CANAL.x, cz: bz, w: span, d: 9.4, h: 1.5, hp: 600, bal: {} }, nf = destr.trees.length;
      bridge.box = [CANAL.x - span / 2, CANAL.x + span / 2, bz - 4.7, bz + 4.7, 0.3];
      bridge.onCollapse = () => { (CANAL.broken = CANAL.broken || new Set()).add(bz); };
      destr.buildings.push(bridge); OWNER = bridge;
      box(span, 1.2, 9.4, 0x8a8d93, CANAL.x, -0.55, bz);
      box(span, 0.5, 9.4, 0x6e7178, CANAL.x, -1.4, bz);
      for (const sz of [-1, 1]) {
        const zz = bz + sz * 4.6;
        box(span, 0.35, 0.3, 0x9a9da4, CANAL.x, 0.2, zz);
        fenceSections(CANAL.x - span / 2, zz, CANAL.x + span / 2, zz, 1.15, 1.2, 0x3a4048, [1.15], { base: 0.3, post: 0.025, rail: 0.04 });
        boxes.push([CANAL.x - span / 2, CANAL.x + span / 2, zz - 0.25, zz + 0.25, 1.2]);
        const sg = mesh(new THREE.PlaneGeometry(4.4, 0.9), new THREE.MeshBasicMaterial({ map: textTex(220, 44, (c) => { c.fillStyle = '#1f5fbf'; c.fillRect(0, 0, 220, 44); c.strokeStyle = '#fff'; c.lineWidth = 3; c.strokeRect(3, 3, 214, 38); c.fillStyle = '#fff'; c.font = 'bold 26px sans-serif'; c.textAlign = 'center'; c.fillText({ '-150': 'LÄÄNEMERE TEE', '-55': 'MUSTAKIVI TEE', '50': 'KÄRBERI', '150': 'TÄHESAJU TEE' }[bz] || 'LAAGNA TEE', 110, 31); }) }), CANAL.x, -0.9, bz + sz * 4.72);
        sg.rotation.y = sz > 0 ? 0 : Math.PI; sg.userData.keep = true;
      }
      bridge.rails = destr.trees.slice(nf); OWNER = prevB;
    }
    // lamps down in the canal, on the walls
    for (let z = -110; z <= 110; z += 30) for (const s of [-1, 1]) { const p = V(CANAL.x + s * (CANAL.half - 0.2), -1.2, z + (s > 0 ? 15 : 0)); haloS(p, 3.5); box(0.3, 0.15, 0.3, B(0xffc27a), p.x, p.y, p.z); }
  }

  /* ================= PLOUGHED SNOW ALONG THE KERBS ================= */
  {
    const dirty = [0xc4c8d2, 0xb4b8c4, 0xd2d6e0];
    const ridge = (x, z, alongX) => sph(1, dirty[(Math.random() * 3) | 0], x, gh(x, z) - 0.05, z, root, alongX ? rand(2.6, 3.4) : 0.55, rand(0.38, 0.55), alongX ? 0.55 : rand(2.6, 3.4), 8);
    for (let x = -152; x <= 192; x += rand(5, 6.5)) {
      if (!(Math.abs(x - CANAL.x) < 13 || Math.abs(x - 52) < 7 || Math.abs(x - 150) < 7)) { ridge(x, -154.6, true); ridge(x, -145.4, true); ridge(x, 145.4, true); ridge(x, 154.6, true); }
      if (x < -112 || x > 112) { if (!(Math.abs(x - CANAL.x) < 13 || Math.abs(x - 150) < 7 || x < -146)) { ridge(x, -59.6, true); ridge(x, -50.4, true); ridge(x, 45.4, true); ridge(x, 54.6, true); } continue; }
      if (Math.abs(x - CANAL.x) < 13 || Math.abs(x - 52) < 7 || (x > 1 && x < 11)) continue;
      ridge(x, -59.6, true); if (!(x > 9 && x < 19)) ridge(x, -50.4, true);
      ridge(x, 45.4, true); ridge(x, 54.6, true);
    }
    for (let z = -316; z <= 316; z += rand(5, 6.5)) {
      if ([-150, -55, 50, 150].some((rz) => Math.abs(z - rz) < 7)) continue;
      ridge(47.9, z, false); ridge(56.1, z, false); ridge(145.9, z, false); ridge(154.1, z, false); ridge(255.9, z, false); ridge(264.1, z, false);
      if (Math.abs(z) < 150) { ridge(-154.1, z, false); ridge(-145.9, z, false); }
    }
  }

  /* ================= THE WIDER LASNAMÄE ================= */
  const limeTex2 = canvasTex(256, 256, (c) => {
    let y = 0; while (y < 256) { const h = rand(6, 18), v = 150 + rand(-25, 30); c.fillStyle = `rgb(${v + 8},${v + 2},${v - 12})`; c.fillRect(0, y, 256, h); c.fillStyle = 'rgba(60,55,50,.5)'; c.fillRect(0, y + h - 1, 256, 1.5); y += h; }
    for (let i = 0; i < 60; i++) { c.fillStyle = 'rgba(90,80,70,.3)'; c.fillRect(rand(0, 256), rand(0, 256), rand(1, 3), rand(10, 50)); }
    c.fillStyle = 'rgba(240,244,252,.95)'; c.fillRect(0, 0, 256, 7);
  });
  limeTex2.wrapS = THREE.RepeatWrapping;
  const limeMat2 = new THREE.MeshLambertMaterial({ map: limeTex2 });
  // --- the klint: Lasnamäe ends at a limestone cliff above the lower city
  {
    const L = 900, geo = new THREE.BoxGeometry(0.8, 22.3, L), uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * L / 14);
    const w = mesh(geo, limeMat2, KLINT - 0.3, -11.1, 0); w.userData.keep = true;
    const fx = KLINT + 1.3;
    fenceSections(fx, -318, fx, 318, 1.1, 2.5, 0x4a5058, [0.5, 1.05]);
    boxes.push([fx - 0.3, fx + 0.3, -330, 330, 1.2]);
    const board = group(KLINT + 4, 6, Math.PI / 2);
    rod(V(-0.6, 0, 0), V(-0.6, 1.6, 0), 0.04, 0x3a3020, board); rod(V(0.6, 0, 0), V(0.6, 1.6, 0), 0.04, 0x3a3020, board);
    mesh(new THREE.PlaneGeometry(1.5, 0.8), new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, emissive: 0x222222, map: textTex(240, 128, (c) => { c.fillStyle = '#5a3a20'; c.fillRect(0, 0, 240, 128); c.fillStyle = '#f2e6c8'; c.font = 'bold 24px serif'; c.textAlign = 'center'; c.fillText('Lasnamäe paekallas', 120, 44); c.font = '16px serif'; c.fillText('Lasnamäe limestone klint', 120, 74); c.fillText('Ordoviitsium · ~460 000 000 a.', 120, 100); }) }), 0, 1.6, 0, board);
    circles.push([KLINT + 4, 6, 0.5]);
    // the lower city below: dark blocks and thousands of lights
    for (let i = 0; i < 46; i++) { const x = rand(-430, -205), z = rand(-420, 420); if (x < -330 && Math.abs(z) < 170) continue; const w2 = rand(20, 70), h2 = [15, 15, 27, 27, 48][(Math.random() * 5) | 0]; blockMesh(x, z, Math.round(w2 / 3) * 3, h2, 12, 0xd8d8dc, rand(0, Math.PI), -22); }
    const n = 3500, p = new Float32Array(n * 3), c = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      p[i * 3] = rand(-450, -195); p[i * 3 + 1] = -22 + (Math.random() < 0.6 ? rand(0.4, 2) : rand(3, 30)); p[i * 3 + 2] = rand(-450, 450);
      const col = new THREE.Color([0xffb060, 0xffd090, 0xffe8c0, 0xc8d8ff][(Math.random() * 4) | 0]); c.set([col.r, col.g, col.b], i * 3);
    }
    const geo2 = new THREE.BufferGeometry(); geo2.setAttribute('position', new THREE.BufferAttribute(p, 3)); geo2.setAttribute('color', new THREE.BufferAttribute(c, 3));
    const pts = new THREE.Points(geo2, new THREE.PointsMaterial({ size: 0.9, map: haloTex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    pts.frustumCulled = false; scene.add(pts);
  }
  // --- Pae park: an old limestone quarry, now a frozen pond with reeds, benches and globe lamps
  {
    const px = -115, pz = 0, rx = 22, rz = 16;
    const ice = canvasTex(256, 256, (c) => {
      c.fillStyle = '#9fb3c4'; c.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 30; i++) { const gr = c.createRadialGradient(rand(0, 256), rand(0, 256), 0, rand(0, 256), rand(0, 256), rand(20, 60)); gr.addColorStop(0, 'rgba(235,242,250,.55)'); gr.addColorStop(1, 'rgba(235,242,250,0)'); c.fillStyle = gr; c.fillRect(0, 0, 256, 256); }
      c.strokeStyle = 'rgba(60,80,100,.45)'; c.lineWidth = 1;
      for (let i = 0; i < 25; i++) { c.beginPath(); let x = rand(0, 256), y = rand(0, 256); c.moveTo(x, y); for (let k = 0; k < 5; k++) { x += rand(-30, 30); y += rand(-30, 30); c.lineTo(x, y); } c.stroke(); }
      c.strokeStyle = 'rgba(255,255,255,.35)'; for (let i = 0; i < 40; i++) { c.beginPath(); c.arc(rand(0, 256), rand(0, 256), rand(10, 50), rand(0, 6), rand(0, 6) + 1.5); c.stroke(); }   // skate marks
    });
    const disc = mesh(new THREE.CircleGeometry(1, 64), new THREE.MeshLambertMaterial({ map: ice, emissive: 0x0c1218 }), px, gh(px, pz) + 0.06, pz);
    disc.rotation.x = -Math.PI / 2; disc.scale.set(rx, rz, 1);
    for (let a = 0; a < TAU; a += 0.12) {
      const x = px + Math.cos(a) * (rx + 0.6), z = pz + Math.sin(a) * (rz + 0.6);
      sph(1, SNOW, x, gh(x, z) - 0.15, z, root, rand(1.2, 2), rand(0.35, 0.55), rand(1.2, 2), 10);
      if (Math.random() < 0.35) for (let k = 0; k < 8; k++) { const ox = x + rand(-0.8, 0.8), oz = z + rand(-0.8, 0.8); rod(V(ox, 0, oz), V(ox + rand(-0.15, 0.15), rand(0.8, 1.6), oz + rand(-0.15, 0.15)), 0.012, Math.random() < 0.5 ? 0x8a7040 : 0xb09a60, root, 3); }
    }
    const ring = []; for (let a = 0; a <= TAU + 0.01; a += TAU / 28) ring.push([px + Math.cos(a) * (rx + 4.5), pz + Math.sin(a) * (rz + 4.5)]);
    path(ring, 2.2);
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * TAU + 0.3, x = px + Math.cos(a) * (rx + 7), z = pz + Math.sin(a) * (rz + 7);
      rod(V(x, gh(x, z), z), V(x, gh(x, z) + 3.8, z), 0.06, 0x2a2e36); const gp = V(x, gh(x, z) + 4.05, z);
      sph(0.28, B(0xfff0d8), gp.x, gp.y, gp.z, root); haloS(gp, 3.2, 0xffe8c8);
      const pl = new THREE.Mesh(new THREE.PlaneGeometry(10, 10), poolMat); pl.rotation.x = -Math.PI / 2; pl.position.set(x, gh(x, z) + 0.1, z); root.add(pl);
      circles.push([x, z, 0.25]);
      if (i % 2 === 0) bench(px + Math.cos(a + 0.5) * (rx + 7.5), pz + Math.sin(a + 0.5) * (rz + 7.5), Math.atan2(-Math.cos(a + 0.5), -Math.sin(a + 0.5)));
    }
    for (let i = 0; i < 14; i++) { const a = rand(0, TAU), r = rand(1.5, 2.4); birch(px + Math.cos(a) * (rx + 11) * r / 2, pz + Math.sin(a) * (rz + 11) * r / 2, rand(0.9, 1.3)); }
  }
  // --- the district boiler house with its red-and-white chimney and the steam plume
  const steam = (() => {
    const bx = 174, bz = -118;
    box(24, 16, 16, 0x7a4a3a, bx, 8, bz); box(24.4, 0.4, 16.4, SNOW, bx, 16.2, bz);
    for (let i = 0; i < 6; i++) box(2.2, 3.5, 0.1, B(Math.random() < 0.6 ? 0xd8b070 : 0x2a2a30), bx - 10 + i * 4, 10, bz + 8.05);
    box(4, 5, 0.1, 0x3a3a40, bx + 6, 2.5, bz + 8.05);
    boxes.push([bx - 12.2, bx + 12.2, bz - 8.2, bz + 8.2, 16]);
    const stripe = canvasTex(16, 256, (c) => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#f2f0ea' : '#c0302a'; c.fillRect(0, i * 32, 16, 32); } });
    const cx = 187, cz = -105, H = 66;
    const prevO = OWNER, chim = { kind: 'tree', chimney: true, x: cx, z: cz, y0: gh(cx, cz), h: H, r: 3.4, hp: 450 }; destr.trees.push(chim); OWNER = chim;
    mesh(new THREE.CylinderGeometry(1.9, 2.9, H, 20, 1, true), new THREE.MeshLambertMaterial({ map: stripe }), cx, H / 2, cz);
    for (const y of [H * 0.55, H - 0.6]) { const r = 1.9 + (2.9 - 1.9) * (1 - y / H); mesh(new THREE.TorusGeometry(r + 0.15, 0.12, 6, 20), 0x4a4e56, cx, y, cz).rotation.x = Math.PI / 2; haloS(V(cx + r + 0.2, y, cz), 2.5, 0xff3030); haloS(V(cx - r - 0.2, y, cz), 2.5, 0xff3030); }
    circles.push([cx, cz, 3.2]); chim.circle = circles[circles.length - 1]; OWNER = prevO;
    // above-ground heating mains, lifted over the road in a U-bend
    const z1 = -125.6, z2 = -126.4, ins = 0xc6cad0, xa = 145, xb = 155, top = 6.4;
    for (const z of [z1, z2]) { rod(V(58, 1.1, z), V(xa, 1.1, z), 0.32, ins, root, 10); rod(V(xb, 1.1, z), V(162, 1.1, z), 0.32, ins, root, 10); rod(V(xa, 1.1, z), V(xa, top, z), 0.32, ins, root, 10); rod(V(xb, 1.1, z), V(xb, top, z), 0.32, ins, root, 10); rod(V(xa, top, z), V(xb, top, z), 0.32, ins, root, 10); }
    for (let x = 60; x <= 160; x += 6) { if (x > xa - 2 && x < xb + 2) continue; box(0.5, 0.8, 1.6, 0x8a8d93, x, 0.4, -126); box(0.5, 0.25, 1.8, SNOW, x, 1.55, -126); }
    for (const x of [xa, xb]) { box(0.6, top - 0.3, 0.6, 0x8a8d93, x, (top - 0.3) / 2, -125); }
    boxes.push([58, xa + 0.4, -127, -125, 1.5], [xb - 0.4, 162, -127, -125, 1.5]);
    // the plume
    const n = 420, pos = new Float32Array(n * 3), age = new Float32Array(n), vel = new Float32Array(n * 3);
    const puffTex = canvasTex(64, 64, (c) => { const gr = c.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, 64, 64); });
    for (let i = 0; i < n; i++) { age[i] = rand(0, 14); pos[i * 3 + 1] = -999; }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size: 9, map: puffTex, color: 0xd6ccc8, transparent: true, depthWrite: false, opacity: 0.32 }));
    pts.frustumCulled = false; scene.add(pts);
    const st = { pts, pos, age, vel, n, top: V(cx, H + 0.5, cz) }; chim.onFall = () => { st.top.y = -3000; }; return st;
  })();
  // --- shopping centre on Tähesaju tee
  {
    const x = 110, z = 130, g = group(x, z, 0);
    box(44, 8.4, 16, 0xcac6bc, 0, 4.2, 0, g); box(44.6, 0.4, 16.6, SNOW, 0, 8.6, 0, g);
    const shop = canvasTex(512, 64, (c) => { c.fillStyle = '#fff3d0'; c.fillRect(0, 0, 512, 64); for (let i = 0; i < 90; i++) { c.fillStyle = ['#2f7a44', '#c0302a', '#f0c43a', '#3b6fd2', '#e8e2d0', '#8a5a2a'][(Math.random() * 6) | 0]; c.fillRect(rand(0, 512), rand(10, 54), rand(3, 8), rand(8, 30)); } for (let i = 1; i < 12; i++) { c.fillStyle = '#5a5d64'; c.fillRect(i * 43, 0, 3, 64); } });
    for (const y of [1.9, 5.6]) mesh(new THREE.PlaneGeometry(42, 2.4), new THREE.MeshBasicMaterial({ map: shop }), 0, y, 8.03, g);
    box(44.2, 0.5, 0.4, 0x8a8d93, 0, 3.9, 8.1, g);
    box(8, 0.25, 3, 0x6a6d74, 0, 3.2, 9.5, g);
    const sg = mesh(new THREE.PlaneGeometry(26, 2.2), new THREE.MeshBasicMaterial({ transparent: true, map: textTex(1024, 88, (c) => { c.fillStyle = '#5ab8ff'; c.shadowColor = '#5ab8ff'; c.shadowBlur = 14; c.font = 'bold 72px sans-serif'; c.textAlign = 'center'; c.fillText('KAUBANDUSKESKUS', 512, 72); }) }), 0, 10, 7.2, g);
    sg.userData.keep = true;
    haloS(toWorld(g, 0, 10, 8), 14, 0x5ab8ff, null, 0.5); haloS(toWorld(g, -12, 3, 10), 10, 0xffe0b0, null, 0.6); haloS(toWorld(g, 12, 3, 10), 10, 0xffe0b0, null, 0.6);
    boxes.push([x - 22.2, x + 22.2, z - 8.2, z + 8.2, 9]);
    pois.push({ x, z: z + 10.5, type: 'shop' }, { x: x - 12, z: z + 10.5, type: 'shop' });
  }
  // --- a garage co-op: two rows facing each other
  function garageRow(x0, zc, n, rot) {
    const cols = [0x4a6b4f, 0x7a4b3a, 0x3f5a7a, 0x6b6b70, 0x8a6a3a, 0x5a4a6a];
    for (let i = 0; i < n; i++) {
      const x = x0 + i * 5.4, c = cols[(Math.random() * cols.length) | 0], g = group(x, zc, rot, root, 0), dc = new THREE.Color(c).multiplyScalar(0.72).getHex();
      box(5.0, 2.6, 5.5, 0x8d8f94, 0, 1.3, 0, g); box(5.3, 0.2, 5.9, 0x6a6d74, 0, 2.7, 0, g); box(5.25, 0.24, 5.8, SNOW, 0, 2.92, 0, g);
      for (const sx of [-1, 1]) box(2.05, 2.2, 0.08, dc, sx * 1.06, 1.1, 2.78, g);
      box(0.04, 2.2, 0.1, 0x22252a, 0, 1.1, 2.79, g);
      for (let k = 0; k < 5; k++) { const h = rand(0.15, 0.5); mesh(new THREE.ConeGeometry(rand(0.03, 0.06), h, 5), 0xdfeaff, rand(-2.5, 2.5), 2.6 - h / 2, 2.95, g).rotation.x = Math.PI; }
      sph(1, SNOW, rand(-1.5, 1.5), 0, 3.2, g, rand(1.2, 2.2), rand(0.3, 0.5), 0.8, 10);
      boxes.push([x - 2.5, x + 2.5, zc - 2.8, zc + 2.8, 3]);
    }
  }
  garageRow(-136, 121, 10, 0); garageRow(-136, 136, 10, Math.PI);
  car(-120, 128.5, Math.PI / 2 + 0.2, 0x3c5c8a, { model: 'volga', dynamic: true }); car(-100, 128.3, Math.PI / 2 - 0.1, 0, { buried: true });
  // --- lamps along the outer streets
  for (let x = -140; x <= 190; x += 30) { if (Math.abs(x - CANAL.x) < 14 || Math.abs(x - 52) < 7 || Math.abs(x - 150) < 7) continue; streetLamp(x, -144.8, false, Math.PI, true); streetLamp(x + 15, 155.2, false, Math.PI, true); }
  for (let z = -140; z <= 140; z += 30) { if ([-55, 50].some((rz) => Math.abs(z - rz) < 7)) continue; streetLamp(155.2, z, false, -Math.PI / 2, true); streetLamp(-155.2, z + 15, false, Math.PI / 2, true); }
  for (let z = -300; z <= 300; z += 30) { if ([-150, -55, 50, 150].some((rz) => Math.abs(z - rz) < 7)) continue; streetLamp(265.2, z, false, -Math.PI / 2, true); }
  for (let x = 165; x <= 315; x += 30) { if (Math.abs(x - 260) < 7) continue; for (const rz of [-55, 50]) streetLamp(x, rz + 5.2, false, Math.PI, true); }
  // --- street-name signs at the junctions
  function streetSign(x, z, a, b) {
    rod(V(x, gh(x, z), z), V(x, gh(x, z) + 2.9, z), 0.04, 0x33363e);
    [[a, 0], [b, Math.PI / 2]].forEach(([t, r], i) => {
      const m = mesh(new THREE.PlaneGeometry(1.5, 0.32), new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, emissive: 0x1a2a44, map: textTex(240, 52, (c) => { c.fillStyle = '#1f4f8f'; c.fillRect(0, 0, 240, 52); c.strokeStyle = '#fff'; c.lineWidth = 3; c.strokeRect(3, 3, 234, 46); c.fillStyle = '#fff'; c.font = 'bold 26px sans-serif'; c.textAlign = 'center'; c.fillText(t, 120, 35); }) }), x, gh(x, z) + 2.75 - i * 0.36, z);
      m.rotation.y = r;
    });
    circles.push([x, z, 0.2]);
  }
  streetSign(57, -60, 'MUSTAKIVI TEE', 'ÜMERA'); streetSign(57, 45, 'KÄRBERI', 'ÜMERA'); streetSign(155.5, -60, 'MUSTAKIVI TEE', 'KIVILA'); streetSign(155.5, 45, 'KÄRBERI', 'KIVILA');
  streetSign(-145.5, -60, 'MUSTAKIVI TEE', 'PAEKAARE'); streetSign(-145.5, 45, 'KÄRBERI', 'PAEKAARE'); streetSign(57, -155.5, 'LÄÄNEMERE TEE', 'ÜMERA'); streetSign(57, 144.5, 'TÄHESAJU TEE', 'ÜMERA');
  streetSign(155.5, 144.5, 'TÄHESAJU TEE', 'KIVILA'); streetSign(-145.5, 144.5, 'TÄHESAJU TEE', 'PAEKAARE');

  if (new URLSearchParams(location.search).has('carshow')) { let i = 0; for (const k in CAR_SPECS) { const sp = CAR_SPECS[k]; car(-28 + (i % 10) * 5.6, -22 + Math.floor(i / 10) * 7, 0, sp.colors[0], { model: k }); i++; } }
  /* ================= THE BIG NEW YEAR TREE in the middle of the yard ================= */
  const xmas = (() => {
    // the open spot nearest the middle of the yard with room for it, on flat ground
    const R = 6.5; let spot = null;
    for (let r = 0; r < 26 && !spot; r += 1) for (let k = 0; k < Math.max(1, r * 6) && !spot; k++) {
      const a = k / Math.max(1, r * 6) * TAU, x = Math.cos(a) * r, z = 4 + Math.sin(a) * r, h0 = gh(x, z);
      if (circles.some((c) => Math.hypot(c[0] - x, c[1] - z) < c[2] + R)) continue;
      if (boxes.some((b) => x > b[0] - R && x < b[1] + R && z > b[2] - R && z < b[3] + R)) continue;
      let flat = true; for (let i = 0; i < 12 && flat; i++) { const aa = i / 12 * TAU; if (Math.abs(gh(x + Math.cos(aa) * R, z + Math.sin(aa) * R) - h0) > 0.35) flat = false; }
      if (flat) spot = { x, z };
    }
    if (!spot) return null;
    const { x, z } = spot, s = 2.4, y0 = gh(x, z);
    fir(x, z, s, true);
    const T = destr.trees[destr.trees.length - 1]; T.big = true; T.hp = 260; T.r = 5.2; T.h = 19;
    const prev = OWNER; OWNER = T;
    // baubles all over (they twinkle with the other tree lights), bigger ones in gold and silver
    const cone = (y) => (2.1 - ((y - 0.9) / 0.85) * 0.28) * s * 0.8;   // radius of the tree at height y (world metres above the ground)
    for (let i = 0; i < 320; i++) {
      const y = rand(1.4, 16.5), rr = cone(y / s) , a = rand(0, TAU);
      mesh(new THREE.SphereGeometry(0.13, 6, 4), bulbMats[i % 4], x + Math.cos(a) * rr, y0 + y, z + Math.sin(a) * rr);
    }
    const gold = new THREE.MeshLambertMaterial({ color: 0xffd36a, emissive: 0x6a4a10 }), silver = new THREE.MeshLambertMaterial({ color: 0xe8ecf4, emissive: 0x30343c });
    for (let i = 0; i < 60; i++) { const y = rand(2, 14), rr = cone(y / s) + 0.1, a = rand(0, TAU); mesh(new THREE.SphereGeometry(0.3, 10, 8), i % 2 ? gold : silver, x + Math.cos(a) * rr, y0 + y, z + Math.sin(a) * rr); }
    // two tinsel garlands spiralling up
    for (const [col, ph] of [[0xffd36a, 0], [0xd02a4a, Math.PI]]) {
      const pts = []; for (let i = 0; i <= 120; i++) { const u = i / 120, y = 1.6 + u * 14.5, a = ph + u * TAU * 4.5, rr = cone(y / s) + 0.15; pts.push(V(x + Math.cos(a) * rr, y0 + y - Math.sin(u * TAU * 9) * 0.25, z + Math.sin(a) * rr)); }
      mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 240, 0.07, 5), new THREE.MeshLambertMaterial({ color: col, emissive: col === 0xffd36a ? 0x5a3a08 : 0x3a0808 }));
    }
    // a big star on top, with a glow
    const topY = y0 + 0.9 * s + 7 * 0.85 * s + 1.2;
    const star = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 0.45 : 1.1; i ? star.lineTo(Math.cos(a) * r, Math.sin(a) * r) : star.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
    const sg = new THREE.ExtrudeGeometry(star, { depth: 0.25, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 1 }); sg.translate(0, 0, -0.125);
    for (const ry of [0, Math.PI / 2]) { const m = mesh(sg, B(0xffe27a), x, topY, z); m.rotation.y = ry; }
    haloS(V(x, topY, z), 9, 0xffe9a0); haloS(V(x, topY, z), 4, 0xffffff);
    // presents underneath
    const PC = [[0xd02a4a, 0xffd36a], [0x2a6ad8, 0xf2f2f2], [0x2f8a4a, 0xd02a4a], [0xf0c43a, 0x2a6ad8], [0x8a3ad8, 0xffd36a]];
    for (let i = 0; i < 9; i++) {
      const a = i / 9 * TAU + rand(-0.2, 0.2), rr = rand(3.6, 4.8), w2 = rand(0.6, 1.1), h2 = rand(0.45, 0.9), px = x + Math.cos(a) * rr, pz = z + Math.sin(a) * rr, [c1, c2] = PC[i % 5];
      const b = box(w2, h2, w2, c1, px, y0 + h2 / 2, pz); b.rotation.y = rand(0, TAU);
      const r1 = box(w2 + 0.02, h2 + 0.02, 0.12, c2, px, y0 + h2 / 2, pz); r1.rotation.y = b.rotation.y;
      const r2 = box(0.12, h2 + 0.02, w2 + 0.02, c2, px, y0 + h2 / 2, pz); r2.rotation.y = b.rotation.y;
      sph(0.14, c2, px, y0 + h2 + 0.06, pz, root, 1.4, 0.7, 1.4, 8);
    }
    // paper-white snowflakes
    const flakeMat = new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x7a8aa8, side: THREE.DoubleSide });
    const arm = new THREE.BoxGeometry(0.06, 0.62, 0.03), twig = new THREE.BoxGeometry(0.05, 0.2, 0.03);
    for (let i = 0; i < 40; i++) {
      const y = rand(2.2, 15.5), a = rand(0, TAU), rr = cone(y / s) + 0.12, g = group(x + Math.cos(a) * rr, z + Math.sin(a) * rr, Math.PI / 2 - a, root, y0 + y); g.scale.setScalar(rand(0.7, 1.1));
      for (let k = 0; k < 6; k++) { const m = mesh(arm, flakeMat, 0, 0, 0, g); m.rotation.z = k * Math.PI / 3; for (const sgn of [-1, 1]) { const tw = mesh(twig, flakeMat, Math.sin(k * Math.PI / 3) * -0.2 + Math.cos(k * Math.PI / 3) * sgn * 0.06, Math.cos(k * Math.PI / 3) * 0.2 + Math.sin(k * Math.PI / 3) * sgn * 0.06, 0, g); tw.rotation.z = k * Math.PI / 3 + sgn * 0.7; } }
    }
    // mandarins hanging on it, and a pile of them under it
    const mand = new THREE.MeshLambertMaterial({ color: 0xff8a1a, emissive: 0x4a1a00 }), leaf = new THREE.MeshLambertMaterial({ color: 0x2f7a3a });
    const mandarin = (px, py, pz, sc = 1) => { sph(0.16 * sc, mand, px, py, pz, root, 1, 0.82, 1, 10); const l = mesh(new THREE.ConeGeometry(0.05 * sc, 0.12 * sc, 4), leaf, px + 0.05 * sc, py + 0.13 * sc, pz); l.rotation.z = -0.9; };
    for (let i = 0; i < 46; i++) { const y = rand(1.8, 14.5), a = rand(0, TAU), rr = cone(y / s) + 0.05; mandarin(x + Math.cos(a) * rr, y0 + y - 0.1, z + Math.sin(a) * rr); }
    { const pa = rand(0, TAU), px = x + Math.cos(pa) * 3.4, pz = z + Math.sin(pa) * 3.4;   // the pile
      for (let layer = 0; layer < 4; layer++) { const n = [12, 7, 4, 1][layer], rr = [0.62, 0.42, 0.24, 0][layer]; for (let k = 0; k < n; k++) { const a2 = k / n * TAU + layer; mandarin(px + Math.cos(a2) * rr, y0 + 0.15 + layer * 0.24, pz + Math.sin(a2) * rr, 1.1); } } }
    // the tubes of the falling-snow lights (the drops themselves are animated below)
    const tubeMat = new THREE.MeshBasicMaterial({ color: 0x8aa4c8, transparent: true, opacity: 0.55 }), tubes = [];
    for (let i = 0; i < 54; i++) {
      const y = rand(3, 16), a = rand(0, TAU), rr = cone(y / s) + 0.28, L = rand(0.9, 1.5), tx = x + Math.cos(a) * rr, tz = z + Math.sin(a) * rr;
      mesh(new THREE.CylinderGeometry(0.025, 0.025, L, 5), tubeMat, tx, y0 + y - L / 2, tz); tubes.push({ x: tx, z: tz, top: y0 + y, L, ph: rand(0, 3), sp: rand(0.9, 1.4) });
    }
    // warm light on the snow
    const pool = new THREE.Mesh(new THREE.PlaneGeometry(26, 26), poolMat); pool.rotation.x = -Math.PI / 2; pool.position.set(x, y0 + 0.12, z); pool.userData.keep = true; root.add(pool);
    OWNER = prev;
    // fairy lights that sparkle one by one (a points cloud of their own)
    const N = 260, pos = new Float32Array(N * 3), col = new Float32Array(N * 3), base = [], ph = [];
    const PAL = [0xffe2a0, 0xff6a5a, 0x7ab8ff, 0xfff4d0, 0x9aff9a].map((c) => new THREE.Color(c));
    for (let i = 0; i < N; i++) { const y = rand(1.3, 16.8), rr = cone(y / s) + 0.12, a = rand(0, TAU); pos.set([x + Math.cos(a) * rr, y0 + y, z + Math.sin(a) * rr], i * 3); base.push(PAL[i % PAL.length]); ph.push(rand(0, TAU)); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.9, map: haloTex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    scene.add(pts);
    const light = new THREE.PointLight(0xffc880, 60, 34, 1.6); light.position.set(x, y0 + 7, z); scene.add(light);
    // falling-snow lights: in each tube a bright drop slides down with a short tail
    const TN = tubes.length * 4, tpos = new Float32Array(TN * 3), tcol = new Float32Array(TN * 3);
    const tgeo = new THREE.BufferGeometry(); tgeo.setAttribute('position', new THREE.BufferAttribute(tpos, 3)); tgeo.setAttribute('color', new THREE.BufferAttribute(tcol, 3));
    const tpts = new THREE.Points(tgeo, new THREE.PointsMaterial({ size: 0.55, map: haloTex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); tpts.frustumCulled = false; scene.add(tpts);
    // edible mandarins on the snow around it (the game handles eating them)
    const snack = []; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + 0.3, rr = rand(5.5, 7.5); snack.push({ x: x + Math.cos(a) * rr, z: z + Math.sin(a) * rr }); }
    T.onFall = () => { pts.visible = false; light.visible = false; pool.visible = false; tpts.visible = false; xmasState.fallen = true; };
    const rpos = new Float32Array(60 * 3).fill(-9999), rgeo = new THREE.BufferGeometry(); rgeo.setAttribute('position', new THREE.BufferAttribute(rpos, 3));
    const rpts = new THREE.Points(rgeo, new THREE.PointsMaterial({ size: 0.9, map: haloTex, color: 0xffd8a0, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); rpts.frustumCulled = false; scene.add(rpts);
    const xmasState = { x, z, pts, col, base, ph, N, tubes, tpts, tpos, tcol, snack, top: y0 + 19, fwT: 3, fallen: false, rockets: [], rpos, rpts };
    return xmasState;
  })();
  // every other building (kiosks, garages, the grocery, the bus shelter, the boiler house, the shopping centre…) can be destroyed too:
  // its collision box becomes a destructible building, and the bits standing on it go down with it
  { const owned = new Set(destr.buildings.map((b) => b.box));
    for (const bx of boxes) {
      if (owned.has(bx)) continue;
      const w = bx[1] - bx[0], d = bx[3] - bx[2];
      if (Math.min(w, d) < 1.5 || bx[4] < 2.4 || Math.max(w, d) > 80) continue;   // fences, canal walls, heating mains
      destr.buildings.push({ kind: 'building', small: true, cx: (bx[0] + bx[1]) / 2, cz: (bx[2] + bx[3]) / 2, w, d, h: bx[4], hp: Math.min(900, Math.max(60, w * d * bx[4] / 12)), bal: {}, box: bx });
    }
  }
  buildHalos();

  /* ================= BAKE STATIC GEOMETRY ================= */
  bake(root);

  /* ================= PER-FRAME UPDATE ================= */
  function update(dt, t, hooks) {
    // swings & carousel
    for (const st of swingSets) {
      if (st.pump > 0) { st.pump -= dt; st.amp = Math.min(0.75, st.amp + dt * 0.25); } else st.amp = Math.max(0.08, st.amp - dt * 0.05);
      st.pivots.forEach((p, i) => { p.rotation.x = st.amp * Math.sin(t * 2.3 + i * 0.6 + st.ph); });
    }
    carousel.spin *= Math.exp(-dt * 0.35); carousel.g.rotation.y += carousel.spin * dt;
    // flags
    for (const f of flags) {
      const p = f.m.geometry.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = f.base[i * 3], y = f.base[i * 3 + 1], k = x / f.w;
        p.setZ(i, Math.sin(x * (3.2 / f.w) * 2 - t * 4 + f.ph) * f.amp * k + Math.sin(y * 2 + t * 3) * f.amp * 0.15 * k);
        p.setY(i, y - k * k * f.amp * 0.25);
      }
      p.needsUpdate = true; f.m.geometry.computeVertexNormals();
    }
    // the big tree's fairy lights
    if (xmas && xmas.pts.visible) { for (let i = 0; i < xmas.N; i++) { const k = 0.25 + 0.75 * Math.max(0, Math.sin(t * 3.1 + xmas.ph[i]) ** 3), c = xmas.base[i]; xmas.col[i * 3] = c.r * k; xmas.col[i * 3 + 1] = c.g * k; xmas.col[i * 3 + 2] = c.b * k; } xmas.pts.geometry.attributes.color.needsUpdate = true; }
    // falling-snow lights and the tree's fireworks
    if (xmas && !xmas.fallen) {
      xmas.tubes.forEach((tb, i) => {
        const cyc = ((t * tb.sp + tb.ph) % 2.2) / 1.6;   // 0..1 sliding down, then a pause
        for (let k = 0; k < 4; k++) {
          const u = cyc - k * 0.07, on = u >= 0 && u <= 1, j = (i * 4 + k) * 3, b = on ? [1, 0.55, 0.3, 0.12][k] : 0;
          xmas.tpos[j] = tb.x; xmas.tpos[j + 1] = tb.top - Math.min(1, Math.max(0, u)) * tb.L; xmas.tpos[j + 2] = tb.z;
          xmas.tcol[j] = 0.85 * b; xmas.tcol[j + 1] = 0.92 * b; xmas.tcol[j + 2] = b;
        }
      });
      xmas.tpts.geometry.attributes.position.needsUpdate = true; xmas.tpts.geometry.attributes.color.needsUpdate = true;
      xmas.fwT -= dt;
      if (xmas.fwT <= 0) {
        const n = Math.random() < 0.25 ? 3 : 1;   // now and then a volley
        for (let k = 0; k < n; k++) xmas.rockets.push({ x: xmas.x + rand(-4, 4), z: xmas.z + rand(-4, 4), y: xmas.top - 2, vy: rand(22, 28), burstY: xmas.top + rand(10, 24), delay: k * 0.35, trail: [] });
        xmas.fwT = rand(2, 4.5);
      }
      for (let i = xmas.rockets.length - 1; i >= 0; i--) {
        const r = xmas.rockets[i]; if ((r.delay -= dt) > 0) continue;
        r.y += r.vy * dt; r.vy -= 6 * dt;
        r.trail.push(r.x, r.y, r.z); if (r.trail.length > 18) r.trail.splice(0, 3);
        if (r.y >= r.burstY || r.vy < 4) { spawnFirework(hooks, { x: r.x, y: r.y, z: r.z }); xmas.rockets.splice(i, 1); }
      }
      const rp = xmas.rpos; let m = 0; for (const r of xmas.rockets) for (let k = 0; k < r.trail.length && m < rp.length; k++) rp[m++] = r.trail[k];
      rp.fill(-9999, m); xmas.rpts.geometry.attributes.position.needsUpdate = true;
    }
    // boiler-house steam drifting downwind
    { const S2 = steam, p = S2.pos;
      for (let i = 0; i < S2.n; i++) {
        S2.age[i] += dt;
        if (S2.age[i] > 14 || p[i * 3 + 1] < -900) { S2.age[i] = rand(0, 0.5); p[i * 3] = S2.top.x + rand(-1, 1); p[i * 3 + 1] = S2.top.y; p[i * 3 + 2] = S2.top.z + rand(-1, 1); S2.vel[i * 3] = rand(-0.6, 0.6); S2.vel[i * 3 + 1] = rand(2.2, 3.4); S2.vel[i * 3 + 2] = rand(-0.6, 0.6); }
        const a = S2.age[i]; S2.vel[i * 3 + 1] *= Math.exp(-dt * 0.25);
        p[i * 3] += (S2.vel[i * 3] - 2.2 * Math.min(1, a / 4)) * dt; p[i * 3 + 1] += S2.vel[i * 3 + 1] * dt; p[i * 3 + 2] += (S2.vel[i * 3 + 2] + 0.8 * Math.min(1, a / 4)) * dt;
      }
      S2.pts.geometry.attributes.position.needsUpdate = true; }
    // New Year bulbs twinkle
    bulbMats.forEach((m, i) => { const v = 0.45 + 0.55 * Math.max(0, Math.sin(t * 2.2 + i * 1.7)); m.color.setHex([0xff3b3b, 0xffd23b, 0x3b8cff, 0x5bff7a][i]).multiplyScalar(v); });
    if (!tvBeacon.userData.dead) tvBeacon.material.color.setHex(Math.sin(t * 2.2) > 0 ? 0xff2a2a : 0x4a1010);
    // (the bus is driven by traffic.js)
    // fireworks
    fireworks.timer -= dt;
    if (fireworks.timer <= 0) { spawnFirework(hooks); fireworks.timer = rand(5, 14); }
    for (let i = fireworks.list.length - 1; i >= 0; i--) {
      const f = fireworks.list[i]; f.life -= dt;
      const p = f.pts.geometry.attributes.position, a = p.array, v = f.vel, drag = Math.exp(-dt * 1.6);
      for (let k = 0; k < a.length; k += 3) { v[k + 1] -= 6 * dt; v[k] *= drag; v[k + 1] *= drag; v[k + 2] *= drag; a[k] += v[k] * dt; a[k + 1] += v[k + 1] * dt; a[k + 2] += v[k + 2] * dt; }
      p.needsUpdate = true;
      const fade = Math.max(0, f.life / f.max);
      f.pts.material.opacity = fade; f.pts.material.size = (f.size || 3.2) * (0.6 + 0.4 * fade);
      f.fl.material.opacity = Math.max(0, (f.life - f.max + 0.4) / 0.4) * 0.8;
      if (f.life <= 0) { scene.remove(f.pts); scene.remove(f.fl); f.pts.geometry.dispose(); fireworks.list.splice(i, 1); }
    }
  }
  function interact(px, pz) {
    if (Math.hypot(carousel.x - px, carousel.z - pz) < 2.8) { carousel.spin = Math.min(4, carousel.spin + 1.6); return 'carousel'; }
    for (const st of swingSets) if (Math.hypot(st.x - px, st.z - pz) < 4) { st.amp = Math.min(0.9, st.amp + 0.35); return 'swing'; }
    return null;
  }

  return { xmas, destr, doors, update, interact, windows, bus, carModel, randomCar, pois, playgrounds, parkedCars, setCarPose, slides, domes, swingSets, carousel, vcMat };
}
