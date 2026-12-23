// أداة تجريبية للانتقال بين المراحل — احذف الملف وسطره من index.html لإلغائها.
const STAGES = [
  ['1 · السينما (بداية)', 'start'],
  ['1 · الغرفة/الليل', { k: 'night' }],
  ['2 · الطريق', { k: 'road' }],
  ['3 · المجمّع (0)', { k: 'p3', idx: 0 }],
  ['3 · المجمّع (1)', { k: 'p3', idx: 1 }],
  ['3 · المجمّع (2)', { k: 'p3', idx: 2 }],
  ['3 · المجمّع (3)', { k: 'p3', idx: 3 }],
  ['القرية', { k: 'v', idx: 1 }],
  ['القطار (المطاردة)', { k: 'f', s: 'f_train' }, 1],
  ['القطار (الرحلة والباب)', 'f_ride', 1],
  ['المصعد', 'f_lift', 1],
  ['الأرض الخضراء والغطاء', 'f_green', 1],
  ['4 · الجسر (سيارة)', 'p4_bridge'],
  ['4 · المخبر', { k: 'p4', idx: 20 }, 1],
  ['4 · محطة المترو', { k: 'p4', idx: 21 }, 1],
  ['4 · الأنفاق (مع المسدس)', { k: 'p4', idx: 22 }, 1],
  ['4 · غرفة الخزان', { k: 'p4', idx: 23 }, 1],
  ['5 · المداهمة والضوء', 'f_raid', 1],
  ['5 · بعد 10 ساعات + الكريدتس', 'f_house', 1],
];

const css = document.createElement('style');
css.textContent = '#sjBtn{position:fixed;top:12px;left:12px;z-index:2147483647;width:40px;height:40px;border-radius:50%;border:2px solid #fff;background:#e11d48cc;color:#fff;font:700 17px/1 sans-serif;cursor:pointer}'
  + '#sjPanel{position:fixed;top:58px;left:12px;z-index:2147483647;display:none;max-height:78vh;overflow:auto;min-width:210px;background:#0b0b0ef2;border:1px solid #666;border-radius:8px;padding:6px;direction:rtl}'
  + '#sjPanel button{display:block;width:100%;margin:3px 0;padding:7px 10px;border:1px solid #444;border-radius:5px;background:#1f1f24;color:#fff;font:13px sans-serif;text-align:right;cursor:pointer}#sjPanel button:hover{background:#33333d}';
document.head.appendChild(css);
const btn = document.createElement('button'); btn.id = 'sjBtn'; btn.type = 'button'; btn.title = 'انتقال سريع للمراحل'; btn.textContent = '⏭';
const panel = document.createElement('div'); panel.id = 'sjPanel';
btn.onclick = () => { panel.style.display = panel.style.display === 'block' ? 'none' : 'block'; };

// يفرغ بقايا مشاهد النهاية (واجهات/فيديو/ترجمة) قبل أي قفزة
function cleanup(g) {
  for (const s of ['#fcr', '#ftv', '#fw']) { const e = document.querySelector(s); if (e) { if (s === '#fw') e.style.opacity = 0; else e.remove(); } }
  document.querySelectorAll('video:not(#menuVid):not(#cutVid)').forEach((v) => v.remove());
  const h = document.getElementById('fh'); if (h) h.hidden = true;
  g.subs && g.subs.clear && g.subs.clear();
  try { g.fx && g.fx.hideCard && g.fx.hideCard(); } catch (e) { /* ignore */ }
  g.audio && g.audio.stopAll && g.audio.stopAll();
}

function jumpTo(stage, kit) {
  const g = window.__g; if (!g || !g.fsm) return;
  panel.style.display = 'none';
  try {
    g.paused = false; g.pauseMenu && g.pauseMenu.show && g.pauseMenu.show(null); g.audio && g.audio.resume && g.audio.resume();
    g.clearRun && g.clearRun(); g.menu && g.menu.show && g.menu.show(false); g.audio && g.audio.stopMenuMusic && g.audio.stopMenuMusic(0.2); g.input && g.input.unlock && g.input.unlock();
    cleanup(g);
    if (kit && g.inv) { for (const id of ['flashlight', 'pistol']) { try { if (!g.inv.has(id)) g.inv.add(id); } catch (e) { /* item missing */ } } }
    if (stage === 'start') g.startGame && g.startGame();
    else if (typeof stage === 'string') g.fsm.go(stage);
    else g.fsm.go('resume', stage);
  } catch (err) { console.error('[StageJump]', err); }
}
for (const [label, stage, kit] of STAGES) { const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.onclick = () => jumpTo(stage, kit); panel.appendChild(b); }
const mount = () => { if (!btn.isConnected) document.body.append(btn, panel); };
if (document.body) mount(); else document.addEventListener('DOMContentLoaded', mount);
