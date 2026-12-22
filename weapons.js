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
  const vcMat = new THREE.MeshLambertMaterial({ vertexColors: true });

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
  const modelCache = new Map();
  function modelGeo(w) {
    if (modelCache.has(w.id)) return modelCache.get(w.id);
    const c = w.col, p = [];
    switch (w.model) {
      case 'hand': p.push([SP(0.08), 0xffffff, M(0, 0.06, -0.05)]); break;
      case 'sling': p.push([CY(0.018, 0.022, 0.16), WOOD === c ? WOOD : c, M(0, 0, 0)], [CY(0.014, 0.014, 0.14), c, M(-0.05, 0.12, 0, 0, 0, 0.4)], [CY(0.014, 0.014, 0.14), c, M(0.05, 0.12, 0, 0, 0, -0.4)], [B(0.1, 0.01, 0.01), 0xc0302a, M(0, 0.18, 0.02)]); break;
      case 'pistol': p.push([B(0.05, 0.12, 0.05), DARK, M(0, -0.02, 0.02, 0.2)], [B(0.06, 0.07, 0.26), c, M(0, 0.06, -0.08)], [CY(0.022, 0.022, 0.08), DARK, M(0, 0.06, -0.24, PI2)], [B(0.03, 0.03, 0.05), GREY, M(0, 0.1, 0)]); break;
      case 'smg': p.push([B(0.05, 0.12, 0.05), DARK, M(0, -0.03, 0.04, 0.2)], [B(0.07, 0.09, 0.38), c, M(0, 0.06, -0.1)], [B(0.04, 0.16, 0.05), DARK, M(0, -0.06, -0.12)], [CY(0.022, 0.022, 0.1), DARK, M(0, 0.06, -0.33, PI2)], [B(0.06, 0.06, 0.14), GREY, M(0, 0.06, 0.15)]); break;
      case 'rifle': p.push([B(0.05, 0.11, 0.05), DARK, M(0, -0.03, 0.03, 0.2)], [B(0.06, 0.08, 0.62), c, M(0, 0.06, -0.16)], [CY(0.018, 0.018, 0.3), DARK, M(0, 0.07, -0.58, PI2)], [B(0.06, 0.12, 0.22), WOOD, M(0, 0.02, 0.24)], [CY(0.025, 0.025, 0.18), 0x1a1a1e, M(0, 0.13, -0.15, PI2)]); break;
      case 'sniper': p.push([B(0.05, 0.11, 0.05), DARK, M(0, -0.03, 0.03, 0.2)], [B(0.06, 0.08, 0.7), c, M(0, 0.06, -0.2)], [CY(0.016, 0.016, 0.5), DARK, M(0, 0.07, -0.78, PI2)], [B(0.06, 0.12, 0.26), DARK, M(0, 0.02, 0.27)], [CY(0.035, 0.035, 0.3), 0x1a1a1e, M(0, 0.15, -0.18, PI2)], [CY(0.038, 0.038, 0.02), 0x5ab8ff, M(0, 0.15, -0.34, PI2)]); break;
      case 'shotgun': p.push([B(0.05, 0.11, 0.05), DARK, M(0, -0.03, 0.03, 0.2)], [B(0.07, 0.09, 0.4), c, M(0, 0.05, -0.08)], [CY(0.024, 0.024, 0.4), GREY, M(-0.02, 0.08, -0.42, PI2)], [CY(0.024, 0.024, 0.4), GREY, M(0.02, 0.08, -0.42, PI2)], [B(0.07, 0.12, 0.24), WOOD, M(0, 0.02, 0.22)]); break;
      case 'launcher': p.push([B(0.05, 0.12, 0.05), DARK, M(0, -0.05, 0.05, 0.2)], [CY(0.07, 0.07, 0.6), c, M(0, 0.08, -0.12, PI2)], [CY(0.08, 0.08, 0.05, 12), DARK, M(0, 0.08, -0.43, PI2)], [B(0.04, 0.1, 0.06), DARK, M(0, 0.18, -0.05)]); break;
      case 'throw': p.push([SP(0.07), c, M(0, 0.06, -0.05)], [CY(0.012, 0.012, 0.05), GREY, M(0, 0.14, -0.05)]); break;
      case 'soaker': p.push([B(0.05, 0.12, 0.05), DARK, M(0, -0.03, 0.03, 0.2)], [B(0.07, 0.08, 0.36), c, M(0, 0.05, -0.08)], [CY(0.07, 0.07, 0.16, 12), 0x3ab0e8, M(0, 0.15, -0.02, PI2)], [CY(0.012, 0.012, 0.1), DARK, M(0, 0.05, -0.3, PI2)]); break;
      case 'minigun': p.push([B(0.05, 0.12, 0.05), DARK, M(0, -0.05, 0.08, 0.2)], [B(0.12, 0.12, 0.3), c, M(0, 0.05, 0.02)]); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; p.push([CY(0.014, 0.014, 0.5), GREY, M(Math.cos(a) * 0.04, 0.06 + Math.sin(a) * 0.04, -0.36, PI2)]); } break;
      case 'bow': p.push([CY(0.012, 0.012, 0.6), c, M(0, 0.06, -0.1, 0, 0, 0)], [CY(0.003, 0.003, 0.6), 0xf2f2f2, M(0, 0.06, -0.03)], [CY(0.006, 0.006, 0.5), 0x8a5a2b, M(0, 0.06, -0.25, PI2)]); break;
      case 'xbow': p.push([B(0.05, 0.1, 0.05), DARK, M(0, -0.03, 0.04, 0.2)], [B(0.05, 0.06, 0.5), c, M(0, 0.05, -0.12)], [B(0.5, 0.03, 0.03), DARK, M(0, 0.06, -0.34)], [CY(0.006, 0.006, 0.4), 0xd02a4a, M(0, 0.09, -0.2, PI2)]); break;
      case 'tube': p.push([CY(0.025, 0.025, 0.45), c, M(0, 0.06, -0.12, PI2)], [B(0.04, 0.1, 0.04), DARK, M(0, -0.02, 0.04)]); break;
    }
    const geo = merge(p); modelCache.set(w.id, geo); return geo;
  }

  /* ---------- projectiles ---------- */
  const projGeo = {
    ball: SP(0.1), pebble: new THREE.SphereGeometry(0.05, 6, 5), ice: new THREE.OctahedronGeometry(0.08), icicle: CY(0.005, 0.05, 0.45, 6).rotateX(-PI2), slush: SP(0.11),
    flake: new THREE.OctahedronGeometry(0.05), big: new THREE.SphereGeometry(0.28, 12, 10), rocket: CY(0.05, 0.06, 0.45, 8).rotateX(-PI2), head: new THREE.SphereGeometry(0.3, 12, 10),
    bomb: new THREE.IcosahedronGeometry(0.12, 0), water: new THREE.SphereGeometry(0.05, 6, 5), paint: new THREE.SphereGeometry(0.06, 8, 6), dart: CY(0.02, 0.02, 0.16, 6).rotateX(-PI2),
    arrow: CY(0.012, 0.012, 0.7, 5).rotateX(-PI2), bouncy: new THREE.SphereGeometry(0.1, 10, 8), pingpong: new THREE.SphereGeometry(0.04, 8, 6), pea: new THREE.SphereGeometry(0.035, 6, 5),
    tomato: new THREE.SphereGeometry(0.1, 10, 8), confetti: new THREE.PlaneGeometry(0.06, 0.04), fish: new THREE.CapsuleGeometry(0.04, 0.28, 3, 8).rotateX(PI2), pie: new THREE.CapsuleGeometry(0.06, 0.1, 3, 8).rotateZ(PI2),
  };
  const projCol = { ball: 0xffffff, pebble: 0x7a7470, ice: 0xbfe8ff, icicle: 0xd8f0ff, slush: 0xa8b0c0, flake: 0xffffff, big: 0xf4f8ff, rocket: 0xd02a4a, head: 0xf4f8ff, bomb: 0x9fe0ff, water: 0x5ac8ff, paint: null, dart: 0xff7a1a, arrow: 0xd02a4a, bouncy: 0xff4aa0, pingpong: 0xffffff, pea: 0x5ab84a, tomato: 0xc8301e, confetti: null, fish: 0xa8b0bc, pie: 0xd8a040 };
  const projMats = new Map();
  function projMesh(w) {
    const kind = w.proj;
    let col = projCol[kind]; if (col === null) col = [0xff4a4a, 0x4aff7a, 0x4aa8ff, 0xffd24a, 0xff7ae0][(Math.random() * 5) | 0];
    const key = kind + col;
    if (!projMats.has(key)) projMats.set(key, new THREE.MeshLambertMaterial({ color: col, emissive: kind === 'rocket' ? 0x401010 : 0x303844, side: kind === 'confetti' ? THREE.DoubleSide : THREE.FrontSide }));
    return new THREE.Mesh(projGeo[kind] || projGeo.ball, projMats.get(key));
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
