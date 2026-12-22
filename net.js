/* ============================================================
   net.js — multiplayer. Everyone who opens the game link joins the
   same yard (or the room named by ?room=...). Game messages travel two
   ways at once and are de-duplicated: through public MQTT brokers over
   secure WebSockets (works from almost any network) and directly over
   WebRTC when the networks allow it (Trystero, which uses public Nostr
   relays to introduce peers; voice needs this direct link). Each
   player sends their position ~8×/s and
   their snowball throws; every client draws the others as kids with
   a name tag. The NPC world (kids, dogs, gulls, traffic) is simulated
   separately on each machine.
   ============================================================ */

const TRYSTERO = 'https://cdn.jsdelivr.net/npm/trystero@0.25.4/+esm';
// Game data also goes through public MQTT brokers over secure WebSockets, so players can see each
// other even when their networks won't allow a direct WebRTC link (no TURN server needed).
const BROKERS = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt'];
const ICE = [
  { urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] },
  { urls: ['turn:openrelay.metered.ca:80', 'turn:openrelay.metered.ca:443', 'turns:openrelay.metered.ca:443?transport=tcp'], username: 'openrelayproject', credential: 'openrelayproject' },
];

export async function startNet(C) {
  const { THREE, scene, makePerson, canvasTex, gh, roomId, me, onPeers, onRemoteThrow, onKO, getAudio, carModel, vcMat, getWorld, onWorld } = C;
  const [tmod, mqtt] = await Promise.all([
    new URLSearchParams(location.search).has('nortc') ? Promise.resolve(null) : import(TRYSTERO).catch((e) => { console.warn('webrtc unavailable', e); return null; }),
    import('./lib/mqtt.esm.js').then((m) => m.default).catch((e) => { console.warn('mqtt unavailable', e); return null; }),
  ]);
  if (!tmod && !mqtt) return null;
  const selfId = tmod ? tmod.selfId : 'p' + Math.random().toString(36).slice(2, 14);
  const room = tmod ? tmod.joinRoom({ appId: 'lasnamae-snowballs-1993', rtcConfig: { iceServers: ICE } }, roomId) : null;
  const rtc = room ? room.makeAction('m') : null;
  const topic = `lasnamae-snowballs-1993/${encodeURIComponent(roomId)}`;
  let seq = 0, curCar = null;
  const peers = new Map(), seenSeq = new Map(), rtcPeers = new Set();
  const brokers = mqtt ? BROKERS.map((url) => {
    const c = mqtt.connect(url, { clientId: 'lsb_' + selfId.slice(0, 12) + '_' + Math.random().toString(36).slice(2, 6), clean: true, keepalive: 30, reconnectPeriod: 4000, connectTimeout: 9000 });
    c.on('connect', () => { c.subscribe(topic); sayHello(); });
    c.on('message', (_t, buf) => { try { receive(JSON.parse(new TextDecoder().decode(buf))); } catch (e) {} });
    c.on('error', () => {});
    return c;
  }) : [];
  function send(t, d, target) {
    const m = { i: selfId, t, d, s: ++seq };
    if (rtc && rtcPeers.size) { try { rtc.send(m, target ? { target } : undefined); } catch (e) {} }
    if (!target) { const s = JSON.stringify(m); for (const c of brokers) if (c.connected) c.publish(topic, s); }
  }
  function receive(m) {
    if (!m || !m.i || m.i === selfId || typeof m.s !== 'number') return;
    let seen = seenSeq.get(m.i); if (!seen) { seen = new Set(); seenSeq.set(m.i, seen); }
    if (seen.has(m.s)) return;                      // already had it via the other path
    seen.add(m.s); if (seen.size > 300) seen.delete(seen.values().next().value);
    handle(m.i, m.t, m.d);
  }
  if (rtc) rtc.onMessage = (m, { peerId }) => { if (m && m.i === peerId) receive(m); };
  // hello also carries what's been destroyed, so people who join later see the same ruins
  const sayHello = () => send('hello', { name: me.name, seed: me.seed, car: curCar, w: getWorld ? getWorld() : null });
  setInterval(sayHello, 4000);
  addEventListener('beforeunload', () => send('bye', 1));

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
  const barBg = new THREE.SpriteMaterial({ color: 0x1a1a22, depthTest: false, transparent: true, opacity: 0.8 });
  function setHp(p, hp) {
    if (!p.hpBg) { p.hpBg = new THREE.Sprite(barBg); p.hpBg.scale.set(1.0, 0.09, 1); p.hpBg.renderOrder = 20; scene.add(p.hpBg); p.hpFg = new THREE.Sprite(new THREE.SpriteMaterial({ color: 0xe24a4a, depthTest: false, transparent: true })); p.hpFg.renderOrder = 21; scene.add(p.hpFg); }
    p.hp = hp; p.hpFg.scale.set(Math.max(0.001, hp / 100) * 0.96, 0.06, 1);
  }

  /* ---- proximity voice chat ---- */
  let micStream = null, micOn = false;
  const voices = new Map();   // peerId -> { stream, el, src, panner, an, buf, level }
  const speakTex = canvasTex(64, 64, (c) => { c.font = '44px sans-serif'; c.textAlign = 'center'; c.fillText('🔊', 32, 48); });
  function connectVoice(v) {
    const a = getAudio && getAudio(); if (!a || v.panner) return;
    try {   // analyser only, for the speaking indicator; the sound itself plays through the <audio> element
      const src = a.ctx.createMediaStreamSource(v.stream), an = a.ctx.createAnalyser();
      an.fftSize = 256; src.connect(an);
      Object.assign(v, { src, panner: an, an, buf: new Uint8Array(an.fftSize) });
    } catch (e) { console.warn('voice', e); }
  }
  function dropVoice(id) {
    const v = voices.get(id); if (!v) return;
    try { if (v.src) v.src.disconnect(); if (v.panner) v.panner.disconnect(); } catch (e) {}
    v.el.srcObject = null; voices.delete(id);
  }
  if (room) room.onPeerStream = (stream, peerId) => {
    dropVoice(peerId);
    const el = new Audio(); el.srcObject = stream; el.volume = 0; el.autoplay = true; el.play().catch(() => {});
    const v = { stream, el, level: 0 }; voices.set(peerId, v); connectVoice(v);
  };
  async function setMic(on, injected) {
    if (on && !micStream) {
      micStream = injected || await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
      if (room) room.addStream(micStream);
    }
    micOn = on && !!micStream;
    if (micStream) micStream.getAudioTracks().forEach((t) => { t.enabled = micOn; });
    return micOn;
  }

  function removePeer(id) { dropVoice(id); const p = peers.get(id); if (p) { if (p.hpBg) { scene.remove(p.hpBg); scene.remove(p.hpFg); } if (p.spk) scene.remove(p.spk); if (p.carMesh) scene.remove(p.carMesh); scene.remove(p.g); scene.remove(p.tag); peers.delete(id); onPeers(list()); } }
  if (room) {
    room.onPeerJoin = (id) => { rtcPeers.add(id); send('hello', { name: me.name, seed: me.seed, car: curCar }, id); if (micStream) room.addStream(micStream, { target: id }); };
    room.onPeerLeave = (id) => { rtcPeers.delete(id); dropVoice(id); };
  }
  function setCar(p, d) {
    if (p.carMesh) { scene.remove(p.carMesh); p.carMesh = null; }
    if (d && carModel) { p.carMesh = new THREE.Mesh(carModel(d.color, d.model), vcMat); scene.add(p.carMesh); p.cyaw = d.yaw || 0; }
    p.carKey = d ? d.model + d.color : '';
  }
  function handle(id, t, d) {
    if (t === 'bye') { removePeer(id); return; }
    const p = ensure(id, t === 'hello' ? d : {}); p.last = performance.now();
    if (t === 'hello') { const key = d.car ? d.car.model + d.car.color : ''; if (key !== (p.carKey || '')) setCar(p, d.car); if (d.w && onWorld) onWorld(d.w, true); }
    else if (t === 'dx') { if (onWorld) onWorld(d, false); }
    else if (t === 'car') setCar(p, d);
    else if (t === 'st') {
      p.tx = d[0]; p.ty = d[1]; p.tz = d[2]; p.tyaw = d[3]; p.active = d[4] === 1; p.tcyaw = d[5]; if (d[6] !== undefined) setHp(p, d[6]);
      if (!p.seen) { p.g.position.set(p.tx, p.ty, p.tz); p.yaw = p.tyaw; p.seen = true; }
    } else if (t === 'th') { p.armT = 1; onRemoteThrow(new THREE.Vector3(d[0], d[1], d[2]), new THREE.Vector3(d[3], d[4], d[5]), p.name, d[6] || 0); }
    else if (t === 'ko') { if (onKO) onKO(p.name, d.by); }
  }

  let sendT = 0;
  const r2 = (v) => Math.round(v * 100) / 100;
  const fwd = new THREE.Vector3();
  function update(dt, local) {
    // voices: place each one at its player and point the listener where the camera looks
    const a = getAudio && getAudio();
    if (voices.size) {
      const cam = local.camera;
      for (const [id, v] of voices) {
        if (!v.panner) connectVoice(v);
        const p = peers.get(id); if (!p) continue;
        const q = p.g.position, d = cam ? Math.hypot(q.x - cam.position.x, q.z - cam.position.z) : 10;
        const want = d > 90 ? 0 : Math.min(1, 3 / Math.max(3, d)) ** 0.8;   // proximity: full volume up close, fading with distance
        v.el.volume += (want - v.el.volume) * Math.min(1, dt * 6);
        if (v.el.paused) v.el.play().catch(() => {});
        if (!v.an) continue;
        v.an.getByteTimeDomainData(v.buf); let e = 0; for (let i = 0; i < v.buf.length; i++) { const d = (v.buf[i] - 128) / 128; e += d * d; }
        v.level = v.level * 0.8 + Math.sqrt(e / v.buf.length) * 0.2;
        if (!p.spk) { p.spk = new THREE.Sprite(new THREE.SpriteMaterial({ map: speakTex, depthTest: false, transparent: true })); p.spk.scale.set(0.5, 0.5, 1); p.spk.renderOrder = 21; scene.add(p.spk); }
        p.spk.visible = p.g.visible && v.level > 0.02;
        if (p.spk.visible) { p.spk.position.set(q.x, q.y + 2.45, q.z); p.spk.scale.setScalar(0.45 + Math.min(0.3, v.level * 3)); }
      }
    }
    sendT -= dt;
    const c = local.car;
    if ((c && (!curCar || curCar.model !== c.model || curCar.color !== c.color)) || (!c && curCar)) { curCar = c ? { model: c.model, color: c.color, yaw: c.yaw } : null; send('car', curCar); }
    if (sendT <= 0) { sendT = 0.125; send('st', [r2(local.x), r2(local.y), r2(local.z), r2(local.yaw), local.active ? 1 : 0, c ? r2(c.yaw) : -999, Math.round(local.hp ?? 100)]); }
    const now = performance.now();
    for (const [id, p] of peers) {
      if (now - p.last > 14000) { removePeer(id); continue; }
      const g = p.g, pos = g.position;
      g.visible = p.seen && p.active && !p.carMesh; p.tag.visible = p.seen && p.active;
      if (p.carMesh) {   // they're driving
        const k2 = Math.min(1, dt * 10); pos.x += (p.tx - pos.x) * k2; pos.z += (p.tz - pos.z) * k2; pos.y += (p.ty - pos.y) * k2;
        if (p.tcyaw !== undefined && p.tcyaw > -900) { let dc = p.tcyaw - p.cyaw; dc = Math.atan2(Math.sin(dc), Math.cos(dc)); p.cyaw += dc * k2; }
        p.carMesh.visible = p.seen && p.active; p.carMesh.position.set(pos.x, pos.y + 0.02, pos.z); p.carMesh.rotation.y = p.cyaw;
        p.tag.position.set(pos.x, pos.y + 2.4, pos.z); if (p.hpBg) { p.hpBg.visible = p.hpFg.visible = false; } continue;
      }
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
      if (p.hpBg) { p.hpBg.visible = p.hpFg.visible = g.visible; p.hpBg.position.set(pos.x, pos.y + 1.78, pos.z); p.hpFg.position.set(pos.x, pos.y + 1.78, pos.z); }
    }
  }
  function sendThrow(from, vel, wid = 0) { send('th', [r2(from.x), r2(from.y), r2(from.z), r2(vel.x), r2(vel.y), r2(vel.z), wid]); }
  function sendKO(by) { send('ko', { by }); }
  function sendWorld(ev) { send('dx', ev); }
  function hitTest(pos) {
    for (const p of peers.values()) {
      if (!p.g.visible) continue;
      const q = p.g.position, dx = pos.x - q.x, dz = pos.z - q.z;
      if (dx * dx + dz * dz < 0.3 && pos.y > q.y && pos.y < q.y + 1.7) return p;
    }
    return null;
  }
  function rename(name) { me.name = name; sayHello(); }
  const sendKOref = sendKO;
  const status = () => ({ relays: brokers.filter((c) => c.connected).length, direct: rtcPeers.size });
  return { update, sendThrow, sendWorld, sendKO: sendKOref, hitTest, rename, setMic, status, get micOn() { return micOn; }, voices, peers, list, selfId };
}
