import * as THREE from 'three';
import { PATH } from './config.js';
import { loadGLB, cloneGLB, disposeTree, normalise, IS_TOUCH } from './P3Loader.js';
import { tx } from './P3Text.js';
import { S4, NOTES4 } from './P4Text.js';

const V = THREE.Vector3;
const $ = (s) => document.querySelector(s);

// PART 4 / FINALE — S.J.O.K. investigation: bridge -> lab stealth -> eavesdrop -> tunnels -> chamber -> sabotage -> raid -> news -> epilogue.
export function registerPart4(g) {
  const { fsm, fx, ui, audio, world, player } = g;
  const W = (s) => fsm.wait(s);
  const R = (a, b) => a + Math.random() * (b - a);

  const P = {
    active: false,
    busy: false,
    stage: 0,
    det: 0,
    alarm: false,
    alarmT: 0,
    hid: false,
    has: {},
    notes: new Set(),
    t: 0,
    chase: false,
    film: 0,
    rec: false,
    cp: null,
    ev: 0,
    doorOpen: false,
    visitDone: false,
    visiting: false,
    vt: 0,
    dead: false,
    tackle: false,
    eavesDone: false,
    metro: false,
    vent: false,
    glitch: null
  };

  const cols = [];
  const lights = [];
  const areas = {};
  const L = new THREE.Group();
  L.name = 'p4';

  let guards = null;
  let ceo = null;
  let door = null;
  let extra = null;
  const AORD = ['lab', 'metal', 'white', 'chamber'];

  // ---------- HUD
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
     
