/* ============================================================
   weapons.js — the yard arsenal: 50 toy-and-winter weapons for
   player-vs-player fights (snow, ice, foam, water, paint, fireworks,
   herring…), their pickups scattered over Lasnamäe together with
   health packs, long-jump boots and fast-feet powerups, the
   first-person weapon you hold, and the projectiles they fire.
   ============================================================ */

// kind: auto = hold to keep firing. model: what it looks like. proj: what it fires.
// rate: shots/s · dmg: per projectile · spd: m/s · grav: m/s² · spread: radians · pellets · ammo per pickup
// splash: blast radius (m) · bounce: bounces before stopping · zoom: scoped FOV
export const WEAPONS = [
  { name: 'Snowball', model: 'hand', proj: 'ball', rate: 2.6, dmg: 12, spd: 21, grav: 11, spread: 0, pellets: 1, ammo: Infinity, col: 0xffffff },
  { name: 'Rubber Slingshot', model: 'sling', proj: 'pebble', rate: 2.2, dmg: 16, spd: 30, grav: 9, spread: 0.01, pellets: 1, ammo: 30, col: 0x8a5a2a },
  { name: 'Birch Slingshot', model: 'sling', proj: 'pebble', rate: 1.8, dmg: 22, spd: 33, grav: 9, spread: 0.008, pellets: 1, ammo: 25, col: 0xe8e2d2 },
  { name: 'Pro Slingshot', model: 'sling', proj: 'pebble', rate: 2.6, dmg: 20, spd: 38, grav: 8, spread: 0.006, pellets: 1, ammo: 30, col: 0x2a2a2e },
  { name: 'Pocket Blaster', model: 'pistol', proj: 'ball', rate: 4, dmg: 9, spd: 34, grav: 6, spread: 0.02, pellets: 1, ammo: 40, col: 0x5ab8ff },
  { name: 'Frost Pistol', model: 'pistol', proj: 'ice', rate: 3.4, dmg: 13, spd: 40, grav: 4, spread: 0.015, pellets: 1, ammo: 36, col: 0x9fe0ff },
  { name: 'Twin Puffers', model: 'pistol', proj: 'ball', rate: 6, dmg: 7, spd: 32, grav: 6, spread: 0.04, pellets: 2, ammo: 60, col: 0xf0c43a },
  { name: 'Icicle Revolver', model: 'pistol', proj: 'icicle', rate: 1.6, dmg: 26, spd: 46, grav: 3, spread: 0.008, pellets: 1, ammo: 18, col: 0xb8c4d8 },
  { name: 'Slush Derringer', model: 'pistol', proj: 'slush', rate: 1.2, dmg: 30, spd: 26, grav: 8, spread: 0.03, pellets: 1, ammo: 10, col: 0x8a8f99 },
  { name: 'Snow Sprayer', model: 'smg', proj: 'ball', rate: 11, dmg: 4, spd: 30, grav: 8, spread: 0.07, pellets: 1, ammo: 150, auto: true, col: 0xe8e8ee },
  { name: 'Flurry SMG', model: 'smg', proj: 'ball', rate: 12, dmg: 5, spd: 36, grav: 5, spread: 0.05, pellets: 1, ammo: 140, auto: true, col: 0x3a6ad8 },
  { name: 'Blizzard Bucket', model: 'smg', proj: 'flake', rate: 16, dmg: 3, spd: 28, grav: 4, spread: 0.12, pellets: 1, ammo: 220, auto: true, col: 0x6f8aa8 },
  { name: 'Hailstorm', model: 'smg', proj: 'ice', rate: 9, dmg: 7, spd: 40, grav: 4, spread: 0.045, pellets: 1, ammo: 120, auto: true, col: 0x2a8a8a },
  { name: 'Sleet Spitter', model: 'smg', proj: 'slush', rate: 8, dmg: 8, spd: 30, grav: 7, spread: 0.06, pellets: 1, ammo: 100, auto: true, col: 0x5a6a5a },
  { name: 'Frost Carbine', model: 'rifle', proj: 'ice', rate: 5, dmg: 15, spd: 55, grav: 2, spread: 0.012, pellets: 1, ammo: 60, auto: true, col: 0x4a6a8a },
  { name: 'Icicle Rifle', model: 'rifle', proj: 'icicle', rate: 2.2, dmg: 32, spd: 65, grav: 1.5, spread: 0.004, pellets: 1, ammo: 24, col: 0xc8d8e8 },
  { name: 'Snowdrift Marksman', model: 'rifle', proj: 'ball', rate: 1.6, dmg: 38, spd: 70, grav: 1.2, spread: 0.003, pellets: 1, ammo: 18, zoom: 40, col: 0xd8d0b8 },
  { name: 'Long Icicle', model: 'sniper', proj: 'icicle', rate: 0.8, dmg: 70, spd: 110, grav: 0.4, spread: 0.0015, pellets: 1, ammo: 8, zoom: 22, col: 0xa8c8e8 },
  { name: 'Polar Sniper', model: 'sniper', proj: 'ice', rate: 0.7, dmg: 85, spd: 120, grav: 0.3, spread: 0.001, pellets: 1, ammo: 6, zoom: 18, col: 0xf2f2f2 },
  { name: 'Shovel Scatter', model: 'shotgun', proj: 'ball', rate: 1.2, dmg: 7, spd: 30, grav: 8, spread: 0.12, pellets: 8, ammo: 16, col: 0x8a5a2b },
  { name: 'Hail Shotgun', model: 'shotgun', proj: 'ice', rate: 1.1, dmg: 8, spd: 38, grav: 5, spread: 0.1, pellets: 9, ammo: 14, col: 0x3a3a40 },
  { name: 'Double-barrel Slush', model: 'shotgun', proj: 'slush', rate: 1.6, dmg: 9, spd: 32, grav: 7, spread: 0.14, pellets: 7, ammo: 12, col: 0x6a2a2a },
  { name: 'Pellet Broom', model: 'shotgun', proj: 'pebble', rate: 2, dmg: 5, spd: 34, grav: 7, spread: 0.16, pellets: 10, ammo: 20, col: 0xc8a038 },
  { name: 'Snow Cannon', model: 'launcher', proj: 'big', rate: 0.6, dmg: 45, spd: 28, grav: 9, spread: 0.01, pellets: 1, ammo: 8, splash: 4, col: 0x4a5a3a },
  { name: 'Mortar Bucket', model: 'launcher', proj: 'big', rate: 0.5, dmg: 55, spd: 22, grav: 14, spread: 0.02, pellets: 1, ammo: 6, splash: 5, lob: 0.55, col: 0x6f8aa8 },
  { name: 'Firework Launcher', model: 'launcher', proj: 'rocket', rate: 0.8, dmg: 50, spd: 34, grav: 0, spread: 0.01, pellets: 1, ammo: 8, splash: 4.5, col: 0xd02a4a },
  { name: 'Snowman-Head Lobber', model: 'launcher', proj: 'head', rate: 0.6, dmg: 40, spd: 20, grav: 10, spread: 0.02, pellets: 1, ammo: 8, splash: 3.5, lob: 0.4, col: 0xe0b22a },
  { name: 'Avalanche Bazooka', model: 'launcher', proj: 'rocket', rate: 0.4, dmg: 80, spd: 40, grav: 0, spread: 0.005, pellets: 1, ammo: 4, splash: 6, col: 0x2a3a2a },
  { name: 'Ice Bomb', model: 'throw', proj: 'bomb', rate: 0.9, dmg: 50, spd: 17, grav: 12, spread: 0, pellets: 1, ammo: 6, splash: 4.5, bounce: 2, lob: 0.35, col: 0x9fe0ff },
  { name: 'Slush Grenade', model: 'throw', proj: 'bomb', rate: 1, dmg: 40, spd: 18, grav: 12, spread: 0, pellets: 1, ammo: 8, splash: 4, bounce: 2, lob: 0.35, col: 0x5a6a5a },
  { name: 'Cluster Hail', model: 'throw', proj: 'bomb', rate: 0.8, dmg: 14, spd: 18, grav: 12, spread: 0.25, pellets: 5, ammo: 6, splash: 2.5, bounce: 1, lob: 0.35, col: 0xb8c4d8 },
  { name: 'Water Pistol', model: 'soaker', proj: 'water', rate: 8, dmg: 4, spd: 26, grav: 9, spread: 0.03, pellets: 1, ammo: 160, auto: true, col: 0x3ab0e8 },
  { name: 'Super Soaker', model: 'soaker', proj: 'water', rate: 20, dmg: 2.5, spd: 30, grav: 9, spread: 0.02, pellets: 1, ammo: 400, auto: true, col: 0xf0c43a },
  { name: 'Paintball Marker', model: 'pistol', proj: 'paint', rate: 6, dmg: 10, spd: 48, grav: 5, spread: 0.02, pellets: 1, ammo: 80, auto: true, col: 0x8a3a8a },
  { name: 'Paintball Rifle', model: 'rifle', proj: 'paint', rate: 8, dmg: 11, spd: 58, grav: 4, spread: 0.015, pellets: 1, ammo: 100, auto: true, col: 0x2aa85a },
  { name: 'Foam Dart Pistol', model: 'pistol', proj: 'dart', rate: 3, dmg: 11, spd: 30, grav: 6, spread: 0.02, pellets: 1, ammo: 40, col: 0xff7a1a },
  { name: 'Foam Dart Rifle', model: 'rifle', proj: 'dart', rate: 5, dmg: 13, spd: 40, grav: 5, spread: 0.018, pellets: 1, ammo: 60, auto: true, col: 0x3ac03a },
  { name: 'Dart Minigun', model: 'minigun', proj: 'dart', rate: 18, dmg: 4, spd: 38, grav: 5, spread: 0.06, pellets: 1, ammo: 300, auto: true, col: 0xff7a1a },
  { name: 'Suction-cup Bow', model: 'bow', proj: 'arrow', rate: 1.3, dmg: 28, spd: 42, grav: 7, spread: 0.004, pellets: 1, ammo: 16, col: 0xd02a4a },
  { name: 'Toy Bow', model: 'bow', proj: 'arrow', rate: 1.6, dmg: 22, spd: 38, grav: 8, spread: 0.006, pellets: 1, ammo: 20, col: 0x8a5a2a },
  { name: 'Crossbow', model: 'xbow', proj: 'arrow', rate: 1, dmg: 40, spd: 60, grav: 4, spread: 0.003, pellets: 1, ammo: 12, zoom: 50, col: 0x3a3a40 },
  { name: 'Icicle Crossbow', model: 'xbow', proj: 'icicle', rate: 1.1, dmg: 44, spd: 70, grav: 2, spread: 0.003, pellets: 1, ammo: 12, zoom: 45, col: 0x9fe0ff },
  { name: 'Bouncy Ball Gun', model: 'launcher', proj: 'bouncy', rate: 3, dmg: 10, spd: 28, grav: 12, spread: 0.03, pellets: 1, ammo: 40, bounce: 4, col: 0xff4aa0 },
  { name: 'Ping-pong Blaster', model: 'smg', proj: 'pingpong', rate: 7, dmg: 5, spd: 30, grav: 9, spread: 0.05, pellets: 1, ammo: 120, bounce: 2, auto: true, col: 0xf2f2f2 },
  { name: 'Pea Shooter', model: 'tube', proj: 'pea', rate: 9, dmg: 3, spd: 36, grav: 6, spread: 0.03, pellets: 1, ammo: 200, auto: true, col: 0x3a8a3a },
  { name: 'Tomato Launcher', model: 'launcher', proj: 'tomato', rate: 1.2, dmg: 24, spd: 24, grav: 10, spread: 0.02, pellets: 1, ammo: 12, splash: 2, col: 0xc8301e },
  { name: 'Confetti Cannon', model: 'shotgun', proj: 'confetti', rate: 1, dmg: 4, spd: 26, grav: 3, spread: 0.25, pellets: 14, ammo: 10, col: 0xff7ae0 },
  { name: 'Herring Launcher', model: 'launcher', proj: 'fish', rate: 1.4, dmg: 26, spd: 30, grav: 8, spread: 0.02, pellets: 1, ammo: 14, col: 0xa8b0bc },
  { name: 'Pirukas Thrower', model: 'throw', proj: 'pie', rate: 2, dmg: 18, spd: 22, grav: 9, spread: 0.02, pellets: 1, ammo: 20, col: 0xd8a040 },
  { name: 'Snow Minigun', model: 'minigun', proj: 'ball', rate: 20, dmg: 4, spd: 40, grav: 5, spread: 0.07, pellets: 1, ammo: 360, auto: true, col: 0x8a8f99 },
];
WEAPONS.forEach((w, i) => { w.id = i; });

export function createArsenal(C) {
  const { THREE, scene, camera, gh, rand, TAU, boxes, canvasTex } = C;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const vcMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.2, emissive: 0x242428 });

  /* ---------- weapon models (merged into one vertex-coloured geometry each) ---------- */
  function merge(parts) {
    let nPos = 0, nIdx = 0;
    for (const [geo] of parts) { nPos += geo.attributes.position.count; nIdx += geo.index ? geo.index.count : geo.attributes.position.count; }
    const pos = new Float32Array(nPos * 3), nor = new Float32Array(nPos * 3), col = new Float32Array(nPos * 3), idx = new Uint32Array(nIdx);
    const v = new THREE.Vector3(), nm = new THREE.Matrix3(), c = new THREE.Color(); let po = 0, io = 0;
    for (const [geo, hex, m] of parts) {
      nm.getNormalMatrix(m); c.setHex(hex);
      const gp = geo.attributes.position, gn = geo.attributes.normal;
      for (let i = 0; i < gp.count; i++) {
        v.fromBufferAttribute(gp, i).applyMatrix4(m); pos.set([v.x, v.y, v.z], (po + i) * 3);
        v.fromBufferAttribute(gn, i).applyMatrix3(nm).normalize(); nor.set([v.x, v.y, v.z], (po + i) * 3); col.set([c.r, c.g, c.b], (po + i) * 3);
      }
      if (geo.index) for (let i = 0; i < geo.index.count; i++) idx[io++] = geo.index.getX(i) + po; else for (let i = 0; i < gp.count; i++) idx[io++] = po + i;
      po += gp.count;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setIndex(new THREE.BufferAttribute(idx, 1)); return g;
  }
  const M = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(sx, sy, sz));
  const B = (w, h, d) => new THREE.BoxGeometry(w, h, d), CY = (r1, r2, h, s = 10) => new THREE.CylinderGeometry(r1, r2, h, s), SP = (r) => new THREE.SphereGeometry(r, 10, 8);
  const PI2 = Math.PI / 2, DARK = 0x2a2c32, GREY = 0x8a8f99, WOOD = 0x8a5a2b;
  // all models point along -z (the way the camera looks); grip at the origin
  const ORANGE = 0xff6a1a, BLACK = 0x18191c, STEEL = 0x6a7078, RUBBER = 0x24262a;
  // a box with rounded edges (extruded rounded rectangle), centred
  function rbox(wd, h, d, r = 0.008) {
    const s = new THREE.Shape(), x = -wd / 2 + r, y = -h / 2 + r, W = wd - 2 * r, H = h - 2 * r;
    s.moveTo(x, y); s.lineTo(x + W, y); s.lineTo(x + W, y + H); s.lineTo(x, y + H); s.lineTo(x, y);
    const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(0.001, d - 2 * r), bevelEnabled: true, bevelThickness: r, bevelSize: r, bevelSegments: 2, curveSegments: 2 });
    g.translate(0, 0, -(d - 2 * r) / 2); return g;
  }
  const RB = (wd, h, d, c, m, r) => [rbox(wd, h, d, r), c, m];
  // shared parts
  const grip = (z, c = RUBBER, ang = 0.28, h = 0.14) => [RB(0.034, h, 0.058, c, M(0, -h / 2 + 0.01, z + Math.sin(ang) * h / 2, ang), 0.01)].concat(
    [0, 1, 2, 3].map((k) => [B(0.036, 0.004, 0.05), BLACK, M(0, -0.03 - k * 0.025, z + Math.sin(ang) * (0.03 + k * 0.025) + 0.003, ang)]));
  const guard = (z) => [[new THREE.TorusGeometry(0.028, 0.0045, 6, 14, Math.PI), BLACK, M(0, -0.004, z - 0.03, Math.PI / 2, 0, Math.PI / 2)], [B(0.006, 0.026, 0.008), STEEL, M(0, -0.012, z - 0.028, -0.3)]];
  const barrel = (z0, len, r, c = STEEL, tip = 0) => [[CY(r, r, len, 12), c, M(0, 0, z0 - len / 2, Math.PI / 2)], [CY(r * 1.35, r * 1.35, 0.018, 12), tip || BLACK, M(0, 0, z0 - len, Math.PI / 2)]];
  const sights = (zf, zr, y) => [[B(0.006, 0.018, 0.012), BLACK, M(0, y + 0.009, zf)], [B(0.024, 0.016, 0.01), BLACK, M(0, y + 0.008, zr)], [B(0.006, 0.01, 0.012), 0x1a1a1e, M(0, y + 0.013, zr)]];
  const rail = (z0, len, y) => { const p = [[B(0.026, 0.008, len), BLACK, M(0, y, z0 - len / 2)]]; for (let k = 0; k < len / 0.012; k++) p.push([B(0.03, 0.006, 0.006), BLACK, M(0, y + 0.006, z0 - 0.006 - k * 0.012)]); return p; };
  const mag = (z, c = BLACK, h = 0.14, ang = 0.12, wdt = 0.028) => [RB(wdt, h, 0.05, c, M(0, -h / 2 - 0.01, z, ang), 0.006), [B(wdt + 0.006, 0.012, 0.056), BLACK, M(0, -h - 0.012, z + Math.sin(ang) * h, ang)]];
  const scope = (z, y, len, c = BLACK) => [[CY(0.022, 0.022, len, 14), c, M(0, y, z, Math.PI / 2)], [CY(0.03, 0.022, 0.05, 14), c, M(0, y, z - len / 2 - 0.02, Math.PI / 2)], [CY(0.028, 0.022, 0.04, 14), c, M(0, y, z + len / 2 + 0.015, Math.PI / 2)], [CY(0.027, 0.027, 0.004, 14), 0x5ab8ff, M(0, y, z - len / 2 - 0.046, Math.PI / 2)], [CY(0.012, 0.012, 0.03, 8), c, M(0, y + 0.03, z)], [CY(0.012, 0.012, 0.03, 8), c, M(0.03, y, z, 0, 0, Math.PI / 2)], [B(0.02, 0.025, 0.02), BLACK, M(0, y - 0.03, z - len * 0.3)], [B(0.02, 0.025, 0.02), BLACK, M(0, y - 0.03, z + len * 0.3)]];
  const stock = (z, c, len = 0.24, drop = 0.02) => [RB(0.04, 0.09, len, c, M(0, -drop, z + len / 2, -0.06), 0.012), RB(0.044, 0.1, 0.02, RUBBER, M(0, -drop - 0.012, z + len + 0.005, -0.06), 0.006)];
  const modelCache = new Map();
  function modelGeo(w) {
    if (modelCache.has(w.id)) return modelCache.get(w.id);
    const c = w.col, p = [];
    const add = (...parts) => { for (const q of parts) Array.isArray(q[0]) ? p.push(...q) : p.push(q); };
    switch (w.model) {
      case 'hand': add([SP(0.08), 0xffffff, M(0, 0.06, -0.05)]); break;
      case 'sling':
        add(RB(0.03, 0.12, 0.032, w.id === 2 ? 0xe8e2d2 : 0x6a4a2a, M(0, -0.03, 0), 0.01), [new THREE.TorusGeometry(0.018, 0.004, 5, 10), BLACK, M(0, -0.09, 0, 0, Math.PI / 2)]);
        for (const s of [-1, 1]) add([CY(0.011, 0.013, 0.12, 8), w.id === 2 ? 0xe8e2d2 : c, M(s * 0.04, 0.07, 0, 0, 0, -s * 0.4)], [CY(0.004, 0.004, 0.11, 5), 0xc0302a, M(s * 0.035, 0.12, 0.05, 0.9, 0, -s * 0.3)]);
        add([B(0.04, 0.012, 0.03), 0x6a4a2a, M(0, 0.12, 0.1)]); break;
      case 'pistol':
        add(RB(0.034, 0.05, 0.22, c, M(0, 0.03, -0.06), 0.008), RB(0.03, 0.03, 0.2, BLACK, M(0, 0.0, -0.05), 0.006));   // slide over frame
        for (let k = 0; k < 6; k++) add([B(0.036, 0.03, 0.003), BLACK, M(0, 0.035, 0.03 - k * 0.007)]);              // slide serrations
        add(barrel(-0.17, 0.04, 0.011, STEEL, ORANGE), grip(0.02), guard(-0.02), sights(-0.16, 0.035, 0.055)); break;
      case 'smg':
        add(RB(0.044, 0.07, 0.32, c, M(0, 0.03, -0.08), 0.012), barrel(-0.24, 0.12, 0.014, STEEL, ORANGE), grip(0.05), guard(0.01), mag(-0.07, BLACK, 0.16, 0.05), rail(0.06, 0.2, 0.07), sights(-0.22, 0.05, 0.068));
        add(RB(0.03, 0.03, 0.16, BLACK, M(0, 0.01, 0.15), 0.008), RB(0.036, 0.07, 0.02, RUBBER, M(0, -0.01, 0.24), 0.006)); break;   // folding stock
      case 'rifle':
        add(RB(0.044, 0.07, 0.42, c, M(0, 0.03, -0.1), 0.012), RB(0.05, 0.06, 0.24, BLACK, M(0, 0.02, -0.38), 0.014));   // receiver, handguard
        for (let k = 0; k < 5; k++) add([B(0.052, 0.012, 0.02), STEEL, M(0, 0.035, -0.3 - k * 0.04)]);                     // vents
        add(barrel(-0.5, 0.2, 0.012, STEEL, ORANGE), grip(0.04), guard(0.0), mag(-0.06, BLACK, 0.15, 0.22), rail(0.1, 0.3, 0.07), sights(-0.48, 0.06, 0.075), stock(0.12, c === 0xc8d8e8 ? 0x8a5a2b : BLACK)); break;
      case 'sniper':
        add(RB(0.044, 0.066, 0.46, c, M(0, 0.03, -0.12), 0.012), barrel(-0.36, 0.48, 0.013, BLACK, ORANGE), [CY(0.02, 0.016, 0.08, 10), BLACK, M(0, 0, -0.86, Math.PI / 2)]);   // muzzle brake
        add(grip(0.05, BLACK, 0.18), guard(0.01), mag(-0.02, BLACK, 0.07, 0.0, 0.032), rail(0.12, 0.34, 0.068), scope(-0.06, 0.12, 0.26), stock(0.14, c, 0.3, 0.03));
        add([CY(0.004, 0.004, 0.06, 5), BLACK, M(0.025, 0.035, 0.08, 0, 0, Math.PI / 2)], [SP(0.009), BLACK, M(0.055, 0.035, 0.08)]);   // bolt handle
        for (const s of [-1, 1]) add([CY(0.004, 0.004, 0.14, 5), BLACK, M(s * 0.03, -0.06, -0.62, 0.2, 0, s * 0.3)]); break;            // bipod
      case 'shotgun':
        add(RB(0.05, 0.07, 0.24, c, M(0, 0.02, -0.04), 0.014), barrel(-0.16, 0.44, 0.016, STEEL, ORANGE), [CY(0.014, 0.014, 0.36, 10), STEEL, M(0, -0.03, -0.3, Math.PI / 2)]);
        add(RB(0.048, 0.044, 0.13, 0x8a5a2b, M(0, -0.03, -0.36), 0.01));   // pump
        for (let k = 0; k < 5; k++) add([B(0.05, 0.004, 0.006), 0x6a4422, M(0, -0.007, -0.31 - k * 0.022)]);
        add(grip(0.07, 0x8a5a2b, 0.35), guard(0.03), stock(0.12, 0x8a5a2b, 0.28, 0.04), [B(0.006, 0.01, 0.01), STEEL, M(0, 0.03, -0.59)]); break;
      case 'launcher':
        add([CY(0.065, 0.065, 0.62, 18), c, M(0, 0.08, -0.12, Math.PI / 2)], [CY(0.08, 0.072, 0.06, 18), BLACK, M(0, 0.08, -0.45, Math.PI / 2)], [CY(0.075, 0.068, 0.05, 18), BLACK, M(0, 0.08, 0.21, Math.PI / 2)]);
        for (const z of [-0.25, 0.0]) add([new THREE.TorusGeometry(0.067, 0.006, 6, 18), BLACK, M(0, 0.08, z)]);
        add(grip(0.04, RUBBER, 0.2), guard(0.0), grip(-0.22, RUBBER, 0.1, 0.1), RB(0.03, 0.05, 0.08, BLACK, M(0.065, 0.12, -0.1), 0.008), [CY(0.016, 0.016, 0.06, 10), 0x5ab8ff, M(0.065, 0.12, -0.15, Math.PI / 2)]); break;
      case 'throw':
        if (w.proj === 'grenade') add([SP(0.06), c, M(0, 0.06, -0.05, 0, 0, 0)], [CY(0.022, 0.022, 0.04, 8), STEEL, M(0, 0.13, -0.05)], [new THREE.TorusGeometry(0.018, 0.004, 4, 10), 0xb8bcc4, M(0.03, 0.15, -0.05)]);
        else if (w.proj === 'pie') add([new THREE.CapsuleGeometry(0.045, 0.09, 4, 10), c, M(0, 0.05, -0.05, 0, 0, Math.PI / 2, 1, 0.75, 1)]);
        else add([new THREE.IcosahedronGeometry(0.07, 1), c, M(0, 0.06, -0.05)], [CY(0.01, 0.01, 0.05, 6), BLACK, M(0, 0.13, -0.05)]);
        break;
      case 'soaker':
        add(RB(0.05, 0.07, 0.38, c, M(0, 0.04, -0.08), 0.02), [CY(0.065, 0.065, 0.18, 16), 0x3ab0e8, M(0, 0.14, -0.04, Math.PI / 2)], [CY(0.069, 0.069, 0.02, 16), 0x2a8ac0, M(0, 0.14, 0.05, Math.PI / 2)]);
        add([CY(0.01, 0.014, 0.08, 10), ORANGE, M(0, 0.04, -0.3, Math.PI / 2)], RB(0.04, 0.05, 0.1, ORANGE, M(0, -0.01, -0.2), 0.012), grip(0.06, c, 0.3), guard(0.03)); break;
      case 'minigun':
        add(RB(0.12, 0.12, 0.26, c, M(0, 0.05, 0.04), 0.02), [CY(0.05, 0.05, 0.06, 14), BLACK, M(0, 0.06, -0.12, Math.PI / 2)], [CY(0.05, 0.05, 0.02, 14), BLACK, M(0, 0.06, -0.46, Math.PI / 2)]);
        for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; add([CY(0.011, 0.011, 0.44, 8), STEEL, M(Math.cos(a) * 0.035, 0.06 + Math.sin(a) * 0.035, -0.34, Math.PI / 2)]); }
        add(grip(0.12, RUBBER, 0.25), [CY(0.012, 0.012, 0.18, 8), RUBBER, M(0, 0.15, 0.02, 0, 0, Math.PI / 2)], RB(0.08, 0.1, 0.12, BLACK, M(0.09, -0.02, 0.06), 0.015)); break;   // carry handle, ammo box
      case 'bow':
        { const crv = new THREE.QuadraticBezierCurve3(V(0, -0.36, 0.02), V(0, 0, -0.14), V(0, 0.36, 0.02)); add([new THREE.TubeGeometry(crv, 20, 0.011, 6), c, M(0, 0.06, -0.08)], [CY(0.0025, 0.0025, 0.72, 4), 0xf2f2f2, M(0, 0.06, -0.06)], RB(0.03, 0.1, 0.04, RUBBER, M(0, 0.06, -0.14), 0.01), [CY(0.005, 0.005, 0.55, 5), 0xe8c890, M(0, 0.06, -0.28, Math.PI / 2)], [CY(0.022, 0.016, 0.02, 10), 0xd02a4a, M(0, 0.06, -0.56, Math.PI / 2)]); }
        break;
      case 'xbow':
        add(RB(0.04, 0.05, 0.5, c, M(0, 0.04, -0.12), 0.01), grip(0.06, RUBBER, 0.25), guard(0.03), stock(0.13, c, 0.2, 0.03), rail(0.06, 0.2, 0.075), scope(-0.05, 0.12, 0.16));
        { const crv = new THREE.QuadraticBezierCurve3(V(-0.26, 0, 0.04), V(0, 0, -0.06), V(0.26, 0, 0.04)); add([new THREE.TubeGeometry(crv, 16, 0.01, 6), BLACK, M(0, 0.05, -0.36)], [CY(0.0025, 0.0025, 0.5, 4), 0xf2f2f2, M(0, 0.05, -0.32, 0, 0, Math.PI / 2)], [CY(0.006, 0.006, 0.4, 5), 0xd02a4a, M(0, 0.07, -0.22, Math.PI / 2)]); }
        break;
      case 'tube':
        add([CY(0.022, 0.022, 0.42, 12), c, M(0, 0.06, -0.12, Math.PI / 2)], [CY(0.03, 0.025, 0.05, 12), 0x2a5a2a, M(0, 0.06, 0.1, Math.PI / 2)], [new THREE.TorusGeometry(0.023, 0.005, 6, 12), 0x8ac08a, M(0, 0.06, -0.33)], grip(0.05, RUBBER, 0.2, 0.1)); break;
    }
    const geo = merge(p); modelCache.set(w.id, geo); return geo;
  }

  /* ---------- projectiles: every weapon fires something of its own ---------- */
  const g1 = (geo, hex) => [geo, hex, M()];
  const SHAPES = {
    ball: (s, c) => merge([g1(SP(0.1 * s), c)]),
    pebble: (s, c) => merge([[new THREE.DodecahedronGeometry(0.05 * s, 0), c, M(0, 0, 0, 0.3, 0.5, 0, 1, 0.8, 1.1)]]),
    egg: (s, c) => merge([[SP(0.06 * s), c, M(0, 0, 0, 0, 0, 0, 1, 1, 1.35)]]),
    pill: (s, c) => merge([[new THREE.CapsuleGeometry(0.035 * s, 0.07 * s, 3, 8), c, M(0, 0, 0, Math.PI / 2)]]),
    ice: (s, c) => merge([g1(new THREE.OctahedronGeometry(0.08 * s), c)]),
    cube: (s, c) => merge([g1(B(0.08 * s, 0.08 * s, 0.08 * s), c)]),
    puff: (s, c) => merge([g1(SP(0.07 * s), c), [SP(0.05 * s), c, M(0.05 * s, 0.02, 0)], [SP(0.05 * s), c, M(-0.04 * s, -0.02, 0.02)]]),
    needle: (s, c) => merge([[CY(0.004, 0.025 * s, 0.6 * s, 6), c, M(0, 0, 0, -Math.PI / 2)]]),
    icicle: (s, c) => merge([[CY(0.005, 0.05 * s, 0.45 * s, 6), c, M(0, 0, 0, -Math.PI / 2)]]),
    spike: (s, c) => merge([[new THREE.ConeGeometry(0.05 * s, 0.5 * s, 4), c, M(0, 0, 0, -Math.PI / 2)]]),
    bolt: (s, c) => merge([[CY(0.018 * s, 0.018 * s, 0.5 * s, 6), c, M(0, 0, 0, Math.PI / 2)], [new THREE.ConeGeometry(0.035 * s, 0.1 * s, 6), 0xb8bcc4, M(0, 0, -0.3 * s, -Math.PI / 2)], [B(0.08 * s, 0.005, 0.08 * s), 0xd02a4a, M(0, 0, 0.22 * s)]]),
    slush: (s, c) => merge([[new THREE.IcosahedronGeometry(0.1 * s, 1), c, M(0, 0, 0, 0, 0, 0, 1, 0.8, 1)]]),
    clod: (s, c) => merge([[new THREE.IcosahedronGeometry(0.06 * s, 0), c, M()]]),
    flake: (s, c) => merge([[B(0.14 * s, 0.015, 0.015), c, M()], [B(0.14 * s, 0.015, 0.015), c, M(0, 0, 0, 0, 0, Math.PI / 3)], [B(0.14 * s, 0.015, 0.015), c, M(0, 0, 0, 0, 0, -Math.PI / 3)]]),
    hail: (s, c) => merge([g1(new THREE.DodecahedronGeometry(0.06 * s, 0), c)]),
    drop: (s, c) => merge([[SP(0.045 * s), c, M()], [new THREE.ConeGeometry(0.044 * s, 0.09 * s, 8), c, M(0, 0, 0.06 * s, Math.PI / 2)]]),
    stream: (s, c) => merge([[new THREE.CapsuleGeometry(0.03 * s, 0.2 * s, 3, 6), c, M(0, 0, 0, Math.PI / 2)]]),
    big: (s, c) => merge([g1(new THREE.SphereGeometry(0.28 * s, 12, 10), c)]),
    bucket: (s, c) => merge([[CY(0.16 * s, 0.12 * s, 0.24 * s, 12), c, M()], [new THREE.TorusGeometry(0.16 * s, 0.012, 5, 14), 0xf2f2ee, M(0, 0.12 * s, 0, Math.PI / 2)], [SP(0.14 * s), 0xffffff, M(0, 0.1 * s, 0)]]),
    rocket: (s, c) => merge([[CY(0.05 * s, 0.05 * s, 0.4 * s, 8), c, M(0, 0, 0, Math.PI / 2)], [new THREE.ConeGeometry(0.05 * s, 0.14 * s, 8), 0xf2f2ee, M(0, 0, -0.27 * s, -Math.PI / 2)], [B(0.16 * s, 0.01, 0.08 * s), 0xf0c43a, M(0, 0, 0.18 * s)], [B(0.01, 0.16 * s, 0.08 * s), 0xf0c43a, M(0, 0, 0.18 * s)]]),
    head: (s, c) => merge([[new THREE.SphereGeometry(0.28 * s, 12, 10), 0xf4f8ff, M()], [new THREE.ConeGeometry(0.04 * s, 0.22 * s, 6), 0xe8761a, M(0, 0, -0.34 * s, -Math.PI / 2)], [SP(0.03 * s), 0x15161a, M(0.09 * s, 0.08 * s, -0.24 * s)], [SP(0.03 * s), 0x15161a, M(-0.09 * s, 0.08 * s, -0.24 * s)], [CY(0.2 * s, 0.22 * s, 0.2 * s, 10), c, M(0, 0.3 * s, 0)]]),
    bomb: (s, c) => merge([g1(new THREE.IcosahedronGeometry(0.12 * s, 0), c), [CY(0.015, 0.015, 0.08 * s, 5), 0x2a2c32, M(0, 0.13 * s, 0)]]),
    grenade: (s, c) => merge([[SP(0.1 * s), c, M(0, 0, 0, 0, 0, 0, 1, 1.15, 1)], [CY(0.035 * s, 0.035 * s, 0.06 * s, 8), 0x8a8f99, M(0, 0.13 * s, 0)], [new THREE.TorusGeometry(0.03 * s, 0.006, 4, 10), 0xb8bcc4, M(0.04 * s, 0.17 * s, 0)]]),
    tetra: (s, c) => merge([g1(new THREE.TetrahedronGeometry(0.08 * s), c)]),
    paint: (s, c) => merge([g1(new THREE.SphereGeometry(0.06 * s, 10, 8), c)]),
    dart: (s, c) => merge([[CY(0.02 * s, 0.02 * s, 0.13 * s, 8), c, M(0, 0, 0.01, Math.PI / 2)], [CY(0.022 * s, 0.022 * s, 0.04 * s, 8), 0x2a6ad8, M(0, 0, -0.08 * s, Math.PI / 2)]]),
    arrow: (s, c) => merge([[CY(0.01 * s, 0.01 * s, 0.7 * s, 5), c, M(0, 0, 0, Math.PI / 2)], [CY(0.035 * s, 0.025 * s, 0.03 * s, 10), 0xd02a4a, M(0, 0, -0.36 * s, Math.PI / 2)], [B(0.07 * s, 0.004, 0.1 * s), 0xf2f2ee, M(0, 0, 0.32 * s)], [B(0.004, 0.07 * s, 0.1 * s), 0xf2f2ee, M(0, 0, 0.32 * s)]]),
    bouncy: (s, c) => merge([g1(new THREE.SphereGeometry(0.1 * s, 12, 10), c), [new THREE.TorusGeometry(0.1 * s, 0.012 * s, 4, 16), 0xffffff, M()]]),
    pingpong: (s, c) => merge([g1(new THREE.SphereGeometry(0.04 * s, 10, 8), c)]),
    pea: (s, c) => merge([g1(new THREE.SphereGeometry(0.035 * s, 8, 6), c)]),
    tomato: (s, c) => merge([[new THREE.SphereGeometry(0.1 * s, 12, 10), c, M(0, 0, 0, 0, 0, 0, 1, 0.85, 1)], [new THREE.ConeGeometry(0.04 * s, 0.03 * s, 5), 0x3a8a3a, M(0, 0.09 * s, 0)]]),
    confetti: (s, c) => merge([[new THREE.PlaneGeometry(0.07 * s, 0.045 * s), c, M()], [new THREE.PlaneGeometry(0.07 * s, 0.045 * s), c, M(0, 0, 0, 0, Math.PI)]]),
    fish: (s, c) => merge([[new THREE.CapsuleGeometry(0.045 * s, 0.24 * s, 3, 8), c, M(0, 0, 0, Math.PI / 2, 0, 0, 1, 0.7, 1)], [new THREE.ConeGeometry(0.06 * s, 0.1 * s, 3), c, M(0, 0, 0.2 * s, Math.PI / 2, 0, 0, 1, 0.2, 1)], [SP(0.012 * s), 0x15161a, M(0.03 * s, 0.01, -0.13 * s)]]),
    pie: (s, c) => merge([[new THREE.CapsuleGeometry(0.06 * s, 0.12 * s, 3, 8), c, M(0, 0, 0, 0, 0, Math.PI / 2, 1, 0.75, 1)], [B(0.14 * s, 0.01, 0.02), 0x8a5a2a, M(0, 0.045 * s, 0)]]),
    disk: (s, c) => merge([g1(CY(0.07 * s, 0.07 * s, 0.03 * s, 14), c)]),
  };
  // [shape, colour, size, extras] — one row per weapon, in WEAPONS order
  const PROJ = [
    ['ball', 0xffffff, 1], ['pebble', 0x7a7470, 1], ['egg', 0x8a5a2a, 0.8], ['pebble', 0x5a6a8a, 1.1], ['pill', 0x3ac8e8, 1],
    ['ice', 0x9fe0ff, 1, { spin: 1 }], ['puff', 0xf0e070, 1], ['needle', 0xd8f0ff, 1, { glow: 1 }], ['slush', 0x8a8478, 1], ['flake', 0xffffff, 0.9, { spin: 1 }],
    ['cube', 0x7ab8ff, 0.9, { spin: 1 }], ['flake', 0xbfd8ff, 1.3, { spin: 1 }], ['hail', 0xe8eef8, 1, { spin: 1 }], ['drop', 0x8aa0b8, 1], ['bolt', 0x5ae0ff, 0.8, { glow: 1 }],
    ['icicle', 0xd8f0ff, 1.2], ['egg', 0xf8f8ff, 1.1, { trail: 0xffffff }], ['needle', 0x8ae0ff, 1.5, { trail: 0x8ae0ff, glow: 1 }], ['spike', 0xffffff, 1.2, { trail: 0xbfe8ff, glow: 1 }], ['clod', 0xf4f8ff, 1.2, { spin: 1 }],
    ['cube', 0xffffff, 0.6, { spin: 1 }], ['slush', 0x7a6048, 0.8], ['pea', 0xa07840, 1.2], ['big', 0xf4f8ff, 1], ['bucket', 0x6f8aa8, 1, { spin: 1 }],
    ['rocket', 0xd02a4a, 1, { trail: 0xffc060, glow: 1 }], ['head', 0x2a2a30, 1, { spin: 1 }], ['rocket', 0x3a5a3a, 1.4, { trail: 0xffa040, glow: 1 }], ['bomb', 0x7ad0f0, 1, { spin: 1 }], ['grenade', 0x5a6a3a, 1, { spin: 1 }],
    ['tetra', 0xe0e8f0, 1, { spin: 1 }], ['drop', 0x3aa8ff, 1], ['stream', 0x8ad8ff, 1], ['paint', null, 1], ['paint', 0x4aff4a, 1.25],
    ['dart', 0xff7a1a, 1], ['dart', 0x3ac03a, 1.1], ['dart', 0xf0d020, 0.8], ['arrow', 0xe8c890, 1], ['arrow', 0x8a5a2b, 0.9],
    ['bolt', 0x2a2c32, 1.1, { trail: 0xffffff }], ['icicle', 0x6ad8ff, 1.1, { trail: 0x9fe0ff, glow: 1 }], ['bouncy', 0xff4aa0, 1], ['pingpong', 0xffa030, 1.1], ['pea', 0x5ab84a, 1],
    ['tomato', 0xc8301e, 1], ['confetti', null, 1, { spin: 1 }], ['fish', 0xa8b0bc, 1, { spin: 0 }], ['pie', 0xd8a040, 1, { spin: 1 }], ['disk', 0xf2f4f8, 1, { spin: 1 }],
  ];
  const LONG = new Set(['needle', 'icicle', 'spike', 'bolt', 'stream', 'rocket', 'dart', 'arrow', 'fish', 'egg', 'pill', 'drop']);
  WEAPONS.forEach((w, i) => { const r = PROJ[i]; w.proj = r[0]; w.pcol = r[1]; w.psize = r[2]; Object.assign(w, r[3] || {}); w.long = LONG.has(r[0]); });
  const projCache = new Map(), RAINBOW = [0xff4a4a, 0x4aff7a, 0x4aa8ff, 0xffd24a, 0xff7ae0, 0x9a6aff];
  const projMatPlain = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x2a3038, side: THREE.DoubleSide });
  const projMatGlow = new THREE.MeshBasicMaterial({ vertexColors: true });
  function projMesh(w) {
    const col = w.pcol === null ? RAINBOW[(Math.random() * RAINBOW.length) | 0] : w.pcol, key = w.id + ':' + col;
    if (!projCache.has(key)) projCache.set(key, (SHAPES[w.proj] || SHAPES.ball)(w.psize || 1, col));
    const m = new THREE.Mesh(projCache.get(key), w.glow ? projMatGlow : projMatPlain);
    m.userData.col = col; return m;
  }

  /* ---------- pickups ---------- */
  const PICK_COL = { health: 0xff4a5a, jump: 0x5ab8ff, speed: 0xffd24a };
  const ringTex = canvasTex(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 10, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.7, 'rgba(255,255,255,.7)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
  const ringGeo = new THREE.PlaneGeometry(1.6, 1.6); ringGeo.rotateX(-PI2);
  const healthGeo = merge([[B(0.36, 0.36, 0.18), 0xf2f2f2, M()], [B(0.24, 0.07, 0.19), 0xd02a2a, M()], [B(0.07, 0.24, 0.19), 0xd02a2a, M()]]);
  const bootGeo = (c) => merge([[B(0.14, 0.24, 0.14), c, M(0, 0.12, 0)], [B(0.14, 0.08, 0.28), c, M(0, 0.04, -0.07)], [B(0.16, 0.03, 0.3), 0x1a1a1e, M(0, 0.0, -0.07)], [B(0.05, 0.12, 0.02), 0xffffff, M(0.08, 0.14, 0.04)]]);
  const jumpGeo = merge([[CY(0.04, 0.04, 0.22, 8), 0x8a8f99, M(0, -0.1, 0)], ...[0, 1, 2, 3, 4].map((i) => [new THREE.TorusGeometry(0.08, 0.015, 6, 14), 0x8a8f99, M(0, -0.2 + i * 0.05, 0, PI2)])].concat([[B(0.14, 0.2, 0.14), PICK_COL.jump, M(0, 0.12, 0)], [B(0.14, 0.07, 0.26), PICK_COL.jump, M(0, 0.05, -0.06)]]));
  const speedGeo = bootGeo(PICK_COL.speed);
  const pickups = [];
  function freeSpot(maxR) {
    for (let n = 0; n < 60; n++) {
      const a = rand(0, TAU), r = Math.sqrt(Math.random()) * maxR, x = Math.cos(a) * r + 30, z = Math.sin(a) * r;
      if (x < -178 || x > 314 || z < -314 || z > 314) continue;
      if (C.blocked && C.blocked(x, z)) continue;
      if (boxes.some((b) => x > b[0] - 1.5 && x < b[1] + 1.5 && z > b[2] - 1.5 && z < b[3] + 1.5)) continue;
      return V(x, 0, z);
    }
    return null;
  }
  function addPickup(kind, wid) {
    const at = freeSpot(kind === 'weapon' ? 230 : 210); if (!at) return;
    const geo = kind === 'weapon' ? modelGeo(WEAPONS[wid]) : kind === 'health' ? healthGeo : kind === 'jump' ? jumpGeo : speedGeo;
    const m = new THREE.Mesh(geo, vcMat); m.scale.setScalar(kind === 'weapon' ? 1.9 : 1.6); scene.add(m);
    const col = kind === 'weapon' ? WEAPONS[wid].col : PICK_COL[kind];
    const ring = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ map: ringTex, color: col === 0xffffff ? 0xbfe8ff : col, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); scene.add(ring);
    const y = gh(at.x, at.z);
    m.position.set(at.x, y + 1.0, at.z); ring.position.set(at.x, y + 0.06, at.z);
    pickups.push({ kind, wid, m, ring, x: at.x, z: at.z, y, t: rand(0, 6), off: 0 });
  }
  // one of every weapon (two of the common ones), health packs, jump boots, fast feet
  for (let i = 1; i < WEAPONS.length; i++) addPickup('weapon', i);
  for (let i = 0; i < 16; i++) addPickup('weapon', 1 + ((Math.random() * (WEAPONS.length - 1)) | 0));
  for (let i = 0; i < 34; i++) addPickup('health');
  for (let i = 0; i < 14; i++) addPickup('jump');
  for (let i = 0; i < 14; i++) addPickup('speed');

  function update(dt, player, eye, onPick) {
    for (const p of pickups) {
      if (p.off > 0) { p.off -= dt; if (p.off <= 0) { p.m.visible = p.ring.visible = true; } else continue; }
      const d = Math.hypot(p.x - eye.x, p.z - eye.z), vis = d < 85;
      p.m.visible = p.ring.visible = vis; if (!vis) continue;
      p.t += dt; p.m.rotation.y = p.t * 1.6; p.m.position.y = p.y + 1.0 + Math.sin(p.t * 2.2) * 0.12;
      p.ring.material.opacity = 0.6 + Math.sin(p.t * 3) * 0.25;
      if (Math.hypot(p.x - player.x, p.z - player.z) < 1.3 && Math.abs(player.y - p.y) < 2.5 && onPick(p)) { p.off = 30; p.m.visible = p.ring.visible = false; }
    }
  }

  /* ---------- the weapon in your hand ---------- */
  const VS = 0.55, VX = 0.2, VY = -0.19, VZ = -0.42;
  const view = new THREE.Mesh(new THREE.BufferGeometry(), vcMat); view.visible = false; view.scale.setScalar(VS); camera.add(view);
  view.position.set(VX, VY, VZ);
  const flashTex = canvasTex(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.4, 'rgba(200,230,255,.6)'); gr.addColorStop(1, 'rgba(200,230,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
  const flash = new THREE.Sprite(new THREE.SpriteMaterial({ map: flashTex, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending }));
  flash.scale.setScalar(0.18); flash.visible = false; flash.renderOrder = 30; camera.add(flash);
  let kickT = 0, flashT = 0, curW = null;
  function setView(w) {
    curW = w;
    if (!w || w.model === 'hand') { view.visible = false; return false; }
    view.geometry = modelGeo(w); view.visible = true; return true;
  }
  function kick(w) { kickT = 1; flashT = 0.06; const len = { sniper: 0.95, rifle: 0.75, shotgun: 0.62, launcher: 0.5, minigun: 0.6, smg: 0.45, soaker: 0.38, xbow: 0.6, bow: 0.4, tube: 0.5 }[w.model] || 0.3; flash.position.set(VX, VY + 0.06 * VS, VZ - len * VS); flash.material.color.setHex(w.proj === 'rocket' ? 0xffa050 : w.proj === 'water' ? 0x9fe0ff : 0xffffff); }
  function updateView(dt, moving) {
    kickT = Math.max(0, kickT - dt * 7); flashT -= dt; flash.visible = flashT > 0 && view.visible;
    const bob = moving ? Math.sin(performance.now() / 160) * 0.008 : 0;
    view.position.set(VX, VY + bob + kickT * 0.012, VZ + kickT * 0.04); view.rotation.set(kickT * 0.12, 0, 0);
  }
  function muzzle(w) { const len = { sniper: 0.95, rifle: 0.75, shotgun: 0.62, launcher: 0.5, minigun: 0.6, smg: 0.45, soaker: 0.38, xbow: 0.6, bow: 0.4, tube: 0.5 }[w.model] || 0.2; return V(VX, VY + 0.06 * VS, VZ - len * VS); }

  return { pickups, update, setView, kick, updateView, muzzle, projMesh, modelGeo };
}
