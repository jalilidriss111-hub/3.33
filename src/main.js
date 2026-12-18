import { Game } from './Game.js';
new Game().boot().catch((e) => { console.error(e); document.getElementById('loading').textContent = 'Error: ' + e.message; });
