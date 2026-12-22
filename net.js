/* ============================================================
   net.js — multiplayer. Everyone who opens the game link joins the
   same yard (or the room named by ?room=...). Players connect to each
   other directly over WebRTC; Trystero uses public Nostr relays only
   to introduce peers. Each player sends their position ~10×/s and
   their snowball throws; every client draws the others as kids with
   a name tag. The NPC world (kids, dogs, gulls, traffic) is simulated
   separately on each machine.
   ============================================================ */

const TRYSTERO = 'https://cdn.jsdelivr.net/npm/trystero@0.25.4/+esm';

export async function startNet(C) {
  const { THREE, scene, makePerson, canvasTex, gh, roomId, me, onPeers, onRemoteThrow } = C;
  let mod;
  try { mod = await import(TRYSTERO); } catch (e) { console.warn('multiplayer unavailable', e); return null; }
  const room = mod.joinRoom({ appId: 'lasnamae-snowballs-1993' }, roomId);
  const hello = room.makeAction('hello'), st = room.makeAction('st'), th = room.makeAction('th');
  const peers = new Map();

  // deterministic kid look from a seed, so everyone sees the same outfit for a player
  function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function styleFor(seed) {
    const r = rng(seed), p = (a) => a[(r() * a.length) | 0];
    const knit = r() < 0.6;
    return {
      coat: p([0xc03a2f, 0x2e63b8, 0x3f9a58, 0xe0a02a, 0x8a3a8a, 0x2a8a8a, 0xd8762a, 0xb83a6a]), hat: p([0x3a3a40, 0xc0302a, 0xf2f2ee, 0x2c3a5a]), hatType: knit ? 'knit' : undefined,
      knit2: p(['#ffffff', '#d02a4a', '#3f6aa0', '#f0c43a']), pompom: p([0xffffff, 0xff7aa0, 0xf0c43a, 0x5ab8ff]), scarf: p(['#f0f0f0', '#e8c43a', '#d02a4a', '#3f6aa0']), scarf2: p(['#ffffff', '#c0302a', '#2a2a2a']),
      hair: p([0x6a4a2a, 0xd8b46a, 0x1a1a1a, 0xa0602a]), boots: r() < 0.4 ? 'valenki' : undefined, bootColor: p([0x5a5a60, 0x1c1c20, 0xa02a2a]), eye: p(['#3a5a7a', '#4a7a5a', '#5a3a22']), scale: 1.05,
    };
  }
  function label(text) {
    const t = canvasTex(256, 64, (c) => { c.fillStyle = 'rgba(10,14,28,.75)'; c.beginPath(); c.roundRect(4, 8, 248, 48, 14); c.fill(); c.fillStyle = '#ffd27a'; c.font = 'bold 30px sans-serif'; c.textAlign = 'center'; c.fillText(text.slice(0, 16), 128, 43); });
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true })); s.scale.set(1.6, 0.4, 1); s.renderOrder = 20; scene.add(s); return s;
  }
  function ensure(id, info = {}) {
    let p = peers.get(id);
    if (!p) {
      const g = makePerson(styleFor(info.seed || 1));
      p = { g, u: g.userData, tag: label(info.name || '…'), name: info.name || '…', seed: info.seed || 1, tx: 0, ty: 0, tz: 0, tyaw: 0, yaw: 0, seen: false, last: performance.now(), phase: 0, armT: 0 };
      g.visible = false; peers.set(id, p); onPeers(list());
    } else if (info.name && (info.name !== p.name || info.seed !== p.seed)) {
      scene.remove(p.tag); p.tag = label(info.name); p.name = info.name;
      if (info.seed && info.seed !== p.seed) { const old = p.g; p.g = makePerson(styleFor(info.seed)); p.u = p.g.userData; p.g.position.copy(old.position); scene.remove(old); p.seed = info.seed; }
      onPeers(list());
    }
    return p;
  }
  const list = () => [...peers.values()].map((p) => p.name);

  room.onPeerJoin = (id) => { hello.send({ name: me.name, seed: me.seed }, { target: id }); };
  room.onPeerLeave = (id) => { const p = peers.get(id); if (p) { scene.remove(p.g); scene.remove(p.tag); peers.delete(id); onPeers(list()); } };
  hello.onMessage = (d, { peerId }) => { ensure(peerId, d); };
  st.onMessage = (d, { peerId }) => {
    const p = ensure(peerId);
    p.tx = d[0]; p.ty = d[1]; p.tz = d[2]; p.tyaw = d[3]; p.active = d[4] === 1; p.last = performance.now();
    if (!p.seen) { p.g.position.set(p.tx, p.ty, p.tz); p.yaw = p.tyaw; p.seen = true; }
  };
  th.onMessage = (d, { peerId }) => {
    const p = ensure(peerId); p.armT = 1;
    onRemoteThrow(new THREE.Vector3(d[0], d[1], d[2]), new THREE.Vector3(d[3], d[4], d[5]), p.name);
  };

  let sendT = 0;
  const r2 = (v) => Math.round(v * 100) / 100;
  function update(dt, local) {
    sendT -= dt;
    if (sendT <= 0) { sendT = 0.1; st.send([r2(local.x), r2(local.y), r2(local.z), r2(local.yaw), local.active ? 1 : 0]); }
    const now = performance.now();
    for (const [id, p] of peers) {
      if (now - p.last > 20000) { scene.remove(p.g); scene.remove(p.tag); peers.delete(id); onPeers(list()); continue; }
      const g = p.g, pos = g.position;
      g.visible = p.seen && p.active; p.tag.visible = g.visible;
      if (!g.visible) continue;
      const ox = pos.x, oz = pos.z, k = Math.min(1, dt * 10);
      pos.x += (p.tx - pos.x) * k; pos.z += (p.tz - pos.z) * k; pos.y += (p.ty - pos.y) * k;
      let dy = (p.tyaw + Math.PI) - p.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); p.yaw += dy * k;   // camera yaw looks along -z; the model faces +z
      g.rotation.y = p.yaw;
      const sp = Math.hypot(pos.x - ox, pos.z - oz) / Math.max(dt, 1e-3);
      p.phase += dt * sp * 3.4; const s = Math.sin(p.phase) * 0.8 * Math.min(1, sp / 2);
      p.u.legL.rotation.x = s; p.u.legR.rotation.x = -s; p.u.armL.rotation.x = -s * 0.8; p.u.armR.rotation.x = s * 0.8;
      p.armT = Math.max(0, p.armT - dt * 3); if (p.armT > 0) p.u.armR.rotation.x = -2.4 * Math.sin(p.armT * Math.PI * 0.8);
      p.tag.position.set(pos.x, pos.y + 2.0, pos.z);
    }
  }
  function sendThrow(from, vel) { th.send([r2(from.x), r2(from.y), r2(from.z), r2(vel.x), r2(vel.y), r2(vel.z)]); }
  function hitTest(pos) {
    for (const p of peers.values()) {
      if (!p.g.visible) continue;
      const q = p.g.position, dx = pos.x - q.x, dz = pos.z - q.z;
      if (dx * dx + dz * dz < 0.3 && pos.y > q.y && pos.y < q.y + 1.7) return p;
    }
    return null;
  }
  function rename(name) { me.name = name; hello.send({ name, seed: me.seed }); }
  return { update, sendThrow, hitTest, rename, peers, list, selfId: mod.selfId };
}
