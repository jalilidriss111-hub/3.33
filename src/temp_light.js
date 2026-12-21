// ملف مؤقت لإضاءة طارئة وفحص المشهد (يُحذف لاحقاً)
(function () {
  function applyEmergencyLight() {
    // 1. لو كان THREE موجوداً في window نفعّل إضاءة طوارئ + نحاول كشف المشهد
    const tryPatch = (scene) => {
      if (!scene || !scene.add || scene.getObjectByName('__TEMP_HEMI__')) return;
      if (window.THREE) {
        const hemi = new window.THREE.HemisphereLight(0xffffff, 0x444444, 1.5);
        hemi.name = '__TEMP_HEMI__';
        scene.add(hemi);
        if (scene.fog) {
          if (typeof scene.fog.density === 'number') scene.fog.density = 0.005;
          if (typeof scene.fog.far === 'number') scene.fog.far = 200;
        }
      }
    };

    // فحص لو اللعبة مخزنة الـ scene في window
    if (window.scene) tryPatch(window.scene);
    if (window.game && window.game.scene) tryPatch(window.game.scene);

    // 2. إضافة زر صغير في أعلى الشاشة يرفع سطوع الـ Canvas (حل فوري يشوفك واش كاين داخل النفق)
    if (!document.getElementById('__TEMP_LIGHT_BTN__')) {
      const btn = document.createElement('button');
      btn.id = '__TEMP_LIGHT_BTN__';
      btn.textContent = '💡 إضاءة طارئة';
      btn.style.cssText =
        'position:fixed;top:10px;left:50%;transform:translateX(-50%);z-index:99999;' +
        'padding:6px 14px;background:#ffcc00;color:#000;font-weight:bold;' +
        'border:none;border-radius:8px;font-size:13px;cursor:pointer;';
      let on = false;
      btn.onclick = () => {
        on = !on;
        const canvas = document.querySelector('canvas');
        if (canvas) {
          canvas.style.filter = on ? 'brightness(4) contrast(1.4)' : '';
        }
        btn.textContent = on ? '🌑 إطفاء الإضاءة' : '💡 إضاءة طارئة';
      };
      document.body.appendChild(btn);
    }
  }

  window.addEventListener('load', () => {
    applyEmergencyLight();
    setTimeout(applyEmergencyLight, 2000);
    setTimeout(applyEmergencyLight, 5000);
  });
})();
