import * as THREE from './three.module.min.js';

/* ============================================================
   Snowballs in Lasnamäe — a procedural first-person snowball
   fight in a Tallinn panel-block courtyard, 30 Dec 1993.
   ============================================================ */

const $ = (id) => document.getElementById(id);
const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const TAU = Math.PI * 2;

/* ---------------- i18n ---------------- */
const T = {
  en: {
    title: 'Snowballs in Lasnamäe', sub: 'Tallinn · 30 December 1993 · evening',
    play: 'Snowball fight', free: 'Free walk', resume: 'Resume', again: 'Play again',
    how: 'Hit each of the four kids three times. You have 20 snowballs. Watch out for grandma!',
    ctrl: 'WASD move · Shift run · Space jump · Mouse look · Click throw · E kick the ball / push the swing · B music · Esc pause',
    ctrlTouch: 'Left thumb: move · Right thumb: look · Buttons: throw / jump',
    balls: 'Snowballs', win: 'All four kids ran home! You win.', winSub: 'Snowballs left: {n}',
    lose: 'Out of snowballs. The kids are still in the yard.', paused: 'Paused',
    home: '{n} ran home!', granny: 'Grandma is coming out of the entrance!',
    grannyHit: '"What are you doing, hooligan!"  (−3 snowballs)', hitMe: 'Splat! Right in the face.',
    lang: 'English', names: ['Mart', 'Kolja', 'Liisa', 'Dima'],
  },
  et: {
    title: 'Lumepallid Lasnamäel', sub: 'Tallinn · 30. detsember 1993 · õhtu',
    play: 'Lumesõda', free: 'Vaba jalutuskäik', resume: 'Jätka', again: 'Uuesti',
    how: 'Taba iga nelja lapse kolm korda. Sul on 20 lumepalli. Vaata ette vanaemaga!',
    ctrl: 'WASD liikumine · Shift jooks · Tühik hüpe · Hiir vaatamine · Klõps viskamine · E palli löömine / kiige tõukamine · B muusika · Esc paus',
    ctrlTouch: 'Vasak pöial: liikumine · Parem pöial: vaatamine · Nupud: viskamine / hüpe',
    balls: 'Lumepalle', win: 'Kõik neli jooksid koju! Sa võitsid.', winSub: 'Lumepalle jäi: {n}',
    lose: 'Lumepallid otsas. Lapsed on veel õues.', paused: 'Paus',
    home: '{n} jooksis koju!', granny: 'Vanaema tuleb trepikojast välja!',
    grannyHit: '„Mida sa teed, huligaan!“  (−3 lumepalli)', hitMe: 'Plaks! Otse näkku.',
    lang: 'Eesti', names: ['Mart', 'Kolja', 'Liisa', 'Dima'],
  },
  ru: {
    title: 'Снежки в Ласнамяэ', sub: 'Таллин · 30 декабря 1993 · вечер',
    play: 'Снежный бой', free: 'Просто гулять', resume: 'Продолжить', again: 'Ещё раз',
    how: 'Попади в каждого из четырёх ребят по три раза. У тебя 20 снежков. Берегись бабушки!',
    ctrl: 'WASD — идти · Shift — бежать · Пробел — прыжок · Мышь — осмотр · Клик — бросок · E — пнуть мяч / качнуть качели · B — музыка · Esc — пауза',
    ctrlTouch: 'Левый палец — идти · Правый — осмотр · Кнопки — бросок / прыжок',
    balls: 'Снежков', win: 'Все четверо убежали домой! Победа.', winSub: 'Осталось снежков: {n}',
    lose: 'Снежки кончились. Ребята всё ещё во дворе.', paused: 'Пауза',
    home: '{n} убежал(а) домой!', granny: 'Бабушка выходит из подъезда!',
    grannyHit: '«Ты что творишь, хулиган!»  (−3 снежка)', hitMe: 'Шлёп! Прямо в лицо.',
    lang: 'Русский', names: ['Март', 'Коля', 'Лиза', 'Дима'],
  },
};
let lang = 'en';
try { const l = localStorage.getItem('lang'); if (T[l]) lang = l; } catch (e) {}
const tr = (k, o) => { let s = T[lang][k]; if (o) for (const q in o) s = s.replace('{' + q + '}', o[q]); return s; };

/* ---------------- renderer / scene ---------------- */
const canvas = $('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x1b2440, 0.0085);
const camera = new THREE.PerspectiveCamera(72, 1, 0.08, 3000);
camera.rotation.order = 'YXZ';
scene.add(camera);
function resize() {
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize); resize();

function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/* ---- sky ---- */
{
  const tex = canvasTex(16, 512, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#03050c'); gr.addColorStop(0.40, '#0b1226');
    gr.addColorStop(0.49, '#2a3a66'); gr.addColorStop(0.5, '#3b4a78');
    gr.addColorStop(0.54, '#1a2240'); gr.addColorStop(1, '#0a0e1c');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1500, 24, 16),
    new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, fog: false, depthWrite: false }));
  sky.renderOrder = -10;
  scene.add(sky);
  const N = 500, pos = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const th = Math.random() * TAU, ph = Math.acos(rand(0.15, 1)) ; // upper hemisphere
    const r = 1400;
    pos[i * 3] = r * Math.sin(ph) * Math.cos(th); pos[i * 3 + 1] = r * Math.cos(ph); pos[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  scene.add(new THREE.Points(g, new THREE.PointsMaterial({ color: 0xcfd8ff, size: 2, sizeAttenuation: false, fog: false, transparent: true, opacity: 0.8, depthWrite: false })));
}

/* ---- lights ---- */
scene.add(new THREE.HemisphereLight(0x6f84c0, 0x2c3558, 2.2));
const moon = new THREE.DirectionalLight(0x9db2ff, 1.1);
moon.position.set(-40, 70, 30); scene.add(moon);

/* ---------------- world helpers ---------------- */
const circles = []; // [x,z,r]
const boxes = [];   // [minx,maxx,minz,maxz,h]
function lam(color, extra) { return new THREE.MeshLambertMaterial(Object.assign({ color }, extra)); }
function box(w, h, d, color, x, y, z, parent = scene) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), color.isMaterial ? color : lam(color));
  m.position.set(x, y, z); parent.add(m); return m;
}
const HILL = { x: -17, z: -8, h: 3.2, s: 5.5 };
function gh(x, z) {
  const dx = x - HILL.x, dz = z - HILL.z;
  return HILL.h * Math.exp(-(dx * dx + dz * dz) / (2 * HILL.s * HILL.s)) + 0.05 * Math.sin(x * 0.45) * Math.cos(z * 0.37);
}

/* ---- ground ---- */
{
  const tex = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#d4deef'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2600; i++) {
      const v = 190 + Math.random() * 65;
      g.fillStyle = `rgba(${v - 12},${v - 4},${v + 6},${Math.random() * 0.5})`;
      g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 2, 1 + Math.random() * 2);
    }
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(60, 60);
  const geo = new THREE.PlaneGeometry(260, 260, 200, 200); geo.rotateX(-Math.PI / 2);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, gh(p.getX(i), p.getZ(i)));
  geo.computeVertexNormals();
  scene.add(new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: tex })));
}

/* ---- facades ---- */
const facadeBase = (() => {
  const W = 512, H = 384;
  const col = document.createElement('canvas'); col.width = W; col.height = H;
  const em = document.createElement('canvas'); em.width = W; em.height = H;
  const g = col.getContext('2d'), e = em.getContext('2d');
  g.fillStyle = '#8a8c90'; g.fillRect(0, 0, W, H);
  e.fillStyle = '#000'; e.fillRect(0, 0, W, H);
  for (let r = 0; r < 6; r++) for (let c = 0; c < 8; c++) {
    const x = c * 64, y = r * 64;
    const tone = 128 + Math.floor(Math.random() * 14);
    g.fillStyle = `rgb(${tone},${tone + 2},${tone + 6})`; g.fillRect(x + 1, y + 1, 62, 62);
    g.fillStyle = '#cfd1d3'; g.fillRect(x + 11, y + 9, 42, 46);
    const lit = Math.random() < 0.4;
    const warm = ['#ffd58a', '#ffc46b', '#fff0b8', '#ffb877'][Math.floor(Math.random() * 4)];
    g.fillStyle = lit ? warm : '#1a2133'; g.fillRect(x + 14, y + 12, 36, 40);
    if (lit) {
      e.fillStyle = warm; e.fillRect(x + 14, y + 12, 36, 40);
      const curt = ['#a2453d', '#3d6a8a', '#7a9a4a', '#c9a36a'][Math.floor(Math.random() * 4)];
      g.fillStyle = curt; g.fillRect(x + 14, y + 12, 36, 12 + Math.random() * 10);
      e.fillStyle = curt; e.globalAlpha = 0.55; e.fillRect(x + 14, y + 12, 36, 14); e.globalAlpha = 1;
    }
    g.fillStyle = '#5b5e63'; g.fillRect(x + 31, y + 12, 2, 40); // frame divider
    if (c % 2 === 0) { g.fillStyle = '#55585e'; g.fillRect(x + 8, y + 56, 48, 5); } // balcony slab
  }
  g.strokeStyle = 'rgba(40,42,48,.5)'; g.lineWidth = 2;
  for (let x = 0; x <= W; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
  for (let y = 0; y <= H; y += 64) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
  const mk = (cv) => { const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; };
  return { map: mk(col), emap: mk(em) };
})();
function facadeMat(rx, ry) {
  const m = facadeBase.map.clone(), e = facadeBase.emap.clone();
  m.needsUpdate = e.needsUpdate = true; m.repeat.set(rx, ry); e.repeat.set(rx, ry);
  return new THREE.MeshLambertMaterial({ map: m, emissiveMap: e, emissive: 0xffffff, emissiveIntensity: 1.1 });
}
const roofMat = lam(0xcfd8ea);
function addBlock(cx, cz, w, d, h, collide = true) {
  const mats = [facadeMat(d / 24, h / 18), facadeMat(d / 24, h / 18), roofMat, lam(0x555a66), facadeMat(w / 24, h / 18), facadeMat(w / 24, h / 18)];
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mats);
  m.position.set(cx, h / 2, cz); scene.add(m);
  if (collide) boxes.push([cx - w / 2 - 0.1, cx + w / 2 + 0.1, cz - d / 2 - 0.1, cz + d / 2 + 0.1, h]);
  return m;
}
addBlock(-23.5, -36, 33, 12, 27);  // north A
addBlock(23.5, -36, 33, 12, 27);   // north B
addBlock(-40, 2, 12, 48, 27);      // west
addBlock(40, -4, 12, 48, 27);      // east
// distant blocks (hazy skyline of Lasnamäe)
for (let i = 0; i < 16; i++) {
  const a = (i / 16) * TAU + rand(-0.15, 0.15), r = rand(110, 200);
  const w = rand(24, 48), d = 12, h = rand(24, 42);
  const x = Math.cos(a) * r, z = Math.sin(a) * r;
  if (Math.abs(x) < 25 && z < -60) continue; // keep the TV-tower view open
  const mats = [facadeMat(2, h / 18), facadeMat(2, h / 18), roofMat, roofMat, facadeMat(w / 24, h / 18), facadeMat(w / 24, h / 18)];
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mats);
  m.position.set(x, h / 2, z); m.rotation.y = rand(0, Math.PI); scene.add(m);
}

/* ---- Tallinn TV tower on the horizon ---- */
const tvBeacon = (() => {
  const dark = new THREE.MeshBasicMaterial({ color: 0x3a4670, fog: false });
  const z = -560;
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(4, 8, 190, 10), dark); shaft.position.set(0, 95, z); scene.add(shaft);
  const cabin = new THREE.Mesh(new THREE.CylinderGeometry(15, 9, 26, 14), dark); cabin.position.set(0, 190, z); scene.add(cabin);
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(15.2, 15.2, 5, 14), new THREE.MeshBasicMaterial({ color: 0xffd27a, fog: false }));
  ring.position.set(0, 192, z); scene.add(ring);
  const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 2.4, 130, 6), dark); ant.position.set(0, 257, z); scene.add(ant);
  const red = new THREE.Mesh(new THREE.SphereGeometry(3.2, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff2a2a, fog: false }));
  red.position.set(0, 322, z); scene.add(red);
  return red;
})();

/* ---- lamps ---- */
const glowTex = canvasTex(128, 128, (g, w, h) => {
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,180,90,.9)'); gr.addColorStop(0.25, 'rgba(255,160,70,.35)'); gr.addColorStop(1, 'rgba(255,140,50,0)');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
});
function addLamp(x, z, real) {
  const y = gh(x, z);
  box(0.16, 6.4, 0.16, 0x2b2f38, x, y + 3.2, z);
  box(0.12, 0.12, 1.1, 0x2b2f38, x, y + 6.4, z + 0.5);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffc27a }));
  head.position.set(x, y + 6.25, z + 1.0); scene.add(head);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
  halo.scale.set(5, 5, 1); halo.position.copy(head.position); scene.add(halo);
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(24, 24), new THREE.MeshBasicMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.7 }));
  pool.rotation.x = -Math.PI / 2; pool.position.set(x, y + 0.12, z + 1.0); scene.add(pool);
  if (real) { const l = new THREE.PointLight(0xffa850, 90, 0, 2); l.position.set(x, y + 6, z + 1); scene.add(l); }
  circles.push([x, z, 0.35]);
}
[[-20, -18, 1], [20, -18, 1], [-22, 12, 1], [22, 12, 1], [0, -8, 0], [0, 26, 0]].forEach((l) => addLamp(l[0], l[1], l[2]));

/* ---- entrances ---- */
const doors = [
  { x: -22, z: -29.7, rot: 0 }, { x: 22, z: -29.7, rot: 0 },
  { x: -33.7, z: 8, rot: Math.PI / 2 }, { x: 33.7, z: -6, rot: -Math.PI / 2 },
];
doors.forEach((d) => {
  const g = new THREE.Group(); g.position.set(d.x, gh(d.x, d.z), d.z); g.rotation.y = d.rot; scene.add(g);
  box(1.9, 2.3, 0.2, 0x3a2a22, 0, 1.15, 0.05, g);
  box(1.6, 1.9, 0.05, 0x4b3a2e, 0, 1.1, 0.17, g);
  box(3.0, 0.18, 1.4, 0xb9c4d8, 0, 2.7, 0.65, g);
  box(0.12, 2.6, 0.12, 0x4a4f5a, -1.4, 1.3, 1.25, g);
  box(0.12, 2.6, 0.12, 0x4a4f5a, 1.4, 1.3, 1.25, g);
  const lamp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
  lamp.scale.set(3.2, 3.2, 1); lamp.position.set(0, 2.45, 0.7); g.add(lamp);
  const step = box(2.6, 0.2, 1.0, 0xdfe6f3, 0, 0.1, 0.7, g);
});

/* ---- props ---- */
// a drooping, uneven spruce tier: cone whose rim is wavy and sags in places
function tierGeo(r, h, wob, seed) {
  const geo = new THREE.ConeGeometry(r, h, 28, 4);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), y = p.getY(i), t = (h / 2 - y) / h; // 0 at tip, 1 at rim
    if (t <= 0.001) continue;
    const ang = Math.atan2(z, x);
    const f = 1 + wob * t * (0.6 * Math.sin(ang * 5 + seed) + 0.4 * Math.sin(ang * 9 + seed * 2.3));
    const droop = -wob * 0.9 * t * t * (0.5 + 0.5 * Math.sin(ang * 7 + seed * 1.7)) - 0.12 * h * t * t;
    p.setXYZ(i, x * f, y + droop, z * f);
  }
  geo.computeVertexNormals();
  return geo;
}
function fir(x, z, s = 1) {
  const g = new THREE.Group(); g.position.set(x, gh(x, z), z); g.scale.setScalar(s); g.rotation.set(rand(-0.03, 0.03), rand(0, TAU), rand(-0.03, 0.03)); scene.add(g);
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.28, 1.6, 10), lam(0x3b2a1f)); trunk.position.y = 0.8; g.add(trunk);
  const N = 7;
  for (let i = 0; i < N; i++) {
    const r = 2.1 - i * 0.28, h = 1.75 - i * 0.08, y = 0.9 + i * 0.85, seed = Math.random() * 10;
    const tone = new THREE.Color(0x1d4a34).offsetHSL(rand(-0.02, 0.02), 0, rand(-0.02, 0.04));
    const tier = new THREE.Mesh(tierGeo(r, h, 0.16, seed), lam(tone)); tier.position.y = y + h / 2; tier.rotation.y = rand(0, TAU); g.add(tier);
    const cap = new THREE.Mesh(tierGeo(r * 0.8, h * 0.62, 0.22, seed + 3), lam(0xe9f0fc)); cap.position.y = y + h * 0.5 + h * 0.62 / 2 - 0.05; cap.rotation.y = tier.rotation.y + rand(-0.3, 0.3); g.add(cap);
  }
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.7, 8), lam(0x1d4a34)); tip.position.y = 0.9 + N * 0.85 + 0.15; g.add(tip);
  circles.push([x, z, 0.7 * s]);
}
[[8, -15, 1.2], [-10, 5, 1], [26, -12, 1.3], [-28, -20, 1.1], [29, 18, 1], [-29, 24, 1.2], [4, -24, 0.9]].forEach((f) => fir(...f));

// slide
{
  const g = new THREE.Group(); g.position.set(14, gh(14, -8), -8); scene.add(g);
  const paint = 0xc2453a, metal = 0x6b7280;
  box(1.2, 0.08, 1.2, 0x8a6a3a, 0, 2.0, 0, g);
  [[-0.55, -0.55], [0.55, -0.55], [-0.55, 0.55], [0.55, 0.55]].forEach(([a, b]) => box(0.08, 2.0, 0.08, paint, a, 1.0, b, g));
  const ramp = box(0.9, 0.06, 3.4, metal, 0, 1.05, 2.3, g); ramp.rotation.x = 0.55;
  box(0.06, 0.25, 3.4, paint, -0.48, 1.12, 2.3, g).rotation.x = 0.55;
  box(0.06, 0.25, 3.4, paint, 0.48, 1.12, 2.3, g).rotation.x = 0.55;
  const lad = box(0.8, 0.06, 2.3, 0x8a6a3a, 0, 1.0, -1.3, g); lad.rotation.x = -0.85;
  circles.push([14, -8, 1.0], [14, -6.2, 0.9], [14, -4.8, 0.6], [14, -9.8, 0.6]);
}
// swings
const swings = [];
{
  const sx = 6, sz = 8, y0 = gh(sx, sz);
  const g = new THREE.Group(); g.position.set(sx, y0, sz); scene.add(g);
  const c = 0x4a6f9a;
  for (const dx of [-1.8, 1.8]) for (const dz of [-0.7, 0.7]) {
    const leg = box(0.1, 2.7, 0.1, c, dx * 0.9, 1.25, dz * 1.0, g); leg.rotation.z = dx > 0 ? 0.12 : -0.12;
  }
  box(3.8, 0.12, 0.12, c, 0, 2.5, 0, g);
  for (const px of [-0.6, 0.6]) {
    const piv = new THREE.Group(); piv.position.set(px, 2.5, 0); g.add(piv);
    box(0.03, 1.9, 0.03, 0x222222, -0.18, -0.95, 0, piv); box(0.03, 1.9, 0.03, 0x222222, 0.18, -0.95, 0, piv);
    box(0.5, 0.06, 0.22, 0x8a5a2b, 0, -1.9, 0, piv);
    swings.push(piv);
  }
  circles.push([sx - 1.6, sz - 0.7, 0.3], [sx - 1.6, sz + 0.7, 0.3], [sx + 1.6, sz - 0.7, 0.3], [sx + 1.6, sz + 0.7, 0.3]);
}
const swingState = { amp: 0.15, x: 6, z: 8 };
// sandbox
{
  const x = -10, z = 18, y = gh(x, z);
  box(3.4, 0.35, 0.12, 0x7a5a38, x, y + 0.2, z - 1.6); box(3.4, 0.35, 0.12, 0x7a5a38, x, y + 0.2, z + 1.6);
  box(0.12, 0.35, 3.4, 0x7a5a38, x - 1.6, y + 0.2, z); box(0.12, 0.35, 3.4, 0x7a5a38, x + 1.6, y + 0.2, z);
  box(3.2, 0.22, 3.2, 0xe2eaf7, x, y + 0.2, z);
}
// carpet-beating frame (kovrovybivalka)
{
  const x = -27, z = -2, y = gh(x, z);
  box(0.14, 2.6, 0.14, 0x6a2f2a, x, y + 1.3, z - 1.6); box(0.14, 2.6, 0.14, 0x6a2f2a, x, y + 1.3, z + 1.6);
  box(0.12, 0.12, 3.4, 0x6a2f2a, x, y + 2.55, z);
  circles.push([x, z - 1.6, 0.25], [x, z + 1.6, 0.25]);
}
// cars (Lada + Moskvich)
function car(x, z, rot, color) {
  const g = new THREE.Group(); g.position.set(x, gh(x, z), z); g.rotation.y = rot; scene.add(g);
  box(1.6, 0.6, 4.0, color, 0, 0.65, 0, g);
  box(1.4, 0.5, 2.0, color, 0, 1.2, -0.1, g);
  box(1.3, 0.38, 1.8, 0x1c2230, 0, 1.2, -0.1, g);
  box(1.62, 0.12, 4.02, 0x15171c, 0, 0.35, 0, g);
  [[-0.8, 1.2], [0.8, 1.2], [-0.8, -1.2], [0.8, -1.2]].forEach(([a, b]) => { const w = box(0.2, 0.6, 0.6, 0x111111, a, 0.3, b, g); });
  box(1.4, 0.18, 3.6, 0xdbe4f4, 0, 1.52, -0.1, g); // snow on roof
  const s = Math.sin(rot), c = Math.cos(rot);
  for (const o of [-1.2, 0, 1.2]) circles.push([x + s * o, z + c * o, 0.95]);
}
car(-29, 14, 0.05, 0x8b2c2c); car(29, -14, -0.1, 0x3c5c8a); car(-15, 30, Math.PI / 2, 0xb7b06a);
// snowman
{
  const x = -4, z = 14, y = gh(x, z), w = lam(0xf4f8ff);
  [[0.55, 0.5], [0.4, 1.2], [0.28, 1.8]].forEach(([r, yy]) => { const s = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), w); s.position.set(x, y + yy, z); scene.add(s); });
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.3, 6), lam(0xe8761a)); nose.rotation.x = Math.PI / 2; nose.position.set(x, y + 1.82, z + 0.32); scene.add(nose);
  box(0.4, 0.3, 0.4, 0x2a2018, x, y + 2.18, z);
  circles.push([x, z, 0.6]);
}
// garages
{
  const cols = [0x4a6b4f, 0x7a4b3a, 0x3f5a7a, 0x6b6b70, 0x8a6a3a, 0x5a4a6a];
  for (let i = 0; i < 12; i++) {
    const x = -29.7 + i * 5.4, c = cols[i % cols.length];
    box(5.0, 2.6, 5.5, c, x, 1.3, 38);
    box(4.2, 2.2, 0.1, new THREE.Color(c).multiplyScalar(0.7).getHex(), x, 1.1, 35.2);
    box(5.15, 0.28, 5.7, 0xdfe7f5, x, 2.72, 38);
    boxes.push([x - 2.5, x + 2.5, 35.2, 40.8, 2.9]);
  }
}
// bench by the NB entrance
{
  box(1.8, 0.08, 0.5, 0x6a4a2a, 18.5, 0.5, -28); box(1.8, 0.4, 0.06, 0x6a4a2a, 18.5, 0.8, -28.25);
  box(0.08, 0.5, 0.4, 0x222222, 17.8, 0.25, -28); box(0.08, 0.5, 0.4, 0x222222, 19.2, 0.25, -28);
  circles.push([18.5, -28, 1.0]);
}
// street sign
{
  const x = -31, z = 28;
  box(0.08, 3.0, 0.08, 0x33363e, x, 1.5, z);
  const tex = canvasTex(256, 96, (g, w, h) => {
    g.fillStyle = '#1f4f8f'; g.fillRect(0, 0, w, h); g.strokeStyle = '#fff'; g.lineWidth = 4; g.strokeRect(5, 5, w - 10, h - 10);
    g.fillStyle = '#fff'; g.font = 'bold 30px sans-serif'; g.textAlign = 'center'; g.fillText('MUSTAKIVI TEE', w / 2, 46); g.font = 'bold 26px sans-serif'; g.fillText('17', w / 2, 78);
  });
  const s = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.52), new THREE.MeshLambertMaterial({ map: tex, emissive: 0x223355, emissiveMap: tex }));
  s.position.set(x, 2.9, z + 0.06); scene.add(s);
  circles.push([x, z, 0.2]);
}

/* ---------------- characters ---------------- */
function makeHuman(o) {
  const g = new THREE.Group(); const mats = [];
  const M = (c) => { const m = lam(c); mats.push(m); return m; };
  const coat = M(o.coat), pants = M(o.pants || 0x232a3a), skin = M(0xefc2a4), hat = M(o.hat), boot = M(0x1c1c20);
  const fur = M(0xcfc4b0), scarf = M(o.scarf || 0xeeeeee), cheek = M(0xe58f84), dark = M(0x15171c), mitt = M(o.mitt || 0x7a2a2a);
  const add = (geo, mat, x, y, z, parent = g) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); parent.add(m); return m; };
  const fat = o.babushka ? 1.18 : 1;
  // torso: puffy winter coat
  const torso = add(new THREE.CapsuleGeometry(0.21, 0.3, 4, 12), coat, 0, 0.92, 0); torso.scale.set(fat, 1, 0.8);
  const hem = add(new THREE.CylinderGeometry(0.23, 0.25, 0.14, 14), coat, 0, 0.66, 0); hem.scale.set(fat, 1, 0.8);
  // limbs on pivots so they can swing
  const mkLeg = (px) => {
    const piv = new THREE.Group(); piv.position.set(px, 0.62, 0); g.add(piv);
    add(new THREE.CapsuleGeometry(0.085, 0.36, 3, 8), pants, 0, -0.27, 0, piv);
    const b = add(new THREE.SphereGeometry(0.1, 10, 8), boot, 0, -0.55, 0.04, piv); b.scale.set(1, 0.7, 1.5);
    return piv;
  };
  const mkArm = (px, side) => {
    const piv = new THREE.Group(); piv.position.set(px, 1.1, 0); g.add(piv);
    const a = add(new THREE.CapsuleGeometry(0.075, 0.28, 3, 8), coat, 0, -0.2, 0, piv); a.rotation.z = side * 0.12;
    add(new THREE.SphereGeometry(0.08, 8, 8), mitt, side * 0.05, -0.43, 0, piv);
    return piv;
  };
  const legL = mkLeg(-0.11), legR = mkLeg(0.11), armL = mkArm(-0.3 * fat, 1), armR = mkArm(0.3 * fat, -1);
  // scarf, head, face
  const sc = add(new THREE.TorusGeometry(0.14, 0.055, 8, 16), scarf, 0, 1.2, 0.01); sc.rotation.x = Math.PI / 2; sc.scale.set(fat, 1, 1);
  const head = add(new THREE.SphereGeometry(0.19, 16, 12), skin, 0, 1.38, 0);
  for (const x of [-0.07, 0.07]) {
    const e = add(new THREE.SphereGeometry(0.022, 6, 6), dark, x, 1.4, 0.172);
    const c = add(new THREE.SphereGeometry(0.035, 8, 6), cheek, x * 1.6, 1.34, 0.15); c.scale.z = 0.5;
  }
  add(new THREE.SphereGeometry(0.028, 6, 6), cheek, 0, 1.365, 0.19);
  if (o.babushka) { // headscarf with a knot
    add(new THREE.SphereGeometry(0.215, 14, 10, 0, TAU, 0, Math.PI * 0.62), hat, 0, 1.385, -0.015);
    add(new THREE.SphereGeometry(0.06, 8, 6), hat, 0, 1.24, -0.16);
  } else { // ushanka: dome, fur band, ear flaps
    add(new THREE.SphereGeometry(0.205, 14, 8, 0, TAU, 0, Math.PI / 2), hat, 0, 1.42, 0);
    const band = add(new THREE.TorusGeometry(0.2, 0.05, 8, 18), fur, 0, 1.42, 0); band.rotation.x = Math.PI / 2;
    for (const x of [-0.2, 0.2]) { const f = add(new THREE.CapsuleGeometry(0.055, 0.1, 3, 8), hat, x, 1.31, 0); f.scale.set(0.8, 1, 1.1); }
  }
  if (o.bag) { add(new THREE.BoxGeometry(0.2, 0.26, 0.1), M(0x7a5a2a), 0.42, 0.52, 0.1); }
  g.scale.setScalar(o.scale || 1);
  g.userData = { legL, legR, armL, armR, mats, coat };
  scene.add(g);
  return g;
}

const KID_STYLE = [
  { coat: 0xc03a2f, hat: 0x3a3a40, scarf: 0xf0f0f0, color: '#e5584a' },
  { coat: 0x2e63b8, hat: 0x8a8f99, scarf: 0xe8c43a, color: '#5b8fe0' },
  { coat: 0x3f9a58, hat: 0x6a4a2a, scarf: 0xc03a2f, color: '#59c477' },
  { coat: 0xe0a02a, hat: 0x2c3a5a, scarf: 0x3f6aa0, color: '#f0b940' },
];

/* ---------------- state ---------------- */
const S = {
  mode: 'challenge', running: false, paused: false, over: false,
  balls: 20, kids: [], proj: [], parts: [], time: 0, cool: 0, out: 0, endTimer: 0,
};
const P = { pos: new THREE.Vector3(0, 0, 22), vel: new THREE.Vector2(), slide: new THREE.Vector2(), vy: 0, grounded: true, yaw: 0, pitch: 0, step: 0, bob: 0, throwAnim: 0 };
const keys = {};
let mouseDown = false;
const isTouch = window.matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
if (isTouch) document.body.classList.add('touch');
const touch = { x: 0, y: 0, run: false, throw: false, jump: false };

/* ---- first-person hand ---- */
const hand = new THREE.Group();
{
  const sleeve = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.13, 0.6), lam(0x2e63b8)); sleeve.position.set(0.02, -0.07, 0.32); sleeve.rotation.x = -0.15;
  const mitten = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), lam(0x9a2a2a)); mitten.scale.set(1, 0.8, 1.35); mitten.position.set(0, -0.03, 0.02);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 10), new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x556080 }));
  ball.position.set(0, 0.06, -0.07);
  hand.add(sleeve, mitten, ball); hand.position.set(0.36, -0.34, -0.7); hand.rotation.x = 0.15; hand.scale.setScalar(0.42);
  camera.add(hand); hand.visible = false;
}

/* ---------------- audio ---------------- */
let AC = null, master, musicGain, noiseBuf, musicOn = true, musicTimer = null;
function initAudio() {
  if (AC) { if (AC.state === 'suspended') AC.resume(); return; }
  try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
  master = AC.createGain(); master.gain.value = 0.9; master.connect(AC.destination);
  noiseBuf = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate);
  const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  // wind
  const src = AC.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
  const lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420;
  const wg = AC.createGain(); wg.gain.value = 0.07;
  const lfo = AC.createOscillator(); lfo.frequency.value = 0.09; const lg = AC.createGain(); lg.gain.value = 0.04; lfo.connect(lg); lg.connect(wg.gain); lfo.start();
  src.connect(lp); lp.connect(wg); wg.connect(master); src.start();
  // music bus: gentle music-box with echo
  musicGain = AC.createGain(); musicGain.gain.value = musicOn ? 0.22 : 0;
  const dl = AC.createDelay(1); dl.delayTime.value = 0.46; const fb = AC.createGain(); fb.gain.value = 0.38;
  const tone = AC.createBiquadFilter(); tone.type = 'lowpass'; tone.frequency.value = 2600;
  musicGain.connect(master); musicGain.connect(dl); dl.connect(tone); tone.connect(fb); fb.connect(dl); tone.connect(master);
  startMusic();
}
function burst(o) {
  if (!AC) return;
  const t = AC.currentTime, s = AC.createBufferSource(); s.buffer = noiseBuf; s.playbackRate.value = rand(0.8, 1.2);
  const f = AC.createBiquadFilter(); f.type = o.type || 'bandpass'; f.frequency.setValueAtTime(o.freq, t); f.Q.value = o.q || 1;
  if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, t + o.dur);
  const g = AC.createGain(); g.gain.setValueAtTime(o.vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + o.dur);
  s.connect(f); f.connect(g); g.connect(master); s.start(t, Math.random(), o.dur + 0.05);
}
function tone(freq, dur, vol, type = 'sine', to = 0, dest = null, when = 0) {
  if (!AC) return;
  const t = AC.currentTime + when, o = AC.createOscillator(); o.type = type; o.frequency.setValueAtTime(freq, t);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
  const g = AC.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(dest || master); o.start(t); o.stop(t + dur + 0.05);
}
const sfx = {
  step: () => burst({ freq: rand(1400, 2200), q: 1.2, dur: 0.09, vol: 0.12 }),
  throw: () => burst({ freq: 600, to: 2400, q: 0.8, dur: 0.18, vol: 0.18 }),
  splat: () => burst({ freq: 1800, to: 500, q: 0.6, dur: 0.16, vol: 0.2 }),
  thud: () => { tone(140, 0.18, 0.35, 'sine', 50); burst({ freq: 900, q: 0.7, dur: 0.12, vol: 0.25 }); },
  yelp: () => { const f = rand(520, 900); tone(f, 0.22, 0.14, 'triangle', f * 0.55); },
  bark: () => { tone(260, 0.12, 0.16, 'sawtooth', 160); burst({ freq: 700, q: 2, dur: 0.1, vol: 0.1 }); },
  granny: () => { tone(300, 0.35, 0.14, 'triangle', 220); tone(340, 0.3, 0.1, 'triangle', 250, null, 0.18); },
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.5, 0.15, 'triangle', 0, null, i * 0.14)),
  lose: () => [392, 330, 262].forEach((f, i) => tone(f, 0.6, 0.15, 'triangle', 0, null, i * 0.2)),
  kick: () => { tone(110, 0.12, 0.3, 'sine', 60); burst({ freq: 500, q: 1, dur: 0.06, vol: 0.15 }); },
};
const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
function startMusic() {
  const chords = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]]; // Am F C G
  const pent = [69, 72, 74, 76, 79, 81, 76, 72];
  let step = 0, next = AC.currentTime + 0.5, mel = 3;
  const bpm = 64, eighth = 60 / bpm / 2;
  clearInterval(musicTimer);
  musicTimer = setInterval(() => {
    if (!AC) return;
    while (next < AC.currentTime + 0.3) {
      const ch = chords[Math.floor(step / 8) % 4], pat = [0, 1, 2, 1, 0, 1, 2, 1][step % 8];
      const f = mtof(ch[pat] + 12), when = Math.max(0, next - AC.currentTime);
      tone(f, 1.6, 0.16, 'sine', 0, musicGain, when); tone(f * 2, 0.5, 0.05, 'triangle', 0, musicGain, when);
      if (step % 8 === 0) tone(mtof(ch[0] - 12), 2.4, 0.2, 'sine', 0, musicGain, when);
      if (Math.random() < 0.3) { mel = clamp(mel + (Math.random() < 0.5 ? -1 : 1) * Math.ceil(Math.random() * 2), 0, pent.length - 1); tone(mtof(pent[mel] + 12), 1.4, 0.1, 'sine', 0, musicGain, when + eighth * 0.5); }
      next += eighth; step++;
    }
  }, 60);
}
function toggleMusic() { musicOn = !musicOn; if (musicGain) musicGain.gain.value = musicOn ? 0.22 : 0; }

/* ---------------- falling snow ---------------- */
const SNOW_N = 2400, SB = { x: 70, y: 26, z: 70 };
const snowPos = new Float32Array(SNOW_N * 3), snowVel = new Float32Array(SNOW_N);
for (let i = 0; i < SNOW_N; i++) { snowPos[i * 3] = rand(-35, 35); snowPos[i * 3 + 1] = rand(0, SB.y); snowPos[i * 3 + 2] = rand(-35, 35); snowVel[i] = rand(0.7, 1.6); }
const snowGeo = new THREE.BufferGeometry(); snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
const snowDot = canvasTex(32, 32, (g) => { const r = g.createRadialGradient(16, 16, 0, 16, 16, 16); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 32, 32); });
const snow = new THREE.Points(snowGeo, new THREE.PointsMaterial({ map: snowDot, size: 0.16, transparent: true, depthWrite: false, opacity: 0.9 }));
snow.frustumCulled = false; scene.add(snow);
function updateSnow(dt, t) {
  const cx = camera.position.x, cy = camera.position.y, cz = camera.position.z;
  const wind = Math.sin(t * 0.2) * 0.6 + 0.5;
  for (let i = 0; i < SNOW_N; i++) {
    let x = snowPos[i * 3], y = snowPos[i * 3 + 1], z = snowPos[i * 3 + 2];
    y -= snowVel[i] * dt; x += (wind + Math.sin(t + i) * 0.25) * dt;
    if (y < cy - 5) y += SB.y;
    x = ((x - cx + SB.x / 2) % SB.x + SB.x) % SB.x - SB.x / 2 + cx;
    z = ((z - cz + SB.z / 2) % SB.z + SB.z) % SB.z - SB.z / 2 + cz;
    snowPos[i * 3] = x; snowPos[i * 3 + 1] = y; snowPos[i * 3 + 2] = z;
  }
  snowGeo.attributes.position.needsUpdate = true;
}

/* ---------------- collisions ---------------- */
const BOUNDS = { minx: -32.4, maxx: 32.4, minz: -28.8, maxz: 33 };
function resolve(p, r) { // p has x,z
  for (const b of boxes) {
    const cx = clamp(p.x, b[0], b[1]), cz = clamp(p.z, b[2], b[3]);
    const dx = p.x - cx, dz = p.z - cz, d2 = dx * dx + dz * dz;
    if (d2 < r * r && d2 > 1e-8) { const d = Math.sqrt(d2), k = (r - d) / d; p.x += dx * k; p.z += dz * k; }
  }
  for (const c of circles) {
    const dx = p.x - c[0], dz = p.z - c[1], rr = r + c[2], d2 = dx * dx + dz * dz;
    if (d2 < rr * rr && d2 > 1e-8) { const d = Math.sqrt(d2), k = (rr - d) / d; p.x += dx * k; p.z += dz * k; }
  }
  p.x = clamp(p.x, BOUNDS.minx, BOUNDS.maxx); p.z = clamp(p.z, BOUNDS.minz, BOUNDS.maxz);
}

/* ---------------- HUD ---------------- */
function subtitle(text, dur = 2.6) {
  const el = $('sub'); el.textContent = text; el.classList.add('on');
  clearTimeout(subtitle.t); subtitle.t = setTimeout(() => el.classList.remove('on'), dur * 1000);
}
function hudKids() {
  const names = T[lang].names;
  $('kids').innerHTML = S.kids.map((k, i) => {
    const pips = '●'.repeat(Math.min(k.hits, 3)) + '○'.repeat(Math.max(0, 3 - k.hits));
    return `<div class="row${k.state !== 'play' ? ' out' : ''}"><span class="dot" style="background:${KID_STYLE[i].color}"></span>${names[i]}<span class="pips">${pips}</span></div>`;
  }).join('');
}
function hudBalls() {
  $('ballsN').textContent = S.mode === 'challenge' ? S.balls : '∞';
}
function flash(a) { const f = $('flash'); f.style.transition = 'none'; f.style.opacity = a; requestAnimationFrame(() => { f.style.transition = 'opacity .5s'; f.style.opacity = 0; }); }

/* ---------------- entities ---------------- */
const splatGeo = new THREE.SphereGeometry(0.05, 5, 4), splatMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
function splat(pos, n = 8) {
  sfx.splat();
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(splatGeo, splatMat); m.position.copy(pos); scene.add(m);
    S.parts.push({ m, v: new THREE.Vector3(rand(-2, 2), rand(1, 3.5), rand(-2, 2)), life: rand(0.35, 0.7) });
  }
}
const ballGeo = new THREE.SphereGeometry(0.1, 8, 6), ballMat = new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x6a7899 });
function spawnBall(owner, from, vel) {
  const m = new THREE.Mesh(ballGeo, ballMat); m.position.copy(from); scene.add(m);
  S.proj.push({ owner, m, v: vel.clone(), life: 5 });
}
const GRAV = 11;
function aimVelocity(from, to, speed) {
  const d = to.clone().sub(from), dist = d.length(), t = dist / speed;
  const v = d.normalize().multiplyScalar(speed); v.y += 0.5 * GRAV * t; return v;
}

function makeKid(i) {
  const st = KID_STYLE[i], mesh = makeHuman({ coat: st.coat, hat: st.hat, scarf: st.scarf, scale: 1.05 });
  const k = { i, m: mesh, hits: 0, state: 'play', target: new THREE.Vector3(), retarget: 0, speed: rand(2.5, 3.3), phase: Math.random() * 6, flash: 0, dodge: 0, dodgeDir: 1, nextThrow: rand(4, 9), armT: 0, face: 0, door: null };
  return k;
}
const KID_START = [[10, 0, -3], [17, 0, -2], [-3, 0, -14], [-22, 0, 2]];
const dogs = [], granny = {};
function makeDog() {
  const g = new THREE.Group(); scene.add(g);
  const col = [0x9a7448, 0x34343a][dogs.length % 2], light = [0xd2b88c, 0x6a6a72][dogs.length % 2];
  const fur = lam(col), pale = lam(light), dark = lam(0x14151a);
  const add = (geo, mat, x, y, z, parent = g) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); parent.add(m); return m; };
  // dog faces +x
  const body = add(new THREE.CapsuleGeometry(0.15, 0.4, 4, 12), fur, 0, 0.46, 0); body.rotation.z = Math.PI / 2;
  add(new THREE.SphereGeometry(0.17, 12, 10), fur, 0.27, 0.5, 0).scale.set(1, 1.05, 0.95); // chest
  add(new THREE.SphereGeometry(0.15, 12, 10), pale, 0.05, 0.36, 0).scale.set(1.8, 0.5, 0.9); // belly
  const neck = add(new THREE.CapsuleGeometry(0.09, 0.12, 3, 8), fur, 0.42, 0.6, 0); neck.rotation.z = -0.9;
  add(new THREE.SphereGeometry(0.13, 12, 10), fur, 0.52, 0.68, 0); // head
  const snout = add(new THREE.CapsuleGeometry(0.06, 0.08, 3, 8), pale, 0.65, 0.65, 0); snout.rotation.z = Math.PI / 2 + 0.2;
  add(new THREE.SphereGeometry(0.03, 8, 6), dark, 0.72, 0.665, 0);
  for (const z of [-0.07, 0.07]) {
    add(new THREE.SphereGeometry(0.018, 6, 6), dark, 0.62, 0.72, z * 1.1);
    const ear = add(new THREE.CapsuleGeometry(0.035, 0.09, 3, 6), dark.clone ? lam(col === 0x9a7448 ? 0x6a4a2a : 0x1c1c20) : fur, 0.47, 0.76, z * 1.9); ear.rotation.x = z > 0 ? 0.5 : -0.5; ear.rotation.z = 0.25;
  }
  const tailPiv = new THREE.Group(); tailPiv.position.set(-0.36, 0.55, 0); g.add(tailPiv);
  const tail = add(new THREE.CapsuleGeometry(0.035, 0.22, 3, 6), fur, -0.08, 0.08, 0, tailPiv); tail.rotation.z = 0.8;
  const legs = [];
  for (const [lx, lz, ph] of [[0.26, -0.09, 0], [0.26, 0.09, Math.PI], [-0.24, -0.09, Math.PI], [-0.24, 0.09, 0]]) {
    const piv = new THREE.Group(); piv.position.set(lx, 0.38, lz); g.add(piv);
    add(new THREE.CapsuleGeometry(0.04, 0.2, 3, 6), fur, 0, -0.17, 0, piv);
    add(new THREE.SphereGeometry(0.05, 8, 6), pale, 0.015, -0.34, 0, piv).scale.set(1.3, 0.7, 1);
    legs.push({ piv, ph });
  }
  return { m: g, target: new THREE.Vector3(), wait: 0, phase: 0, legs, tail: tailPiv };
}
function makeGranny() {
  granny.m = makeHuman({ coat: 0x3a5a46, hat: 0x8a2630, babushka: true, scarf: 0xb59a6a, scale: 1.12, bag: true, pants: 0x30303a });
  granny.state = 'inside'; granny.timer = 10; granny.target = new THREE.Vector3(); granny.m.visible = false; granny.phase = 0;
  granny.door = doors[1];
}

function pickKidTarget(k) {
  for (let n = 0; n < 12; n++) {
    const x = rand(-28, 28), z = rand(-24, 28);
    if (Math.hypot(x - P.pos.x, z - P.pos.z) > 7 && !(x > -24 && x < -10 && z > -16 && z < 0)) { k.target.set(x, 0, z); break; }
  }
  k.retarget = rand(2, 5);
}

function clearWorld() {
  for (const k of S.kids) scene.remove(k.m);
  for (const p of S.proj) scene.remove(p.m);
  for (const p of S.parts) scene.remove(p.m);
  S.kids = []; S.proj = []; S.parts = [];
}
function resetGame(mode) {
  clearWorld();
  S.mode = mode; S.balls = 20; S.out = 0; S.over = false; S.paused = false; S.cool = 0; S.endTimer = 0; S.time = 0;
  for (let i = 0; i < 4; i++) {
    const k = makeKid(i); k.m.position.set(KID_START[i][0], 0, KID_START[i][2]); pickKidTarget(k); S.kids.push(k);
  }
  P.pos.set(0, gh(0, 22), 22); P.vel.set(0, 0); P.slide.set(0, 0); P.vy = 0; P.yaw = 0; P.pitch = 0; P.grounded = true;
  granny.state = 'inside'; granny.timer = 12; granny.m.visible = false;
  hudKids(); hudBalls();
}

/* ---------------- player ---------------- */
function updatePlayer(dt) {
  const fw = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0) + touch.y;
  const st = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0) + touch.x;
  let ix = st, iz = fw; const len = Math.hypot(ix, iz); if (len > 1) { ix /= len; iz /= len; }
  const run = keys.ShiftLeft || keys.ShiftRight || touch.run;
  const speed = run ? 7.2 : 4.4;
  const sy = Math.sin(P.yaw), cy = Math.cos(P.yaw);
  const wx = (-sy) * iz + cy * ix, wz = (-cy) * iz + (-sy) * ix;
  const k = Math.min(1, dt * (P.grounded ? 11 : 2.2));
  P.vel.x += (wx * speed - P.vel.x) * k; P.vel.y += (wz * speed - P.vel.y) * k;

  // slope sliding on the hill
  const eps = 0.5, gx = (gh(P.pos.x + eps, P.pos.z) - gh(P.pos.x - eps, P.pos.z)) / (2 * eps), gz = (gh(P.pos.x, P.pos.z + eps) - gh(P.pos.x, P.pos.z - eps)) / (2 * eps);
  const slope = Math.hypot(gx, gz);
  if (P.grounded && slope > 0.12) { P.slide.x -= gx * 26 * dt; P.slide.y -= gz * 26 * dt; P.slide.multiplyScalar(Math.exp(-dt * 0.45)); }
  else P.slide.multiplyScalar(Math.exp(-dt * (P.grounded ? 3 : 0.3)));
  if (P.slide.length() > 10) P.slide.setLength(10);

  const ox = P.pos.x, oz = P.pos.z;
  P.pos.x += (P.vel.x + P.slide.x) * dt; P.pos.z += (P.vel.y + P.slide.y) * dt;
  resolve(P.pos, 0.38);

  // vertical
  if ((keys.Space || touch.jump) && P.grounded) { P.vy = 5.2; P.grounded = false; }
  const g0 = gh(P.pos.x, P.pos.z);
  if (!P.grounded) { P.vy -= 14 * dt; P.pos.y += P.vy * dt; if (P.pos.y <= g0 && P.vy <= 0) { P.pos.y = g0; P.vy = 0; P.grounded = true; } }
  else { if (P.pos.y - g0 > 0.35) P.grounded = false; else P.pos.y = g0; }

  // footsteps + bob
  const moved = Math.hypot(P.pos.x - ox, P.pos.z - oz);
  if (P.grounded && moved > 0.001) {
    P.step += moved; P.bob += moved * 2.6;
    if (P.step > (run ? 1.7 : 1.2)) { P.step = 0; if (slope < 0.12 || P.slide.length() < 2) sfx.step(); }
  }
  // throwing
  S.cool -= dt;
  if ((mouseDown || touch.throw) && !S.over) throwBall();
  P.throwAnim = Math.max(0, P.throwAnim - dt * 4);

  camera.position.set(P.pos.x, P.pos.y + 1.35 + Math.sin(P.bob) * 0.025 * (P.grounded ? 1 : 0), P.pos.z);
  camera.rotation.set(P.pitch, P.yaw, 0);
  const t = P.throwAnim;
  hand.position.set(0.36 - t * 0.06, -0.34 + Math.sin(t * Math.PI) * 0.12, -0.7 - Math.sin(t * Math.PI) * 0.25);
  hand.rotation.x = 0.2 + t * 0.9;
}
function throwBall() {
  if (S.cool > 0) return;
  if (S.mode === 'challenge' && S.balls <= 0) return;
  S.cool = 0.38; P.throwAnim = 1;
  if (S.mode === 'challenge') { S.balls--; hudBalls(); }
  const dir = new THREE.Vector3(); camera.getWorldDirection(dir);
  const from = camera.position.clone().addScaledVector(dir, 0.5); from.y -= 0.12;
  const v = dir.clone().multiplyScalar(21); v.x += (P.vel.x + P.slide.x) * 0.25; v.z += (P.vel.y + P.slide.y) * 0.25; v.y += 1.4;
  spawnBall('p', from, v); sfx.throw();
}

function kickOrPush() {
  const d = Math.hypot(ball.pos.x - P.pos.x, ball.pos.z - P.pos.z);
  if (d < 2.6) {
    const dir = new THREE.Vector3(); camera.getWorldDirection(dir);
    ball.vel.set(dir.x * 9, 3 + Math.max(0, dir.y) * 4, dir.z * 9); sfx.kick(); return;
  }
  if (Math.hypot(swingState.x - P.pos.x, swingState.z - P.pos.z) < 4) swingState.amp = Math.min(0.9, swingState.amp + 0.35);
}

/* ---------------- football ---------------- */
const ball = { pos: new THREE.Vector3(3, 0.22, 12), vel: new THREE.Vector3(), m: null };
{
  const tex = canvasTex(64, 32, (g, w, h) => { g.fillStyle = '#f2f2f2'; g.fillRect(0, 0, w, h); g.fillStyle = '#222'; for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(5 + i * 11, 8 + (i % 2) * 14, 4.5, 0, TAU); g.fill(); } });
  ball.m = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), new THREE.MeshLambertMaterial({ map: tex })); scene.add(ball.m);
}
function updateBall(dt) {
  const b = ball, g0 = gh(b.pos.x, b.pos.z) + 0.22;
  b.vel.y -= 14 * dt; b.pos.addScaledVector(b.vel, dt);
  if (b.pos.y < g0) { b.pos.y = g0; if (b.vel.y < -1) b.vel.y *= -0.45; else b.vel.y = 0; b.vel.x *= 0.9; b.vel.z *= 0.9; }
  const fr = Math.exp(-dt * (b.pos.y <= g0 + 0.01 ? 1.6 : 0.1)); b.vel.x *= fr; b.vel.z *= fr;
  const p = { x: b.pos.x, z: b.pos.z }; resolve(p, 0.22);
  if (Math.abs(p.x - b.pos.x) > 1e-4) b.vel.x *= -0.5; if (Math.abs(p.z - b.pos.z) > 1e-4) b.vel.z *= -0.5;
  b.pos.x = p.x; b.pos.z = p.z; b.m.position.copy(b.pos);
  b.m.rotation.x += b.vel.z * dt * 4; b.m.rotation.z -= b.vel.x * dt * 4;
}

/* ---------------- NPCs ---------------- */
function animWalk(m, phase, amt) {
  const u = m.userData; const s = Math.sin(phase) * 0.8 * amt;
  u.legL.rotation.x = s; u.legR.rotation.x = -s; u.armL.rotation.x = -s * 0.8; u.armR.rotation.x = s * 0.8;
}
function moveNPC(m, target, speed, dt, r) {
  const p = m.position, dx = target.x - p.x, dz = target.z - p.z, d = Math.hypot(dx, dz);
  if (d > 0.05) { const s = Math.min(speed * dt, d); p.x += dx / d * s; p.z += dz / d * s; }
  return d;
}

function updateKids(dt) {
  const eye = camera.position;
  for (const k of S.kids) {
    if (k.state === 'gone') continue;
    const p = k.m.position, u = k.m.userData;
    k.flash = Math.max(0, k.flash - dt * 3.5); u.coat.emissive.setScalar(k.flash * 0.7);
    k.armT = Math.max(0, k.armT - dt * 3);
    let speed = k.speed, moving = true;
    if (k.state === 'flee') {
      const d = moveNPC(k.m, k.door, 6.2, dt, 0.4); speed = 6.2;
      if (d < 0.9) { k.state = 'gone'; k.m.visible = false; S.out++; hudKids(); subtitle(tr('home', { n: T[lang].names[k.i] })); }
      k.face = Math.atan2(k.door.x - p.x, k.door.z - p.z);
    } else {
      k.retarget -= dt;
      if (k.retarget <= 0 || Math.hypot(k.target.x - p.x, k.target.z - p.z) < 0.8) pickKidTarget(k);
      // dodge incoming snowballs
      k.dodge -= dt;
      if (k.dodge <= 0 && !window.__nododge) for (const b of S.proj) {
        if (b.owner !== 'p') continue;
        const rx = p.x - b.m.position.x, rz = p.z - b.m.position.z, dist = Math.hypot(rx, rz);
        if (dist < 7 && dist > 1.2 && (rx * b.v.x + rz * b.v.z) > 0) {
          const cross = (rx * b.v.z - rz * b.v.x) / Math.hypot(b.v.x, b.v.z);
          if (Math.abs(cross) < 1.0 && Math.random() < 0.035 * 60 * dt) { k.dodge = 0.4; k.dodgeDir = cross > 0 ? 1 : -1; break; }
        }
      }
      moveNPC(k.m, k.target, speed, dt, 0.4);
      if (k.dodge > 0) { // sidestep perpendicular to the player's line
        const ax = p.x - eye.x, az = p.z - eye.z, al = Math.hypot(ax, az) || 1;
        p.x += (-az / al) * k.dodgeDir * 4.6 * dt; p.z += (ax / al) * k.dodgeDir * 4.6 * dt;
      }
      // throw back
      k.nextThrow -= dt;
      const dp = Math.hypot(p.x - eye.x, p.z - eye.z);
      if (k.nextThrow <= 0 && dp < 30) {
        k.nextThrow = rand(4.5, 9); k.armT = 1;
        const from = new THREE.Vector3(p.x, gh(p.x, p.z) + 1.25, p.z);
        const to = eye.clone(); to.x += rand(-0.9, 0.9); to.y += rand(-0.6, 0.2); to.z += rand(-0.9, 0.9);
        spawnBall('k', from, aimVelocity(from, to, 15)); sfx.throw();
      }
      k.face = k.armT > 0.4 ? Math.atan2(eye.x - p.x, eye.z - p.z) : Math.atan2(k.target.x - p.x, k.target.z - p.z);
    }
    resolve(p, 0.4);
    p.y = gh(p.x, p.z);
    k.phase += speed * dt * 3.4; animWalk(k.m, k.phase, 1);
    if (k.armT > 0) k.m.userData.armR.rotation.x = -2.4 * Math.sin(k.armT * Math.PI * 0.8);
    let da = k.face - k.m.rotation.y; da = Math.atan2(Math.sin(da), Math.cos(da)); k.m.rotation.y += da * Math.min(1, dt * 10);
  }
}

function updateGranny(dt) {
  const g = granny, m = g.m, p = m.position;
  if (g.state === 'inside') {
    g.timer -= dt;
    if (g.timer <= 0 && S.running) {
      g.state = 'out'; m.visible = true; p.set(g.door.x, 0, g.door.z + 0.6); p.y = gh(p.x, p.z);
      g.target.set(rand(14, 24), 0, rand(-23, -17)); subtitle(tr('granny')); sfx.granny();
    }
    return;
  }
  let moving = true;
  if (g.state === 'out') { if (moveNPC(m, g.target, 1.1, dt) < 0.4) { g.state = 'idle'; g.timer = rand(7, 12); } }
  else if (g.state === 'idle') { g.timer -= dt; moving = false; if (g.timer <= 0) g.state = 'back'; }
  else if (g.state === 'back') {
    if (moveNPC(m, { x: g.door.x, z: g.door.z + 0.6 }, 1.2, dt) < 0.4) { g.state = 'inside'; g.timer = rand(14, 26); m.visible = false; }
  }
  resolve(p, 0.4); p.y = gh(p.x, p.z);
  g.phase += dt * 3.2; animWalk(m, g.phase, moving ? 0.6 : 0);
  const tx = g.state === 'back' ? g.door.x : g.target.x, tz = g.state === 'back' ? g.door.z : g.target.z;
  if (moving) { let da = Math.atan2(tx - p.x, tz - p.z) - m.rotation.y; da = Math.atan2(Math.sin(da), Math.cos(da)); m.rotation.y += da * Math.min(1, dt * 6); }
}

function updateDogs(dt) {
  for (const d of dogs) {
    const p = d.m.position;
    d.tail.rotation.x = Math.sin(performance.now() * 0.02 + d.phase) * 0.5;
    if (d.wait > 0) { d.wait -= dt; d.legs.forEach((l) => { l.piv.rotation.z *= 0.85; }); continue; }
    const dist = moveNPC(d.m, d.target, 4.6, dt);
    if (dist < 0.6) { d.wait = rand(0.5, 3); d.target.set(rand(-30, 30), 0, rand(-26, 30)); }
    else d.m.rotation.y = Math.atan2(-(d.target.z - p.z), d.target.x - p.x);
    resolve(p, 0.4); d.phase += dt * 14; p.y = gh(p.x, p.z) + Math.abs(Math.sin(d.phase)) * 0.06;
    d.legs.forEach((l) => { l.piv.rotation.z = Math.sin(d.phase + l.ph) * 0.7; });
  }
}

/* ---------------- projectiles ---------------- */
function inCyl(pos, e, r, h) { const dx = pos.x - e.x, dz = pos.z - e.z; if (dx * dx + dz * dz > r * r) return false; const y0 = gh(e.x, e.z); return pos.y > y0 && pos.y < y0 + h; }
function removeProj(i) { scene.remove(S.proj[i].m); S.proj.splice(i, 1); }
function updateProj(dt) {
  for (let i = S.proj.length - 1; i >= 0; i--) {
    const b = S.proj[i], pos = b.m.position;
    b.v.y -= GRAV * dt; pos.addScaledVector(b.v, dt); b.life -= dt;
    let dead = b.life <= 0 || pos.y <= gh(pos.x, pos.z) + 0.06;
    if (!dead) for (const bx of boxes) if (pos.x > bx[0] && pos.x < bx[1] && pos.z > bx[2] && pos.z < bx[3] && pos.y < bx[4]) { dead = true; break; }
    if (b.owner === 'p') for (const k of S.kids) { const d = Math.hypot(pos.x - k.m.position.x, pos.z - k.m.position.z); const dy = pos.y - (k.m.position.y + 0.8); const dd = Math.hypot(d, dy); if (dd < (window.__minD ?? 1e9)) window.__minD = dd; }
    if (!dead && b.owner === 'p') {
      for (const k of S.kids) if (k.state === 'play' && inCyl(pos, k.m.position, 0.48, 1.6)) { hitKid(k, pos); dead = true; break; }
      if (!dead && granny.m.visible && inCyl(pos, granny.m.position, 0.5, 1.7)) {
        dead = true; splat(pos, 6); sfx.granny();
        if (S.mode === 'challenge') { S.balls = Math.max(0, S.balls - 3); hudBalls(); }
        subtitle(tr('grannyHit'), 3);
      }
      if (!dead) for (const d of dogs) if (inCyl(pos, d.m.position, 0.5, 0.9)) { sfx.bark(); dead = true; splat(pos, 5); break; }
    } else if (!dead && b.owner === 'k') {
      const dx = pos.x - camera.position.x, dz = pos.z - camera.position.z;
      if (dx * dx + dz * dz < 0.3 && Math.abs(pos.y - (camera.position.y - 0.25)) < 0.8) {
        dead = true; flash(0.85); sfx.thud(); subtitle(tr('hitMe'), 1.8); splat(pos, 4);
      }
    }
    if (dead) { if (pos.y <= gh(pos.x, pos.z) + 0.07 || b.life <= 0) splat(pos, 5); removeProj(i); }
  }
}
function hitKid(k, pos) {
  k.hits++; k.flash = 1; sfx.thud(); sfx.yelp(); splat(pos, 10);
  if (S.mode === 'challenge' && k.hits >= 3) {
    k.state = 'flee'; k.door = doors.reduce((best, d) => (Math.hypot(d.x - k.m.position.x, d.z - k.m.position.z) < Math.hypot(best.x - k.m.position.x, best.z - k.m.position.z) ? d : best));
    k.door = { x: k.door.x + Math.sin(k.door.rot) * 0.8, z: k.door.z + Math.cos(k.door.rot) * 0.8 };
  }
  hudKids();
}
function updateParts(dt) {
  for (let i = S.parts.length - 1; i >= 0; i--) {
    const p = S.parts[i]; p.v.y -= 9 * dt; p.m.position.addScaledVector(p.v, dt); p.life -= dt;
    if (p.life <= 0) { scene.remove(p.m); S.parts.splice(i, 1); }
  }
}

/* ---------------- swings ---------------- */
function updateSwings(dt, t) {
  swingState.amp = Math.max(0.1, swingState.amp - dt * 0.05);
  swings.forEach((s, i) => { s.rotation.x = swingState.amp * Math.sin(t * 2.3 + i * 0.25); });
}

/* ---------------- end conditions ---------------- */
function endGame(win) {
  S.over = true;
  if (document.pointerLockElement) document.exitPointerLock();
  win ? sfx.win() : sfx.lose();
  showMenu(win ? tr('win') + '  ' + tr('winSub', { n: S.balls }) : tr('lose'), 'end');
}
function checkEnd(dt) {
  if (S.mode !== 'challenge' || S.over) return;
  if (S.kids.every((k) => k.state === 'gone')) { S.endTimer += dt; if (S.endTimer > 0.8) endGame(true); return; }
  if (S.balls <= 0 && S.kids.some((k) => k.state === 'play') && !S.proj.some((p) => p.owner === 'p')) { S.endTimer += dt; if (S.endTimer > 1.6) endGame(false); } else S.endTimer = 0;
}

/* ---------------- menu / flow ---------------- */
const menu = $('menu');
function applyLang() {
  document.documentElement.lang = lang;
  $('title').textContent = tr('title'); document.title = tr('title');
  $('subtitle').textContent = tr('sub'); $('how').textContent = tr('how');
  $('ctrl').textContent = isTouch ? tr('ctrlTouch') : tr('ctrl');
  $('bPlay').textContent = menu.dataset.mode === 'end' ? tr('again') : tr('play');
  $('bFree').textContent = tr('free'); $('bResume').textContent = tr('resume'); $('bLang').textContent = '🌐 ' + tr('lang');
  $('ballsLbl').textContent = tr('balls');
  if (menu.dataset.mode === 'pause') $('msg').textContent = tr('paused');
  hudKids();
}
function showMenu(msg, mode) {
  menu.dataset.mode = mode || 'start'; $('msg').textContent = msg || '';
  $('bResume').classList.toggle('hide', mode !== 'pause');
  menu.classList.remove('hidden'); document.body.classList.remove('playing'); applyLang();
}
function hideMenu() { menu.classList.add('hidden'); document.body.classList.add('playing'); }
function lockPointer() { if (isTouch) return; try { const r = canvas.requestPointerLock(); if (r && r.catch) r.catch(() => {}); } catch (e) {} }
function begin(mode) {
  initAudio(); resetGame(mode); S.running = true; hand.visible = true; hideMenu(); $('hud').style.display = 'block';
  lockPointer();
}
$('bPlay').onclick = () => begin('challenge');
$('bFree').onclick = () => begin('free');
$('bResume').onclick = () => { initAudio(); S.paused = false; hideMenu(); lockPointer(); };
$('bLang').onclick = () => { const order = ['en', 'et', 'ru']; lang = order[(order.indexOf(lang) + 1) % 3]; try { localStorage.setItem('lang', lang); } catch (e) {} applyLang(); };
document.addEventListener('pointerlockchange', () => {
  if (document.pointerLockElement !== canvas && S.running && !S.over && !isTouch) { S.paused = true; showMenu(tr('paused'), 'pause'); }
});
function pauseTouch() { if (S.running && !S.over) { S.paused = true; showMenu(tr('paused'), 'pause'); } }

/* ---------------- input ---------------- */
addEventListener('keydown', (e) => {
  keys[e.code] = true;
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
  if (e.code === 'KeyE' && S.running && !S.paused && !e.repeat) kickOrPush();
  if (e.code === 'KeyB' && !e.repeat) toggleMusic();
});
addEventListener('keyup', (e) => { keys[e.code] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; mouseDown = false; });
document.addEventListener('mousemove', (e) => {
  if (document.pointerLockElement !== canvas || !S.running || S.paused) return;
  P.yaw -= e.movementX * 0.0022; P.pitch = clamp(P.pitch - e.movementY * 0.0022, -1.45, 1.45);
});
canvas.addEventListener('mousedown', (e) => { if (e.button === 0 && document.pointerLockElement === canvas) mouseDown = true; });
addEventListener('mouseup', (e) => { if (e.button === 0) mouseDown = false; });

// touch
let joyId = null, joyO = null, lookId = null, lookLast = null;
function isBtn(el) { return el && el.closest && el.closest('.tbtn'); }
addEventListener('touchstart', (e) => {
  if (!S.running || S.paused || isBtn(e.target) || !menu.classList.contains('hidden')) return;
  for (const t of e.changedTouches) {
    if (t.clientX < innerWidth / 2 && joyId === null) { joyId = t.identifier; joyO = { x: t.clientX, y: t.clientY }; }
    else if (t.clientX >= innerWidth / 2 && lookId === null) { lookId = t.identifier; lookLast = { x: t.clientX, y: t.clientY }; }
  }
}, { passive: true });
addEventListener('touchmove', (e) => {
  for (const t of e.changedTouches) {
    if (t.identifier === joyId) {
      let dx = (t.clientX - joyO.x) / 55, dy = (t.clientY - joyO.y) / 55; const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; }
      touch.x = dx; touch.y = -dy; touch.run = Math.min(1, l) > 0.9;
    } else if (t.identifier === lookId) {
      P.yaw -= (t.clientX - lookLast.x) * 0.0055; P.pitch = clamp(P.pitch - (t.clientY - lookLast.y) * 0.0055, -1.45, 1.45);
      lookLast = { x: t.clientX, y: t.clientY };
    }
  }
}, { passive: true });
const touchEnd = (e) => {
  for (const t of e.changedTouches) {
    if (t.identifier === joyId) { joyId = null; touch.x = touch.y = 0; touch.run = false; }
    if (t.identifier === lookId) lookId = null;
  }
};
addEventListener('touchend', touchEnd); addEventListener('touchcancel', touchEnd);
$('tThrow').addEventListener('touchstart', (e) => { e.preventDefault(); touch.throw = true; }, { passive: false });
$('tThrow').addEventListener('touchend', () => { touch.throw = false; });
$('tJump').addEventListener('touchstart', (e) => { e.preventDefault(); touch.jump = true; }, { passive: false });
$('tJump').addEventListener('touchend', () => { touch.jump = false; });

/* ---------------- main loop ---------------- */
for (let i = 0; i < 2; i++) { const d = makeDog(); d.m.position.set(rand(-20, 20), 0, rand(-10, 20)); d.target.set(rand(-25, 25), 0, rand(-20, 25)); dogs.push(d); }
makeGranny();
resetGame('challenge');
showMenu('', 'start');

let last = performance.now(), clock = 0;
function simStep(dt) {
  if (S.running && !S.paused && !S.over) {
    S.time += dt;
    updatePlayer(dt); updateKids(dt); updateGranny(dt); updateProj(dt); updateParts(dt); checkEnd(dt);
  }
  if (!S.running) { // idle camera for the title screen
    camera.position.set(0, gh(0, 22) + 1.5, 22); camera.rotation.set(0.05, Math.sin(clock * 0.15) * 0.7, 0);
    updateKids(dt);
  }
  if (!S.paused) { updateDogs(dt); updateBall(dt); updateSwings(dt, clock); updateSnow(dt, clock); }
}
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000); last = now; clock += dt;
  if (!window.__manual) simStep(dt);
  tvBeacon.material.color.setHex(Math.sin(clock * 2.2) > 0 ? 0xff2a2a : 0x4a1010);
  renderer.render(scene, camera);
}
requestAnimationFrame(frame);

// debug: ?auto=challenge|free&x=&z=&yaw=&pitch=
{
  const q = new URLSearchParams(location.search);
  if (q.get('auto')) {
    begin(q.get('auto')); if (q.has('x')) P.pos.x = +q.get('x'); if (q.has('z')) P.pos.z = +q.get('z');
    P.yaw = +(q.get('yaw') || 0); P.pitch = +(q.get('pitch') || 0); S.paused = false; S.running = true; hideMenu();
    if (q.has('dogs')) { dogs.forEach((d, i) => { d.m.position.set(P.pos.x + (i ? 1.2 : -0.8), 0, P.pos.z - 3.2 - i * 0.4); d.m.rotation.y = i ? 2.4 : 0.5; d.wait = 1e9; }); }
    if (q.has('still')) { S.kids.forEach((k) => { k.speed = 0; k.retarget = 1e9; k.nextThrow = 1e9; k.target.copy(k.m.position); }); window.__nododge = true; }
    if (q.has('bot')) { // auto-aim test bot
      if (q.get('bot') === 'still') { window.__nododge = true; S.kids.forEach((k) => { k.speed = 0; k.retarget = 1e9; k.nextThrow = 1e9; k.target.copy(k.m.position); }); }
      const dbg = document.createElement('div'); dbg.id = 'dbg'; dbg.style.display = 'none'; document.body.appendChild(dbg);
      window.__manual = true;
      setInterval(() => {
        for (let i = 0; i < 6; i++) { camera.updateMatrixWorld(); simStep(1 / 60); clock += 1 / 60; }
        let best = null, bd = 1e9;
        for (const k of S.kids) if (k.state === 'play') { const d = Math.hypot(k.m.position.x - P.pos.x, k.m.position.z - P.pos.z); if (d < bd) { bd = d; best = k; } }
        if (best) {
          const dx = best.m.position.x - P.pos.x, dz = best.m.position.z - P.pos.z, dy = gh(best.m.position.x, best.m.position.z) + 0.9 - (P.pos.y + 1.35);
          P.yaw = Math.atan2(-dx, -dz); P.pitch = Math.atan2(dy, bd) + 0.5 * GRAV * bd / (21 * 21) - 1.4 / 21; S.cool = 0; throwBall();
          if (bd > 9) { P.pos.x += dx / bd * 0.8; P.pos.z += dz / bd * 0.8; }
        }
        dbg.textContent = JSON.stringify({ minD: window.__minD, pitch: P.pitch, yaw: P.yaw, pos: [P.pos.x, P.pos.z], kid0: [S.kids[0].m.position.x, S.kids[0].m.position.z], balls: S.balls, out: S.out, over: S.over, hits: S.kids.map((k) => k.hits + k.state[0]) });
      }, 100);
    }
    if (q.has('granny')) { granny.timer = 0.1; }
    if (q.has('balls')) S.balls = +q.get('balls');
  }
}
// tiny debug / test hook
window.__game = { S, P, camera, scene, begin, renderer };
