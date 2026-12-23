import { Game } from './Game.js';
import { Store } from './Storage.js';
Store.init().catch(() => {}).then(() => new Game().boot()).catch((e) => { console.error(e); document.getElementById('loading').textContent = 'Error: ' + e.message; });
