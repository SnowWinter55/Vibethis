/* ============================================================
   FX — hiệu ứng DOM thuần (nổ, tia lửa), tự hủy sau ttl ms.
   ============================================================ */
(function () {
  'use strict';
  const TS = (window.TS = window.TS || {});

  TS.FX = {
    _spawn(scene, x, y, size, cls, ttl) {
      const root = document.createElement('div');
      root.className = 'fx';
      root.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`;
      const core = document.createElement('div');
      core.className = 'fx-core ' + cls;
      core.style.width = size + 'px';
      core.style.height = size + 'px';
      root.appendChild(core);
      (scene.world || scene.root).appendChild(root);
      setTimeout(() => root.remove(), ttl);
    },

    explosion(scene, x, y, scale = 1) {
      this._spawn(scene, x, y, 110 * scale, 'boom', 700);
      this._spawn(scene, x, y, 52 * scale, 'boom-core', 420);
    },

    spark(scene, x, y, scale = 1) {
      this._spawn(scene, x, y, 26 * scale, 'spark', 300);
    },

    // dòng chữ nổi (VD: "+15 vàng") — tự hủy sau ~1s
    floatText(scene, x, y, text, color) {
      const root = document.createElement('div');
      root.className = 'fx';
      root.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`;
      const t = document.createElement('div');
      t.className = 'fx-text';
      t.textContent = text;
      if (color) t.style.color = color;
      root.appendChild(t);
      (scene.world || scene.root).appendChild(root);
      setTimeout(() => root.remove(), 960);
    },

    // tia zap (tesla) — đoạn thẳng từ A → B, tự tàn ~200ms
    zap(scene, x1, y1, x2, y2) {
      const dx = x2 - x1, dy = y2 - y1;
      const len = Math.hypot(dx, dy) || 1;
      const root = document.createElement('div');
      root.className = 'fx';
      root.style.transform = `translate3d(${x1.toFixed(1)}px,${y1.toFixed(1)}px,0)`;
      const line = document.createElement('div');
      line.className = 'fx-zap';
      line.style.width = len.toFixed(1) + 'px';
      line.style.transform = `rotate(${Math.atan2(dy, dx).toFixed(3)}rad)`;
      root.appendChild(line);
      (scene.world || scene.root).appendChild(root);
      setTimeout(() => root.remove(), 220);
    },

    // vòng chặn (chốt chặn kích hoạt) — lan rồi tàn ~450ms
    shieldBlock(scene, x, y) {
      const root = document.createElement('div');
      root.className = 'fx';
      root.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`;
      const ring = document.createElement('div');
      ring.className = 'fx-shield-block';
      root.appendChild(ring);
      (scene.world || scene.root).appendChild(root);
      setTimeout(() => root.remove(), 460);
    },
  };
})();
