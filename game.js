import * as THREE from './three.module.min.js';
import { buildWorld } from './world.js?v=2612221922';
import { createDogs } from './dogs.js?v=2612221922';
import { makePerson } from './people.js?v=2612221922';
import { createGulls } from './gulls.js?v=2612221922';
import { createTrashEvent } from './trash.js?v=2612221922';
import { createSnowmen } from './snowmen.js?v=2612221922';
import { createTraffic } from './traffic.js?v=2612221922';
import { createPeds } from './peds.js?v=2612221922';
import { createPlayKids } from './playkids.js?v=2612221922';
import { startNet } from './net.js?v=2612221922';
import { createDestruction } from './destruct.js?v=2612221922';
import { createTracks } from './tracks.js?v=2612221922';
import { createPhysics } from './physics.js?v=2612221922';
import { WEAPONS, createArsenal } from './weapons.js?v=2612221922';
import { EffectComposer } from './lib/postprocessing/EffectComposer.js';
import { RenderPass } from './lib/postprocessing/RenderPass.js';
import { UnrealBloomPass } from './lib/postprocessing/UnrealBloomPass.js';
import { OutputPass } from './lib/postprocessing/OutputPass.js';

/* ============================================================
   Snowballs in Lasnamäe — a procedural first-person snowball
   fight in a Tallinn panel-block courtyard, 30 Dec 1993.
   ============================================================ */

const $ = (id) => document.getElementById(id);
const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const BOUNDS = { minx: -182, maxx: 318, minz: -318, maxz: 318 };
const TAU = Math.PI * 2;

/* ---------------- i18n ---------------- */
const T = {
  en: {
    title: 'Snowballs in Lasnamäe', sub: 'Tallinn · 30 December 1993 · evening',
    play: 'Snowball fight', free: 'Free walk', resume: 'Resume', again: 'Play again',
    how: 'Hit each of the four kids three times. You have 20 snowballs. Watch out for grandma!',
    ctrl: 'WASD move · Shift run · Space jump · Mouse look · Click throw/fire · 1–9 or wheel: weapon · Right mouse: zoom · E use · V voice · B music · Q graphics · Esc pause',
    ctrlTouch: 'Left thumb: move · Right thumb: look · Buttons: throw / jump',
    balls: 'Snowballs', win: 'All four kids ran home! You win.', winSub: 'Snowballs left: {n}',
    lose: 'Out of snowballs. The kids are still in the yard.', paused: 'Paused',
    home: '{n} ran home!', granny: 'Grandma is coming out of the entrance!',
    grannyHit: '"What are you doing, hooligan!"  (−3 snowballs)', hitMe: 'Splat! Right in the face.',
    poop: 'Ugh! You stepped right in it.',
    pedHit: ['Hey! Hooligan!', 'I\'ll tell your mother!', 'Kids these days…', 'Whose child is this?!'],
    gullHit: 'A seagull got you! That\'s supposed to be lucky.',
    trash: 'A grandma on the {n} floor just threw her rubbish out of the window — here come the gulls!',
    hitBy: '{n} got you!', mp: 'Multiplayer: everyone who opens this link plays in the same yard.', nick: 'Your name', online: 'online',
    micOn: 'Mic on — nearby players can hear you (V)', micOff: 'Mic off (V)', micDenied: 'Microphone blocked — allow it in the browser to talk',
    hSwing: 'E — sit on the swing (W to swing higher)', hSlide: 'E — climb up and slide down', hCarousel: 'E — ride the carousel (W to push)', hDome: 'E — climb the dome', hDrive: 'E — get in the car', needWeapon: 'Snowballs won’t wreck anything: grab a weapon (they lie all over the district)', hExit: 'E — get off', hDriving: 'W/S drive · A/D steer · Space handbrake · Shift jump · H horn · E get out', hKick: 'E — kick the ball',
    gotW: 'Picked up: {n}', mandarin: 'A mandarin! +{n} health', gotH: '+40 health', gotJ: 'Long-jump boots!', gotS: 'Fast feet!', koMe: 'Snowed under by {n}!', koFeed: '{a} snowed under {b}', respawn: 'Back on your feet!', hpLbl: 'Health',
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
    poop: 'Fui! Astusid otse sisse.',
    pedHit: ['Hei! Huligaan!', 'Ma ütlen su emale!', 'Tänapäeva noored…', 'Kelle laps see on?!'],
    gullHit: 'Kajakas tabas sind! See toovat õnne.',
    trash: 'Vanaema viskas {n}. korruse aknast prügi välja — kajakad on kohal!',
    hitBy: '{n} tabas sind!', mp: 'Mitmikmäng: kõik, kes selle lingi avavad, mängivad samas hoovis.', nick: 'Sinu nimi', online: 'online',
    micOn: 'Mikrofon sees — lähedal olijad kuulevad sind (V)', micOff: 'Mikrofon väljas (V)', micDenied: 'Mikrofon on blokeeritud — luba see brauseris',
    hSwing: 'E — istu kiigele (W kiigutab kõrgemale)', hSlide: 'E — roni üles ja lase liugu', hCarousel: 'E — sõida karussellil (W lükkab)', hDome: 'E — roni kupli otsa', hDrive: 'E — istu autosse', needWeapon: 'Lumepallid ei lõhu midagi: võta relv (neid on üle kogu linnaosa)', hExit: 'E — tule maha', hDriving: 'W/S sõit · A/D rool · Tühik käsipidur · Shift hüpe · H signaal · E välja', hKick: 'E — löö palli',
    gotW: 'Korjasid üles: {n}', mandarin: 'Mandariin! +{n} tervist', gotH: '+40 tervist', gotJ: 'Kaugushüppe saapad!', gotS: 'Kiired jalad!', koMe: '{n} mattis sind lume alla!', koFeed: '{a} mattis {b} lume alla', respawn: 'Jälle jalul!', hpLbl: 'Tervis',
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
    poop: 'Фу! Прямо вляпался.',
    pedHit: ['Эй! Хулиган!', 'Я всё маме расскажу!', 'Ну и молодёжь пошла…', 'Чей это ребёнок?!'],
    gullHit: 'Чайка нагадила прямо на тебя! Говорят, к деньгам.',
    trash: 'Бабка с {n}-го этажа выкинула мусор в окно — налетели чайки!',
    hitBy: '{n} попал(а) в тебя!', mp: 'Мультиплеер: все, кто открыл эту ссылку, играют в одном дворе.', nick: 'Твоё имя', online: 'online',
    micOn: 'Микрофон включён — тебя слышат те, кто рядом (V)', micOff: 'Микрофон выключен (V)', micDenied: 'Микрофон заблокирован — разреши его в браузере',
    hSwing: 'E — сесть на качели (W — раскачаться)', hSlide: 'E — залезть и скатиться с горки', hCarousel: 'E — прокатиться на карусели (W — толкать)', hDome: 'E — залезть на купол', hDrive: 'E — сесть в машину', needWeapon: 'Снежками ничего не сломать: подбери оружие (оно разбросано по всему району)', hExit: 'E — слезть', hDriving: 'W/S газ/тормоз · A/D руль · Пробел ручник · Shift прыжок · H гудок · E выйти', hKick: 'E — пнуть мяч',
    gotW: 'Подобрал: {n}', mandarin: 'Мандаринка! +{n} здоровья', gotH: '+40 здоровья', gotJ: 'Сапоги-прыгуны!', gotS: 'Быстрые ноги!', koMe: '{n} закидал(а) тебя снегом!', koFeed: '{a} закидал(а) {b}', respawn: 'Снова на ногах!', hpLbl: 'Здоровье',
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
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.25;
const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x34303a, 0.0062);
const camera = new THREE.PerspectiveCamera(72, 1, 0.08, 3000);
camera.rotation.order = 'YXZ';
scene.add(camera);
// high quality: bloom on lamps and windows, full pixel ratio (Q toggles; phones start in low)
let HQ = !(window.matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window);
try { const q = localStorage.getItem('hq'); if (q !== null) HQ = q === '1'; } catch (e) {}
let composer = null, bloom = null;
function setupComposer() {
  const rt = new THREE.WebGLRenderTarget(window.innerWidth, window.innerHeight, { type: THREE.HalfFloatType, samples: 4 });
  composer = new EffectComposer(renderer, rt);
  composer.addPass(new RenderPass(scene, camera));
  bloom = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 0.55, 0.5, 0.78);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
}
function applyQuality() {
  renderer.setPixelRatio(HQ ? Math.min(window.devicePixelRatio || 1, 2) : 1);
  resize();
}
function resize() {
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  if (composer) { composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(window.innerWidth, window.innerHeight); }
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize); setupComposer(); applyQuality();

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
    // low winter overcast lit orange-pink from below by the city's sodium lamps
    gr.addColorStop(0, '#0d0e14'); gr.addColorStop(0.3, '#17161d'); gr.addColorStop(0.42, '#2a2329');
    gr.addColorStop(0.48, '#4a3a3c'); gr.addColorStop(0.5, '#5e4840'); gr.addColorStop(0.53, '#3a3036'); gr.addColorStop(1, '#16151a');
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
  scene.add(new THREE.Points(g, new THREE.PointsMaterial({ color: 0xcfd8ff, size: 2, sizeAttenuation: false, fog: false, transparent: true, opacity: 0.06, depthWrite: false })));
}

/* ---- lights ---- */
scene.add(new THREE.HemisphereLight(0x8c8aa6, 0x5a4a4a, 2.0));
const moon = new THREE.DirectionalLight(0xa8b0d0, 0.6);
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
const CANAL = { x: -60, half: 10, depth: 6.8, bridges: [-150, -55, 50, 150], broken: new Set() };
const KLINT = -186;   // the edge of the Lasnamäe limestone plateau; the lower city lies 22 m below   // Laagna tee runs in a limestone trench
function gTerrain(x, z) {
  const dx = x - HILL.x, dz = z - HILL.z;
  let h = HILL.h * Math.exp(-(dx * dx + dz * dz) / (2 * HILL.s * HILL.s)) + 0.05 * Math.sin(x * 0.45) * Math.cos(z * 0.37);
  const c = Math.abs(x - CANAL.x);
  if (c < CANAL.half + 1) { const t = Math.min(1, Math.max(0, (CANAL.half + 0.9 - c) / 1.4)); h -= CANAL.depth * t * t * (3 - 2 * t); }
  if (x < KLINT + 1) { const t = Math.min(1, Math.max(0, (KLINT + 0.6 - x) / 1.6)); h -= 22 * t * t * (3 - 2 * t); }
  return h;
}
function gh(x, z) {
  if (Math.abs(x - CANAL.x) < CANAL.half + 1 && CANAL.bridges.some((bz) => Math.abs(z - bz) < 4.6 && !CANAL.broken.has(bz))) return 0.06;   // on a bridge
  return gTerrain(x, z) + (phys ? phys.rampH(x, z) : 0);
}
let phys = null;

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
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(210, 210);
  const geo = new THREE.PlaneGeometry(920, 920, 330, 330); geo.rotateX(-Math.PI / 2);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, gTerrain(p.getX(i), p.getZ(i)));
  geo.computeVertexNormals();
  scene.add(new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: tex })));

}

/* ---- the courtyard, Lasnamäe and Tallinn around it ---- */
// Everyone in a session must get the same district (so destruction can be shared): the world, the ramps and the
// stunt tracks are built with a fixed-seed random generator, then Math.random goes back to normal.
const seeded = (a) => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const realRandom = Math.random; Math.random = seeded(1993);
const world = buildWorld({ THREE, scene, circles, boxes, gh, canvasTex, rand, TAU, CANAL, KLINT });
const doors = world.doors;
const gullSys = createGulls({ THREE, scene, gh, rand, TAU, canvasTex });
const snowSys = createSnowmen({ THREE, scene, gh, rand, TAU, circles, canvasTex,
  blocked: (x, z) => boxes.some((b) => x > b[0] - 2 && x < b[1] + 2 && z > b[2] - 2 && z < b[3] + 2) || [-150, -55, 50, 150].some((rz) => Math.abs(z - rz) < 6) || [52, 150, 260].some((rx) => Math.abs(x - rx) < 6) || Math.abs(x - CANAL.x) < 13 || (Math.abs(x + 150) < 6 && Math.abs(z) < 160) });

/* ---------------- characters ---------------- */
const makeHuman = (o) => makePerson({ THREE, scene, canvasTex, TAU }, o);

const KID_STYLE = [
  { color: '#e5584a', coat: 0xc03a2f, hat: 0x3a3a40, scarf: '#f0f0f0', scarf2: '#3a5aa0', boots: 'valenki', bootColor: 0x6a6a70, hair: 0x6a4a2a, eye: '#5a7a9a' },
  { color: '#5b8fe0', coat: 0x2e63b8, stripe: 0xe8e8e8, hatType: 'knit', hat: 0xc0302a, knit2: '#ffffff', pompom: 0xffffff, scarf: '#e8c43a', scarf2: '#c0302a', hair: 0xd8b46a, freckles: true, eye: '#4a7a5a' },
  { color: '#59c477', coat: 0x3f9a58, hatType: 'knit', hat: 0xf2f2ee, knit2: '#d02a4a', pompom: 0xff7aa0, braids: true, hair: 0xa0602a, ribbon: 0xd02a4a, scarf: '#d02a4a', scarf2: '#f2f2ee', bootColor: 0xa02a2a, eye: '#3a6aa0' },
  { color: '#f0b940', coat: 0xe0a02a, hood: true, hat: 0x2c3a5a, glasses: true, boots: 'valenki', bootColor: 0x2a2a2e, hair: 0x1a1a1a, scarf: '#3f6aa0', scarf2: '#f0c43a', mouth: 'o', eye: '#5a3a22' },
];

/* ---------------- state ---------------- */
const S = {
  mode: 'challenge', running: false, paused: false, over: false,
  balls: 20, kids: [], proj: [], parts: [], stuck: [], time: 0, cool: 0, out: 0, endTimer: 0,
};
const P = { pos: new THREE.Vector3(0, 0, 22), vel: new THREE.Vector2(), slide: new THREE.Vector2(), vy: 0, grounded: true, yaw: 0, pitch: 0, step: 0, bob: 0, throwAnim: 0 };
const keys = {};
let mouseDown = false;
const isTouch = window.matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
if (isTouch) document.body.classList.add('touch');
const touch = { x: 0, y: 0, run: false, throw: false, jump: false };
const traffic = createTraffic({ THREE, scene, rand, carModel: world.carModel, randomCar: world.randomCar, bus: world.bus, canvasTex });

/* ---------------- physics: flying cars and snow ramps ---------------- */
phys = createPhysics({ THREE, scene, gTerrain, boxes, rand, sfx: { crash: (k) => sfx.crash(k) }, camera });
const tracks = createTracks({ THREE, scene, gTerrain, canvasTex });
Math.random = seeded(31337);
window.__rampMs = performance.now();
{ // snow kicker ramps in open spots off the traffic roads, one in the start yard
  const ROADS_Z = [-150, -55, 50, 150], ROADS_X = [52, 150, 260, -150];
  // a coarse map of what's taken (buildings, trees, lamps, cars, playgrounds…) so the search is quick
  const C0 = 1, GX0 = BOUNDS.minx, GZ0 = BOUNDS.minz, GW = Math.ceil((BOUNDS.maxx - GX0) / C0), GD = Math.ceil((BOUNDS.maxz - GZ0) / C0), taken = new Uint8Array(GW * GD);
  const mark = (x0, x1, z0, z1) => { for (let gx = Math.max(0, Math.floor((x0 - GX0) / C0)); gx <= Math.min(GW - 1, Math.floor((x1 - GX0) / C0)); gx++) for (let gz = Math.max(0, Math.floor((z0 - GZ0) / C0)); gz <= Math.min(GD - 1, Math.floor((z1 - GZ0) / C0)); gz++) taken[gx * GD + gz] = 1; };
  for (const b of boxes) mark(b[0] - 2, b[1] + 2, b[2] - 2, b[3] + 2);
  for (const c of circles) if (c[0] < 1e5) mark(c[0] - c[2] - 0.8, c[0] + c[2] + 0.8, c[1] - c[2] - 0.8, c[1] + c[2] + 0.8);
  const YAWS = [Math.PI, 0, Math.PI / 2, -Math.PI / 2];
  const isTaken = (x, z) => { const gx = Math.floor((x - GX0) / C0), gz = Math.floor((z - GZ0) / C0); return gx < 0 || gz < 0 || gx >= GW || gz >= GD || taken[gx * GD + gz] === 1; };
  // room for the ramp, a run-up in front of it and a landing behind it, all fairly flat and off the roads
  // is the rectangle u0..u1 (along yaw) × v0..v1 (to the side) around x,z free, flat and off the roads?
  const freeRect = (x, z, yaw, u0, u1, v0, v1, flat = 0.9) => {
    if (x < KLINT + 8 || x > BOUNDS.maxx - 10 || Math.abs(z) > BOUNDS.maxz - 10 || Math.abs(x - CANAL.x) < CANAL.half + 6) return false;
    const fx = Math.sin(yaw), fz = Math.cos(yaw), h0 = gTerrain(x, z);
    for (let u = u0; u <= u1; u += 1) for (let v = v0; v <= v1 + 0.01; v += Math.max(0.5, (v1 - v0) / Math.ceil(v1 - v0))) {
      const px = x + fx * u + fz * v, pz = z + fz * u - fx * v;
      if (isTaken(px, pz)) return false;
      if (ROADS_Z.some((rz) => Math.abs(pz - rz) < 7) || ROADS_X.some((rx) => Math.abs(px - rx) < 7)) return false;
      if (Math.abs(gTerrain(px, pz) - h0) > flat) return false;
    }
    return true;
  };
  const markRect = (x, z, yaw, u0, u1, v0, v1) => { const fx = Math.sin(yaw), fz = Math.cos(yaw); for (let u = u0; u <= u1; u += 0.8) for (let v = v0; v <= v1; v += 0.8) { const px = x + fx * u + fz * v, pz = z + fz * u - fx * v; mark(px - 0.5, px + 0.5, pz - 0.5, pz + 0.5); } };
  // stunt tracks first (they need the most room): loops with a boost pad and run-up, and half-pipes
  { const near = []; for (let x = KLINT + 12; x < BOUNDS.maxx - 12; x += 4) for (let z = BOUNDS.minz + 12; z < BOUNDS.maxz - 12; z += 4) near.push([x, z]);
    near.sort((a, b) => Math.hypot(a[0], a[1] - 10) - Math.hypot(b[0], b[1] - 10));
    const placed = [];
    const far = (x, z, d) => placed.every(([px, pz]) => Math.hypot(px - x, pz - z) > d);
    const { R, W, D } = tracks.LP, HPd = tracks.HP, pw = HPd.F / 2 + HPd.R + HPd.deck + 0.5;
    let nl = 0, np = 0;
    for (const [x, z] of near) {
      if (nl >= 4 && np >= 3) break;
      if (!far(x, z, 50)) continue;
      const wantLoop = nl < 4 && (nl <= np || np >= 3);
      if (wantLoop) {
        for (const yaw of YAWS) if (freeRect(x, z, yaw, -22, R + 10.5, -3.4, D + 4, 0.35)) {
          // the loop's lateral offset goes to the right of travel (Sl = up × forward): v measured as in freeRect (+v = Sl side)
          tracks.addLoop(x, z, yaw); markRect(x, z, yaw, -22, R + 10.5, -3.4, D + 4); placed.push([x, z]); nl++; break;
        }
      } else {
        for (const yaw of [0, Math.PI / 2]) if (freeRect(x, z, yaw, -HPd.L / 2 - 5, HPd.L / 2 + 5, -pw, pw, 0.4)) {
          const hp = tracks.addHalfpipe(x, z, yaw > 0.1); markRect(x, z, yaw, -HPd.L / 2 - 5, HPd.L / 2 + 5, -pw, pw); placed.push([x, z]); np++;
          for (const b of hp.boxes) boxes.push(b); break;
        }
      }
    }
    for (const lp of tracks.loops) for (const c of lp.circles) circles.push(c);
    tracks.finish();
  }
  const free = (x, z, yaw, size, run, land, margin = 1) => {
    const [L, W] = phys.SIZES[size];
    if (x < KLINT + 8 || x > BOUNDS.maxx - 10 || Math.abs(z) > BOUNDS.maxz - 10 || Math.abs(x - CANAL.x) < CANAL.half + 6) return false;
    const fx = Math.sin(yaw), fz = Math.cos(yaw), h0 = gTerrain(x, z), hw = W / 2 + margin;
    for (let u = -(L / 2 + run); u <= L / 2 + land; u += 1) for (let v = -hw; v <= hw + 0.01; v += hw / 3) {
      const px = x + fx * u + fz * v, pz = z + fz * u - fx * v;
      if (isTaken(px, pz)) return false;
      if (ROADS_Z.some((rz) => Math.abs(pz - rz) < 7) || ROADS_X.some((rx) => Math.abs(px - rx) < 7)) return false;
      if (Math.abs(gTerrain(px, pz) - h0) > 0.9) return false;
    }
    return true;
  };
  { // the start yard: in view from where you start (0,22, looking north)
    const yc = []; for (let x = -22; x <= 22; x += 1.5) for (let z = -22; z <= 16; z += 1.5) yc.push([x, z]);
    yc.sort((a, b) => Math.hypot(a[0], a[1] - 2) - Math.hypot(b[0], b[1] - 2));
    done: for (const [run, land, margin] of [[12, 8, 0.5], [9, 5, 0]]) for (const size of ['big', 'yard']) for (const [x, z] of yc) for (const yaw of YAWS) if (free(x, z, yaw, size, run, land, margin)) { phys.addRamp(x, z, yaw, size); break done; }
  }
  const cands = [];
  for (let x = KLINT + 10; x < BOUNDS.maxx - 10; x += 7) for (let z = BOUNDS.minz + 10; z < BOUNDS.maxz - 10; z += 7) cands.push([x + rand(-2, 2), z + rand(-2, 2)]);
  cands.sort((a, b) => Math.hypot(a[0], a[1] - 10) - Math.hypot(b[0], b[1] - 10));
  for (const [x, z] of cands) {
    if (phys.ramps.length >= 32) break;
    if (phys.ramps.some((r) => Math.hypot(r.x - x, r.z - z) < 30)) continue;
    const size = phys.ramps.length % 3 === 2 ? 'huge' : 'big', yaws = YAWS.slice().sort(() => Math.random() - 0.5);
    let ok = false;
    for (const yaw of yaws) if (free(x, z, yaw, size, 18, 12)) { phys.addRamp(x, z, yaw, size); ok = true; break; }
    if (!ok && size === 'huge') for (const yaw of yaws) if (free(x, z, yaw, 'big', 18, 12)) { phys.addRamp(x, z, yaw, 'big'); break; }
  }
  phys.finishRamps();
}
window.__rampMs = performance.now() - window.__rampMs;
Math.random = realRandom;
// everything that can be thrown around: parked cars you can drive, and the traffic
const carH = (geo) => { if (!geo.boundingBox) geo.computeBoundingBox(); return Math.max(1.2, geo.boundingBox.max.y); };
const carBodies = [];
for (const pc of world.parkedCars) {
  const o = { obj: pc.mesh, L: pc.L, W: pc.W, H: carH(pc.mesh.geometry), pc };
  o.onMove = (b) => { pc.x = b.x; pc.z = b.z; pc.yaw = b.yaw; const high = b.y - b.H / 2 > gh(b.x, b.z) + 1.0, q = pc.L / 2 - 0.9, fx = Math.sin(b.yaw), fz = Math.cos(b.yaw);
    [-q, 0, q].forEach((k, i) => { pc.circ[i][0] = high ? 1e6 : b.x + fx * k; pc.circ[i][1] = high ? 1e6 : b.z + fz * k; }); };
  pc.body = o; carBodies.push(o);
}
for (const v of traffic.vehicles) if (!v.isBus) {
  const o = { obj: v.m, L: v.len - 0.1, W: v.half * 2 - 0.1, H: carH(v.m.geometry), tv: v };
  o.onWake = () => { v.wreck = true; v.wreckT = 9; v.v = 0; };
  v.body = o; carBodies.push(o);
}
const carPose = (o) => { const m = o.obj; return { x: m.position.x, y: m.position.y, z: m.position.z, yaw: m.rotation.y }; };
// blast: throw cars, and people (you too: rocket jumps)
function blastPhysics(pos, w) {
  const R = Math.max(3, w.splash * 1.8), s = clamp(w.dmg / 50, 0.4, 1.4);
  for (const o of carBodies) {
    if (!o.obj.visible || (ride && ride.pc && ride.pc.body === o)) continue;
    const c = carPose(o), dx = c.x - pos.x, dz = c.z - pos.z, d = Math.hypot(dx, dz, (c.y + 0.7) - pos.y);
    if (d > R) continue;
    const f = 1 - d / R, l = Math.hypot(dx, dz) || 1;
    phys.kick(o, dx / l * 6 * s * f, (2.5 + 7 * f) * s, dz / l * 6 * s * f, 1.0);
  }
  const dx = P.pos.x - pos.x, dz = P.pos.z - pos.z, d = Math.hypot(dx, dz, P.pos.y + 0.9 - pos.y);
  if (!ride && d < R) { const f = 1 - d / R, l = Math.hypot(dx, dz) || 1; P.slide.x += dx / l * 9 * s * f; P.slide.y += dz / l * 9 * s * f; P.vy = Math.max(P.vy, 7 * s * f); P.grounded = false; }
}
/* ---------------- destruction ---------------- */
const roadBlocks = [];   // places traffic must stop for (gaps where bridges were)
const destr = createDestruction({ THREE, scene, world, boxes, gh, rand, phys, camera, cb: {
  // a baked car that's been destroyed comes back as a physics body of its own (burnt out, or just falling off the one below)
  spawnCar: (c, mat) => {
    const geo = world.carModel(c.color, c.model), m = new THREE.Mesh(geo, mat || world.vcMat);
    m.rotation.order = 'YXZ'; m.position.set(c.x, c.y, c.z); m.rotation.set(-c.pitch, c.rot, c.roll); scene.add(m);
    const o = { obj: m, L: c.L, W: c.W, H: carH(geo), hp: mat ? 0 : 90, dead: !!mat, origMat: world.vcMat }; carBodies.push(o); return o;
  },
  boom: (pos) => { arsenalBy = ''; explode(pos, { dmg: 55, splash: 4.5, id: -1 }, 'env', 0x3a3634); },
  rumble: (k) => { tone(38, 3.5, 0.45 * k, 'sawtooth', 22); burst({ freq: 240, to: 50, q: 0.5, dur: 3.5, vol: 0.45 * k }); },
  creak: (t) => { if (Math.hypot(t.x - camera.position.x, t.z - camera.position.z) < 50) { burst({ freq: 2600, q: 1.5, dur: 0.15, vol: 0.25 }); tone(260, 1.1, 0.07, 'sawtooth', 70, null, 0.1); } },
  thump: (p) => { if (p.distanceTo(camera.position) < 50) { tone(70, 0.4, 0.3, 'sine', 35); burst({ freq: 400, q: 0.6, dur: 0.4, vol: 0.2 }); } },
  isDriven: (o) => !!(ride && ride.pc && ride.pc.body === o),
  getCars: () => carBodies,
  // a bridge has gone: cars on it fall in, and traffic stops at the gap (and at the rubble down in the canal)
  onBridge: (b) => {
    for (const v of traffic.vehicles) if (!v.wreck && !v.isBus && v.y0 === 0 && Math.abs(v.x - CANAL.x) < b.w / 2 + 1 && Math.abs(v.z - b.bz) < 5 && v.body) phys.kick(v.body, v.dx * v.v, 0.5, v.dz * v.v, 0.6);
    for (const lz of [b.bz - 1.8, b.bz + 1.8]) for (const s of [-1, 1]) roadBlocks.push({ x: CANAL.x + s * (b.w / 2 + 0.5), y: 0, z: lz });
    for (const lx of [-64.6, -61.6, -58.4, -55.4]) roadBlocks.push({ x: lx, y: -6.72, z: b.bz });
  },
  parkedBody: (i) => world.parkedCars[i] && world.parkedCars[i].body,
  parkedIndex: (o) => (o.pc ? world.parkedCars.indexOf(o.pc) : -1),
  trafficIndex: (o) => (o.tv ? traffic.vehicles.indexOf(o.tv) : -1),
  trafficBody: (i) => traffic.vehicles[i] && traffic.vehicles[i].body,
  boomFx: (pos) => { splat(pos, 22, 0x3a3634); const d = pos.distanceTo(camera.position); if (d < 60) burst({ freq: 260, to: 60, q: 0.5, dur: 0.5, vol: 0.3 * (1 - d / 60) }); },
  onDestroy: (ev) => { if (net && net.sendWorld) net.sendWorld(ev); },
} });
// shots hitting a car: rock it, shove it, or bounce off it
function carHitTest(pos) {
  for (const o of carBodies) {
    const m = o.obj; if (!m.visible) continue;
    const dx = pos.x - m.position.x, dz = pos.z - m.position.z; if (dx * dx + dz * dz > 9) continue;
    const fx = Math.sin(m.rotation.y), fz = Math.cos(m.rotation.y), a = dx * fx + dz * fz, lat = dx * fz - dz * fx;
    if (Math.abs(a) < o.L / 2 && Math.abs(lat) < o.W / 2 && pos.y > m.position.y + 0.15 && pos.y < m.position.y + o.H) {
      if (ride && ride.pc && ride.pc.body === o) continue;
      return { o, a, lat, fx, fz, top: m.position.y + o.H - pos.y };
    }
  }
  return null;
}
const pedSys = createPeds({ THREE, scene, gh, rand, TAU, canvasTex, resolve: (p, r) => resolve(p, r), boxes, pois: world.pois, playerRef: P.pos,
  onKnockDown: (p) => { if (p.g.position.distanceTo(camera.position) < 40) { tone(300, 0.5, 0.12, 'triangle', 90); burst({ freq: 500, to: 150, q: 0.8, dur: 0.35, vol: 0.12 }); setTimeout(() => { for (let i = 0; i < 3; i++) tone(1400 + i * 300, 0.12, 0.04, 'sine', 0, null, i * 0.12); }, 700); } } });

/* ---- first-person hand ---- */
const hand = new THREE.Group();
{
  const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.5, 4, 12), lam(0x2e63b8)); sleeve.position.set(0.02, -0.07, 0.34); sleeve.rotation.x = Math.PI / 2 - 0.15;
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
  bark: (p = 1) => { tone(300 * p, 0.11, 0.17, 'sawtooth', 170 * p); tone(600 * p, 0.08, 0.05, 'square', 300 * p); burst({ freq: 900 * p, q: 2, dur: 0.09, vol: 0.1 }); },
  whine: (p = 1) => { tone(1150 * p, 0.35, 0.1, 'triangle', 650 * p); tone(900 * p, 0.25, 0.06, 'sine', 500 * p, null, 0.18); },
  boom: (delay = 0) => { if (!AC) return; tone(70, 0.6, 0.12, 'sine', 35, null, delay); for (let i = 0; i < 6; i++) setTimeout(() => burst({ freq: rand(2500, 5000), q: 3, dur: 0.05, vol: 0.03 }), (delay + 0.3 + i * rand(0.05, 0.12)) * 1000); },
  granny: () => { tone(300, 0.35, 0.14, 'triangle', 220); tone(340, 0.3, 0.1, 'triangle', 250, null, 0.18); },
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.5, 0.15, 'triangle', 0, null, i * 0.14)),
  lose: () => [392, 330, 262].forEach((f, i) => tone(f, 0.6, 0.15, 'triangle', 0, null, i * 0.2)),
  pee: () => burst({ freq: 3200, q: 0.7, dur: 2.6, vol: 0.035 }),
  plop: () => { tone(180, 0.12, 0.12, 'sine', 90); burst({ freq: 400, q: 1, dur: 0.1, vol: 0.06 }); },
  squish: () => { burst({ freq: 300, to: 900, q: 1.5, dur: 0.25, vol: 0.25 }); tone(120, 0.2, 0.15, 'sine', 70); },
  gull: () => { const n = 3 + ((Math.random() * 3) | 0), f0 = rand(1500, 1900); for (let i = 0; i < n; i++) { tone(f0 - i * 70, 0.17, 0.045, 'sawtooth', f0 * 0.6 - i * 40, null, i * 0.21); tone(f0 * 1.5 - i * 90, 0.12, 0.02, 'triangle', f0 * 0.9, null, i * 0.21 + 0.02); } },
  drip: () => burst({ freq: 1400, to: 600, q: 2, dur: 0.06, vol: 0.06 }),
  honk: (big) => { const f = big ? 220 : 420; tone(f, 0.32, 0.07, 'square', 0, null, 0); tone(f * 1.26, 0.32, 0.05, 'square', 0, null, 0); },
  crash: (k = 1) => { tone(70, 0.3, 0.3 * k, 'triangle', 35); burst({ freq: 1400, to: 300, q: 0.5, dur: 0.3, vol: 0.28 * k }); burst({ freq: 3200, q: 2, dur: 0.12, vol: 0.12 * k }); },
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
const blockedFn = (x, z) => boxes.some((b) => x > b[0] - 2 && x < b[1] + 2 && z > b[2] - 2 && z < b[3] + 2) || [-150, -55, 50, 150].some((rz) => Math.abs(z - rz) < 6) || [52, 150, 260].some((rx) => Math.abs(x - rx) < 6) || Math.abs(x - CANAL.x) < 13 || (Math.abs(x + 150) < 6 && Math.abs(z) < 160) || x < KLINT + 4;
const arsenal = createArsenal({ THREE, scene, camera, gh, rand, TAU, boxes, canvasTex, blocked: blockedFn });
P.hp = 100; P.inv = [{ id: 0, ammo: Infinity }]; P.cur = 0; P.jumpT = 0; P.speedT = 0; P.dead = 0;
const scores = new Map();
function curWeapon() { return WEAPONS[P.inv[P.cur].id]; }
function selectSlot(i) { if (i < 0 || i >= P.inv.length) return; P.cur = i; const w = curWeapon(); const held = arsenal.setView(w); hand.visible = !held && !ride; S.cool = Math.min(S.cool, 0.15); hudWeapon(); }
function hudWeapon() {
  const w = curWeapon(), s = P.inv[P.cur];
  $('weap').innerHTML = `<b>${w.name}</b> ${s.ammo === Infinity ? '∞' : s.ammo}<div class="slots">${P.inv.map((x, i) => `<span class="${i === P.cur ? 'on' : ''}">${i + 1}</span>`).join('')}</div>`;
  $('hpFill').style.width = Math.max(0, P.hp) + '%'; $('hpTxt').textContent = Math.max(0, Math.ceil(P.hp));
  $('boosts').textContent = (P.jumpT > 0 ? `🦘 ${Math.ceil(P.jumpT)}  ` : '') + (P.speedT > 0 ? `⚡ ${Math.ceil(P.speedT)}` : '');
}
function feed(text) { const el = document.createElement('div'); el.textContent = text; $('feed').prepend(el); setTimeout(() => el.remove(), 6000); while ($('feed').children.length > 5) $('feed').lastChild.remove(); }
function takeDamage(d, by) {
  if (P.dead > 0 || !S.running) return;
  P.hp -= d; const f = $('flash'); f.style.background = '#ff5050'; flash(Math.min(0.5, 0.15 + d / 120)); setTimeout(() => { f.style.background = '#fff'; }, 500);
  if (P.hp <= 0) {
    P.dead = 3.5; P.hp = 0; if (ride) exitRide();
    subtitle(tr('koMe', { n: by || '?' }), 3); feed(tr('koFeed', { a: by || '?', b: me.name }));
    scores.set(by, (scores.get(by) || 0) + 1); showOnline();
    if (net) net.sendKO(by);
    P.inv = [{ id: 0, ammo: Infinity }]; selectSlot(0);
    const f2 = $('flash'); f2.style.transition = 'opacity .6s'; f2.style.opacity = 0.92;
  }
  hudWeapon();
}
function respawn() {
  for (let n = 0; n < 40; n++) { const x = rand(-25, 25), z = rand(-22, 30); if (!blockedFn(x, z)) { P.pos.set(x, gh(x, z), z); break; } }
  P.hp = 100; P.vel.set(0, 0); P.slide.set(0, 0); P.vy = 0; const f = $('flash'); f.style.transition = 'opacity 1s'; f.style.opacity = 0; subtitle(tr('respawn'), 1.6); hudWeapon();
}
function onPickup(p) {
  if (P.dead > 0) return false;
  if (p.kind === 'weapon') {
    const w = WEAPONS[p.wid], have = P.inv.findIndex((s) => s.id === p.wid);
    if (have >= 0) P.inv[have].ammo += w.ammo; else { if (P.inv.length >= 9) P.inv.splice(P.cur === 0 ? 1 : P.cur, 1); P.inv.push({ id: p.wid, ammo: w.ammo }); }
    selectSlot(P.inv.findIndex((s) => s.id === p.wid)); subtitle(tr('gotW', { n: w.name }), 1.8);
  } else if (p.kind === 'health') { if (P.hp >= 100) return false; P.hp = Math.min(100, P.hp + 40); subtitle(tr('gotH'), 1.4); }
  else if (p.kind === 'jump') { P.jumpT = 25; subtitle(tr('gotJ'), 1.6); }
  else if (p.kind === 'speed') { P.speedT = 25; subtitle(tr('gotS'), 1.6); }
  tone(660, 0.12, 0.12, 'triangle', 990); tone(990, 0.16, 0.08, 'triangle', 1320, null, 0.08);
  hudWeapon(); return true;
}
function weaponSound(w) {
  const m = w.model;
  if (m === 'hand' || m === 'throw') sfx.throw();
  else if (m === 'sling' || m === 'bow' || m === 'xbow') { tone(220, 0.08, 0.12, 'triangle', 120); burst({ freq: 2200, to: 900, q: 1, dur: 0.08, vol: 0.08 }); }
  else if (m === 'launcher') { tone(90, 0.3, 0.2, 'sine', 40); burst({ freq: 700, to: 200, q: 0.7, dur: 0.3, vol: 0.18 }); }
  else if (m === 'soaker') burst({ freq: 3000, q: 0.8, dur: 0.05, vol: 0.05 });
  else if (m === 'sniper' || m === 'rifle') { burst({ freq: 1800, to: 400, q: 0.9, dur: 0.12, vol: 0.16 }); tone(160, 0.1, 0.12, 'square', 70); }
  else if (m === 'shotgun') { burst({ freq: 900, to: 200, q: 0.6, dur: 0.2, vol: 0.22 }); tone(110, 0.15, 0.15, 'sine', 50); }
  else { burst({ freq: 2400, to: 900, q: 1.2, dur: 0.05, vol: 0.09 }); tone(520, 0.04, 0.05, 'square', 300); }
}
function explode(pos, w, owner, col) {
  splat(pos, 22, col); blastPhysics(pos, w); destr.blast(pos, w, carBodies);
  if (owner === 'env' && !ride) { const d = pos.distanceTo(new THREE.Vector3(P.pos.x, P.pos.y + 0.9, P.pos.z)); if (d < w.splash) takeDamage(w.dmg * (1 - d / w.splash), ''); }
  if (pos.distanceTo(camera.position) < 60) { burst({ freq: 260, to: 60, q: 0.5, dur: 0.5, vol: 0.3 * (1 - pos.distanceTo(camera.position) / 60) }); }
  for (const pd of pedSys.peds) { if (!pd.g.visible || pd.state === 'down') continue; const d = pd.g.position.distanceTo(pos); if (d < w.splash) pedSys.hit(pd, w.dmg * (1 - d / w.splash), new THREE.Vector3().subVectors(pd.g.position, pos)); } tone(70, 0.5, 0.25, 'sine', 30); burst({ freq: 800, to: 150, q: 0.5, dur: 0.45, vol: pos.distanceTo(camera.position) < 40 ? 0.25 : 0.06 });
  for (let i = 0; i < 18; i++) { const m = new THREE.Mesh(splatGeo, splatMat); m.position.copy(pos); m.scale.setScalar(2.2); scene.add(m); S.parts.push({ m, v: new THREE.Vector3(rand(-6, 6), rand(2, 7), rand(-6, 6)), life: rand(0.5, 0.9) }); }
  if (owner === 'r') { const d = pos.distanceTo(new THREE.Vector3(P.pos.x, P.pos.y + 0.9, P.pos.z)); if (d < w.splash) takeDamage(w.dmg * (1 - d / w.splash), arsenalBy); }
}
let arsenalBy = '';
const playKids = createPlayKids({ THREE, scene, gh, rand, TAU, snow: snowSys, makePerson: (o) => makePerson({ THREE, scene, canvasTex, TAU }, o), playgrounds: world.playgrounds, resolve: (p, r) => resolve(p, r), throwBall: (from, to) => spawnBall('pk', from, aimVelocity(from, to, 13)), sfx });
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
const splatMats = new Map();
function splatMatFor(col) { if (col === undefined || col === 0xffffff) return splatMat; if (!splatMats.has(col)) splatMats.set(col, new THREE.MeshBasicMaterial({ color: col })); return splatMats.get(col); }
function splat(pos, n = 8, col) {
  if (pos.distanceTo(camera.position) < 25) sfx.splat();
  const mat = splatMatFor(col);
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(splatGeo, mat); m.position.copy(pos); scene.add(m);
    S.parts.push({ m, v: new THREE.Vector3(rand(-2, 2), rand(1, 3.5), rand(-2, 2)), life: rand(0.35, 0.7) });
  }
}
const ballGeo = new THREE.SphereGeometry(0.1, 8, 6), ballMat = new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x6a7899 });
function spawnBall(owner, from, vel, w = null) {
  const m = w && w.id > 0 ? arsenal.projMesh(w) : new THREE.Mesh(ballGeo, ballMat); m.position.copy(from); scene.add(m);
  S.proj.push({ owner, m, v: vel.clone(), life: w && w.grav < 1 ? 4 : 5, w: w || WEAPONS[0], bounce: w ? w.bounce || 0 : 0, long: !!(w && w.long), spin: !!(w && w.spin), trail: w ? w.trail : 0, trailT: 0, col: m.userData.col, sp: new THREE.Vector3(rand(-9, 9), rand(-9, 9), rand(-9, 9)) });
}
const GRAV = 11;
function aimVelocity(from, to, speed) {
  const d = to.clone().sub(from), dist = d.length(), t = dist / speed;
  const v = d.normalize().multiplyScalar(speed); v.y += 0.5 * GRAV * t; return v;
}

function makeKid(i) {
  const st = KID_STYLE[i], mesh = makeHuman(Object.assign({ scale: 1.05 }, st));
  const sled = new THREE.Group(); sled.position.y = 0.5; sled.visible = false; mesh.add(sled);
  const sc = [0xd8302a, 0x2a6ad8, 0xf0c02a, 0x2aa85a][i];
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.3, 0.04, 22), lam(sc)); sled.add(disc);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.028, 6, 24), lam(sc)); rim.rotation.x = Math.PI / 2; rim.position.y = 0.03; sled.add(rim);
  for (const s of [-1, 1]) { const h = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.012, 5, 10, Math.PI), lam(0x222222)); h.position.set(s * 0.3, 0.06, 0.05); h.rotation.y = Math.PI / 2; sled.add(h); }
  const k = { sled, act: null, build: null, buildCD: rand(4, 30), pose: null, sledCD: rand(4, 20), laps: 0, slideV: new THREE.Vector2(), slideT: 0, spin: 0, spinRate: 0, hillPt: new THREE.Vector3(), aim: new THREE.Vector3(), i, m: mesh, hits: 0, state: 'play', target: new THREE.Vector3(), retarget: 0, speed: rand(2.5, 3.3), phase: Math.random() * 6, flash: 0, dodge: 0, dodgeDir: 1, nextThrow: rand(4, 9), armT: 0, face: 0, door: null };
  return k;
}
const KID_START = [[10, 0, -3], [17, 0, -2], [-3, 0, -14], [-22, 0, 2]];
const granny = {};
const dogSys = createDogs({ THREE, scene, gh, rand, TAU, resolve, canvasTex, circles });
const dogs = dogSys.dogs;
const trashEv = createTrashEvent({ THREE, scene, gh, rand, TAU, canvasTex, windows: world.windows, makePerson: (o) => makePerson({ THREE, scene, canvasTex, TAU }, o) });
const ordinal = (n) => n + (n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th');
function makeGranny() {
  granny.m = makeHuman({ babushka: true, coat: 0x5a3a46, hat: 0x9a2630, pants: 0x6a4a3a, boots: 'valenki', bootColor: 0x2a2a2e, mitt: 0x5a4a3a, skin: 0xe8b8a0, scarf: '#9a2630', bag: true, scale: 1.1 });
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
  S.kids = []; S.proj = []; S.parts = []; for (const s of S.stuck) s.m.removeFromParent(); S.stuck = [];
}
function resetGame(mode) {
  if (ride) exitRide();
  P.hp = 100; P.dead = 0; P.jumpT = 0; P.speedT = 0;
  clearWorld(); snowSys.abandonAll();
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
  P.jumpT = Math.max(0, P.jumpT - dt); P.speedT = Math.max(0, P.speedT - dt);
  if (((P.jumpT > 0) !== (P._j > 0)) || ((P.speedT > 0) !== (P._s > 0)) || Math.floor(P.jumpT) !== Math.floor(P._j || 0) || Math.floor(P.speedT) !== Math.floor(P._s || 0)) { P._j = P.jumpT; P._s = P.speedT; hudWeapon(); }
  arsenal.update(dt, P.pos, camera.position, onPickup);
  const zw = curWeapon(), wantFov = zoomHeld && zw.zoom && !ride ? zw.zoom : 72;
  if (Math.abs(camera.fov - wantFov) > 0.1) { camera.fov += (wantFov - camera.fov) * Math.min(1, dt * 12); camera.updateProjectionMatrix(); }
  if (P.dead > 0) {
    P.dead -= dt; camera.position.set(P.pos.x, P.pos.y + 0.4, P.pos.z); camera.rotation.set(0.9, P.yaw, 0.3);
    if (P.dead <= 0) respawn();
    return;
  }
  arsenal.updateView(dt, P.vel.length() > 1);
  if (ride) {
    updateRide(dt);
    if (ride && ride.kind !== 'drive') { S.cool -= dt; if ((mouseDown || touch.throw) && !S.over) throwBall(); }
    $('hint').textContent = ride ? tr(ride.kind === 'drive' ? 'hDriving' : 'hExit') : '';
    return;
  }
  { const nr = nearestRide(); $('hint').textContent = nr ? tr(HINT[nr.kind]) : ''; }
  const fw = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0) + touch.y;
  const st = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0) + touch.x;
  let ix = st, iz = fw; const len = Math.hypot(ix, iz); if (len > 1) { ix /= len; iz /= len; }
  const run = keys.ShiftLeft || keys.ShiftRight || touch.run;
  const speed = (run ? 7.2 : 4.4) * (P.speedT > 0 ? 1.75 : 1);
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
  { const hw = phys.pushOut(P.pos, 0.38, (b) => !!b.tv); if (hw && hw.v > 2) { P.slide.x += hw.dx * Math.min(8, hw.v); P.slide.y += hw.dz * Math.min(8, hw.v); flash(0.3); sfx.thud(); } }
  { const hit = traffic.pushOut(P.pos, 0.38); if (hit && hit.v > 1.5) { P.slide.x += hit.dx * Math.min(8, hit.v); P.slide.y += hit.dz * Math.min(8, hit.v); flash(0.3); sfx.thud(); } }

  // vertical
  if ((keys.Space || touch.jump) && P.grounded) { P.vy = P.jumpT > 0 ? 10 : 5.2; P.grounded = false; }
  const g0 = gh(P.pos.x, P.pos.z);
  if (!P.grounded) { P.vy -= (P.jumpT > 0 ? 9 : 14) * dt; P.pos.y += P.vy * dt; if (P.pos.y <= g0 && P.vy <= 0) { P.pos.y = g0; P.vy = 0; P.grounded = true; } }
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
  if (S.cool > 0 || P.dead > 0) return;
  const w = curWeapon(), slot = P.inv[P.cur];
  if (w.id === 0) {
    if (S.mode === 'challenge' && S.balls <= 0) return;
    S.cool = 0.38; P.throwAnim = 1;
    if (S.mode === 'challenge') { S.balls--; hudBalls(); }
    const dir = new THREE.Vector3(); camera.getWorldDirection(dir);
    const from = camera.position.clone().addScaledVector(dir, 0.5); from.y -= 0.12;
    const v = dir.clone().multiplyScalar(21); v.x += (P.vel.x + P.slide.x) * 0.25; v.z += (P.vel.y + P.slide.y) * 0.25; v.y += 1.4;
    spawnBall('p', from, v); sfx.throw();
    if (net) net.sendThrow(from, v, 0);
    return;
  }
  S.cool = 1 / w.rate; slot.ammo--;
  const dir = new THREE.Vector3(); camera.getWorldDirection(dir);
  const from = camera.localToWorld(arsenal.muzzle(w));
  const right = new THREE.Vector3().crossVectors(dir, camera.up).normalize(), up = new THREE.Vector3().crossVectors(right, dir).normalize();
  for (let k = 0; k < w.pellets; k++) {
    const a = rand(0, TAU), r = Math.sqrt(Math.random()) * w.spread;
    const d = dir.clone().addScaledVector(right, Math.cos(a) * r).addScaledVector(up, Math.sin(a) * r);
    if (w.lob) d.y += w.lob;
    d.normalize();
    const v = d.multiplyScalar(w.spd); v.x += P.vel.x * 0.2; v.z += P.vel.y * 0.2;
    spawnBall('p', from, v, w);
    if (net) net.sendThrow(from, v, w.id);
  }
  arsenal.kick(w); weaponSound(w);
  if (slot.ammo <= 0) { P.inv.splice(P.cur, 1); selectSlot(0); }
  hudWeapon();
}

/* ---------------- rides: swings, slides, the carousel, dome climbers, parked cars ---------------- */
let ride = null;
const RIDER = { state: 'player' };
const _v = new THREE.Vector3();
function nearestRide() {
  const px = P.pos.x, pz = P.pos.z, near = (x, z, r) => Math.hypot(x - px, z - pz) < r;
  let best = null, bd = 1e9;
  const consider = (d, r) => { if (d < bd) { bd = d; best = r; } };
  for (const pc of world.parkedCars) { if (pc.wrecked) continue; const d = Math.hypot(pc.x - px, pc.z - pz); if (d < pc.L / 2 + 1.4) consider(d - 0.5, { kind: 'drive', pc }); }
  for (const st of world.swingSets) st.pivots.forEach((pv, i) => { if (st.occ[i]) return; _v.set(0, -1.9, 0); pv.localToWorld(_v); const d = Math.hypot(_v.x - px, _v.z - pz); if (d < 2.2) consider(d, { kind: 'swing', st, i }); });
  for (const s of world.slides) { const d = Math.hypot(s.foot.x - px, s.foot.z - pz); if (d < 2.4) consider(d, { kind: 'slide', s }); }
  { const c = world.carousel, d = Math.hypot(c.x - px, c.z - pz); if (d < 2.6) consider(d, { kind: 'carousel' }); }
  for (const dm of world.domes) { const d = Math.hypot(dm.x - px, dm.z - pz); if (d < 2.8) consider(d + 0.3, { kind: 'dome', dm }); }
  if (near(ball.pos.x, ball.pos.z, 2.6)) consider(Math.hypot(ball.pos.x - px, ball.pos.z - pz) + 0.8, { kind: 'kick' });
  return best;
}
const HINT = { swing: 'hSwing', slide: 'hSlide', carousel: 'hCarousel', dome: 'hDome', drive: 'hDrive', kick: 'hKick' };
function useE() {
  if (!S.running || S.paused) return;
  if (ride) { if (ride.kind === 'drive' && (ride.trk || ride.crash)) return; exitRide(); return; }
  const r = nearestRide();
  if (!r) { world.interact(P.pos.x, P.pos.z); return; }
  if (r.kind === 'kick') { kickOrPush(); return; }
  enterRide(r);
}
let engine = null;
function enterRide(r) {
  ride = r; P.vel.set(0, 0); P.slide.set(0, 0); P.vy = 0;
  if (r.kind === 'swing') { r.st.occ[r.i] = RIDER; P.yaw = r.st.rot + Math.PI; }
  if (r.kind === 'slide') { r.t = 0; r.from = P.pos.clone(); sfx.throw(); }
  if (r.kind === 'carousel') { const c = world.carousel; c.g.updateMatrixWorld(); const a = Math.atan2(P.pos.z - c.z, P.pos.x - c.x); r.local = c.g.worldToLocal(new THREE.Vector3(c.x + Math.cos(a) * 1.0, c.g.position.y, c.z + Math.sin(a) * 1.0)); r.lastRot = c.g.rotation.y; }
  if (r.kind === 'drive') {
    const pc = r.pc; r.vx = 0; r.vz = 0; r.steer = 0; hand.visible = false;
    phys.release(pc.mesh); pc.mesh.rotation.set(0, pc.yaw, 0);   // you put it back on its wheels
    r.y = gh(pc.x, pc.z); r.vy = 0; r.air = false; r.pitch = 0; r.roll = 0; r.shake = 0;
    for (const c of pc.circ) { c[0] = 1e6; c[1] = 1e6; }   // don't collide with yourself
    r.cam = camera.position.clone();
    if (AC) { const o = AC.createOscillator(), f = AC.createBiquadFilter(), gn = AC.createGain(); o.type = 'sawtooth'; o.frequency.value = 38; f.type = 'lowpass'; f.frequency.value = 420; gn.gain.value = 0.05; o.connect(f); f.connect(gn); gn.connect(master); o.start(); engine = { o, gn }; }
    sfx.kick();
  }
}
function exitRide() {
  const r = ride; if (!r) return; ride = null; camera.up.set(0, 1, 0);
  if (r.kind === 'swing') { r.st.occ[r.i] = null; _v.set(0, -1.9, 0); r.st.pivots[r.i].localToWorld(_v); P.pos.set(_v.x - Math.sin(r.st.rot) * 1.1, 0, _v.z - Math.cos(r.st.rot) * 1.1); }
  if (r.kind === 'dome') { P.pos.set(r.dm.x + Math.sin(P.yaw) * 2.4, 0, r.dm.z + Math.cos(P.yaw) * 2.4); }
  if (r.kind === 'carousel') { const c = world.carousel, a = Math.atan2(P.pos.z - c.z, P.pos.x - c.x); P.pos.set(c.x + Math.cos(a) * 2.0, 0, c.z + Math.sin(a) * 2.0); }
  if (r.kind === 'drive') {
    const pc = r.pc, side = -1; world.setCarPose(pc, pc.x, pc.z, pc.yaw); pc.mesh.rotation.set(0, pc.yaw, 0);
    if (r.air || Math.hypot(r.vx, r.vz) > 4) { pc.mesh.position.y = r.y + 0.02; phys.kick(pc.body, r.vx, r.vy || 0, r.vz, 0); }   // it rolls on without you
    P.pos.set(pc.x + Math.cos(pc.yaw) * side * (pc.W / 2 + 0.9), 0, pc.z - Math.sin(pc.yaw) * side * (pc.W / 2 + 0.9));
    P.yaw = pc.yaw + Math.PI; P.pitch = 0; hand.visible = true;
    if (engine) { try { engine.o.stop(); } catch (e) {} engine = null; }
  }
  resolve(P.pos, 0.38); P.pos.y = gh(P.pos.x, P.pos.z); P.grounded = true;
}
// on a loop or a half-pipe, or tumbling after falling off one
function driveSpecial(r, pc, dt, fw, st) {
  const m = pc.mesh, fwd = new THREE.Vector3(0, 0, 1), up = new THREE.Vector3(0, 1, 0);
  if (r.trk) {
    const res = tracks.step(r.trk, dt, { fw, st, hand: keys.Space, bump: (k) => { sfx.thud(); r.shake = k; } }, pc.L, m);
    if (res) {
      r.trk = null;
      if (window.__tr) window.__tr.ev.push(res.exit);
      if (res.exit === 'fall') {   // not fast enough upside down: off it comes
        r.crash = true; camera.up.set(0, 1, 0); phys.kick(pc.body, res.v.x, res.v.y, res.v.z, 0.8); sfx.crash(1);
      } else {
        const hl = Math.hypot(res.fwd.x, res.fwd.z), vl = Math.hypot(res.v.x, res.v.z);
        pc.yaw = hl > 0.2 ? Math.atan2(res.fwd.x, res.fwd.z) : vl > 0.5 ? Math.atan2(res.v.x, res.v.z) : pc.yaw;
        r.vx = res.v.x; r.vz = res.v.z; r.y = res.X.y; r.vy = res.v.y; r.air = res.X.y > gh(res.X.x, res.X.z) + 0.15; r.pitch = 0; r.roll = 0;
        world.setCarPose(pc, res.X.x, res.X.z, pc.yaw); m.rotation.set(0, pc.yaw, 0); m.position.y = r.y + 0.02; for (const c of pc.circ) { c[0] = 1e6; c[1] = 1e6; }
        P.pos.set(res.X.x, r.y, res.X.z); camera.up.set(0, 1, 0);
        return;
      }
    } else {
      const X = r.trk.X; P.pos.copy(X); pc.x = X.x; pc.z = X.z;
      fwd.applyQuaternion(m.quaternion); up.applyQuaternion(m.quaternion);
      if (Math.hypot(fwd.x, fwd.z) > 0.2) pc.yaw = Math.atan2(fwd.x, fwd.z);
      const sp = Math.hypot(r.trk.vp, r.trk.vq, r.trk.vh || 0);
      if (engine) { engine.o.frequency.setTargetAtTime(38 + sp * 5.5, AC.currentTime, 0.1); }
      // TV cameras: side-on for a loop, along the pipe from up on the deck for a half-pipe
      const t = r.trk.t, want = new THREE.Vector3();
      if (t.type === 'loop') want.copy(t.B).addScaledVector(t.f, -1.5).addScaledVector(t.Sl, -10).setY(t.h0 + t.R * 0.9);
      else want.set(t.x, t.h0 + t.R + 3.2, t.z).addScaledVector(t.A, THREE.MathUtils.clamp(r.trk.p, -t.L / 2, t.L / 2) - 12);
      r.cam.lerp(want, Math.min(1, dt * 4)); camera.position.copy(r.cam); camera.up.set(0, 1, 0);
      camera.lookAt(X.x, X.y + 0.8, X.z);
      if (window.__tr) window.__tr.maxH = Math.max(window.__tr.maxH || 0, X.y - gh(X.x, X.z) + (r.trk.h || 0) * 0);
      return;
    }
  }
  // tumbling: the car is a physics body until it comes to rest, then you're back in control
  P.pos.copy(m.position); camera.up.set(0, 1, 0);
  const want = new THREE.Vector3(m.position.x - Math.sin(pc.yaw) * 8, m.position.y + 4, m.position.z - Math.cos(pc.yaw) * 8);
  r.cam.lerp(want, Math.min(1, dt * 3)); camera.position.copy(r.cam); camera.lookAt(m.position.x, m.position.y + 0.8, m.position.z);
  if (!phys.isActive(m)) {
    r.crash = false; if (window.__tr) window.__tr.ev.push('righted');
    m.rotation.set(0, pc.yaw, 0); r.y = gh(pc.x, pc.z); r.vx = 0; r.vz = 0; r.vy = 0; r.air = false; r.pitch = 0; r.roll = 0;
    world.setCarPose(pc, pc.x, pc.z, pc.yaw); for (const c of pc.circ) { c[0] = 1e6; c[1] = 1e6; }
  }
}
function updateRide(dt) {
  const r = ride, fw = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0) + touch.y;
  if (r.kind === 'swing') {
    const pv = r.st.pivots[r.i]; _v.set(0, -1.9, 0); pv.localToWorld(_v);
    if (fw > 0.3) r.st.pump = 0.4;
    P.pos.set(_v.x, gh(_v.x, _v.z), _v.z);
    camera.position.set(_v.x, _v.y + 0.75, _v.z); camera.rotation.set(P.pitch - pv.rotation.x * 0.6, P.yaw, 0);
  } else if (r.kind === 'slide') {
    const s = r.s; r.t += dt;
    if (r.t < 1.4) { const q = r.t / 1.4; P.pos.set(r.from.x + (s.top.x - r.from.x) * q, 0, r.from.z + (s.top.z - r.from.z) * q); camera.position.set(P.pos.x, s.foot.y + (s.top.y - s.foot.y) * q + 1.35, P.pos.z); P.pos.y = gh(P.pos.x, P.pos.z); }
    else {
      const q = Math.min(0.999, (r.t - 1.4) / 1.2) * (s.chute.length - 1), i = Math.floor(q), f = q - i, a = s.chute[i], b = s.chute[Math.min(i + 1, s.chute.length - 1)];
      if (!r.whee) { r.whee = true; tone(500, 0.6, 0.1, 'triangle', 1100); burst({ freq: 900, to: 300, q: 0.6, dur: 1.0, vol: 0.12 }); }
      P.pos.set(a.x + (b.x - a.x) * f, 0, a.z + (b.z - a.z) * f); camera.position.set(P.pos.x, a.y + (b.y - a.y) * f + 0.85, P.pos.z); P.pos.y = gh(P.pos.x, P.pos.z);
      let dy = s.rot + Math.PI - P.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); P.yaw += dy * Math.min(1, dt * 3);
      if (r.t > 2.6) { ride = null; P.pos.set(s.end.x, gh(s.end.x, s.end.z), s.end.z); P.slide.set(-Math.sin(P.yaw) * 2, -Math.cos(P.yaw) * 2); }
    }
    camera.rotation.set(P.pitch, P.yaw, 0);
  } else if (r.kind === 'carousel') {
    const c = world.carousel; if (fw > 0.3) c.spin = Math.min(4, c.spin + dt * 1.6);
    _v.copy(r.local); c.g.localToWorld(_v); P.yaw += c.g.rotation.y - r.lastRot; r.lastRot = c.g.rotation.y;
    P.pos.set(_v.x, gh(_v.x, _v.z), _v.z); camera.position.set(_v.x, _v.y + 1.45, _v.z); camera.rotation.set(P.pitch, P.yaw, 0);
  } else if (r.kind === 'dome') {
    P.pos.set(r.dm.x, gh(r.dm.x, r.dm.z), r.dm.z); camera.position.set(r.dm.x, r.dm.top + 1.25, r.dm.z); camera.rotation.set(P.pitch, P.yaw, 0);
  } else if (r.kind === 'drive') {
    const pc = r.pc, st = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0) + touch.x;
    if (r.crash || r.trk) { driveSpecial(r, pc, dt, fw, st); return; }
    camera.up.set(0, 1, 0);
    const fx = Math.sin(pc.yaw), fz = Math.cos(pc.yaw);
    let vf = r.vx * fx + r.vz * fz, vl = r.vx * fz - r.vz * fx;     // forward and sideways speed
    const hand2 = keys.Space;
    if (r.air) { /* no grip in the air */ } else if (fw > 0.1) vf += (vf < -0.5 ? 14 : 7) * fw * dt; else if (fw < -0.1) vf += (vf > 0.5 ? -14 : -4) * -fw * dt; else vf *= Math.exp(-dt * 0.35);
    if (hand2 && !r.air) vf *= Math.exp(-dt * 2.2);
    r.boostT = Math.max(0, (r.boostT || 0) - dt);
    { const vmax = r.boostT > 0 ? 26 : 19; if (vf > vmax) vf = Math.max(vmax, vf - 5 * dt); vf = Math.max(-6, vf); }
    if (!r.air) vl *= Math.exp(-dt * (hand2 ? 0.6 : 2.6));                        // snow: the back end likes to slide
    r.steer += (st - r.steer) * Math.min(1, dt * 6);
    if (!r.air) pc.yaw -= r.steer * vf / (pc.L * 0.62) * dt * (hand2 ? 1.6 : 1);
    const nfx = Math.sin(pc.yaw), nfz = Math.cos(pc.yaw);
    r.vx = nfx * vf + nfz * vl; r.vz = nfz * vf - nfx * vl;
    let x = pc.x + r.vx * dt, z = pc.z + r.vz * dt;
    // a sudden step up (the back of a ramp, a kerb of ice) is a wall, not something to drive up
    if (gh(x, z) > r.y + (r.air ? 0.25 : 0.55)) { x = pc.x; z = pc.z; const sp0 = Math.hypot(r.vx, r.vz); r.vx *= -0.3; r.vz *= -0.3; if (sp0 > 4) { sfx.crash(Math.min(1, sp0 / 15)); r.shake = 0.5; } }
    // ram other cars: they get shoved and thrown, you lose speed
    { const sp0 = Math.hypot(r.vx, r.vz);
      if (sp0 > 6 && destr.ramTree(x + nfx * pc.L / 2, z + nfz * pc.L / 2, pc.W / 2, new THREE.Vector3(r.vx, 0, r.vz))) { r.vx *= 0.6; r.vz *= 0.6; sfx.crash(0.7); r.shake = 0.5; }
      if (sp0 > 4) for (const o of carBodies) {
        if (o === pc.body || !o.obj.visible || (o.rammed || 0) > clock) continue;
        const c = o.obj.position; if (Math.abs(c.x - x) > 7 || Math.abs(c.z - z) > 7 || Math.abs(c.y - r.y) > 1.8) continue;
        const ofx = Math.sin(o.obj.rotation.y), ofz = Math.cos(o.obj.rotation.y), inside = (px, pz) => { const dx = px - c.x, dz = pz - c.z; return Math.abs(dx * ofx + dz * ofz) < o.L / 2 + 0.25 && Math.abs(dx * ofz - dz * ofx) < o.W / 2 + 0.25; };
        const s = Math.sign(r.vx * nfx + r.vz * nfz) || 1, bx = x + nfx * s * (pc.L / 2 + 0.2), bz = z + nfz * s * (pc.L / 2 + 0.2), sx = nfz * pc.W * 0.45, sz = -nfx * pc.W * 0.45;
        if (inside(bx, bz) || inside(bx + sx, bz + sz) || inside(bx - sx, bz - sz)) {
          o.rammed = clock + 0.7; phys.kick(o, r.vx * 0.8, 1.5 + sp0 * 0.2, r.vz * 0.8, 0.9); r.vx *= 0.5; r.vz *= 0.5;
          sfx.crash(Math.min(1, sp0 / 14)); r.shake = Math.min(1, sp0 / 12); flash(0.2);
        }
      } }
    // bump into walls, trees, lamps and other cars
    let px = 0, pz = 0, hits = 0; const q = pc.L / 2 - 0.9;
    for (const o of [-q, 0, q]) { const t = { x: x + nfx * o, z: z + nfz * o }; const ox = t.x, oz = t.z; resolve(t, pc.W / 2); if (t.x !== ox || t.z !== oz) { px += t.x - ox; pz += t.z - oz; hits++; } }
    if (hits) { x += px / hits; z += pz / hits; const sp = Math.hypot(r.vx, r.vz); if (sp > 5) { sfx.thud(); flash(0.25); } r.vx *= 0.35; r.vz *= 0.35; }
    // up and down: follow the ground, take off where it falls away (ramps, the klint), land with a bump
    { const g0 = gh(x, z);
      if (r.y === undefined) { r.y = g0; r.vy = 0; r.air = false; r.pitch = 0; r.roll = 0; r.shake = 0; }
      const hopKey = keys.ShiftLeft || keys.ShiftRight;
      if (hopKey && !r.hopHeld && !r.air) { r.vy = 6.5; r.air = true; sfx.kick(); }
      r.hopHeld = hopKey;
      if (r.air) {
        r.vy -= 15 * dt; r.y += r.vy * dt; r.pitch += (-0.25 - r.pitch) * Math.min(1, dt * 0.8);   // the nose slowly drops
        if (r.y <= g0) {
          const imp = -r.vy; r.y = g0;
          if (imp > 3) { sfx.crash(Math.min(1, imp / 14)); r.shake = Math.min(1, imp / 10); const loss = Math.max(0.55, 1 - imp * 0.02); r.vx *= loss; r.vz *= loss; r.vy = imp * 0.22; r.air = r.vy > 1.3; if (imp > 9) flash(0.25); }
          else { r.vy = 0; r.air = false; }
        }
      } else {
        const pred = r.y + r.vy * dt - 7.5 * dt * dt;
        if ((g0 < pred - 0.04 && r.vy > 0.6) || g0 < r.y - 0.6) { r.air = true; r.y = pred; r.vy -= 15 * dt; }   // take off
        else { const nv = clamp((g0 - r.y) / Math.max(dt, 1e-3), -25, 25); r.vy += (nv - r.vy) * 0.5; r.y = g0; }
      }
      if (!r.air) {   // sit on the slope
        const fpx = nfx * pc.L * 0.4, fpz = nfz * pc.L * 0.4, spx = nfz * pc.W * 0.4, spz = -nfx * pc.W * 0.4;
        const tp0 = Math.atan2(gh(x + fpx, z + fpz) - gh(x - fpx, z - fpz), pc.L * 0.8), tr0 = Math.atan2(gh(x + spx, z + spz) - gh(x - spx, z - spz), pc.W * 0.8);
        r.pitch += (tp0 - r.pitch) * Math.min(1, dt * 10); r.roll += (tr0 - r.roll) * Math.min(1, dt * 10);
      }
      r.shake = Math.max(0, r.shake - dt * 2.5);
    }
    P.pos.set(x, r.y, z);
    const tp = traffic.pushOut(P.pos, pc.W / 2); if (tp) { r.vx *= 0.5; r.vz *= 0.5; if (tp.v > 3) sfx.thud(); }
    world.setCarPose(pc, P.pos.x, P.pos.z, pc.yaw); for (const c of pc.circ) { c[0] = 1e6; c[1] = 1e6; }
    pc.mesh.rotation.order = 'YXZ'; pc.mesh.position.y = r.y + 0.02; pc.mesh.rotation.x = -r.pitch; pc.mesh.rotation.z = r.roll;
    if (!r.air) {
      const pad = tracks.onPad(P.pos.x, P.pos.z, r.vx, r.vz);
      if (pad) { const vf2 = r.vx * pad.f.x + r.vz * pad.f.z; if (vf2 < 24) { r.vx += pad.f.x * (24 - vf2); r.vz += pad.f.z * (24 - vf2); } if (!r.boostT) { tone(220, 0.6, 0.12, 'sawtooth', 880); burst({ freq: 2400, to: 600, q: 0.7, dur: 0.5, vol: 0.12 }); } r.boostT = 1.6; }
      const ts = tracks.tryEnter({ x: P.pos.x, z: P.pos.z, vx: r.vx, vz: r.vz, yaw: pc.yaw, grounded: true });
      if (ts) { r.trk = ts; if (window.__tr) window.__tr.ev.push('on:' + ts.t.type); }
    }
    // people, kids and dogs jump out of the way
    const spd = Math.hypot(r.vx, r.vz);
    const shove = (p, onHit) => { const dx = p.x - P.pos.x, dz = p.z - P.pos.z, d = Math.hypot(dx, dz); if (d < pc.L / 2 + 0.4 && d > 1e-3) { p.x = P.pos.x + dx / d * (pc.L / 2 + 0.4); p.z = P.pos.z + dz / d * (pc.L / 2 + 0.4); if (spd > 3 && onHit) onHit(); } };
    for (const d of dogs) shove(d.m.position, () => dogSys.hit(d, sfx));
    for (const p of pedSys.peds) if (p.g.visible && p.state !== 'down') shove(p.g.position, () => pedSys.hit(p, spd * 6, new THREE.Vector3(r.vx, 0, r.vz)));
    for (const k of playKids.kids) shove(k.g.position, () => playKids.hit(k, true));
    for (const k of S.kids) if (k.state !== 'gone') shove(k.m.position);
    if (keys.KeyH && !r.honked) { r.honked = true; sfx.honk(false); } if (!keys.KeyH) r.honked = false;
    if (engine) { engine.o.frequency.setTargetAtTime(38 + Math.abs(vf) * 5.5, AC.currentTime, 0.1); engine.gn.gain.setTargetAtTime(0.035 + Math.min(0.05, Math.abs(fw) * 0.03), AC.currentTime, 0.1); }
    // chase camera
    const want = new THREE.Vector3(P.pos.x - nfx * 7.5, P.pos.y + 3.0, P.pos.z - nfz * 7.5);
    r.cam.lerp(want, Math.min(1, dt * 4)); camera.position.copy(r.cam);
    if (r.shake > 0) camera.position.add(new THREE.Vector3(rand(-1, 1), rand(-1, 1), rand(-1, 1)).multiplyScalar(r.shake * 0.25));
    camera.lookAt(P.pos.x + nfx * 3, P.pos.y + 1.0, P.pos.z + nfz * 3);
    P.yaw = Math.atan2(-nfx, -nfz);
  }
}

function kickOrPush() {
  const d = Math.hypot(ball.pos.x - P.pos.x, ball.pos.z - P.pos.z);
  if (d < 2.6) {
    const dir = new THREE.Vector3(); camera.getWorldDirection(dir);
    ball.vel.set(dir.x * 9, 3 + Math.max(0, dir.y) * 4, dir.z * 9); sfx.kick(); return;
  }
  world.interact(P.pos.x, P.pos.z);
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

// kids pick on the dogs and gulls too
function kidThrowTarget(k) {
  const p = k.m.position, c = [];
  for (const d of dogs) { const dd = Math.hypot(d.m.position.x - p.x, d.m.position.z - p.z); if (dd > 2 && dd < 14 && d.state !== 'flee') c.push({ kind: 'dog', d, dd }); }
  for (const q of gullSys.gulls) { const gp = q.g.position, dd = Math.hypot(gp.x - p.x, gp.z - p.z); if (gp.y < 9 && dd > 2 && dd < 18) c.push({ kind: 'gull', q, dd: dd * 0.7 }); }
  if (!c.length) return null;
  c.sort((a, b) => a.dd - b.dd); return c[Math.min(c.length - 1, (Math.random() * 3) | 0)];
}
function kidThrow(k, to, speed, err) {
  const p = k.m.position, from = new THREE.Vector3(p.x, gh(p.x, p.z) + 1.25, p.z);
  to.x += rand(-err, err); to.y += rand(-err * 0.6, err * 0.3); to.z += rand(-err, err);
  k.aim.copy(to); k.armT = 1;
  spawnBall('k', from, aimVelocity(from, to, speed));
  if (from.distanceTo(camera.position) < 30) sfx.throw();
}
function updateKids(dt) {
  const eye = camera.position;
  for (const k of S.kids) {
    if (k.state === 'gone') continue;
    const p = k.m.position, u = k.m.userData;
    k.flash = Math.max(0, k.flash - dt * 3.5); u.coat.emissive.setScalar(k.flash * 0.7);
    k.armT = Math.max(0, k.armT - dt * 3);
    let speed = k.speed;
    if (k.state === 'flee') {
      if (k.act === 'build') snowSys.abandon(k);
      k.act = null;
      const d = moveNPC(k.m, k.door, 6.2, dt, 0.4); speed = 6.2;
      if (d < 0.9) { k.state = 'gone'; k.m.visible = false; S.out++; hudKids(); subtitle(tr('home', { n: T[lang].names[k.i] })); }
      k.face = Math.atan2(k.door.x - p.x, k.door.z - p.z);
    } else if (k.act === 'slide') {
      // whee — sliding down the snow hill on a ledyanka
      const eps = 0.5, gx = (gh(p.x + eps, p.z) - gh(p.x - eps, p.z)) / (2 * eps), gz = (gh(p.x, p.z + eps) - gh(p.x, p.z - eps)) / (2 * eps), slope = Math.hypot(gx, gz);
      k.slideV.x -= gx * 16 * dt; k.slideV.y -= gz * 16 * dt;
      k.slideV.multiplyScalar(Math.exp(-dt * (slope > 0.06 ? 0.45 : 1.8)));
      p.x += k.slideV.x * dt; p.z += k.slideV.y * dt; k.slideT += dt;
      k.spin += k.spinRate * dt;
      speed = 0;
      k.face = Math.atan2(k.slideV.x, k.slideV.y) + k.spin;
      if ((k.slideV.length() < 0.35 && slope < 0.08) || k.slideT > 9) {
        k.laps--; k.sled.visible = false;
        if (k.laps > 0) { k.act = 'toHill'; k.hillPt.set(HILL.x + rand(-0.6, 0.6), 0, HILL.z + rand(-0.6, 0.6)); }
        else { k.act = null; k.sledCD = rand(25, 55); pickKidTarget(k); }
      }
    } else {
      if (k.act === 'build') {
        const r = snowSys.step(k, dt, sfx); speed = r.speed; k.face = r.face; k.pose = r.pose;
      } else if (k.act === 'toHill') {
        moveNPC(k.m, k.hillPt, speed, dt, 0.4);
        k.face = Math.atan2(k.hillPt.x - p.x, k.hillPt.z - p.z);
        if (Math.hypot(k.hillPt.x - p.x, k.hillPt.z - p.z) < 0.7) {
          k.act = 'slide'; k.slideT = 0; k.sled.visible = true; k.spin = 0; k.spinRate = rand(-2.2, 2.2);
          const a = rand(0, Math.PI * 2); k.slideV.set(Math.cos(a) * 2.4, Math.sin(a) * 2.4);
          if (p.distanceTo(eye) < 25) { sfx.yelp(); sfx.throw(); }
        }
      } else {
        k.retarget -= dt;
        if (k.retarget <= 0 || Math.hypot(k.target.x - p.x, k.target.z - p.z) < 0.8) pickKidTarget(k);
        k.sledCD -= dt; k.buildCD -= dt;
        const openPr = !k.act && Math.random() < dt * 0.2 ? snowSys.openNear(p, 22) : null;
        if (openPr) snowSys.join(k, openPr);
        else if (k.buildCD <= 0 && Math.random() < dt * 0.25) { k.buildCD = snowSys.start(k) ? rand(50, 110) : rand(8, 20); }
        else if (k.sledCD <= 0 && Math.random() < dt * 0.3) { k.act = 'toHill'; k.laps = 1 + ((Math.random() * 3) | 0); k.hillPt.set(HILL.x + rand(-0.6, 0.6), 0, HILL.z + rand(-0.6, 0.6)); }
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
        k.face = Math.atan2(k.target.x - p.x, k.target.z - p.z);
      }
      // throwing: at the player, or at a dog or a gull
      k.nextThrow -= dt;
      if (k.nextThrow <= 0 && k.act !== 'build') {
        k.nextThrow = rand(3, 7);
        const tgt = Math.random() < 0.55 ? kidThrowTarget(k) : null;
        if (tgt && tgt.kind === 'dog') {
          const d = tgt.d, dp = d.m.position, tt = tgt.dd / 14;
          kidThrow(k, new THREE.Vector3(dp.x + Math.cos(d.yaw) * d.speed * tt, gh(dp.x, dp.z) + 0.45, dp.z - Math.sin(d.yaw) * d.speed * tt), 14, 0.35);
        } else if (tgt && tgt.kind === 'gull') kidThrow(k, tgt.q.g.position.clone(), 15, 0.3);
        else if (Math.hypot(p.x - eye.x, p.z - eye.z) < 30) kidThrow(k, eye.clone(), 15, 0.9);
      }
      if (k.armT > 0.4) k.face = Math.atan2(k.aim.x - p.x, k.aim.z - p.z);
    }
    resolve(p, 0.4);
    p.y = gh(p.x, p.z) - (k.act === 'slide' ? 0.5 * k.m.scale.y : 0);
    k.phase += speed * dt * 3.4; animWalk(k.m, k.phase, 1);
    if (k.act === 'slide') {   // sitting on the sled, holding on
      u.legL.rotation.x = u.legR.rotation.x = -1.45; u.armL.rotation.x = u.armR.rotation.x = -0.55;
      u.armL.rotation.z = -0.35; u.armR.rotation.z = 0.35;
    } else { u.armL.rotation.z = u.armR.rotation.z = 0; }
    if (k.act === 'build') {   // pushing, heaving, decorating
      if (k.pose === 'push') { u.armL.rotation.x = u.armR.rotation.x = -1.25; }
      else if (k.pose === 'lift') { u.armL.rotation.x = u.armR.rotation.x = -2.7; u.legL.rotation.x = u.legR.rotation.x = 0; }
      else if (k.pose === 'decorate') { u.armR.rotation.x = -1.6 + Math.sin(clock * 9) * 0.35; u.armL.rotation.x = -0.5; u.legL.rotation.x = u.legR.rotation.x = 0; }
      else if (k.pose === 'wait') { u.armL.rotation.x = -0.3; u.armR.rotation.x = -2.6 + Math.sin(clock * 6 + k.i) * 0.4; u.legL.rotation.x = u.legR.rotation.x = 0; }
    }
    if (k.armT > 0) k.m.userData.armR.rotation.x = -2.4 * Math.sin(k.armT * Math.PI * 0.8);
    let da = k.face - k.m.rotation.y; da = Math.atan2(Math.sin(da), Math.cos(da)); k.m.rotation.y += da * Math.min(1, dt * (k.act === 'slide' ? 20 : 10));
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

const gsplat = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
  x.fillStyle = 'rgba(248,248,242,.96)';
  for (let i = 0; i < 14; i++) { x.beginPath(); x.ellipse(128 + rand(-60, 60), 128 + rand(-60, 60), rand(10, 40), rand(8, 26), rand(0, 3), 0, TAU); x.fill(); }
  x.beginPath(); x.arc(128, 128, 55, 0, TAU); x.fill();
  for (let i = 0; i < 8; i++) { const a = rand(0, TAU), l = rand(60, 120); x.fillRect(128 + Math.cos(a) * 40, 128 + Math.sin(a) * 40, 10, l); }
  x.fillStyle = 'rgba(90,90,80,.65)'; x.beginPath(); x.arc(128 + rand(-15, 15), 128 + rand(-15, 15), 18, 0, TAU); x.fill();
  const el = document.createElement('div');
  Object.assign(el.style, { position: 'fixed', width: '46vmin', height: '46vmin', pointerEvents: 'none', backgroundImage: `url(${c.toDataURL()})`, backgroundSize: 'contain', opacity: 0, zIndex: 4 });
  document.body.appendChild(el); return el;
})();
function gullHitPlayer() {
  gsplat.style.transition = 'none'; gsplat.style.left = rand(15, 55) + 'vw'; gsplat.style.top = rand(5, 45) + 'vh'; gsplat.style.transform = `rotate(${rand(0, 360)}deg)`; gsplat.style.opacity = 1;
  setTimeout(() => { gsplat.style.transition = 'opacity 3s'; gsplat.style.opacity = 0; }, 2500);
  subtitle(tr('gullHit'), 3); sfx.squish(); sfx.gull();
}
function updateDogs(dt) { dogSys.update(dt, { player: P.pos, ball, sfx, onPoop: () => { if (S.running) { subtitle(tr('poop'), 2.6); sfx.squish(); } } }); }

/* ---------------- projectiles ---------------- */
function inCyl(pos, e, r, h) { const dx = pos.x - e.x, dz = pos.z - e.z; if (dx * dx + dz * dz > r * r) return false; const y0 = gh(e.x, e.z); return pos.y > y0 && pos.y < y0 + h; }
function removeProj(i) { scene.remove(S.proj[i].m); S.proj.splice(i, 1); }
function updateProj(dt) {
  let vmax = 0; for (const b of S.proj) vmax = Math.max(vmax, b.v.lengthSq());
  const n = Math.min(8, Math.max(1, Math.ceil(Math.sqrt(vmax) * dt / 0.6)));
  for (let k = 0; k < n; k++) updateProjStep(dt / n);
}
function updateProjStep(dt) {
  for (let i = S.proj.length - 1; i >= 0; i--) {
    const b = S.proj[i], pos = b.m.position;
    const bw = b.w || WEAPONS[0];
    b.v.y -= (b.w ? bw.grav : GRAV) * dt; pos.addScaledVector(b.v, dt); b.life -= dt;
    if (b.long) b.m.lookAt(pos.x - b.v.x, pos.y - b.v.y, pos.z - b.v.z);
    else if (b.spin) { b.m.rotation.x += b.sp.x * dt; b.m.rotation.y += b.sp.y * dt; b.m.rotation.z += b.sp.z * dt; }
    if (b.trail && (b.trailT -= dt) <= 0) { b.trailT = 0.025; const t = new THREE.Mesh(splatGeo, splatMatFor(b.trail)); t.position.copy(pos); t.scale.setScalar(1.4); scene.add(t); S.parts.push({ m: t, v: new THREE.Vector3(rand(-0.4, 0.4), rand(-0.2, 0.6), rand(-0.4, 0.4)), life: 0.35 }); }
    const gy = gh(pos.x, pos.z);
    if (pos.y <= gy + 0.06 && b.bounce > 0 && b.v.y < 0) { pos.y = gy + 0.07; b.v.y *= -0.55; b.v.x *= 0.75; b.v.z *= 0.75; b.bounce--; if (pos.distanceTo(camera.position) < 25) tone(600, 0.05, 0.05, 'sine', 300); }
    let dead = b.life <= 0 || pos.y <= gy + 0.06, stick = !dead || b.life <= 0 ? null : 'ground';
    if (!dead) { const sh = snowSys.hitTest(pos, b.v); if (sh) { dead = true; splat(pos, sh === 'head' ? 12 : 6); if (sh === 'head' && pos.distanceTo(camera.position) < 30) sfx.thud(); } }
    const envShot = (b.owner === 'p' || b.owner === 'r') && bw.id > 0;
    if (!dead && (b.owner === 'p' || b.owner === 'r')) {
      const tr = destr.treeHit(pos);
      if (tr) { if (b.bounce > 0 && !bw.splash) { b.v.x *= -0.5; b.v.z *= -0.5; b.bounce--; } else { dead = true; stick = 'wall'; if (envShot && !bw.splash) destr.damageTree(tr, bw.dmg, b.v); else if (b.owner === 'p' && !bw.id) needWeapon(); } }
      if (!dead) { const sc = destr.staticCarHit(pos); if (sc) { dead = true; stick = 'wall'; if (envShot && !bw.splash) destr.damageStatic(sc, bw.dmg, b.v); if (pos.distanceTo(camera.position) < 30) tone(300, 0.08, 0.1, 'square', 90); } }
    }
    if (!dead) for (const bx of boxes) if (pos.x > bx[0] && pos.x < bx[1] && pos.z > bx[2] && pos.z < bx[3] && pos.y < bx[4]) {
      if (b.bounce > 0 && !bw.splash) {   // ricochet off the wall (grenades and bombs go off instead)   // ricochet off the wall
        const dl = pos.x - bx[0], dr = bx[1] - pos.x, dn = pos.z - bx[2], df = bx[3] - pos.z, mn = Math.min(dl, dr, dn, df);
        if (mn === dl) { pos.x = bx[0] - 0.02; b.v.x = -Math.abs(b.v.x); } else if (mn === dr) { pos.x = bx[1] + 0.02; b.v.x = Math.abs(b.v.x); }
        else if (mn === dn) { pos.z = bx[2] - 0.02; b.v.z = -Math.abs(b.v.z); } else { pos.z = bx[3] + 0.02; b.v.z = Math.abs(b.v.z); }
        b.v.multiplyScalar(0.7); b.bounce--; if (pos.distanceTo(camera.position) < 25) tone(700, 0.05, 0.05, 'sine', 350);
      } else { dead = true; stick = 'wall'; if (envShot && !bw.splash) destr.hitBox(bx, pos, bw.dmg); else if (b.owner === 'p' && !bw.id) needWeapon(); }
      break;
    }
    if (!dead) { const ch = carHitTest(pos); if (ch) {
      const sp = b.v.length(), dir = b.v.clone().setY(0).normalize();
      if (b.bounce > 0 && !bw.splash) {   // bounce off the car body
        if (ch.top < 0.25 && b.v.y < 0) b.v.y = -b.v.y * 0.6; else { const nx = Math.abs(ch.a) / ch.o.L > Math.abs(ch.lat) / ch.o.W ? [ch.fx * Math.sign(ch.a), ch.fz * Math.sign(ch.a)] : [ch.fz * Math.sign(ch.lat), -ch.fx * Math.sign(ch.lat)]; const vn = b.v.x * nx[0] + b.v.z * nx[1]; if (vn < 0) { b.v.x -= 2 * vn * nx[0]; b.v.z -= 2 * vn * nx[1]; } }
        b.v.multiplyScalar(0.7); b.bounce--; pos.addScaledVector(b.v, 0.02);
        if (pos.distanceTo(camera.position) < 25) tone(420, 0.06, 0.06, 'square', 200);
      } else {
        dead = true; stick = { car: ch.o };
        if (!bw.splash) {
          phys.wobble(ch.o, dir, Math.min(3, 0.4 + bw.dmg / 14) * (bw.id === 0 ? 0.5 : 1));
          if (envShot) destr.damageCar(ch.o, bw.dmg, dir);
          if (bw.dmg >= 40) phys.kick(ch.o, dir.x * bw.dmg * 0.04, bw.dmg * 0.03, dir.z * bw.dmg * 0.04, 0.6);
          if (pos.distanceTo(camera.position) < 30) tone(bw.id === 0 ? 180 : 320, 0.08, 0.1, 'square', 90);
        }
        if (b.owner === 'p' && sp > 0) hitMarker();
      }
    } }
    if (b.owner === 'p') for (const k of S.kids) { const d = Math.hypot(pos.x - k.m.position.x, pos.z - k.m.position.z); const dy = pos.y - (k.m.position.y + 0.8); const dd = Math.hypot(d, dy); if (dd < (window.__minD ?? 1e9)) window.__minD = dd; }
    if (!dead && b.owner === 'p') {
      for (const k of S.kids) if (k.state === 'play' && inCyl(pos, k.m.position, 0.48, 1.6)) { hitKid(k, pos); dead = true; break; }
      if (!dead && granny.m.visible && inCyl(pos, granny.m.position, 0.5, 1.7)) {
        dead = true; splat(pos, 6); sfx.granny();
        if (S.mode === 'challenge') { S.balls = Math.max(0, S.balls - 3); hudBalls(); }
        subtitle(tr('grannyHit'), 3);
      }
      if (!dead && gullSys.hitTest(pos)) { dead = true; splat(pos, 6); sfx.gull(); }
      if (!dead) { const ak = playKids.hitTest(pos); if (ak) { playKids.hit(ak, true); dead = true; splat(pos, 8); } }
      if (!dead && net) { const rp = net.hitTest(pos); if (rp) { dead = true; splat(pos, 10); sfx.thud(); hitMarker(); } }
      if (!dead) for (const pd of pedSys.peds) if (pd.g.visible && pd.state !== 'down' && inCyl(pos, pd.g.position, 0.42, 1.85)) { pedSys.hit(pd, bw.dmg, b.v); dead = true; splat(pos, 8, b.col); sfx.thud(); if (S.running) subtitle(T[lang].pedHit[(Math.random() * T[lang].pedHit.length) | 0], 2.4); break; }
      if (!dead) for (const d of dogs) if (inCyl(pos, d.m.position, 0.55, 0.85)) { dogSys.hit(d, sfx); dead = true; splat(pos, 5); break; }
    } else if (!dead && b.owner === 'r') {
      for (const pd of pedSys.peds) if (pd.g.visible && pd.state !== 'down' && inCyl(pos, pd.g.position, 0.42, 1.85)) { pedSys.hit(pd, bw.dmg, b.v); dead = true; splat(pos, 8, b.col); break; }
      const dx = pos.x - camera.position.x, dz = pos.z - camera.position.z;
      if (S.running && dx * dx + dz * dz < 0.3 && Math.abs(pos.y - (camera.position.y - 0.25)) < 0.8) { dead = true; sfx.thud(); splat(pos, 4); if (bw.id === 0) { flash(0.85); subtitle(tr('hitBy', { n: b.by || '?' }), 2); } takeDamage(bw.dmg, b.by); }
      if (!dead && net) { const rp = net.hitTest(pos); if (rp) { dead = true; splat(pos, 8); } }
    } else if (!dead && b.owner === 'pk') {
      const ak = playKids.hitTest(pos); if (ak) { playKids.hit(ak, false); dead = true; splat(pos, 6); }
      if (!dead) for (const d of dogs) if (d.m.visible && inCyl(pos, d.m.position, 0.55, 0.85)) { dogSys.hit(d, pos.distanceTo(camera.position) < 25 ? sfx : null); dead = true; splat(pos, 5); break; }
    } else if (!dead && b.owner === 'k') {
      for (const d of dogs) if (inCyl(pos, d.m.position, 0.55, 0.85)) { dogSys.hit(d, pos.distanceTo(camera.position) < 25 ? sfx : null); window.__kd = (window.__kd || 0) + 1; dead = true; splat(pos, 5); break; }
      if (!dead && gullSys.hitTest(pos)) { window.__kg = (window.__kg || 0) + 1; dead = true; splat(pos, 5); if (pos.distanceTo(camera.position) < 35) sfx.gull(); }
      const dx = pos.x - camera.position.x, dz = pos.z - camera.position.z;
      if (dx * dx + dz * dz < 0.3 && Math.abs(pos.y - (camera.position.y - 0.25)) < 0.8) {
        dead = true; flash(0.85); sfx.thud(); subtitle(tr('hitMe'), 1.8); splat(pos, 4);
      }
    }
    if (dead) {
      if (bw.splash && (b.owner === 'p' || b.owner === 'r')) { arsenalBy = b.by || ''; explode(pos, bw, b.owner, b.col); }
      else if (pos.y <= gh(pos.x, pos.z) + 0.07 || b.life <= 0 || stick) { splat(pos, bw.id ? 7 : 5, b.col); if (envShot && stick === 'ground') destr.groundHit(pos, bw.dmg); }
      if (b.long && stick && !bw.splash) {   // darts, arrows, bolts and icicles stay stuck where they hit
        const m = b.m; S.proj.splice(i, 1);
        pos.addScaledVector(b.v.clone().normalize(), stick === 'ground' ? 0.05 : 0.08);
        if (stick.car) stick.car.obj.attach(m);
        S.stuck.push({ m, life: 9 }); if (S.stuck.length > 60) { const o = S.stuck.shift(); o.m.removeFromParent(); }
      } else removeProj(i);
    }
  }
}
let needWeaponT = 0;
function needWeapon() { if (S.time - needWeaponT < 40 && needWeaponT) return; needWeaponT = S.time || 0.01; subtitle(tr('needWeapon'), 3.2); }
function hitMarker() { const c = $('cross'); c.style.background = '#ff4a4a'; c.style.transform = 'scale(2)'; clearTimeout(hitMarker.t); hitMarker.t = setTimeout(() => { c.style.background = ''; c.style.transform = ''; }, 160); }
function hitKid(k, pos) {
  k.hits++; k.flash = 1; sfx.thud(); sfx.yelp(); splat(pos, 10);
  if (S.mode === 'challenge' && k.hits >= 3) {
    k.state = 'flee'; k.door = doors.reduce((best, d) => (Math.hypot(d.x - k.m.position.x, d.z - k.m.position.z) < Math.hypot(best.x - k.m.position.x, best.z - k.m.position.z) ? d : best));
    k.door = { x: k.door.x + Math.sin(k.door.rot) * 0.8, z: k.door.z + Math.cos(k.door.rot) * 0.8 };
  }
  hudKids();
}
// wrecked traffic gets towed away (put back on its road) a while after it comes to rest, out of sight
function updateWrecks(dt) {
  for (const v of traffic.vehicles) if (v.wreck && !phys.isActive(v.m)) {
    v.wreckT -= dt;
    if (v.wreckT <= 0 && (v.m.position.distanceTo(camera.position) > 35 || v.wreckT < -20)) { if (v.body && v.body.dead) destr.repairCar(v.body); traffic.respawn(v, camera.position); }
  }
}
// mandarins on the snow round the big tree: walk over one to eat it (a little health), it's back after a while
const snacks = (world.xmas ? world.xmas.snack : []).map((s) => {
  const g = new THREE.Group(), m = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 9), new THREE.MeshLambertMaterial({ color: 0xff8a1a, emissive: 0x5a2400 }));
  m.scale.set(1, 0.82, 1); g.add(m);
  const lf = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.13, 4), new THREE.MeshLambertMaterial({ color: 0x2f7a3a })); lf.position.set(0.05, 0.14, 0); lf.rotation.z = -0.9; g.add(lf);
  g.position.set(s.x, gh(s.x, s.z) + 0.16, s.z); scene.add(g);
  return { g, x: s.x, z: s.z, t: 0 };
});
function updateSnacks(dt) {
  for (const s of snacks) {
    if (s.t > 0) { s.t -= dt; if (s.t <= 0) s.g.visible = !(world.xmas && world.xmas.fallen); continue; }
    if (!s.g.visible) continue;
    s.g.rotation.y += dt * 0.8; s.g.position.y = gh(s.x, s.z) + 0.18 + Math.sin(clock * 2 + s.x) * 0.03;
    if (!ride && P.dead <= 0 && Math.hypot(P.pos.x - s.x, P.pos.z - s.z) < 1.0) {
      const add = Math.min(10, 100 - P.hp); P.hp = Math.min(100, P.hp + 10); hudWeapon();
      s.g.visible = false; s.t = 25;
      splat(new THREE.Vector3(s.x, s.g.position.y, s.z), 8, 0xff9a2a);
      tone(520, 0.08, 0.12, 'triangle', 380); tone(660, 0.1, 0.1, 'triangle', 520, null, 0.09);
      subtitle(tr('mandarin', { n: Math.round(add) || 10 }), 1.8);
    }
  }
  if (world.xmas && world.xmas.fallen) for (const s of snacks) if (s.t <= 0) s.g.visible = false;
}
function updateStuck(dt) { for (let i = S.stuck.length - 1; i >= 0; i--) { const s = S.stuck[i]; s.life -= dt; if (s.life <= 0) { s.m.removeFromParent(); S.stuck.splice(i, 1); } } }
function updateParts(dt) {
  for (let i = S.parts.length - 1; i >= 0; i--) {
    const p = S.parts[i]; p.v.y -= 9 * dt; p.m.position.addScaledVector(p.v, dt); p.life -= dt;
    if (p.life <= 0) { scene.remove(p.m); S.parts.splice(i, 1); }
  }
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

/* ---------------- multiplayer ---------------- */
const NICKS = ['Mart', 'Kolja', 'Liisa', 'Dima', 'Kati', 'Andres', 'Olja', 'Siim', 'Maša', 'Toomas', 'Kerli', 'Vova', 'Jaan', 'Sveta', 'Priit', 'Lena'];
const me = (() => {
  let name = '', seed = 0;
  try { name = localStorage.getItem('nick') || ''; seed = +(localStorage.getItem('seed') || 0); } catch (e) {}
  if (!name) name = NICKS[(Math.random() * NICKS.length) | 0] + ' ' + (10 + ((Math.random() * 90) | 0));
  if (!seed) seed = 1 + ((Math.random() * 1e9) | 0);
  try { localStorage.setItem('nick', name); localStorage.setItem('seed', String(seed)); } catch (e) {}
  return { name, seed };
})();
let net = null, peerNames = [];
function showOnline() { const sc = (n) => (scores.get(n) ? ` ★${scores.get(n)}` : ''); $('online').textContent = net ? `👥 ${peerNames.length + 1} ${tr('online')} · ${[me.name, ...peerNames].map((n) => n + sc(n)).join(', ')}` : ''; }
const roomId = (new URLSearchParams(location.search).get('room') || 'yard').slice(0, 32);
let voiceDest = null;
function getVoiceAudio() { if (!AC) return null; if (!voiceDest) { voiceDest = AC.createGain(); voiceDest.gain.value = 1.5; voiceDest.connect(AC.destination); } return { ctx: AC, dest: voiceDest }; }
function micLabel() { const m = $('mic'); m.classList.toggle('show', !!net); m.classList.toggle('on', !!(net && net.micOn)); m.textContent = net && net.micOn ? '🎙 ON · V' : '🎙 off · V'; }
async function toggleMic() {
  if (!net) return; initAudio();
  try { const on = await net.setMic(!net.micOn); subtitle(tr(on ? 'micOn' : 'micOff'), 2.2); }
  catch (e) { subtitle(tr('micDenied'), 3); }
  micLabel();
}
startNet({ THREE, scene, canvasTex, gh, roomId, me, getAudio: getVoiceAudio, carModel: world.carModel, vcMat: world.vcMat,
  getWorld: () => destr.state(), onWorld: (d, isState) => destr.applyRemote(d, isState),
  makePerson: (o) => makePerson({ THREE, scene, canvasTex, TAU }, o),
  onPeers: (names) => { peerNames = names; showOnline(); },
  onRemoteThrow: (from, vel, name, wid) => { const w = WEAPONS[wid || 0] || WEAPONS[0]; spawnBall('r', from, vel, wid ? w : null); S.proj[S.proj.length - 1].by = name; if (from.distanceTo(camera.position) < 35) weaponSound(w); },
  onKO: (victim, by) => { feed(tr('koFeed', { a: by || '?', b: victim })); scores.set(by, (scores.get(by) || 0) + 1); showOnline(); },
}).then((n) => { net = n; window.__net = n; showOnline(); micLabel(); }).catch(() => {});
$('mic').addEventListener('click', toggleMic);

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
  $('mp').textContent = tr('mp'); $('nick').placeholder = tr('nick'); if (!$('nick').value) $('nick').value = me.name; showOnline();
  if (menu.dataset.mode === 'pause') $('msg').textContent = tr('paused');
  hudKids();
}
function showMenu(msg, mode) {
  menu.dataset.mode = mode || 'start'; $('msg').textContent = msg || '';
  $('bResume').classList.toggle('hide', mode !== 'pause');
  menu.classList.remove('hidden'); document.body.classList.remove('playing'); applyLang();
}
function hideMenu() { menu.classList.add('hidden'); document.body.classList.add('playing'); }
// Raw (unaccelerated) mouse input where the browser has it: it also avoids Chrome's bogus movement spikes.
function lockPointer() {
  if (isTouch) return;
  const plain = () => { try { const r = canvas.requestPointerLock(); if (r && r.catch) r.catch(() => {}); } catch (e) {} };
  try { const r = canvas.requestPointerLock({ unadjustedMovement: true }); if (r && r.catch) r.catch((err) => { if (err && err.name === 'NotSupportedError') plain(); }); } catch (e) { plain(); }
}
function begin(mode) {
  initAudio(); resetGame(mode); S.running = true; hand.visible = true; selectSlot(Math.min(P.cur, P.inv.length - 1)); hideMenu(); $('hud').style.display = 'block';
  lockPointer();
}
$('nick').addEventListener('change', () => { const v = $('nick').value.trim().slice(0, 16); if (!v) return; me.name = v; try { localStorage.setItem('nick', v); } catch (e) {} if (net) net.rename(v); showOnline(); });
$('nick').addEventListener('keydown', (e) => e.stopPropagation());
$('bPlay').onclick = () => begin('challenge');
$('bFree').onclick = () => begin('free');
$('bResume').onclick = () => { initAudio(); S.paused = false; hideMenu(); lockPointer(); };
$('bLang').onclick = () => { const order = ['en', 'et', 'ru']; lang = order[(order.indexOf(lang) + 1) % 3]; try { localStorage.setItem('lang', lang); } catch (e) {} applyLang(); };
document.addEventListener('pointerlockchange', () => {
  lookSkip = 2;   // the first events after locking can carry the whole jump of the cursor
  if (document.pointerLockElement !== canvas && S.running && !S.over && !isTouch) { S.paused = true; showMenu(tr('paused'), 'pause'); }
});
function pauseTouch() { if (S.running && !S.over) { S.paused = true; showMenu(tr('paused'), 'pause'); } }

/* ---------------- input ---------------- */
addEventListener('keydown', (e) => {
  keys[e.code] = true;
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
  if (e.code === 'KeyE' && S.running && !S.paused && !e.repeat) useE();
  if (e.code === 'KeyB' && !e.repeat) toggleMusic();
  if (e.code === 'KeyV' && !e.repeat) toggleMic();
  if (/^Digit[1-9]$/.test(e.code) && S.running) selectSlot(+e.code.slice(5) - 1);
  if (e.code === 'KeyQ' && !e.repeat) { HQ = !HQ; try { localStorage.setItem('hq', HQ ? '1' : '0'); } catch (err) {} applyQuality(); subtitle(HQ ? 'Graphics: high' : 'Graphics: low', 1.5); }
});
addEventListener('keyup', (e) => { keys[e.code] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; mouseDown = false; });
// Some browsers (Chrome on Windows especially) now and then report a single huge mouse movement
// while the pointer is locked, which used to spin the view round 180°. Real hand movement never jumps like
// that between two events, so those are dropped.
let lookSkip = 0, lastMX = 0;
document.addEventListener('mousemove', (e) => {
  if (document.pointerLockElement !== canvas || !S.running || S.paused) return;
  if (lookSkip > 0) { lookSkip--; return; }
  const mx = e.movementX, my = e.movementY;
  if (Math.abs(mx) > 280 && Math.abs(mx) > Math.abs(lastMX) * 4 + 120 || Math.abs(my) > 280) { lastMX = 0; return; }
  lastMX = mx;
  const sens = 0.0022 * camera.fov / 72; P.yaw -= e.movementX * sens; P.pitch = clamp(P.pitch - e.movementY * sens, -1.45, 1.45);
});
let zoomHeld = false;
canvas.addEventListener('mousedown', (e) => { if (document.pointerLockElement !== canvas) return; if (e.button === 0) mouseDown = true; if (e.button === 2) zoomHeld = true; });
addEventListener('contextmenu', (e) => { if (S.running) e.preventDefault(); });
addEventListener('wheel', (e) => { if (!S.running || S.paused || P.inv.length < 2) return; selectSlot((P.cur + (e.deltaY > 0 ? 1 : -1) + P.inv.length) % P.inv.length); }, { passive: true });
addEventListener('mouseup', (e) => { if (e.button === 0) mouseDown = false; if (e.button === 2) zoomHeld = false; });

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
$('tUse').addEventListener('touchstart', (e) => { e.preventDefault(); useE(); }, { passive: false });
$('tWeap').addEventListener('touchstart', (e) => { e.preventDefault(); if (P.inv.length > 1) selectSlot((P.cur + 1) % P.inv.length); }, { passive: false });

/* ---------------- main loop ---------------- */
makeGranny();
resetGame('challenge');
showMenu('', 'start');

let last = performance.now(), clock = 0;
// soft contact shadows under everything that moves
const blobIM = (() => {
  const t = canvasTex(64, 64, (c) => { const gr = c.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(20,18,26,.6)'); gr.addColorStop(0.6, 'rgba(20,18,26,.28)'); gr.addColorStop(1, 'rgba(20,18,26,0)'); c.fillStyle = gr; c.fillRect(0, 0, 64, 64); });
  const geo = new THREE.PlaneGeometry(1, 1); geo.rotateX(-Math.PI / 2);
  const im = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), 160);
  im.frustumCulled = false; im.renderOrder = 1; scene.add(im); return im;
})();
const _bd = new THREE.Object3D();
function updateBlobs() {
  let n = 0;
  const put = (x, y, z, sx, sz, rot) => { if (n >= 160) return; _bd.position.set(x, y + 0.04, z); _bd.rotation.set(0, rot, 0); _bd.scale.set(sx, 1, sz); _bd.updateMatrix(); blobIM.setMatrixAt(n++, _bd.matrix); };
  const ex = camera.position.x, ez = camera.position.z, near = (p) => Math.abs(p.x - ex) < 70 && Math.abs(p.z - ez) < 70;
  for (const k of S.kids) if (k.m.visible && near(k.m.position)) put(k.m.position.x, gh(k.m.position.x, k.m.position.z), k.m.position.z, 0.9, 0.9, 0);
  if (granny.m.visible) put(granny.m.position.x, gh(granny.m.position.x, granny.m.position.z), granny.m.position.z, 1, 1, 0);
  for (const d of dogs) if (near(d.m.position)) put(d.m.position.x, gh(d.m.position.x, d.m.position.z), d.m.position.z, 1.1 * d.m.scale.x, 0.55 * d.m.scale.x, d.yaw);
  for (const k of playKids.kids) if (k.g.visible) put(k.g.position.x, gh(k.g.position.x, k.g.position.z), k.g.position.z, 0.8, 0.8, 0);
  for (const p of pedSys.peds) if (p.g.visible && near(p.g.position)) put(p.g.position.x, p.g.position.y, p.g.position.z, 0.9, 0.9, 0);
  for (const pc of world.parkedCars) if (near(pc.mesh.position) && !(ride && ride.pc === pc && (ride.trk || ride.crash))) put(pc.x, gh(pc.x, pc.z), pc.z, pc.W + 0.8, pc.L + 1, pc.yaw);
  for (const v of traffic.vehicles) if (v.m.visible && near(v.m.position)) put(v.m.position.x, v.m.position.y - 0.02, v.m.position.z, v.isBus ? 3.2 : v.half * 2 + 0.8, v.isBus ? 12.5 : v.len + 1, v.m.rotation.y + (v.isBus ? Math.PI / 2 : 0));
  blobIM.count = n; blobIM.instanceMatrix.needsUpdate = true;
}
function simStep(dt) {
  if (window.__fireHold) mouseDown = true;   // debug: keep the trigger held
  if (S.running && !S.paused && !S.over) {
    S.time += dt;
    updatePlayer(dt); updateKids(dt); updateGranny(dt); updateProj(dt); updateParts(dt); updateStuck(dt); updateSnacks(dt); checkEnd(dt);
  }
  if (!S.running) { // idle camera for the title screen
    camera.position.set(0, gh(0, 22) + 1.5, 22); camera.rotation.set(0.05, Math.sin(clock * 0.15) * 0.7, 0);
    updateKids(dt);
  }
  if (!S.paused) { phys.step(dt, gh); destr.update(dt); updateWrecks(dt); updateBlobs(); playKids.update(dt, { eye: camera.position, player: P.pos, t: clock }); pedSys.update(dt, { player: P.pos, eye: camera.position }); traffic.update(dt, { player: P.pos, obstacles: dogs.map((d) => d.m.position).concat(pedSys.positions(), traffic.vehicles.filter((v) => v.wreck).map((v) => v.m.position)), hard: roadBlocks, sfx, eye: camera.position }); snowSys.update(dt); trashEv.update(dt, { sfx, gullSys, dogSys, onThrow: (f) => { if (S.running) subtitle(tr('trash', { n: lang === 'en' ? ordinal(f) : f }), 4); } }); gullSys.update(dt, { dogs: dogs.map((d) => d.m.position), player: P.pos, eye: camera.position, sfx, onHitPlayer: () => { if (S.running) gullHitPlayer(); } }); updateDogs(dt); updateBall(dt); world.update(dt, clock, { boom: sfx.boom }); updateSnow(dt, clock); }
}
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.max(0, Math.min(0.05, (now - last) / 1000)); last = now; clock += dt;   // never negative (first frame after a long load)
  if (!window.__manual) simStep(dt);
  if (net) net.update(dt, { x: P.pos.x, y: P.pos.y, z: P.pos.z, yaw: P.yaw, hp: P.hp, active: S.running && !S.paused && !S.over && P.dead <= 0, camera, car: ride && ride.kind === 'drive' ? { model: ride.pc.model, color: ride.pc.color, yaw: ride.pc.yaw } : null });
  renderer.info.autoReset = false; renderer.info.reset();
  if (HQ && composer) composer.render(); else renderer.render(scene, camera);
}
requestAnimationFrame(frame);

// debug: ?auto=challenge|free&x=&z=&yaw=&pitch=
{
  const q = new URLSearchParams(location.search);
  if (q.get('auto')) {
    begin(q.get('auto')); if (q.has('x')) P.pos.x = +q.get('x'); if (q.has('z')) P.pos.z = +q.get('z');
    P.yaw = +(q.get('yaw') || 0); P.pitch = +(q.get('pitch') || 0); S.paused = false; S.running = true; hideMenu();
    if (q.has('dogs')) { const pose = q.get('dogs'); dogs.forEach((d, i) => { d.m.position.set(P.pos.x + (i % 2 ? 1.0 : -1.0) + (i >> 1) * 1.4 * (i % 4 < 2 ? 1 : -1), 0, P.pos.z - 3.2 - (i >> 1) * 0.9); d.yaw = q.has('dogyaw') ? +q.get('dogyaw') : (i ? 2.2 : 0.9); d.state = pose === 'walk' ? 'wander' : 'sit'; d.timer = 1e9; if (pose === 'pee' || pose === 'poop') { d.state = 'wander'; d.timer = 0; dogSys.force(d, pose); } d.target.set(d.m.position.x + Math.cos(d.yaw) * 40, 0, d.m.position.z - Math.sin(d.yaw) * 40); }); }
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
        dbg.textContent = JSON.stringify({ calls: renderer.info.render.calls, tris: renderer.info.render.triangles, dogs: dogs.map((d) => d.state), minD: window.__minD, pitch: P.pitch, yaw: P.yaw, pos: [P.pos.x, P.pos.z], kid0: [S.kids[0].m.position.x, S.kids[0].m.position.z], balls: S.balls, out: S.out, over: S.over, hits: S.kids.map((k) => k.hits + k.state[0]) });
      }, 100);
    }
    if (q.has('granny')) { granny.timer = 0.1; }
    if (q.has('balls')) S.balls = +q.get('balls');
    if (q.has('sim')) $('flash').style.display = 'none';
    if (q.has('build')) { const pr = snowSys.start(S.kids[0]); S.kids[0].buildCD = 1e9; S.kids.slice(1, 3).forEach((k) => { snowSys.join(k, pr); k.buildCD = 1e9; }); }
    if (q.has('sled')) S.kids.forEach((k) => { k.sledCD = 0; k.act = 'toHill'; k.laps = 3; k.hillPt.set(HILL.x + rand(-0.6, 0.6), 0, HILL.z + rand(-0.6, 0.6)); });
    if (q.has('trash')) trashEv.trigger(+q.get('trash') || 0.5);
    if (q.has('kick')) { ball.pos.set(P.pos.x, 0.3, P.pos.z - 3); ball.vel.set(0, 2, -9); }
    if (q.has('ride')) {
      const kind = q.get('ride'), px = P.pos.x, pz = P.pos.z, dist = (x, z) => Math.hypot(x - px, z - pz);
      let r = null;
      if (kind === 'drive') { const pc = [...world.parkedCars].sort((a, b) => dist(a.x, a.z) - dist(b.x, b.z))[0]; P.pos.set(pc.x + 2, 0, pc.z); r = { kind, pc }; }
      if (kind === 'swing') { const st = [...world.swingSets].sort((a, b) => dist(a.x, a.z) - dist(b.x, b.z))[0]; r = { kind, st, i: st.occ[0] ? 1 : 0 }; }
      if (kind === 'slide') { const s = [...world.slides].sort((a, b) => dist(a.foot.x, a.foot.z) - dist(b.foot.x, b.foot.z))[0]; P.pos.set(s.foot.x, 0, s.foot.z); r = { kind, s }; }
      if (kind === 'carousel') { const c = world.carousel; P.pos.set(c.x + 1.8, 0, c.z); r = { kind }; }
      if (kind === 'dome') { const dm = [...world.domes].sort((a, b) => dist(a.x, a.z) - dist(b.x, b.z))[0]; r = { kind, dm }; }
      if (r) enterRide(r);
      window.__rideDbg = () => JSON.stringify({ car: ride && ride.pc ? [ride.pc.x.toFixed(1), ride.pc.z.toFixed(1), ride.pc.yaw.toFixed(2), ride.pc.mesh.visible, ride.pc.model] : null, cam: camera.position.toArray().map((v) => v.toFixed(1)), p: [P.pos.x.toFixed(1), P.pos.z.toFixed(1)] });
    }
    if (q.has('hold')) for (const k of q.get('hold').split(',')) keys[k] = true;
    window.__trace = null; window.__tr = { yard: phys.ramps[0] && [phys.ramps[0].x, phys.ramps[0].z, phys.ramps[0].yaw, phys.ramps[0].size], sizes: phys.ramps.map((r) => r.size[0]).join(''), t0: window.__rampMs, maxAir: 0, maxCarY: 0, n: phys.ramps.length, ramps: phys.ramps.map((r) => [Math.round(r.x), Math.round(r.z)]) };
    if (q.has('ramptest')) {
      const rp = q.get('ramptest') === 'huge' ? phys.ramps.find((r) => r.size === 'huge') : phys.ramps[+q.get('ramptest') || 0], pc = world.parkedCars[0], back = +(q.get('rampback') || 24), sx = rp.x - rp.fx * back, sz = rp.z - rp.fz * back;
      world.setCarPose(pc, sx, sz, rp.yaw); P.pos.set(sx + 2, 0, sz); enterRide({ kind: 'drive', pc }); keys.KeyW = true; window.__manual = true;
      window.__trace = () => { if (ride && ride.pc) window.__tr.maxAir = Math.max(window.__tr.maxAir, ride.y - gh(ride.pc.x, ride.pc.z)); };
    }
    window.__tr.ev = []; window.__tr.loops = tracks.loops.map((l) => [Math.round(l.x), Math.round(l.z)]); window.__tr.pipes = tracks.pipes.map((l) => [Math.round(l.x), Math.round(l.z)]);
    if (q.has('tracktest')) {
      const kind = q.get('tracktest'), pc = world.parkedCars[0];
      if (kind === 'loop' || kind === 'slowloop') {
        const lp = tracks.loops[0], back = kind === 'loop' ? 26 : 5, sx = lp.x - lp.f.x * back, sz = lp.z - lp.f.z * back;
        world.setCarPose(pc, sx, sz, lp.yaw); P.pos.set(sx + 2, 0, sz); enterRide({ kind: 'drive', pc });
        if (kind === 'slowloop') { const lp2 = lp; ride.vx = lp2.f.x * 15; ride.vz = lp2.f.z * 15; }
      } else {
        const hp = tracks.pipes[0], yaw = Math.atan2(hp.A.x, hp.A.z) + 0.35, dr = Math.sign(Math.sin(yaw) * hp.S.x + Math.cos(yaw) * hp.S.z), sx = hp.x - hp.A.x * (hp.L / 2 + 4) - hp.S.x * dr * 2.5, sz = hp.z - hp.A.z * (hp.L / 2 + 4) - hp.S.z * dr * 2.5;
        world.setCarPose(pc, sx, sz, yaw); P.pos.set(sx + 2, 0, sz); enterRide({ kind: 'drive', pc }); ride.vx = Math.sin(yaw) * 14; ride.vz = Math.cos(yaw) * 14;
      }
      if (kind === 'pipein') { const hp = tracks.pipes[0], yaw = Math.atan2(hp.S.x, hp.S.z) + 0.15; world.setCarPose(pc, hp.x, hp.z, yaw); P.pos.set(hp.x, 0, hp.z); enterRide({ kind: 'drive', pc }); ride.trk = tracks.start(hp, 0, 0, { vx: 0, vz: 0 }, Math.sin(yaw), Math.cos(yaw)); window.__pipe = hp; }
      keys.KeyW = kind !== 'slowloop'; window.__manual = true;
    }
    Object.defineProperty(window.__tr, 'xmas', { enumerable: true, get: () => { const t = destr.D.trees.find((t) => t.big); return t && [Math.round(t.x), Math.round(t.z), Math.round(t.hp), !!t.dead]; } });
    Object.defineProperty(window.__tr, 'dead', { enumerable: true, get: () => [destr.D.buildings.filter((b) => b.dead).length, destr.D.trees.filter((b) => b.dead).length, destr.D.cars.filter((b) => b.dead).length, carBodies.filter((o) => o.dead).length] });
    if (q.has('wreck')) {
      const kind = q.get('wreck'), D = destr.D, px = P.pos.x, pz = P.pos.z, dist = (o) => Math.hypot((o.x ?? o.cx) - px, (o.z ?? o.cz) - pz);
      const pick = (l) => l.filter((o) => !o.dead).sort((a, b) => dist(a) - dist(b))[0];
      window.__wr = {};
      if (kind === 'tree') { const t = pick(D.trees); window.__wr = { x: t.x, z: t.z }; destr.damageTree(t, 999, new THREE.Vector3(1, 0, 0.2)); }
      if (kind === 'building') { const b = pick(D.buildings); window.__wr = { x: b.cx, z: b.cz, w: b.w, d: b.d, h: b.h, ranges: (b.ranges || []).length }; destr.damageBuilding(b, 1e6, new THREE.Vector3(b.cx, 3, b.cz + b.d / 2 + 0.2), true); }
      if (kind === 'small' || kind === 'big2') { const l = D.buildings.filter((b) => b.small && (kind === 'small' || b.w * b.d > 300)); const b = pick(l); window.__wr = { x: b.cx, z: b.cz, w: b.w, d: b.d, h: b.h, ranges: (b.ranges || []).length, keep: (b.keep || []).length, n: l.length, all: D.buildings.filter((b) => b.small).map((b) => [Math.round(b.cx), Math.round(b.cz), Math.round(b.w), Math.round(b.d), b.h]).slice(0, 40) }; destr.damageBuilding(b, 1e6, new THREE.Vector3(b.cx, 2, b.cz + b.d / 2 + 0.2), true); }
      if (kind === 'fence') { const f = pick(D.trees.filter((t) => t.kind === 'fence')), nb = boxes.length; destr.damageTree(f, 1e6, new THREE.Vector3(1, 0, 0)); window.__wr = { x: f.x, z: f.z, fences: D.trees.filter((t) => t.kind === 'fence').length, boxesAdded: boxes.length - nb }; }
      if (kind === 'tower') { const t = D.trees.find((t) => t.tower); window.__wr = { ranges: (t.ranges || []).length, hp: t.hp }; destr.damageTree(t, 1e6, new THREE.Vector3(0, 0, 1)); }
      if (kind === 'bridge' || kind === 'wall') { const b = pick(D.buildings.filter((b) => b[kind])); window.__wr = { x: b.cx, z: b.cz, ranges: (b.ranges || []).length, keep: (b.keep || []).length, rails: (b.rails || []).length, n: D.buildings.filter((x) => x[kind]).length, ghBefore: +gh(b.cx, b.cz).toFixed(2) }; destr.damageBuilding(b, 1e6, new THREE.Vector3(b.cx, 0.5, b.cz), true); window.__wr.ghAfter = +gh(b.cx, b.cz).toFixed(2); window.__wr.blocks = roadBlocks.length; }
      if (kind === 'chimney') { const t = D.trees.find((t) => t.chimney); window.__wr = { x: t.x, z: t.z, ranges: (t.ranges || []).length, halos: (t.halos || []).length }; destr.damageTree(t, 1e6, new THREE.Vector3(-1, 0, 0.3)); }
      if (kind === 'car') { const c = pick(D.cars.filter((c) => !c.buried)); window.__wr = { x: c.x, z: c.z, ranges: (c.ranges || []).length }; destr.damageStatic(c, 999, new THREE.Vector3(0, 0, 1)); }
      if (kind === 'pcar') { const pc = world.parkedCars[1]; window.__wr = { x: pc.x, z: pc.z }; destr.damageCar(pc.body, 999, new THREE.Vector3(1, 0, 0)); }
      window.__tr.wr = window.__wr; window.__tr.counts = [D.buildings.length, D.trees.length, D.cars.length, D.buildings.filter((b) => b.ranges).length, D.trees.filter((b) => b.ranges).length, D.cars.filter((b) => b.ranges).length];
    }
    if (q.has('blast')) {
      const px = P.pos.x, pz = P.pos.z, pc = [...world.parkedCars].sort((a, b) => Math.hypot(a.x - px, a.z - pz) - Math.hypot(b.x - px, b.z - pz))[0];
      const w = WEAPONS[+q.get('blast') || 27], bp = new THREE.Vector3(pc.x + Math.cos(pc.yaw) * 1.6, gh(pc.x, pc.z) + 0.3, pc.z - Math.sin(pc.yaw) * 1.6);
      window.__blastCar = pc; explode(bp, w, 'p', 0xffffff);
      window.__trace = () => { window.__tr.maxCarY = Math.max(window.__tr.maxCarY, pc.mesh.position.y - gh(pc.x, pc.z)); window.__tr.car = [pc.x.toFixed(1), pc.z.toFixed(1), pc.mesh.rotation.x.toFixed(2), pc.mesh.rotation.z.toFixed(2), phys.isActive(pc.mesh)]; };
    }
    if (q.has('weaponshow')) { const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.25 }); WEAPONS.forEach((w, i) => { if (!i) return; const m = new THREE.Mesh(arsenal.modelGeo(w), mat); m.scale.setScalar(2.4); m.rotation.y = Math.PI / 2; m.position.set(-6 + ((i - 1) % 7) * 2, 1.6 + Math.floor((i - 1) / 7) * 0.62, 12); scene.add(m); }); }
    if (q.has('give')) { for (const id of q.get('give').split(',')) P.inv.push({ id: +id, ammo: WEAPONS[+id].ammo }); selectSlot(P.inv.length - 1); }
    if (q.has('fire')) { mouseDown = true; window.__fireHold = true; }
    if (q.has('probe')) setInterval(() => { let el = document.getElementById('probe'); if (!el) { el = document.createElement('div'); el.id = 'probe'; document.body.appendChild(el); } const D = destr.D; el.textContent = JSON.stringify({ t: +S.time.toFixed(1), deadTrees: D.trees.filter((x) => x.dead).length, hit: D.buildings.filter((b) => b.hp0).map((b) => [b.idx, Math.round(b.hp), Math.round(b.hp0), !!b.dead]), cars: D.cars.filter((c) => c.hp < 60).map((c) => [c.idx, Math.round(c.hp), !!c.dead]), weap: $('weap').textContent }); }, 500);
    if (q.has('hp')) P.hp = +q.get('hp');
    if (q.has('koped')) {
      const pd = pedSys.peds.filter((p) => p.state === 'walk').sort((a, b) => a.g.position.distanceTo(P.pos) - b.g.position.distanceTo(P.pos))[0];
      if (pd) { pedSys.hit(pd, 999, new THREE.Vector3(1, 0, 0.3)); window.__koPed = pd; }
    }
    if (q.has('sim')) { window.__manual = true; const n = +q.get('sim') * 60; for (let i = 0; i < n; i++) { clock += 1 / 60; simStep(1 / 60); if (window.__trace) window.__trace(); }
      { const d3 = document.createElement('div'); d3.id = 'dbgP'; d3.textContent = JSON.stringify(window.__tr); document.body.appendChild(d3); } if (window.__rideDbg) { const r2 = document.createElement('div'); r2.id = 'dbgR'; r2.textContent = window.__rideDbg(); document.body.appendChild(r2); }
      const dd = document.createElement('div'); dd.id = 'dbg2'; dd.textContent = JSON.stringify(snowSys.projects.map((p) => [p.slots.map((s) => s.state[0] + s.r.toFixed(2)).join('/'), p.workers.size, p.done, p.decoN])) + JSON.stringify([window.__kd || 0, window.__kg || 0]) + JSON.stringify(dogs.map((d) => [d.state, +d.m.position.x.toFixed(1), +d.m.position.z.toFixed(1)]).concat([[+ball.pos.x.toFixed(1), +ball.pos.z.toFixed(1)]])); document.body.appendChild(dd); }
    if (q.has('koped') && window.__koPed) { const p0 = window.__koPed.g.position; window.__manual = true; hand.visible = false;
      let nb = null, nd = 1e9; for (const b of boxes) { const cx = (b[0] + b[1]) / 2, cz = (b[2] + b[3]) / 2, d = Math.hypot(Math.max(b[0] - p0.x, 0, p0.x - b[1]), Math.max(b[2] - p0.z, 0, p0.z - b[3])); if (d < nd) { nd = d; nb = [cx, cz]; } }
      let ox = p0.x - nb[0], oz = p0.z - nb[1]; const ol = Math.hypot(ox, oz) || 1; ox /= ol; oz /= ol;
      camera.position.set(p0.x + ox * 3.4 + oz * 1.2, gh(p0.x, p0.z) + 1.8, p0.z + oz * 3.4 - ox * 1.2); camera.lookAt(p0.x - 0.6, gh(p0.x, p0.z) + 0.2, p0.z); pedSys.update(0.001, { player: P.pos, eye: camera.position }); }
    if (q.has('cam')) { const c = q.get('cam').split(',').map(Number); window.__manual = true; hand.visible = false; camera.position.set(c[0], c[1], c[2]); camera.lookAt(c[3], c[4], c[5]); }
    if (q.has('lookpg') && world.playgrounds.length) {
      const pg = world.playgrounds[+q.get('lookpg') || 0]; hand.visible = false; window.__manual = true;
      camera.position.set(pg.x + 11, gh(pg.x, pg.z) + 3.2, pg.z + 11); camera.lookAt(pg.x, gh(pg.x, pg.z) + 0.8, pg.z); playKids.update(0.001, { eye: camera.position, player: P.pos, t: clock }); updateBlobs();
      const dd2 = document.createElement('div'); dd2.id = 'dbg3'; dd2.textContent = JSON.stringify({ pgs: world.playgrounds.length, kids: playKids.kids.length, states: playKids.kids.map((k) => k.state).join(',') }); document.body.appendChild(dd2);
    }
    if (q.has('lookbuild') && snowSys.projects.length) {
      const pr = snowSys.projects[+q.get('lookbuild') || 0], s = pr.spot; hand.visible = false; window.__manual = true;
      camera.position.set(s.x + 3.2, gh(s.x, s.z) + 1.7, s.z + 3.6); camera.lookAt(s.x, gh(s.x, s.z) + 0.7, s.z);
    }
    if (q.has('looktrash') && trashEv.win) {
      const w = trashEv.win, pileView = q.get('looktrash') === 'pile' && trashEv.pile; hand.visible = false; window.__manual = true;
      if (pileView) {
        const c = trashEv.pile.pos; camera.position.set(c.x + w.nx * 3.2 + w.nz * 1.6, gh(c.x, c.z) + 1.5, c.z + w.nz * 3.2 + w.nx * 1.6); camera.lookAt(c.x, gh(c.x, c.z) + 0.2, c.z);
      } else {
        camera.position.set(w.pos.x + w.nx * 4.5 + w.nz * 1.5, w.pos.y - 1.2, w.pos.z + w.nz * 4.5 + w.nx * 1.5); camera.lookAt(w.pos.x, w.pos.y - 0.4, w.pos.z);
      }
    }
    if (q.has('lookgull')) {
      const gp = gullSys.gulls.map((x) => x.g.position).sort((a, b) => a.y - b.y)[+(q.get('lookgull')) || 0];
      P.pos.set(gp.x + 0.8, 0, Math.min(gp.z - 2.2, 33)); P.pos.y = gh(P.pos.x, P.pos.z); window.__manual = true;
      camera.position.set(gp.x + 0.9, gp.y + 0.45, gp.z - 0.9); camera.lookAt(gp.x, gp.y + 0.05, gp.z); hand.visible = false;
    }
    if (q.has('lookdog')) {
      const d = dogs[+q.get('lookdog')], dp = d.m.position, f = [Math.cos(d.yaw), -Math.sin(d.yaw)], side = q.get('side') === 'r' ? 1 : -1;
      const rx = Math.sin(d.yaw) * side, rz = Math.cos(d.yaw) * side;   // dog's right (+z local) times side
      const back = q.get('side') === 'b' ? 2.0 : 1.2, sd = q.get('side') === 'b' ? 0.9 : 1.9; P.pos.x = dp.x - f[0] * back + rx * sd; P.pos.z = dp.z - f[1] * back + rz * sd; P.pos.y = gh(P.pos.x, P.pos.z);
      P.yaw = Math.atan2(-(dp.x - P.pos.x), -(dp.z - P.pos.z)); P.pitch = -0.38; window.__manual = true;
      camera.position.set(P.pos.x, P.pos.y + 1.35, P.pos.z); camera.rotation.set(P.pitch, P.yaw, 0);
    }
  }
}
// tiny debug / test hook
window.__game = { S, P, camera, scene, begin, renderer, destr, phys, tracks, traffic };
document.body.classList.add('ready');
