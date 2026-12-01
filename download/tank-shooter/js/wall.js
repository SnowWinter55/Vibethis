/* ============================================================
   Wall — vật cản tĩnh (block). Chặn tank và đạn, không có HP.
   x, y là TÂM của block; rect là AABB trong world coords.
   ============================================================ */
(function () {
  'use strict';
  const TS = (window.TS = window.TS || {});

  TS.Wall = class Wall extends TS.Entity {
    constructor(scene, x, y, w, h) {
      super(scene, x, y, { cls: 'wall', radius: Math.max(w, h) / 2 });
      this.w = w;
      this.h = h;
      this.rect = { x: x - w / 2, y: y - h / 2, w, h, ref: null };

      const block = document.createElement('div');
      block.className = 'block';
      block.style.width = w + 'px';
      block.style.height = h + 'px';
      block.style.left = -w / 2 + 'px';
      block.style.top = -h / 2 + 'px';
      this.el.appendChild(block);
      this.sync();
    }
  };
})();
