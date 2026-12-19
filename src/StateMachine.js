export const CANCEL = Symbol('cancel');
// Async-state FSM; waits are driven by the game clock (pause-safe) and cancel when the state changes.
export class StateMachine {
  constructor() { this.states = {}; this.name = ''; this.token = 0; this.timers = []; this.upd = null; }
  add(name, enter, update) { this.states[name] = { enter, update }; }
  go(name, ...a) { this.token++; this.timers.length = 0; this.name = name; const s = this.states[name]; if (!s) { console.error('Unknown state: ' + name); return; } this.upd = s.update || null;
    Promise.resolve().then(() => s.enter(...a)).catch((e) => { if (e !== CANCEL) console.error(e); }); }
  _t(o) { const tok = this.token; return new Promise((res, rej) => { o.done = () => (tok === this.token ? res() : rej(CANCEL)); this.timers.push(o); }); }
  wait(sec) { return this._t({ t: sec }); }
  until(fn) { return this._t({ fn }); }
  anim(sec, cb) { return this._t({ t: sec, dur: sec, cb }); }
  update(dt) {
    if (this.upd) this.upd(dt);
    for (const o of this.timers.slice()) {
      let fin = false;
      if (o.fn) fin = !!o.fn(); else { o.t -= dt; if (o.cb) o.cb(Math.min(1, 1 - o.t / o.dur)); fin = o.t <= 0; }
      if (fin) { this.timers.splice(this.timers.indexOf(o), 1); o.done(); }
    }
  }
}
