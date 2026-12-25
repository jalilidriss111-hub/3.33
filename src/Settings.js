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
// Desktop only (phones/tablets never take this path): crisp render (dpr up to 1.5), no real-time shadows, 60 fps cap, full view distance.
export const IS_DESKTOP = (() => { try { const ua = navigator.userAgent || '', mobile = /Android|iPhone|iPad|iPod|Mobi|Silk/i.test(ua) || (/Mac/i.test(navigator.platform || '') && navigator.maxTouchPoints > 1); return !mobile && !!(window.matchMedia && matchMedia('(pointer:fine)').matches); } catch (e) { return false; } })();
const PC = { dpr: '1.5', shadows: false, shadowRes: 1024, viewDist: 1, fps: 60, effects: true, grain: 0.12, grainRes: 200, scan: 0.12, vig: 0.7 };
export const Settings = {
  v: { ...DEFAULTS, ...PRESETS.medium, quality: 'medium', fov: 75, showFps: false, subs: true },
  load() { let o = {}; try { o = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { /* storage unavailable */ } Object.assign(this.v, o); if (!o.quality) { Object.assign(this.v, PRESETS.medium); this.v.quality = 'medium'; } if (IS_DESKTOP && !o.pcTuned) { Object.assign(this.v, PC); this.v.quality = 'high'; this.v.pcTuned = true; this.save(); } return this.v; },
  save() { try { localStorage.setItem(KEY, JSON.stringify(this.v)); } catch (e) { /* ignore */ } Store.persist(); },
  set(k, val) { this.v[k] = val; this.save(); },
  preset(name) { if (!PRESETS[name]) return; Object.assign(this.v, PRESETS[name]); this.v.quality = name; this.save(); },
};
