// ملف تجريبي للانتقال بين المراحل - احذفه مع سطره من index.html لإلغائه
const STAGES = [
  ['1 · السينما', 'start'],
  ['1 · الغرفة/الليل', { k: 'night' }],
  ['2 · الطريق', { k: 'road' }],
  ['3 · المجمّع (0)', { k: 'p3', idx: 0 }],
  ['3 · المجمّع (1)', { k: 'p3', idx: 1 }],
  ['3 · المجمّع (2)', { k: 'p3', idx: 2 }],
  ['3 · المجمّع (3)', { k: 'p3', idx: 3 }],
  ['4 · الجسر', 'bridge'],
  ['4 · المخبر', { k: 'p4', idx: 20 }],
  ['4 · محطة المترو', { k: 'p4', idx: 21 }],
  ['4 · الأنفاق', { k: 'p4', idx: 22 }],
  ['4 · غرفة الخزان', { k: 'p4', idx: 23 }],
  ['4 · المداهمة', 'p4_raid'],
  ['4 · الأخبار', 'p4_news'],
  ['4 · النهاية', 'p4_epilogue'],
];

const style = document.createElement('style');
style.dataset.stageJump = '1';
style.textContent = `
  #sjBtn{position:fixed;top:8px;left:8px;z-index:2147483647;width:36px;height:36px;border-radius:50%;border:1px solid #999;background:#111c;color:#fff;font:700 16px/1 sans-serif;cursor:pointer}
  btn.style.cssText = 'position:fixed;top:12px;left:12px;z-index:2147483647;width:44px;height:44px;border-radius:50%;border:2px solid #fff;background:#e11d48;color:#fff;font:700 18px/1 sans-serif;display:flex;align-items:center;justify-content:center;cursor:pointer';
  #sjPanel{position:fixed;top:50px;left:8px;z-index:2147483647;display:none;max-height:78vh;overflow:auto;min-width:190px;background:#0b0b0ef2;border:1px solid #666;border-radius:8px;padding:6px;direction:rtl}
  #sjPanel button{display:block;width:100%;margin:3px 0;padding:7px 10px;border:1px solid #444;border-radius:5px;background:#1f1f24;color:#fff;font:13px sans-serif;text-align:right;cursor:pointer}
  #sjPanel button:hover{background:#33333d}
`;

const btn = document.createElement('button');
btn.id = 'sjBtn';
btn.type = 'button';
btn.title = 'انتقال سريع للمراحل';
btn.textContent = '⏭';

const panel = document.createElement('div');
panel.id = 'sjPanel';

btn.onclick = () => {
  panel.style.display = panel.style.display === 'block' ? 'none' : 'block';
};

function waitGame() {
  return new Promise((resolve) => {
    const t = setInterval(() => {
      const g = window.__g;
      if (g && g.fsm && typeof g.fsm.go === 'function') {
        clearInterval(t);
        resolve(g);
      }
    }, 200);
  });
}

function jumpTo(stage) {
  const g = window.__g;
  if (!g) return;
  panel.style.display = 'none';

  try {
    g.paused = false;
    g.pauseMenu?.show?.(null);
    g.audio?.resume?.();
    g.clearRun?.();
    g.menu?.show?.(false);
    g.audio?.stopMenuMusic?.(0.2);
    g.input?.unlock?.();

    if (stage === 'start') {
      g.startGame?.();
    } else if (typeof stage === 'string') {
      g.fsm.go(stage);
    } else {
      g.fsm.go('resume', stage);
    }
  } catch (err) {
    console.error('[StageJump]', err);
  }
}

for (const [label, stage] of STAGES) {
  const item = document.createElement('button');
  item.type = 'button';
  item.textContent = label;
  item.onclick = () => jumpTo(stage);
  panel.appendChild(item);
}

document.addEventListener('DOMContentLoaded', () => {
  document.body.append(btn, panel);
  btn.style.cssText = 'position:fixed;top:12px;left:12px;z-index:2147483647;width:44px;height:44px;border-radius:50%;border:2px solid #fff;background:#e11d48;color:#fff;font:700 18px/1 sans-serif;display:flex;align-items:center;justify-content:center;cursor:pointer';

});
if (document.body) {
  document.body.append(btn, panel);
}

waitGame().then(() => {
  btn.dataset.ready = '1';
});
