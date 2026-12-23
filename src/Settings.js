import { DEFAULTS } from './config.js';
import { Store } from './Storage.js';
const KEY = 'n0333_settings';
// Graphics presets. Default on first run = medium.
export const PRESETS = {
  low: { dpr: '0.75', shadows: false, shadowRes: 512, viewDist: 0.6, fps: 30, effects: true, grain: 0.08, grainRes: 100, scan: 0.1, vig: 0.6 },
  medium: { dpr: '1', shadows: false, shadowRes: 1024, viewDist: 0.85, fps: 60, effects: true, grain: 0.16, grainRes: 160, scan: 0.14, vig: 0.75 },
  high: { dpr: '1.5', shadows: true, shadowRes: 1024, viewDist: 1, fps: 60, effects: true, grain: 0.16, grainRes: 200, scan: 0.14, vig: 0.75 },
  ultra: { dpr: '2', shadows: true, shadowRes: 2048, viewDist: 1.3, fps: 0, effects: true, grain: 0.16, grainRes: 256, scan: 0.14, vig: 0.75 },
};
export const Settings = {
  v: { ...DEFAULTS, ...PRESETS.medium, quality: 'medium', fov: 75, showFps: false, subs: true },
  load() { let o = {}; try { o = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { /* storage unavailable */ } Object.assign(this.v, o); if (!o.quality) { Object.assign(this.v, PRESETS.medium); this.v.quality = 'medium'; } return this.v; },
  save() { try { localStorage.setItem(KEY, JSON.stringify(this.v)); } catch (e) { /* ignore */ } Store.persist(); },
  set(k, val) { this.v[k] = val; this.save(); },
  preset(name) { if (!PRESETS[name]) return; Object.assign(this.v, PRESETS[name]); this.v.quality = name; this.save(); },
};
