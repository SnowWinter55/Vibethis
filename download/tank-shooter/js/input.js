/* ============================================================
   Input — bàn phím + chuột, dùng chung cho mọi scene.
   Phím vừa bấm (edge-triggered) nằm trong justPressed,
   được endFrame() xóa cuối mỗi frame.
   ============================================================ */
(function () {
  'use strict';
  const TS = (window.TS = window.TS || {});

  const PREVENT = ['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];

  TS.Input = class Input {
    constructor() {
      this.keys = new Set();        // đang giữ
      this.justPressed = new Set(); // vừa bấm (chưa nhả)
      this.mouse = { x: 0, y: 0 };
      this.mouseDown = false;
      this.wheelDelta = 0;          // +1 lăn xuống, -1 lăn lên

      this._kd = (e) => {
        if (PREVENT.includes(e.code)) e.preventDefault();
        if (!e.repeat) this.justPressed.add(e.code);
        this.keys.add(e.code);
      };
      this._ku = (e) => { this.keys.delete(e.code); };
      this._mm = (e) => { this.mouse.x = e.clientX; this.mouse.y = e.clientY; };
      this._md = (e) => { if (e.button === 0) this.mouseDown = true; };
      this._mu = (e) => { if (e.button === 0) this.mouseDown = false; };
      this._wh = (e) => { this.wheelDelta += Math.sign(e.deltaY); };

      window.addEventListener('keydown', this._kd);
      window.addEventListener('keyup', this._ku);
      window.addEventListener('mousemove', this._mm);
      window.addEventListener('mousedown', this._md);
      window.addEventListener('mouseup', this._mu);
      window.addEventListener('wheel', this._wh, { passive: true });
      window.addEventListener('blur', () => this.reset());
    }

    isDown(...codes) { return codes.some((c) => this.keys.has(c)); }
    pressed(code) { return this.justPressed.has(code); }
    consumeWheel() { const d = this.wheelDelta; this.wheelDelta = 0; return d; }

    reset() {
      this.keys.clear();
      this.justPressed.clear();
      this.mouseDown = false;
      this.wheelDelta = 0;
    }

    endFrame() {
      this.justPressed.clear();
      this.wheelDelta = 0;
    }
  };
})();
