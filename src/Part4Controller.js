import * as THREE from 'three';
import { PATH } from './config.js';
import { loadGLB, cloneGLB, disposeTree, normalise, IS_TOUCH } from './P3Loader.js';
import { tx } from './P3Text.js';
import { S4, NOTES4 } from './P4Text.js';

const V = THREE.Vector3;
const $ = (s) => document.querySelector(s);

export function registerPart4(g) {
  const { fsm, fx, ui, audio, world, player } = g;
  const W = (s) => fsm.wait(s);
  const R = (a, b) => a + Math.random() * (b - a);

  const P = {
    active: false, busy: false, stage: 0, det: 0, alarm: false, alarmT: 0,
    hid: false, has: {}, notes: new Set(), t: 0, chase: false, film: 0,
    rec: false, cp: null, ev: 0, doorOpen: false, visitDone: false,
    visiting: false, vt: 0, dead: false, tackle: false, eavesDone: false,
    metro: false, vent: false, glitch: null
  };

  const cols = [], lights = [], areas = {};
  const L = new THREE.Group();
  L.name = 'p4';

  let guards = null, ceo = null, door = null, extra = null;
  const AORD = ['lab', 'metal', 'white', 'chamber'];

  const st = document.createElement('style');
  st.textContent =
    '#p4{position:fixed;inset:0;pointer-events:none;z-index:6;font-family:inherit}' +
    '#p4 .m{position:absolute;left:50%;top:14%;transform:translateX(-50%);color:#e8e8e8;background:#0009;padding:6px 14px;border-radius:6px;font-size:15px;opacity:0;transition:opacity .3s;text-align:center;max-width:80%}' +
    '#p4 .m.on{opacity:1}' +
    '#p4 .rec{position:absolute;right:14px;top:12px;color:#f33;font:bold 14px monospace;display:none}' +
    '#p4 .rec.on{display:block;animation:p4b 1s infinite}@keyframes p4b{50%{opacity:.2}}' +
    '#p4 .det{position:absolute;left:50%;bottom:22%;width:140px;height:6px;background:#0008;transform:translateX(-50%);display:none}' +
    '#p4 .det.on{display:block}#p4 .det b{display:block;height:100%;width:0;background:#e33}' +
    '#p4 .red{position:absolute;inset:0;background:radial-gradient(#0000 40%,#f002);opacity:0}' +
    '#p4 .red.on{animation:p4r .7s infinite}@keyframes p4r{50%{opacity:1}}' +
    '#p4 .sir{position:absolute;inset:0;opacity:0}' +
    '#p4 .sir.on{opacity:1;animation:p4s .5s infinite}@keyframes p4s{0%{background:#f003}50%{background:#25f3}}' +
    '#p4nt{position:fixed;inset:0;z-index:12;background:#000c;display:flex;align-items:center;justify-content:center;color:#ddd}' +
    '#p4nt[hidden]{display:none}' +
    '#p4nt .box{background:#1a1a1c;border:1px solid #555;padding:14px;max-width:80%;max-height:88%;overflow:auto;font-size:14px;line-height:1.5;text-align:start}' +
    '#p4nt img{width:100%;max-width:300px;display:block;margin:0 auto 8px;border:1px solid #444}' +
    '#p4nt button{margin-top:10px;padding:8px 22px;background:#333;color:#fff;border:1px solid #777;border-radius:6px}' +
    '#p4news{position:fixed;inset:0;z-index:11;background:#0a1a33;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;text-align:center;padding:20px}' +
    '#p4news[hidden]{display:none}' +
    '#p4news b{background:#c00;padding:4px 16px;letter-spacing:2px}' +
    '#p4news i{font-style:normal;font-size:46px}';
  document.head.appendChild(st);

  const hud = document.createElement('div');
  hud.id = 'p4';
  hud.hidden = true;
  hud.innerHTML = '<div class="red"></div><div class="sir"></div><div class="m"></div><div class="rec">● REC</div><div class="det"><b></b></div>';
  document.body.appendChild(hud);

  const nt = document.createElement('div');
  nt.id = 'p4nt';
  nt.hidden = true;
  nt.innerHTML = '<div class="box"><img hidden><h3></h3><p></p><button></button></div>';
  document.body.appendChild(nt);

  const news = document.createElement('div');
  news.id = 'p4news';
  news.hidden = true;
  news.innerHTML = '<i>📺</i><b></b><p></p>';
  document.body.appendChild(news);

  const q = (s) => hud.querySelector(s);
  const msg = (o, sec = 3) => {
    const e = q('.m');
    e.textContent = tx(o);
    e.classList.add('on');
    clearTimeout(msg.t);
    msg.t = setTimeout(() => e.classList.remove('on'), sec * 1000);
  };
  const setObj = (o) => {
    ui.okey = null;
    ui.obj.textContent = o ? '› ' + tx(o) : '';
    ui.obj.classList.toggle('on', !!o);
  };

  async function sayX(o, name, fb = 4, vol = 1, pos) {
    const h = name && audio.play(name, { channel: 'voice', vol, pos });
    const d = Math.max(fb, h ? h.duration : 0);
    g.subs.show(o, d + 0.3);
    g._sk = false;
    let el = 0;
    const f = (dt) => { el += dt; };
    g.hooks.push(f);
    const b = $('#skipBtn');
    b.textContent = tx({ ar: 'تخطي', en: 'Skip', fr: 'Passer' });
    b.onclick = () => { g._sk = true; };
    b.classList.add('on');
    try {
      await fsm.until(() => el >= d || g._sk);
    } finally {
      const idx = g.hooks.indexOf(f);
      if (idx >= 0) g.hooks.splice(idx, 1);
      b.classList.remove('on');
      h && h.stop(0.1);
      g.subs.clear();
    }
  }

  const lt = new THREE.TextureLoader();
  const tmat = (file, rx, ry, color = 0xffffff) => {
    const t = lt.load(PATH + 'tex/' + file);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.colorSpace = THREE.SRGBColorSpace;
    return new THREE.MeshLambertMaterial({ map: t, color });
  };

  const M = {};
  const mats = () => {
    if (M.w) return;
    M.w = tmat('white.jpg', 6, 2, 0xdfe6ea);
    M.wf = tmat('white.jpg', 8, 8, 0xb8c0c4);
    M.m = tmat('metal.jpg', 6, 1.5, 0xb0b8c0);
    M.mf = new THREE.MeshLambertMaterial({ color: 0x5a5f66 });
    M.glass = new THREE.MeshLambertMaterial({ color: 0x88ccdd, transparent: true, opacity: 0.22, depthWrite: false });
    M.dk = new THREE.MeshLambertMaterial({ color: 0x6a7078 });
    M.desk = new THREE.MeshLambertMaterial({ color: 0x8a7c6a });
    M.stone = new THREE.MeshLambertMaterial({ color: 0x70767c });
    M.emi = new THREE.MeshBasicMaterial({ color: 0x66ffcc });
    M.red = new THREE.MeshBasicMaterial({ color: 0xff2222 });
    M.card = new THREE.MeshBasicMaterial({ color: 0x33aaff });
    M.scr = new THREE.MeshBasicMaterial({ color: 0x35ff88 });
  };

  const box = (grp, x, y, z, w, h, d, m, col = true) => {
    const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    o.position.set(x, y, z);
    grp.add(o);
    o.updateMatrixWorld(true);
    if (col) cols.push(o);
    return o;
  };

  function room(grp, x0, x1, z0, z1, h, wm, fm, gaps = [], ceil = true) {
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, W_ = x1 - x0, D_ = z1 - z0;
    box(grp, cx, -0.1, cz, W_ + 0.4, 0.2, D_ + 0.4, fm);
    if (ceil) box(grp, cx, h + 0.1, cz, W_ + 0.4, 0.2, D_ + 0.4, wm, false);
    const side = (s, _len, fx, fz, horiz) => {
      const gs = gaps.filter((q_) => q_.side === s).sort((a, b) => a.c - b.c);
      let a = horiz ? x0 : z0;
      const b = horiz ? x1 : z1;
      const seg = (u, v) => {
        if (v - u < 0.05) return;
        if (horiz) box(grp, (u + v) / 2, h / 2, fz, v - u, h, 0.3, wm);
        else box(grp, fx, h / 2, (u + v) / 2, 0.3, h, v - u, wm);
      };
      for (const q_ of gs) { seg(a, q_.c - q_.w / 2); a = q_.c + q_.w / 2; }
      seg(a, b);
    };
    side('n', 0, 0, z0, true); side('s', 0, 0, z1, true);
    side('w', 0, x0, 0, false); side('e', 0, x1, 0, false);
  }

  const addLight = (area, x, y, z, c, i, d = 16) => {
    const l = new THREE.PointLight(c, i, d, 1.2);
    l.position.set(x, y, z);
    l.userData.area = area;
    L.add(l);
    lights.push(l);
    return l;
  };

  function build() {
    mats();
    for (const k of AORD) { areas[k] = new THREE.Group(); L.add(areas[k]); }
    const lab = areas.lab, me = areas.metal, wh = areas.white, ch = areas.chamber;

    room(lab, -22, 22, -17, 17, 4, M.w, M.wf, [{ side: 'n', c: 0, w: 4 }]);
    for (const [x, z] of [[-8, -6], [-8, 6], [2, -9], [2, 9], [11, 8], [12, -10]]) box(lab, x, 2, z, 1.2, 4, 1.2, M.dk);
    for (const [x, z, w, d] of [[-15, -2, 2, 7], [-4, 0, 2, 9], [6, 0, 6, 2], [-12, 12, 4, 2], [-15, -13, 5, 1.6]]) box(lab, x, 0.5, z, w, 1, d, M.desk);
    for (const [x, z] of [[-3, 12], [8, 14], [-10, -10], [16, 12], [-18, 8]]) box(lab, x, 0.6, z, 1.6, 1.2, 1.6, M.dk);
    box(lab, 14, 2, 0, 0.15, 4, 12, M.glass);
    box(lab, 18, 2, -6, 8, 4, 0.3, M.w); box(lab, 18, 2, 6, 8, 4, 0.3, M.w); box(lab, 22, 2, 0, 0.3, 4, 12, M.w, false);
    box(lab, 21.7, 1.2, 0, 0.1, 1.6, 9, M.scr, false).name = 'scr'; box(lab, 18.5, 0.4, 0, 1.6, 0.8, 3, M.desk);
    box(lab, 0, 2, -17.1, 4.2, 4, 0.3, M.dk);
    box(lab, -19.5, 1.2, -7, 4, 2.4, 3.6, new THREE.MeshBasicMaterial({ visible: false }));
    addLight('lab', -12, 3.5, 0, 0xcfe8ff, 1.5, 22); addLight('lab', 8, 3.5, 8, 0xcfe8ff, 1.2, 22); addLight('lab', 19, 3.2, 0, 0xffdfb0, 1.3, 14);

    room(me, -2, 2, -47, -17, 3.6, M.m, M.mf, [{ side: 'n', c: 0, w: 4 }, { side: 's', c: 0, w: 4 }], true);
    for (let z = -22; z > -46; z -= 6) { box(me, -1.7, 1.4, z, 0.3, 0.3, 4, M.dk, false); box(me, 1.7, 1.4, z + 3, 0.3, 0.3, 4, M.dk, false); }
    addLight('metal', 0, 3, -25, 0xff8a50, 1.3, 14); addLight('metal', 0, 3, -40, 0xff8a50, 1.2, 14);

    room(wh, -2, 2, -80, -47, 3.6, M.w, M.wf, [{ side: 's', c: 0, w: 4 }, { side: 'n', c: 0, w: 4 }, { side: 'w', c: -54, w: 4 }, { side: 'e', c: -66, w: 4 }]);
    room(wh, -14, -2, -62, -50, 3.6, M.w, M.wf, [{ side: 'e', c: -54, w: 4 }]);
    room(wh, 2, 14, -70, -60, 3.6, M.w, M.wf, [{ side: 'w', c: -66, w: 4 }]);
    box(wh, -10, 0.5, -60, 3, 1, 1.2, M.dk); box(wh, 10, 0.5, -68, 3, 1, 1.2, M.dk); box(wh, 12.5, 0.6, -64, 1, 1.2, 4, M.desk);
    addLight('white', 0, 3, -55, 0xeaf4ff, 1.4, 16); addLight('white', 0, 3, -72, 0xeaf4ff, 1.4, 16); addLight('white', -8, 3, -56, 0xeaf4ff, 1.2, 12); addLight('white', 8, 3, -65, 0xeaf4ff, 1.2, 12);

    room(ch, -17, 17, -114, -80, 6, M.w, M.wf, [{ side: 's', c: 0, w: 4 }]);
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(5, 5, 6, 20, 1, true), M.glass);
    tank.position.set(0, 3, -97); ch.add(tank);
    const core = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 4.6, 5.8, 14), new THREE.MeshBasicMaterial({ color: 0x1a6a4a, transparent: true, opacity: 0.55 }));
    core.position.set(0, 3, -97); ch.add(core);
    const col = new THREE.Mesh(new THREE.CylinderGeometry(5.2, 5.2, 8, 12), new THREE.MeshBasicMaterial({ visible: false }));
    col.position.set(0, 4, -97); ch.add(col); col.updateMatrixWorld(true); cols.push(col);
    box(ch, 0, 0.15, -97, 13, 0.3, 13, M.dk, false);
    for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3; box(ch, Math.sin(a) * 11, 0.02, -97 + Math.cos(a) * 11, 0.5, 0.05, 9, M.emi, false).rotation.y = a; }
    for (const [x, z] of [[11, -90], [12, -91.5], [11.5, -104], [-12, -104], [-12, -90]]) box(ch, x, 0.8, z, 2, 1.6, 2, M.dk);
    box(ch, 0, 0.5, -111, 4, 1, 1.4, M.dk); box(ch, 0, 1.4, -111.4, 1.8, 1, 0.1, M.scr, false).name = 'term';
    addLight('chamber', 0, 5, -97, 0x55ffbb, 1.8, 28); addLight('chamber', 0, 5, -108, 0xcfe8ff, 1.0, 16); addLight('chamber', 0, 4, -85, 0xcfe8ff, 0.9, 14);

    world.scene.add(L);
    world.bounds = { min: new V(-60, -50, -140), max: new V(460, 50, 60) };
  }

  function buildCell() {
    const c = new THREE.Group();
    room(c, 96, 102, -3, 3, 3, M.dk, M.mf, [], true);
    box(c, 99, 0.3, -2, 2, 0.6, 1, M.desk);
    const l = new THREE.PointLight(0xffe0b0, 1.4, 10, 1.2);
    l.position.set(99, 2.6, 0); c.add(l);
    box(c, 99, 1.8, 2.8, 1, 0.6, 0.1, M.mf, false).name = 'vent';
    c.userData.l = l; L.add(c); return c;
  }

  function buildStreet() {
    const s = new THREE.Group(), gm = new THREE.MeshLambertMaterial({ color: 0x2c3a2c }), rm = new THREE.MeshLambertMaterial({ color: 0x3a3d44 });
    box(s, 200, -0.1, 0, 60, 0.2, 60, gm); box(s, 200, -0.05, 0, 8, 0.2, 60, rm);
    for (const z of [-10, 8, 24, -26]) {
      box(s, 195, 2.5, z, 0.2, 5, 0.2, M.dk, false);
      const l = new THREE.PointLight(0xffd9a0, 1.6, 18, 1.2);
      l.position.set(195.6, 5, z); s.add(l);
      box(s, 195.6, 5, z, 0.7, 0.3, 0.3, new THREE.MeshBasicMaterial({ color: 0xffeebb }), false);
    }
    for (const z of [-20, 16]) box(s, 214, 3, z, 8, 6, 8, M.stone);
    L.add(s); return s;
  }

  const figure = (coat) => {
    const f = new THREE.Group(), m = new THREE.MeshLambertMaterial({ color: coat });
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.38, 1.3, 8).translate(0, 1.05, 0), m);
    const h = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 8).translate(0, 1.9, 0), new THREE.MeshLambertMaterial({ color: 0xc9a58a }));
    f.add(b, h); return f;
  };

  const GN = 7, TMP = new THREE.Object3D();
  async function loadGuards() {
    const gl = await loadGLB('models/guard.glb');
    if (!gl) return null;
    const root = gl.scene.clone(); root.updateMatrixWorld(true);
    const bb = new THREE.Box3().setFromObject(root), sz = bb.getSize(new V()), k = 1.85 / Math.max(0.01, sz.y), c = bb.getCenter(new V());
    const ims = [];
    root.traverse((o) => {
      if (!o.isMesh) return;
      const geo = o.geometry.clone(); geo.applyMatrix4(o.matrixWorld); geo.translate(-c.x, -bb.min.y, -c.z);
      const im = new THREE.InstancedMesh(geo, o.material, GN);
      im.frustumCulled = false; im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); ims.push(im);
    });
    const grp = new THREE.Group(); ims.forEach((i) => grp.add(i)); grp.userData.k = k; L.add(grp);
    return { grp, ims, k, list: [] };
  }

  const ROUTES = [
    [[-18, -12], [-18, 12], [-10, 14], [-10, -12]], [[-4, -14], [6, -14], [6, 4], [-4, 4]],
    [[8, 14], [18, 14], [18, 10], [8, 10]], [[-20, 0], [-12, 0], [-12, 8], [-20, 8]],
    [[4, -4], [4, 12], [-2, 12], [-2, -4]], [[10, -14], [20, -14], [20, -8], [10, -8]]
  ];

  function resetGuards() {
    if (!guards) return;
    guards.list = ROUTES.map((r, i) => ({ r, w: 1, x: r[0][0], z: r[0][1], yaw: 0, dead: false, fall: 0, ch: false, pause: 0, sp: 1.5 + (i % 2) * 0.2 }));
    guards.list.push({ r: null, w: 0, x: 0, z: 9999, yaw: 0, dead: false, fall: 0, ch: false, sp: 3.6, op: true });
    P.alarm = false; P.det = 0; q('.red').classList.remove('on');
    audio.alarmH && audio.alarmH.stop(0.2); audio.alarmH = null;
  }

  function drawGuards() {
    if (!guards) return;
    guards.list.forEach((a, i) => {
      TMP.position.set(a.x, a.dead ? 0.25 : 0, a.z);
      TMP.rotation.set(a.dead ? -Math.min(1, a.fall) * 1.5 : 0, a.yaw, 0, 'YXZ');
      TMP.scale.setScalar(guards.k); TMP.updateMatrix();
      guards.ims.forEach((m) => m.setMatrixAt(i, TMP.matrix));
    });
    guards.ims.forEach((m) => { m.instanceMatrix.needsUpdate = true; });
  }

  const eye = () => player.pos.clone().setY(player.pos.y + 1.5);
  const los = (a, b) => { const d = b.clone().sub(a), n = d.length(); return !world.hit(a, d.normalize(), n); };

  function tickGuards(dt) {
    if (!guards || P.stage !== 0) return;
    let seen = 0; const pe = eye();
    for (const a of guards.list) {
      if (a.dead || a.op) continue;
      const dx = player.pos.x - a.x, dz = player.pos.z - a.z, d = Math.hypot(dx, dz), fx_ = Math.sin(a.yaw), fz_ = Math.cos(a.yaw);
      const vis = d < 13 && (dx * fx_ + dz * fz_) / (d || 1) > 0.62 && !P.hid && los(new V(a.x, 1.6, a.z), pe);
      if (vis) seen = Math.max(seen, 1 - d / 15 + 0.35);
      if (a.ch) {
        const ax = Math.atan2(dx, dz); a.yaw = ax;
        if (d > 1.1) { a.x += Math.sin(ax) * 3.3 * dt; a.z += Math.cos(ax) * 3.3 * dt; }
        else if (!P.busy) { caught(); return; }
        if (vis) P.alarmT = 0; continue;
      }
      if (a.pause > 0) { a.pause -= dt; continue; }
      const t = a.r[a.w], tx_ = t[0] - a.x, tz_ = t[1] - a.z, td = Math.hypot(tx_, tz_);
      if (td < 0.4) { a.w = (a.w + 1) % a.r.length; a.pause = R(0.3, 1.6); continue; }
      const ty = Math.atan2(tx_, tz_);
      let dy = ((ty - a.yaw + 9.42) % 6.283) - 3.14159;
      a.yaw += Math.sign(dy) * Math.min(Math.abs(dy), 3 * dt);
      if (Math.abs(dy) < 0.6) { a.x += Math.sin(a.yaw) * a.sp * dt; a.z += Math.cos(a.yaw) * a.sp * dt; }
    }
    P.det = Math.max(0, Math.min(1, P.det + (seen ? seen * 0.9 * dt * 2 : -0.35 * dt)));
    const dt_ = q('.det'); dt_.classList.toggle('on', P.det > 0.02); dt_.firstChild.style.width = P.det * 100 + '%';
    if (P.det >= 1 && !P.alarm) alarm();
    if (P.alarm) { P.alarmT += dt; if (!seen && P.alarmT > 9) calm(); else if (seen) P.alarmT = 0; }
  }

  function alarm() {
    P.alarm = true; P.alarmT = 0; q('.red').classList.add('on');
    audio.alarmH = audio.play('lab_alarm', { channel: 'sfx', vol: 0.8, loop: true });
    guards.list.forEach((a) => { if (!a.dead && !a.op) a.ch = true; });
    msg({ ar: 'تم رصدك!', en: 'You were spotted!', fr: 'Vous avez été repéré !' }, 2.5);
  }

  function calm() {
    P.alarm = false; P.det = 0; q('.red').classList.remove('on');
    audio.alarmH && audio.alarmH.stop(0.4); audio.alarmH = null;
    guards.list.forEach((a) => { a.ch = false; a.w = 0; });
  }

  const y1 = () => player.pos.y + 1.2, pk = {};
  function pickup(id, x, y, z, mesh, label, onTake, grp = areas.lab) {
    mesh.position.set(x, y, z); grp.add(mesh);
    const it = g.interact.add({
      pos: () => new V(x, y1(), z), range: 2.2, label: () => tx(label),
      enabled: () => !P.has[id] && !P.busy,
      onUse: () => { P.has[id] = true; mesh.visible = false; audio.play('pickup_item', { channel: 'sfx' }); onTake && onTake(); }
    });
    pk[id] = it;
  }

  const small = (m, w = 0.5, h = 0.1, d = 0.35) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  let mansionURL = null;

  async function snapMansion() {
    if (mansionURL !== null) return mansionURL; mansionURL = '';
    try {
      const gl = await loadGLB('models/mansion.glb'); if (!gl) return '';
      const r = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
      r.setSize(320, 200);
      const sc = new THREE.Scene(); sc.background = new THREE.Color(0x0d1220);
      const m = gl.scene.clone(); sc.add(m);
      const bb = new THREE.Box3().setFromObject(m), s = bb.getSize(new V()), c = bb.getCenter(new V());
      const cam = new THREE.PerspectiveCamera(35, 1.6, 0.1, 2000), rad = Math.max(s.x, s.y, s.z);
      cam.position.set(c.x + rad * 0.9, c.y + rad * 0.45, c.z + rad * 1.5); cam.lookAt(c);
      r.render(sc, cam); mansionURL = r.domElement.toDataURL('image/jpeg', 0.8);
      r.dispose(); r.forceContextLoss();
    } catch (e) { console.warn('mansion snap', e); }
    return mansionURL;
  }

  async function showNote(i) {
    const n = NOTES4[i]; P.notes.add(i);
    const b = nt.querySelector('.box'), im = b.querySelector('img');
    b.querySelector('h3').textContent = tx(n.t); b.querySelector('p').textContent = tx(n.b);
    const bt = b.querySelector('button'); bt.textContent = tx({ ar: 'إغلاق', en: 'Close', fr: 'Fermer' });
    im.hidden = true;
    if (n.img) { const u = await snapMansion(); if (u) { im.src = u; im.hidden = false; } }
    nt.hidden = false; g.input.setEnabled(false); g.input.unlock();
    bt.onclick = () => { nt.hidden = true; g.input.setEnabled(true); g.input.lock(); };
  }

  function setup() {
    g.interact.clear(); P.has = {};
    pickup('keycard', -4, 1.05, -2, small(M.card, 0.4, 0.03, 0.25), S4.kcard, () => { msg(S4.gotKey); save(); });
    pickup('camera', -12, 1.4, 12, small(M.dk, 0.35, 0.22, 0.2), S4.cam, () => { P.rec = true; q('.rec').classList.add('on'); audio.play('p4_camera_rec', { channel: 'sfx' }); msg(S4.gotCam, 3.5); });
    [[-15, 1.05, -4], [6, 1.05, 0.2], [-15, 1.05, -13], [16, 1.3, 12]].forEach(([x, y, z], i) =>
      pickup('n' + i, x, y, z, small(new THREE.MeshBasicMaterial({ color: 0xf2eed0 }), 0.35, 0.03, 0.45), S4.note, () => showNote(i))
    );
    pickup('vials', -10, 1.2, -60, small(new THREE.MeshBasicMaterial({ color: 0x66ff99 }), 0.3, 0.3, 0.3), S4.vials, () => { P.ev++; msg(S4.gotEv); }, areas.white);
    pickup('report', 12.4, 1.3, -64, small(new THREE.MeshBasicMaterial({ color: 0xffffff }), 0.4, 0.04, 0.5), S4.report, () => { P.ev++; showNote(4); msg(S4.gotEv); }, areas.white);
    g.interact.add({ pos: () => new V(0, y1(), -45.5), range: 3.2, enabled: () => !P.doorOpen && P.stage >= 1, label: () => tx(P.has.keycard ? S4.useCard : S4.needCard), onUse: openDoor });
    g.interact.add({ pos: () => new V(10.5, y1(), -100), range: 2.6, enabled: () => P.stage === 2 && !P.busy, label: () => tx(P.hid ? S4.leave : S4.hide), onUse: () => { P.hid = !P.hid; player.speedMul = P.hid ? 0 : 1; fx.set(P.hid ? 0.45 : 0); } });
    g.interact.add({ pos: () => new V(0, y1(), -109.8), range: 2.6, enabled: () => P.stage === 2 && P.visitDone && !P.busy, label: () => tx(S4.term), onUse: sabotage });
    g.interact.add({
      pos: () => { const a = nearGuard(); return a ? new V(a.x, y1(), a.z) : new V(0, -50, 0); },
      range: 1.9, enabled: () => P.stage === 0 && !P.alarm && !!nearGuard() && !P.busy, label: () => tx(S4.take),
      onUse: () => { const a = nearGuard(); if (a) { a.dead = true; audio.play('p4_takedown', { channel: 'sfx' }); fsm.anim(0.5, (p) => { a.fall = p; }); } }
    });
  }

  function nearGuard() {
    if (!guards) return null;
    for (const a of guards.list) {
      if (a.dead || a.op) continue;
      const dx = player.pos.x - a.x, dz = player.pos.z - a.z, d = Math.hypot(dx, dz);
      if (d < 1.9 && (dx * Math.sin(a.yaw) + dz * Math.cos(a.yaw)) / (d || 1) < -0.3) return a;
    }
    return null;
  }

  async function openDoor() {
    if (!P.has.keycard) { msg(S4.needCard, 3); return; }
    P.doorOpen = true; audio.play('p4_door_scifi', { channel: 'sfx' });
    if (door && door.mix) {
      door.mix.stopAllAction(); const a = door.mix.clipAction(door.clip);
      a.setLoop(THREE.LoopOnce); a.clampWhenFinished = true; a.reset().play();
    } else if (door) await fsm.anim(1.2, (p) => { door.g.position.y = p * 3.6; });
    const i = cols.indexOf(door.col); if (i >= 0) cols.splice(i, 1);
    door.col.visible = false; setObj(S4.o_rooms);
  }

  function save() { g.save({ k: 'p4', idx: 20 + (P.stage === 0 ? 0 : P.stage + 1), has: P.has.keycard ? 1 : 0, cam: P.has.camera ? 1 : 0 }); }
  const areaOf = (p) => (p.x > 150 ? 'street' : p.x > 80 ? 'cell' : p.z > -17 ? 'lab' : p.z > -47 ? 'metal' : p.z > -80 ? 'white' : 'chamber');
  function visArea() {
    const a = areaOf(player.pos), i = AORD.indexOf(a);
    for (const k of AORD) areas[k].visible = i < 0 ? false : Math.abs(AORD.indexOf(k) - i) <= 1;
    for (const l of lights) l.visible = l.userData.area === a;
  }

  async function caught() {
    if (P.busy) return; P.busy = true; g.locked = true;
    audio.alarmH && audio.alarmH.stop(0.2); audio.play('p4_takedown', { channel: 'sfx' });
    player.shake(1); await fx.fade(1, 0.5); resetGuards(); q('.det').classList.remove('on');
    extra && L.remove(extra); extra = buildCell();
    player.spawn(99, 0, 0, 0, 0); player.pos.y = 0; player.speedMul = 1;
    await W(0.6); await fx.fade(0, 0.8); g.locked = false; msg(S4.cell, 4); setObj(S4.o_cell);
    const vent = g.interact.add({ pos: () => new V(99, y1(), 2.4), range: 2.6, label: () => tx(S4.vent), onUse: () => { P.vent = true; } });
    P.vent = false; await fsm.until(() => P.vent); g.interact.remove(vent); g.locked = true;
    await fx.fade(1, 0.6); L.remove(extra); disposeTree(extra); extra = null;
    const c = P.cp || { x: -20, z: 0, yaw: -Math.PI / 2 };
    player.spawn(c.x, 0, c.z, c.yaw, 0); P.busy = false; g.locked = false; await fx.fade(0, 0.8); setObj(S4.o_lab);
  }

  async function eaves() {
    if (P.busy) return; P.busy = true; g.locked = true; g.input.setEnabled(false); player.speedMul = 0;
    guards && guards.list.forEach((a) => { if (!a.op) { a.x = a.r[0][0]; a.z = a.r[0][1]; } });
    await fx.fade(1, 0.4); player.spawn(11.5, 0, 6.6, -Math.PI / 2, 0.05); await fx.fade(0, 0.5);
    P.cp = { x: 11.5, z: 6.6, yaw: -Math.PI / 2 };
    if (ceo) { ceo.g.visible = true; ceo.g.position.set(19, 0, 0); }
    await W(1); await sayX(S4.ceo, 'p4_vo_ceo', 6); await W(0.8);
    await fx.fade(1, 0.5); if (ceo) ceo.g.visible = false;
    player.spawn(11.5, 0, 6.6, -Math.PI / 2, 0.05); P.eavesDone = true; save();
    await fx.fade(0, 0.6); player.speedMul = 1; g.locked = false; g.input.setEnabled(true); g.input.lock();
    P.busy = false; setObj(S4.o_exit); msg(S4.o_exit, 4);
  }

  async function visit() {
    P.busy = true; P.stage = 2; save(); g.locked = true; g.input.setEnabled(false); player.speedMul = 0;
    P.cp = { x: 0, z: -84, yaw: 0 };
    const mus = audio.play('p4_music_chamber', { channel: 'ambient', vol: 0.8, loop: true });
    await fsm.anim(2, (p) => { player.yaw = 0; player.pitch = -0.05 * p; }); await W(5);
    audio.play('door', { channel: 'sfx', vol: 0.7, pos: new V(0, 1.5, -80) }); await W(0.8);
    await fsm.anim(1.4, (p) => { player.yaw = Math.PI * p; });
    g.locked = false; g.input.setEnabled(true); player.speedMul = 1; P.busy = false;
    setObj(S4.o_hide); msg(S4.hideNow, 3.5); P.vt = 0; P.visiting = true;
    await fsm.until(() => P.vt > 7 || P.dead);
    if (P.dead) return;
    if (!P.hid) { P.visiting = false; return caughtVisitor(mus); }
    g.input.setEnabled(false);
    await sayX(S4.vis, 'p4_vo_visitor', 5, 1, new V(0, 1.6, -82));
    audio.play('p4_evil_laugh', { channel: 'sfx', pos: new V(0, 1.6, -82) }); await W(3);
    audio.play('door', { channel: 'sfx', vol: 0.7, pos: new V(0, 1.5, -80) }); await W(1.5);
    mus && mus.stop(2); P.visiting = false; P.visitDone = true;
    g.input.setEnabled(true); player.speedMul = P.hid ? 0 : 1; setObj(S4.o_film); msg(S4.film, 4); save();
  }

  async function caughtVisitor(mus) {
    P.busy = true; g.locked = true; mus && mus.stop(0.3); audio.play('p4_takedown', { channel: 'sfx' });
    await fx.fade(1, 0.5); fx.set(0); await fx.fade(1, 0.01);
    P.hid = false; player.spawn(0, 0, -84, 0, 0); player.speedMul = 1;
    await fx.fade(0, 0.6); g.locked = false; P.busy = false; P.visiting = false; P.visitDone = false;
    P.stage = 1; P.cp = { x: 0, z: -84, yaw: 0 }; visit();
  }

  async function sabotage() {
    if (P.ev < 2 || P.film < 3) { msg(S4.moreEv, 4); return; }
    P.busy = true; P.stage = 3; g.locked = true; g.input.setEnabled(false);
    audio.play('p4_pc_destroy', { channel: 'sfx' }); player.shake(1.2); await W(1.2);
    await fx.fade(1, 0.3); audio.play('p4_glitch', { channel: 'sfx' });
    const sc = areas.lab.getObjectByName('scr');
    player.spawn(15.2, 0, 0, -Math.PI / 2, 0.02);
    if (ceo) { ceo.g.visible = true; ceo.g.position.set(19, 0, 0); }
    q('.red').classList.add('on'); await fx.fade(0, 0.2);
    P.glitch = () => { if (sc) sc.material.color.setHex(Math.random() < 0.5 ? 0xff2222 : 0x35ff88); };
    g.hooks.push(P.glitch); await W(4.5);
    const gi = g.hooks.indexOf(P.glitch); if (gi >= 0) g.hooks.splice(gi, 1);
    if (sc) sc.material.color.setHex(0xff2222);
    await fx.fade(1, 0.4); if (ceo) ceo.g.visible = false; q('.red').classList.remove('on');
    player.spawn(0, 0, -108, 0, 0); P.cp = { x: 0, z: -108, yaw: 0 }; await chase();
  }

  async function chase() {
    P.busy = false; P.chase = true; g.locked = false; g.input.setEnabled(true);
    player.speedMul = IS_TOUCH ? 1.5 : 1.35; P.hid = false; fx.set(0);
    const op = guards ? guards.list[GN - 1] : null;
    if (op) { op.x = -3; op.z = -112; op.dead = false; op.ch = true; }
    alarmLoop(); setObj(S4.o_run); msg(S4.run, 3.5);
    await fsm.until(() => P.tackle || P.dead);
  }

  function alarmLoop() { audio.alarmH = audio.play('lab_alarm', { channel: 'sfx', vol: 0.7, loop: true }); q('.red').classList.add('on'); }

  async function tackle() {
    P.tackle = true; P.busy = true; P.chase = false; g.locked = true; g.input.setEnabled(false);
    const op = guards && guards.list[GN - 1]; if (op) op.x = 9999;
    audio.play('p4_takedown', { channel: 'sfx' }); player.shake(1.5);
    await fx.anim(0.5, (p) => { player.pitch = -0.6 * p; }); await fx.fade(1, 0.5);
    audio.play('p4_drag', { channel: 'sfx' }); await W(2.5);
    audio.alarmH && audio.alarmH.stop(0.3); audio.alarmH = null; q('.red').classList.remove('on');
    P.active = false; fsm.go('p4_raid');
  }

  fsm.add('p4_raid', async () => {
    fx.set(1); q('.sir').classList.add('on'); audio.play('heli_siren', { channel: 'sfx', vol: 0.9 });
    await W(3.5); await sayX(S4.mega, 'p4_vo_megaphone', 6); await W(1.5);
    msg(S4.handover, 5); await W(4); q('.sir').classList.remove('on'); await W(1); fsm.go('p4_news');
  });

  fsm.add('p4_news', async () => {
    hud.hidden = true;
    news.querySelector('b').textContent = tx({ ar: 'أنباء عاجلة', en: 'BREAKING NEWS', fr: 'FLASH INFO' });
    news.querySelector('p').textContent = tx(S4.news); news.hidden = false; fx.set(0);
    await sayX(S4.news, 'p4_vo_news', 16); news.hidden = true; await fx.fade(1, 0.6); fsm.go('p4_epilogue');
  });

  fsm.add('p4_epilogue', async () => {
    L.visible = true; for (const k of AORD) areas[k].visible = false; lights.forEach((l) => { l.visible = false; });
    extra && L.remove(extra); extra = buildStreet();
    world.amb.intensity = 2.0; world.scene.background = new THREE.Color(0x0e1626); world.scene.fog = new THREE.FogExp2(0x0e1626, 0.012);
    hud.hidden = false; q('.rec').classList.remove('on'); setObj(null);
    player.spawn(200, 0, 12, 0, 0); player.speedMul = 1;
    const pb = figure(0x5a4632); pb.position.set(200, 0, -10); L.add(pb);
    g.locked = false; g.input.setEnabled(true); g.input.lock(); await fx.fade(0, 1.2); setObj(S4.o_street);
    await fsm.until(() => player.pos.distanceTo(pb.position) < 7 || pb.userData.go);
    pb.userData.go = true; g.locked = true; g.input.setEnabled(false); player.speedMul = 0;
    const f0 = pb.position.clone(), f1 = new V(200, 0, player.pos.z - 2.2);
    await fsm.anim(3, (p) => { pb.position.lerpVectors(f0, f1, p); pb.rotation.y = 0; });
    player.yaw = 0; await sayX(S4.pass, 'p4_vo_passerby', 3.5);
    audio.play('p4_warm_laugh', { channel: 'sfx' }); await W(2.5);
    const song = audio.play('p4_happy_song', { channel: 'ambient', vol: 0.9 });
    fx.showCard(tx({ ar: 'النهاية', en: 'THE END', fr: 'FIN' }), tx({ ar: '03:33 — كابوس السينما', en: '03:33 — THE CINEMA NIGHTMARE', fr: '03:33 — LE CAUCHEMAR DU CINÉMA' }));
    await fx.fade(1, 3); await W(Math.max(6, song ? Math.min(song.duration, 60) : 6));
    song && song.stop(1); fx.hideCard(); localStorage.removeItem('c333'); g.toMenu();
  });

  function tick(dt) {
    if (!P.active) return; P.t += dt; if (P.metro) return metroTick(dt);
    visArea(); if (P.stage === 0 || P.alarm) tickGuards(dt); drawGuards();
    if (door && door.mix) door.mix.update(dt);
    if (P.busy) return; const p = player.pos;
    if (P.stage === 0 && P.has.camera && !P.busy && Math.hypot(p.x - 11.5, p.z - 7) < 2.4 && !P.alarm && !P.eavesDone) eaves();
    if (P.stage === 0 && P.eavesDone && p.z < -15.2 && Math.abs(p.x) < 2.6) escape();
    if (P.stage === 1 && p.z < -82 && !P.visiting && !P.visitDone) { P.stage = 2; visit(); }
    if (P.stage === 1 && p.z < -19) P.cp = { x: 0, z: -20, yaw: 0 };
    if (P.visiting) P.vt += dt;
    if (P.stage === 2 && P.visitDone && P.rec && P.film < 3 && p.z < -82 && !P.hid) {
      const d = new V(0, 1.6, -97).sub(g.camera.getWorldPosition(new V())).normalize(), f = g.camera.getWorldDirection(new V());
      if (f.dot(d) > 0.8 && p.distanceTo(new V(0, 0, -97)) < 15) { P.film += dt; if (P.film >= 3) { P.film = 3; msg(S4.filmed, 3); setObj(S4.o_term); } }
    }
    if (P.chase && guards) {
      const op = guards.list[GN - 1], dx = p.x - op.x, dz = p.z - op.z, d = Math.hypot(dx, dz) || 1;
      op.yaw = Math.atan2(dx, dz); const sp = op.sp * dt; op.x += (dx / d) * sp; op.z += (dz / d) * sp;
      if (d < 1.1) { P.chase = false; chaseRetry(); } if (p.z > -26) tackle();
    }
  }

  async function chaseRetry() {
    P.busy = true; g.locked = true; audio.alarmH && audio.alarmH.stop(0.1);
    await fx.fade(1, 0.4); player.spawn(0, 0, -108, 0, 0); alarmLoop();
    const op = guards && guards.list[GN - 1]; if (op) { op.x = -3; op.z = -113; }
    await fx.fade(0, 0.4); P.busy = false; g.locked = false; g.input.setEnabled(true); P.chase = true;
  }

  async function drive(line, aud, first) {
    fx.set(1); g.setPlaying(true); g.frozen = false; g.locked = true; g.input.setEnabled(false); ui.show(true);
    const h3 = $('#p3'); h3 && (h3.hidden = true);
    if (first) {
      try { const s = g.p3.sectors.cur; if (s) { s.root.parent && s.root.parent.remove(s.root); disposeTree(s.root); g.p3.sectors.cur = null; } } catch (_e) {}
      audio.stopAll();
    }
    for (const k of AORD) areas[k] && (areas[k].visible = false);
    lights.forEach((l) => { l.visible = false; });
    world.cols = []; world.show('p4'); mats();
    const sc = world.scene; sc.background = new THREE.Color(0x05070c); sc.fog = new THREE.FogExp2(0x05070c, 0.03);
    world.amb.intensity = 0.6; world.moon.intensity = 0.3; g.flash.intensity = 0; g.inv.flashOn = false;
    const br = first && audio.play('p4_breath', { channel: 'sfx', vol: 0.7 });
    await W(first ? 4 : 0.8);
    const car = new THREE.Group(), lamps = [];
    box(car, 300, -0.1, -40, 8, 0.2, 200, new THREE.MeshLambertMaterial({ color: 0x1b1d22 }), false);
    box(car, 300, 0.4, -0.6, 2.4, 0.5, 1.2, M.dk, false);
    for (let i = 0; i < 12; i++) {
      const l = box(car, 296, 3, -i * 10, 0.2, 6, 0.2, M.dk, false);
      const b = box(car, 296.4, 6, -i * 10, 0.8, 0.2, 0.3, new THREE.MeshBasicMaterial({ color: 0xffd9a0 }), false);
      lamps.push([l, b]);
    }
    const hl = new THREE.PointLight(0xffd9a0, 1.2, 14, 1.2); hl.position.set(299, 1.6, -3); car.add(hl);
    L.add(car); world.scene.add(L); L.visible = true;
    player.spawn(300, 0.4, 0, 0, 0); player.root.visible = false; g.camera.position.set(0, 0, 0);
    let sp = 0;
    const mv = (dt) => { sp += dt * 14; lamps.forEach(([a, b], i) => { const z = -((i * 10 - sp) % 120 + 120) % 120 + 10; a.position.z = z; b.position.z = z; }); };
    g.hooks.push(mv);
    await fx.fade(0, 1.5); await sayX(line, aud, 5); await W(1.2); await fx.fade(1, 1.6);
    const mi = g.hooks.indexOf(mv); if (mi >= 0) g.hooks.splice(mi, 1);
    L.remove(car); disposeTree(car); br && br.stop(0.5); await W(1);
  }

  fsm.add('p4_bridge', async () => { await drive(S4.car, 'p4_vo_car', true); fsm.go('p4_lab'); });

  async function escape() {
    if (P.busy) return; P.busy = true; P.active = false; g.locked = true; g.input.setEnabled(false);
    audio.alarmH && audio.alarmH.stop(0.2); audio.alarmH = null;
    q('.red').classList.remove('on'); q('.det').classList.remove('on'); setObj(null);
    await fx.fade(1, 0.7); player.speedMul = 1; await drive(S4.cursed, 'p4_vo_cursed', false); fsm.go('p5_metro');
  }

  fsm.add('p4_lab', async (sv) => {
    if (sv && sv.idx === 21) return fsm.go('p5_metro', sv);
    fx.set(1); g.setPlaying(true); g.frozen = false; g.locked = true; $('#loading').classList.add('on');
    audio.stopAll(); const h3 = $('#p3'); h3 && (h3.hidden = true); ui.show(true); world.show('p4'); mats(); cols.length = 0;

    if (!areas.lab) build(); else L.visible = true;
    if (!guards) guards = await loadGuards();
    if (!ceo) {
      const r = await cloneGLB('models/ceo.glb');
      if (r) {
        const grp = normalise(r.scene, 1.6); grp.rotation.y = -Math.PI / 2; grp.visible = false; L.add(grp); ceo = { g: grp };
        if (r.anims[0]) { ceo.mix = new THREE.AnimationMixer(r.scene); ceo.mix.clipAction(r.anims[0]).play(); g.hooks.push((dt) => ceo.mix.update(dt)); }
      }
    }
    if (!door) {
      const r = await cloneGLB('models/scifi_door.glb'); const dg = new THREE.Group();
      if (r) {
        const b = new THREE.Box3().setFromObject(r.scene), s = b.getSize(new V());
        const k = Math.min(4 / (s.x || 4), 3.6 / (s.y || 3.6));
        r.scene.scale.setScalar(k); r.scene.updateMatrixWorld(true);
        const b2 = new THREE.Box3().setFromObject(r.scene);
        r.scene.position.set(-(b2.min.x + b2.max.x) / 2, -b2.min.y, -(b2.min.z + b2.max.z) / 2);
        dg.add(r.scene);
        door = { g: dg, clip: r.anims.find((a) => /open/i.test(a.name)) || r.anims[0] };
        if (door.clip) door.mix = new THREE.AnimationMixer(r.scene);
        r.scene.traverse((o) => { if (o.isMesh) o.frustumCulled = false; });
      } else door = { g: dg };
      dg.position.set(0, 0, -47); L.add(dg);
      door.col = box(L, 0, 1.8, -47, 4, 3.6, 0.5, new THREE.MeshBasicMaterial({ visible: false }));
    }
    if (!areas.lab.userData.lp) {
      areas.lab.userData.lp = 1;
      const r = await cloneGLB('models/lab_props.glb');
      if (r) { const grp = normalise(r.scene, 3.2); grp.position.set(-19.5, 0, -7); grp.rotation.y = Math.PI / 2; areas.lab.add(grp); }
    }

    P.active = true; P.busy = false; P.hid = false; P.chase = false; P.tackle = false; P.dead = false;
    P.doorOpen = false; P.visitDone = false; P.visiting = false; P.film = 0; P.ev = 0; P.alarm = false; P.det = 0; P.has = {};
    if (door.col && !cols.includes(door.col)) { cols.push(door.col); door.col.visible = true; }
    if (door.mix) { door.mix.stopAllAction(); door.mix.uncacheRoot(door.mix.getRoot()); } else if (door.g) door.g.position.y = 0;

    world.cols = cols; L.visible = true;
    const sc = world.scene; sc.background = new THREE.Color(0x0a0e16); sc.fog = new THREE.FogExp2(0x0a0e16, 0.016);
    world.amb.intensity = 2.4; world.moon.intensity = 0; g.flash.intensity = 0; g.inv.flashOn = false;

    setup(); resetGuards(); drawGuards();
    const stg = sv && sv.idx ? sv.idx - 20 : 0;
    P.stage = stg <= 0 ? 0 : Math.min(stg - 1, 2);
    P.eavesDone = false; P.metro = false; P.rec = false; q('.rec').classList.remove('on');
    if (P.stage >= 1) { P.has.keycard = true; P.has.camera = true; P.rec = true; q('.rec').classList.add('on'); }

    const sp = P.stage === 0 ? { x: -20, z: 0, yaw: -Math.PI / 2 } : P.stage === 1 ? { x: 0, z: -20, yaw: 0 } : { x: 0, z: -84, yaw: 0 };
    P.cp = sp; player.spawn(sp.x, 0, sp.z, sp.yaw, 0); player.speedMul = 1;
    g.camera.parent !== player.pivot && player.pivot.add(g.camera); player.root.visible = true; hud.hidden = false;
    if (P.stage >= 1) { for (const k of ['keycard', 'camera']) pk[k] && g.interact.remove(pk[k]); }
    $('#loading').classList.remove('on'); save(); audio.startAmbient();
    await fx.fade(0, 1.2); g.locked = false; g.input.setEnabled(true); g.input.lock();
    setObj(P.stage === 0 ? S4.o_lab : P.stage === 1 ? S4.o_door : S4.o_hide);
    if (P.stage === 0) msg(S4.hint, 5);
    if (P.stage === 2) { P.stage = 1; }
  });

  const OX = 400, MT = { grp: null, dA: null, open: false, power: false, fuse: false };
  const mtX = (x) => OX + x;

  const wordsign = (grp, o, x, y, z, ry) => {
    const c = document.createElement('canvas'); c.width = 512; c.height = 128;
    const k = c.getContext('2d'); k.fillStyle = '#10141a'; k.fillRect(0, 0, 512, 128);
    k.strokeStyle = '#d8b030'; k.lineWidth = 6; k.strokeRect(4, 4, 504, 120);
    k.fillStyle = '#f2e6b0'; k.textAlign = 'center'; k.font = 'bold 30px sans-serif';
    const [a, b] = tx(o).split('|'); k.fillText(a, 256, b ? 55 : 76); if (b) k.fillText(b, 256, 98);
    const t = new THREE.CanvasTexture(c), m = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.6), new THREE.MeshBasicMaterial({ map: t }));
    m.position.set(x, y, z); m.rotation.y = ry; grp.add(m); return m;
  };

  async function metroBuild() {
    const grp = new THREE.Group(); MT.grp = grp;
    let gl = null;
    try { gl = await loadGLB('models/metro.glb'); } catch (e) { console.warn('metro load error', e); }
    if (gl) {
      const m = gl.scene.clone(); m.position.x = OX;
      m.traverse((o) => {
        if (!o.isMesh) return;
        const matsArr = Array.isArray(o.material) ? o.material : [o.material];
        const fixed = matsArr.map((old) => {
          const glass = !!(old && /glass/i.test(old.name || ''));
          const hasMap = !!(old && old.map);
          return new THREE.MeshBasicMaterial({
            map: hasMap ? old.map : null,
            color: glass ? 0x88bbdd : (hasMap ? 0xffffff : 0x5a626a),
            transparent: glass, opacity: glass ? 0.25 : 1, depthWrite: !glass, side: THREE.DoubleSide
          });
        });
        o.material = fixed.length === 1 ? fixed[0] : fixed;
        o.frustumCulled = false;
      });
      grp.add(m);
    }
    const hemi = new THREE.HemisphereLight(0x9bb8d8, 0x2a2d34, 1.4);
    hemi.position.set(OX, 10, -40); grp.add(hemi);

    const inv = new THREE.MeshBasicMaterial({ visible: false });
    const mb = (x0, x1, y0, y1, z0, z1, mat = inv) => {
      const o = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), mat);
      o.position.set(mtX((x0 + x1) / 2), (y0 + y1) / 2, (z0 + z1) / 2);
      grp.add(o); o.updateMatrixWorld(true); cols.push(o); return o;
    };

    mb(0, 5.8, -1.5, 0, -88, 8.6); mb(-3.7, 0, -3, -1.25, -98.5, 12); mb(0, 8.6, -1.5, -0.25, -111.2, -88); mb(-3.2, 0, -1.25, 3.2, -86.5, 4.9);
    mb(-3.9, -3.6, -1.5, 6, -98.5, 12); mb(5.8, 6.1, -1.5, 6, -88, 8.6); mb(-3.9, 6.1, -1.5, 6, 8.6, 8.9); mb(-3.9, 0.2, -1.5, 6, -98.8, -98.5); mb(0, 0.2, -1.5, 1.2, -98.5, -88);
    mb(-4.9, -4.6, -1.5, 6, -111.2, -88); mb(8.6, 8.9, -1.5, 6, -111.2, -88); mb(-4.9, 8.9, -1.5, 6, -111.5, -111.2); mb(-4.9, 0, -1.5, 6, -88.3, -88); mb(0, 8.9, 3.3, 6, -111.2, 8.9);

    const dm = new THREE.MeshBasicMaterial({ color: 0x2a2e32 });
    const dA = mb(1.7, 3.9, 0, 2.9, 8.2, 8.45, dm);
    mb(5.7, 5.95, 0, 2.9, -46.1, -43.9, new THREE.MeshBasicMaterial({ color: 0x3a3024 }));
    mb(2.9, 5.1, -0.25, 2.9, -111, -110.75, new THREE.MeshBasicMaterial({ color: 0x24303a }));

    wordsign(grp, S4.sgA, mtX(2.8), 3.15, 8.05, Math.PI);
    wordsign(grp, S4.sgB, mtX(5.55), 3.15, -45, -Math.PI / 2);
    wordsign(grp, S4.sgC, mtX(4), 3.15, -110.5, 0);

    const bk = mb(5.5, 5.85, 0.6, 2, -20.8, -19.2, new THREE.MeshBasicMaterial({ color: 0x6a1a1a }));
    MT.dA = dA; MT.open = false; MT.power = false; MT.fuse = false;

    for (const [id, x, y, z, m, lab, fn] of [
      ['fuse', 4.6, 0.2, -40, small(M.card, 0.12, 0.12, 0.35), S4.fuse, () => { P.has.fuse = true; msg(S4.gotFuse, 3); }],
      ['tkey', 6.5, 0.0, -102, small(M.emi, 0.3, 0.05, 0.12), S4.tkey, () => { P.has.tkey = true; msg(S4.gotTkey, 3); }],
      ['m1', 2, 0.2, -14, small(new THREE.MeshBasicMaterial({ color: 0xf2eed0 }), 0.35, 0.03, 0.45), S4.note, () => showNote(1)],
      ['m2', 4.5, 0.2, -62, small(new THREE.MeshBasicMaterial({ color: 0xf2eed0 }), 0.35, 0.03, 0.45), S4.note, () => showNote(2)],
      ['m3', 4, 0.0, -98, small(new THREE.MeshBasicMaterial({ color: 0xf2eed0 }), 0.35, 0.03, 0.45), S4.note, () => showNote(3)]
    ]) pickup(id, mtX(x), y + 0.12, z, m, lab, fn, grp);

    g.interact.add({
      pos: () => new V(mtX(5.2), y1(), -20), range: 2.4, enabled: () => !MT.power, label: () => tx(S4.breaker),
      onUse: () => {
        if (!P.has.fuse) { msg(S4.needFuse, 3); return; }
        P.has.fuse = false; MT.power = true; audio.play('p4_door_scifi', { channel: 'sfx', vol: 0.6 });
        bk.material.color.setHex(0x1a6a2a); msg(S4.powerOn, 3.5); setObj(S4.o_m3);
      }
    });
    g.interact.add({
      pos: () => new V(mtX(2.8), y1(), 7.2), range: 2.6, enabled: () => !MT.open, label: () => tx(S4.doorA),
      onUse: async () => {
        if (!MT.power) { msg(S4.noPow, 3); return; }
        if (!P.has.tkey) { msg(S4.needKey, 3); return; }
        MT.open = true; audio.play('door', { channel: 'sfx', vol: 0.9 });
        const i = cols.indexOf(dA); if (i >= 0) cols.splice(i, 1);
        const y0 = dA.position.y; await fsm.anim(1.4, (p) => { dA.position.y = y0 + p * 3; }); setObj(S4.o_m4);
      }
    });
    g.interact.add({ pos: () => new V(mtX(5.2), y1(), -45), range: 2.6, label: () => tx(S4.inspect), onUse: () => msg(S4.sealB, 4) });
    g.interact.add({ pos: () => new V(mtX(4), y1(), -109.4), range: 2.6, label: () => tx(S4.inspect), onUse: () => msg(S4.sealC, 4) });
    return grp;
  }

  function metroTick() { if (P.busy) return; if (MT.open && player.pos.z > 6.4) leaveMetro(); }
  async function leaveMetro() { P.busy = true; g.locked = true; g.input.setEnabled(false); await fx.fade(1, 1); removeMetro(); P.metro = false; P.active = false; fsm.go('p4_lab', { idx: 22 }); }
  function removeMetro() { if (MT.grp) { L.remove(MT.grp); disposeTree(MT.grp); MT.grp = null; } cols.length = 0; g.interact.clear(); }

  fsm.add('p5_metro', async (sv) => {
    const fromResume = !!(sv && sv.k);
    fx.set(1); g.setPlaying(true); g.frozen = false; g.locked = true; g.input.setEnabled(false); ui.show(true);
    if (fromResume) audio.stopAll();
    const h3 = $('#p3'); h3 && (h3.hidden = true); world.show('p4'); mats();
    world.scene.add(L); L.visible = true; for (const k of AORD) areas[k] && (areas[k].visible = false);
    lights.forEach((l) => { l.visible = false; }); cols.length = 0; g.interact.clear();
    P.has = {}; P.stage = 1; P.busy = false; P.hid = false; P.dead = false;

    $('#loading').classList.add('on'); await metroBuild(); $('#loading').classList.remove('on');
    world.cols = cols; world.bounds = { min: new V(OX - 40, -50, -160), max: new V(OX + 40, 50, 40) };
    const sc = world.scene; sc.background = new THREE.Color(0x040507); sc.fog = new THREE.FogExp2(0x040507, 0.012);
    world.amb.intensity = 1.2; world.moon.intensity = 0;

    P.metro = true; P.active = true; hud.hidden = false; q('.rec').classList.toggle('on', true);
    player.spawn(mtX(3), 0, 5, 0, 0); player.speedMul = 1; player.root.visible = true;
    g.camera.parent !== player.pivot && player.pivot.add(g.camera);
    g.save({ k: 'p4', idx: 21 }); audio.startAmbient();
    fx.showCard(tx(S4.metroT), tx(S4.metroS)); await fx.fade(0, 1.2); await W(2.4); fx.hideCard();
    await sayX(S4.metroIn, 'p4_vo_metro', 4);
    g.locked = false; g.input.setEnabled(true); g.input.lock(); setObj(S4.o_m1); msg(S4.mHint, 5);
  });

  g.hooks.push(tick);
  g.resetters.push(() => {
    P.active = false; P.busy = false; P.chase = false; P.visiting = false;
    hud.hidden = true; nt.hidden = true; news.hidden = true;
    q('.red').classList.remove('on'); q('.sir').classList.remove('on'); q('.rec').classList.remove('on'); q('.det').classList.remove('on');
    audio.alarmH && audio.alarmH.stop(0.1); audio.alarmH = null; player.speedMul = 1;
    MT.grp = null; P.metro = false; P.eavesDone = false;
    if (L.parent) L.parent.remove(L);
    for (const k of Object.keys(areas)) delete areas[k];
    disposeTree(L); L.clear(); cols.length = 0; lights.length = 0;
    guards = null; ceo = null; door = null; extra = null;
    for (const k of Object.keys(M)) delete M[k]; mansionURL = null; g.interact.clear();
  });

  g.p4 = { P };
}
