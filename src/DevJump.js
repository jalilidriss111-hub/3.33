// DEV stage selector: one floating button -> list of stages. Remove the <script> line in index.html to disable.
const wait = () => new Promise((r) => { const k = setInterval(() => { if (window.__g && window.__g.fsm) { clearInterval(k); r(window.__g); } }, 300); });
const STAGES = [
  ['1 · السينما', 'start'], ['1 · الغرفة/الليل', { k: 'night' }], ['2 · الطريق', { k: 'road' }],
  ['3 · القرية المهجورة', 'village'], ['3 · المجمّع القديم (قطاع 0)', { k: 'p3', idx: 0 }], ['3 · المجمّع (قطاع 1)', { k: 'p3', idx: 1 }], ['3 · المجمّع (قطاع 2)', { k: 'p3', idx: 2 }], ['3 · المجمّع (قطاع 3)', { k: 'p3', idx: 3 }],
  ['4 · الجسر (سياقة ليلية)', 'bridge'], ['4 · المخبر', { k: 'p4', idx: 20 }], ['4 · محطة المترو', { k: 'p4', idx: 21 }], ['4 · الأنفاق', { k: 'p4', idx: 22 }], ['4 · غرفة الخزان', { k: 'p4', idx: 23 }],
  ['5 · القطار', 'f_train'], ['5 · المصعد', 'f_lift'], ['5 · الأرض الخضراء', 'f_green'], ['5 · المداهمة والضوء', 'f_raid'], ['5 · بعد 10 ساعات', 'f_house'], ['5 · الكريدتس', 'f_house'], ['4 · المداهمة (قديم)', 'p4_raid'], ['4 · الأخبار', 'p4_news'], ['4 · النهاية', 'p4_epilogue'],
];
wait().then((g) => {
  const css = document.createElement('style'); css.textContent = '#djb{position:fixed;top:4px;left:4px;z-index:99999;width:30px;height:30px;border-radius:50%;border:1px solid #888;background:#000a;color:#fff;font:16px sans-serif;padding:0}#djp{position:fixed;top:38px;left:4px;z-index:99999;max-height:80vh;overflow:auto;background:#000d;border:1px solid #666;border-radius:6px;padding:4px;display:none;direction:rtl}#djp button{display:block;width:100%;margin:2px 0;padding:6px 10px;background:#222;color:#fff;border:1px solid #555;border-radius:4px;font:13px sans-serif;text-align:right}';
  const b = document.createElement('button'); b.id = 'djb'; b.textContent = '⚙'; const p = document.createElement('div'); p.id = 'djp';
  b.onclick = () => { p.style.display = p.style.display === 'block' ? 'none' : 'block'; };
  const go = (s) => { p.style.display = 'none'; try { g.paused = false; g.pauseMenu.show(null); g.audio.resume(); g.clearRun(); g.menu.show(false); g.audio.stopMenuMusic && g.audio.stopMenuMusic(0.3); g.input.unlock && g.input.unlock();
      if (s === 'start') return g.startGame(); if (typeof s === 'string') return g.fsm.go(s); g.fsm.go('resume', s); } catch (e) { console.error('DevJump', e); } };
  for (const [n, s] of STAGES) { const x = document.createElement('button'); x.textContent = n; x.onclick = () => go(s); p.appendChild(x); }
  document.body.append(b, p);
});
