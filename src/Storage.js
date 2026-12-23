// Progress/settings persistence. Web: localStorage only. Native (Capacitor APK/IPA): mirrored to a data file (Directory.Data/n0333_data.json) via @capacitor/filesystem.
const CAP = () => window.Capacitor, FS = () => CAP() && CAP().Plugins && CAP().Plugins.Filesystem, FILE = 'n0333_data.json', KEYS = ['c333', 'n0333_settings'];
let timer = 0;
export const Store = {
  native() { try { return !!(CAP() && CAP().isNativePlatform && CAP().isNativePlatform() && FS()); } catch (e) { return false; } },
  async init() { if (!this.native()) return; try { const r = await FS().readFile({ path: FILE, directory: 'DATA', encoding: 'utf8' }); const o = JSON.parse(r.data || '{}'); for (const k of KEYS) if (o[k] != null) { try { localStorage.setItem(k, o[k]); } catch (e) { /* ignore */ } } } catch (e) { /* first run: no file yet */ }
    addEventListener('pagehide', () => this.flush()); document.addEventListener('visibilitychange', () => document.hidden && this.flush()); },
  persist() { if (!this.native()) return; clearTimeout(timer); timer = setTimeout(() => this.flush(), 400); },
  async flush() { if (!this.native()) return; const o = {}; for (const k of KEYS) { try { o[k] = localStorage.getItem(k); } catch (e) { /* ignore */ } } try { await FS().writeFile({ path: FILE, directory: 'DATA', data: JSON.stringify(o), encoding: 'utf8' }); } catch (e) { console.warn('save file failed', e); } },
  async requestPermission() { if (!this.native()) return 'web'; try { const r = await FS().requestPermissions(); return r && r.publicStorage ? r.publicStorage : 'granted'; } catch (e) { return 'granted'; } },
  remove(k) { try { localStorage.removeItem(k); } catch (e) { /* ignore */ } this.persist(); },
};
