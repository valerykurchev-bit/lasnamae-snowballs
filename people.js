/* ============================================================
   people.js — the yard kids and the grandma.
   Painted faces, hair, knitted hats with pompoms, puffer coats,
   felt boots (valenki); grandma has a patterned headscarf,
   glasses, a long coat with a fur collar, a cane and a string bag.
   Returned groups expose legL/legR/armL/armR pivots and the coat
   material (used for the hit flash).
   ============================================================ */

export function makePerson(C, o) {
  const { THREE, scene, canvasTex, TAU } = C;
  const rand = (a, b) => a + Math.random() * (b - a);
  const g = new THREE.Group(); const mats = [];
  const M = (c, extra) => { const m = new THREE.MeshLambertMaterial(Object.assign({ color: c }, extra)); mats.push(m); return m; };
  const add = (geo, mat, x, y, z, parent = g) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); parent.add(m); return m; };
  const S = (r, mat, x, y, z, parent = g, sx = 1, sy = 1, sz = 1, seg = 14) => { const m = add(new THREE.SphereGeometry(r, seg, Math.max(6, (seg * 0.7) | 0)), mat, x, y, z, parent); m.scale.set(sx, sy, sz); return m; };
  const lathe = (pts, mat, y, parent = g, seg = 22) => add(new THREE.LatheGeometry(pts.map(([r, h]) => new THREE.Vector2(r, h)), seg), mat, 0, y, 0, parent);
  const old = !!o.babushka;

  /* ---------- painted face (centre of the face sits at u = 0.25) ---------- */
  const skinHex = '#' + new THREE.Color(o.skin || 0xefc2a4).getHexString();
  const faceTex = canvasTex(256, 128, (c) => {
    c.fillStyle = skinHex; c.fillRect(0, 0, 256, 128);
    const cx = 64, ey = 60;
    // cheeks
    for (const s of [-1, 1]) { const r = c.createRadialGradient(cx + s * 15, 76, 0, cx + s * 15, 76, 10); r.addColorStop(0, old ? 'rgba(200,110,110,.35)' : 'rgba(235,110,110,.6)'); r.addColorStop(1, 'rgba(235,110,110,0)'); c.fillStyle = r; c.fillRect(cx + s * 15 - 12, 64, 24, 24); }
    // eyes
    for (const s of [-1, 1]) {
      const x = cx + s * 10;
      if (old) { c.strokeStyle = '#3a2a22'; c.lineWidth = 1.6; c.beginPath(); c.arc(x, ey + 1, 4, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); }
      else {
        c.fillStyle = '#fff'; c.beginPath(); c.ellipse(x, ey, 4.6, 3.6, 0, 0, TAU); c.fill();
        c.fillStyle = o.eye || '#3a5a7a'; c.beginPath(); c.arc(x + s * 0.4, ey + 0.4, 2.7, 0, TAU); c.fill();
        c.fillStyle = '#111'; c.beginPath(); c.arc(x + s * 0.4, ey + 0.4, 1.4, 0, TAU); c.fill();
        c.fillStyle = '#fff'; c.fillRect(x + s * 0.4 + 0.6, ey - 1.2, 1.2, 1.2);
      }
      c.strokeStyle = old ? '#9a9590' : (o.brow || '#5a3a22'); c.lineWidth = 1.8; c.lineCap = 'round';
      c.beginPath(); c.moveTo(x - 4, ey - 6 + (s < 0 ? 0.5 : 0)); c.quadraticCurveTo(x, ey - 8.5, x + 4, ey - 6 + (s > 0 ? 0.5 : 0)); c.stroke();
    }
    // mouth
    c.strokeStyle = old ? '#8a4a44' : '#a8343a'; c.lineWidth = 1.8;
    c.beginPath(); if (o.mouth === 'o') { c.fillStyle = '#7a2a2a'; c.ellipse(cx, 83, 2.6, 3.2, 0, 0, TAU); c.fill(); } else { c.arc(cx, 78, 5, Math.PI * 0.2, Math.PI * 0.8); c.stroke(); }
    if (o.freckles) { c.fillStyle = 'rgba(150,80,40,.55)'; for (let i = 0; i < 14; i++) c.fillRect(cx + rand(-20, 20), rand(66, 74), 1.3, 1.3); }
    if (old) { c.strokeStyle = 'rgba(120,80,60,.45)'; c.lineWidth = 1; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(cx + s * 16, ey - 2); c.lineTo(cx + s * 20, ey - 3); c.moveTo(cx + s * 16, ey + 2); c.lineTo(cx + s * 20, ey + 3); c.moveTo(cx + s * 7, 74); c.quadraticCurveTo(cx + s * 10, 80, cx + s * 8, 86); c.stroke(); } }
  });
  const skin = M(0xffffff, { map: faceTex, emissive: 0x2a1e18 });
  const skinPlain = M(o.skin || 0xefc2a4);

  const coat = M(o.coat), coatDark = M(new THREE.Color(o.coat).multiplyScalar(0.72).getHex());
  const pants = M(o.pants || 0x2a3040), fur = M(o.fur || 0xd8ccb4), hair = M(o.hair || 0x5a3a22);
  const mitt = M(o.mitt || 0x9a2a2a);

  /* ---------- legs + boots ---------- */
  const mkLeg = (px) => {
    const piv = new THREE.Group(); piv.position.set(px, old ? 0.5 : 0.62, 0); g.add(piv);
    const len = old ? 0.3 : 0.36;
    add(new THREE.CapsuleGeometry(old ? 0.075 : 0.09, len, 4, 10), pants, 0, -len / 2 - 0.04, 0, piv);
    const footY = old ? -0.45 : -0.55;
    if (o.boots === 'valenki') {
      add(new THREE.CylinderGeometry(0.095, 0.1, 0.26, 12), M(o.bootColor || 0x5a5a60), 0, footY + 0.13, 0, piv);
      S(0.1, mats[mats.length - 1], 0, footY + 0.02, 0.05, piv, 1, 0.65, 1.5);
      if (!old) add(new THREE.CylinderGeometry(0.1, 0.1, 0.03, 12), M(0xe8eef8), 0, footY + 0.27, 0, piv);   // snow on the top edge
    } else {
      const bm = M(o.bootColor || 0x1c1c20);
      add(new THREE.CylinderGeometry(0.09, 0.095, 0.2, 12), bm, 0, footY + 0.1, 0, piv);
      S(0.1, bm, 0, footY + 0.02, 0.05, piv, 1, 0.62, 1.55);
      add(new THREE.CylinderGeometry(0.1, 0.1, 0.03, 12), M(0x2a2a2a), 0, footY - 0.03, 0.04, piv).scale.set(1, 1, 1.5);
    }
    return piv;
  };
  const legL = mkLeg(-0.11), legR = mkLeg(0.11);

  /* ---------- body ---------- */
  const upper = new THREE.Group(); g.add(upper);
  if (old) {
    upper.rotation.x = 0.13; upper.position.z = -0.02;
    lathe([[0, 0.24], [0.33, 0.25], [0.31, 0.45], [0.28, 0.75], [0.28, 0.95], [0.25, 1.12], [0.18, 1.24], [0, 1.27]], coat, 0, upper).scale.z = 0.85;
    const collar = add(new THREE.TorusGeometry(0.17, 0.06, 8, 18), M(0x6a4a30), 0, 1.22, 0, upper); collar.rotation.x = Math.PI / 2; collar.scale.y = 0.85;
    for (let i = 0; i < 4; i++) S(0.022, M(0x2a1a12), 0, 1.08 - i * 0.18, 0.25 + (i > 1 ? 0.01 : 0), upper);
    add(new THREE.BoxGeometry(0.02, 0.85, 0.02), coatDark, 0, 0.7, 0.255, upper);
  } else {
    lathe([[0, 0.56], [0.2, 0.57], [0.25, 0.63], [0.258, 0.76], [0.25, 0.9], [0.238, 1.02], [0.214, 1.12], [0.15, 1.18], [0, 1.2]], coat, 0, upper).scale.z = 0.78;
    for (const y of [0.72, 0.86, 1.0]) { const q = add(new THREE.TorusGeometry(0.252 - (y - 0.72) * 0.08, 0.013, 6, 24), coatDark, 0, y, 0, upper); q.rotation.x = Math.PI / 2; q.scale.y = 0.78; }
    add(new THREE.BoxGeometry(0.02, 0.56, 0.02), M(0xc8ccd2), 0, 0.88, 0.2, upper);
    S(0.035, M(0xc8ccd2), 0, 1.13, 0.17, upper);
    if (o.hood) { const h = add(new THREE.TorusGeometry(0.15, 0.055, 8, 18), fur, 0, 1.18, -0.02, upper); h.rotation.x = Math.PI / 2 + 0.25; }
    if (o.stripe) { const st = add(new THREE.TorusGeometry(0.255, 0.03, 6, 24), M(o.stripe), 0, 0.93, 0, upper); st.rotation.x = Math.PI / 2; st.scale.y = 0.78; }
  }

  /* ---------- arms + mittens ---------- */
  const mkArm = (px, side) => {
    const piv = new THREE.Group(); piv.position.set(px, old ? 1.08 : 1.1, 0); upper.add(piv);
    const a = add(new THREE.CapsuleGeometry(0.082, old ? 0.36 : 0.3, 4, 10), coat, side * 0.02, -0.21, 0, piv); a.rotation.z = side * 0.1;
    const cuff = add(new THREE.TorusGeometry(0.07, 0.025, 6, 14), old ? M(0x6a4a30) : coatDark, side * 0.04, old ? -0.43 : -0.39, 0, piv); cuff.rotation.x = Math.PI / 2;
    const hand = new THREE.Group(); hand.position.set(side * 0.045, old ? -0.5 : -0.46, 0); piv.add(hand);
    S(0.075, mitt, 0, 0, 0, hand, 0.9, 1.15, 0.85);
    S(0.032, mitt, -side * 0.06, 0.03, 0.03, hand);
    return { piv, hand };
  };
  const armL = mkArm(-0.3 * (old ? 1.15 : 1), 1), armR = mkArm(0.3 * (old ? 1.15 : 1), -1);

  /* ---------- scarf ---------- */
  const scarfTex = canvasTex(64, 64, (c) => { c.fillStyle = o.scarf; c.fillRect(0, 0, 64, 64); c.fillStyle = o.scarf2 || 'rgba(255,255,255,.85)'; for (let i = 0; i < 4; i++) c.fillRect(0, i * 16 + 5, 64, 5); });
  scarfTex.wrapS = scarfTex.wrapT = THREE.RepeatWrapping;
  const scarfM = M(0xffffff, { map: scarfTex });
  if (!old) {
    const sc = add(new THREE.TorusGeometry(0.135, 0.06, 8, 18), scarfM, 0, 1.2, 0.01, upper); sc.rotation.x = Math.PI / 2;
    const tail = add(new THREE.BoxGeometry(0.1, 0.32, 0.035), scarfM, -0.09, 1.04, 0.2, upper); tail.rotation.z = 0.12; tail.rotation.x = -0.15;
    for (let i = 0; i < 3; i++) add(new THREE.BoxGeometry(0.012, 0.05, 0.02), scarfM, -0.12 + i * 0.03 + 0.03, 0.86, 0.22, upper);
  }

  /* ---------- head ---------- */
  const headY = old ? 1.42 : 1.38;
  const head = new THREE.Group(); head.position.set(0, headY, old ? 0.04 : 0); upper.add(head);
  S(0.19, skin, 0, 0, 0, head, 1, 1.03, 1, 24);
  S(0.03, skinPlain, 0, -0.015, 0.188, head, 1, 0.85, 1);              // nose
  for (const s of [-1, 1]) S(0.045, skinPlain, s * 0.185, -0.01, 0, head, 0.5, 1, 0.8);   // ears
  // hair: fringe under the hat, braids for Liisa
  const fringe = add(new THREE.SphereGeometry(0.198, 20, 10, Math.PI * 0.12, Math.PI * 0.76, 0.3, 0.55), hair, 0, 0, 0, head); 
  if (o.braids) {
    for (const s of [-1, 1]) {
      const bp = new THREE.Group(); bp.position.set(s * 0.16, -0.06, -0.06); head.add(bp); bp.rotation.z = s * 0.25;
      for (let i = 0; i < 4; i++) S(0.04 - i * 0.004, hair, 0, -0.05 - i * 0.055, 0, bp, 1, 1.15, 1, 8);
      S(0.03, M(o.ribbon || 0xd02a4a), 0, -0.27, 0, bp, 1.6, 0.8, 0.8, 8);
    }
  }
  if (o.glasses || old) {
    const fm = M(old ? 0x6a5a4a : 0x222222);
    for (const s of [-1, 1]) { add(new THREE.TorusGeometry(0.036, 0.007, 6, 16), fm, s * 0.05, 0.02, 0.185, head); }
    add(new THREE.BoxGeometry(0.035, 0.007, 0.007), fm, 0, 0.022, 0.19, head);
  }

  /* ---------- headwear ---------- */
  const hatM = M(o.hat);
  if (old) {
    // patterned headscarf (platok) tied under the chin
    const pl = canvasTex(128, 64, (c) => {
      c.fillStyle = '#' + new THREE.Color(o.hat).getHexString(); c.fillRect(0, 0, 128, 64);
      for (let i = 0; i < 18; i++) { const x = rand(0, 128), y = rand(0, 64); c.fillStyle = ['#f2d36a', '#f2f2ea', '#3a7a4a', '#e27a5a'][i % 4]; for (let k = 0; k < 5; k++) { c.beginPath(); c.arc(x + Math.cos(k * 1.26) * 3, y + Math.sin(k * 1.26) * 3, 2, 0, TAU); c.fill(); } }
      c.strokeStyle = '#f2d36a'; c.lineWidth = 3; c.strokeRect(1, 1, 126, 62);
    });
    const pm = M(0xffffff, { map: pl });
    add(new THREE.SphereGeometry(0.212, 22, 8, 0, TAU, 0, Math.PI * 0.3), pm, 0, 0.005, -0.005, head);
    add(new THREE.SphereGeometry(0.214, 22, 10, Math.PI / 2 + 0.85, TAU - 1.7, Math.PI * 0.25, Math.PI * 0.5), pm, 0, 0.0, -0.005, head);
    const back = add(new THREE.ConeGeometry(0.13, 0.26, 4), pm, 0, -0.14, -0.16, head); back.rotation.x = -0.35; back.scale.z = 0.35;
    S(0.04, pm, 0, -0.2, 0.1, head, 1.2, 0.9, 1);   // knot under the chin
    for (const s of [-1, 1]) { const e = add(new THREE.CapsuleGeometry(0.025, 0.08, 3, 6), pm, s * 0.04, -0.25, 0.11, head); e.rotation.z = s * 0.6; }
    // grey hair peeking out
    add(new THREE.SphereGeometry(0.195, 16, 6, Math.PI * 0.2, Math.PI * 0.6, 0.55, 0.2), M(0xb8b4ae), 0, 0, 0, head);
  } else if (o.hatType === 'knit') {
    const kt = canvasTex(128, 64, (c) => {
      c.fillStyle = '#' + new THREE.Color(o.hat).getHexString(); c.fillRect(0, 0, 128, 64);
      c.fillStyle = o.knit2 || '#ffffff';
      for (let x = 0; x < 128; x += 8) { c.beginPath(); c.moveTo(x, 40); c.lineTo(x + 4, 32); c.lineTo(x + 8, 40); c.lineTo(x + 4, 48); c.fill(); }
      c.fillRect(0, 22, 128, 4); c.fillRect(0, 54, 128, 4);
      c.fillStyle = 'rgba(0,0,0,.12)'; for (let x = 0; x < 128; x += 3) c.fillRect(x, 0, 1, 64);
    });
    const km = M(0xffffff, { map: kt });
    add(new THREE.SphereGeometry(0.205, 22, 12, 0, TAU, 0, Math.PI * 0.5), km, 0, 0.075, 0, head);
    const rib = add(new THREE.TorusGeometry(0.19, 0.035, 8, 26), km, 0, 0.08, 0, head); rib.rotation.x = Math.PI / 2;
    S(0.065, M(o.pompom || 0xffffff), 0, 0.3, -0.01, head, 1, 0.95, 1, 10);
    for (let i = 0; i < 8; i++) { const a = i * TAU / 8; S(0.03, mats[mats.length - 1], Math.cos(a) * 0.045, 0.3 + Math.sin(i) * 0.02, Math.sin(a) * 0.045, head, 1, 1, 1, 6); }
  } else {
    // ushanka: crown, fur band, ear flaps tied up, folded front flap
    add(new THREE.SphereGeometry(0.212, 20, 10, 0, TAU, 0, Math.PI * 0.5), hatM, 0, 0.1, 0, head);
    const band = add(new THREE.TorusGeometry(0.2, 0.05, 10, 24), fur, 0, 0.1, 0, head); band.rotation.x = Math.PI / 2;
    S(0.1, fur, 0, 0.19, 0.16, head, 1.5, 0.6, 0.45);
    for (const s of [-1, 1]) { const f = add(new THREE.CapsuleGeometry(0.06, 0.1, 4, 10), fur, s * 0.205, -0.02, -0.02, head); f.scale.set(0.55, 1, 1.15); }
    S(0.03, hatM, 0, 0.31, 0, head, 1.6, 0.5, 0.6);
  }

  /* ---------- grandma's cane and string bag ---------- */
  if (o.bag) {
    const h = armR.hand;
    const ring = add(new THREE.TorusGeometry(0.06, 0.008, 6, 14), M(0x8a5a2a), 0, -0.04, 0, h); ring.rotation.y = Math.PI / 2;
    const bagG = new THREE.Group(); bagG.position.set(0, -0.24, 0); h.add(bagG);
    add(new THREE.SphereGeometry(0.15, 10, 8), new THREE.MeshBasicMaterial({ color: 0x7a6a3a, wireframe: true }), 0, 0, 0, bagG).scale.set(1, 1.25, 0.8);
    const loaf = add(new THREE.CapsuleGeometry(0.05, 0.14, 4, 10), M(0x8a5a2a), 0.02, 0.02, 0, bagG); loaf.rotation.z = 1.1;
    add(new THREE.CylinderGeometry(0.035, 0.04, 0.2, 10), M(0xf2f2ee), -0.05, 0.05, 0.02, bagG);
    add(new THREE.CylinderGeometry(0.036, 0.036, 0.03, 10), M(0x3a7a4a), -0.05, 0.16, 0.02, bagG);
    S(0.05, M(0xd6a02a), 0.05, -0.07, 0.03, bagG);
  }
  if (old) {
    const cane = add(new THREE.CylinderGeometry(0.013, 0.013, 0.62, 6), M(0x4a3020), 0, -0.31, 0.06, armL.hand);
    const hook = add(new THREE.TorusGeometry(0.04, 0.013, 6, 10, Math.PI), M(0x4a3020), 0.04, 0.02, 0.06, armL.hand);
  }

  g.scale.setScalar(o.scale || 1);
  g.userData = { legL, legR, armL: armL.piv, armR: armR.piv, mats, coat, head, upper };
  scene.add(g);
  return g;
}
