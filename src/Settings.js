import { DEFAULTS } from './config.js';
const KEY = 'n0333_settings';
export const Settings = {
  v: { ...DEFAULTS },
  load() { try { Object.assign(this.v, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { /* storage unavailable */ } return this.v; },
  save() { try { localStorage.setItem(KEY, JSON.stringify(this.v)); } catch (e) { /* ignore */ } },
  set(k, val) { this.v[k] = val; this.save(); },
};
