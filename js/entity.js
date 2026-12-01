/* ============================================================
   Entity — lớp gốc cho mọi đối tượng trong game.
   Mỗi entity là 1 div anchor 0x0 đặt tại (x, y) bằng transform;
   các phần hình dạng (hull, turret, hpbar...) là con của nó.
   ============================================================ */
(function () {
  'use strict';
  const TS = (window.TS = window.TS || {});

  TS.clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  TS.rand = (a, b) => a + Math.random() * (b - a);
  TS.angleDiff = (a, b) => {
    let d = (a - b) % (Math.PI * 2);
    if (d > Math.PI) d -= Math.PI * 2;
    if (d < -Math.PI) d += Math.PI * 2;
    return d;
  };

  // giữ entity trong biên world (scene phải có worldW/worldH)
  TS.clampToScene = (scene, e) => {
    if (!scene.worldW) return;
    e.x = TS.clamp(e.x, e.radius, scene.worldW - e.radius);
    e.y = TS.clamp(e.y, e.radius, scene.worldH - e.radius);
  };

  TS.Entity = class Entity {
    constructor(scene, x, y, opts = {}) {
      this.scene = scene;
      this.x = x;
      this.y = y;
      this.dead = false;
      this.keepOnDeath = false; // true = để lại "xác" trên map, không remove DOM
      this.team = null;
      this.radius = opts.radius || 16;
      this.hp = opts.hp != null ? opts.hp : null;
      this.maxHp = this.hp;
      this.isBase = false;

      this.el = document.createElement('div');
      this.el.className = 'entity' + (opts.cls ? ' ' + opts.cls : '');

      if (this.maxHp != null) this._buildHpBar(opts.hpBarWidth || 56, opts.hpBarTop != null ? opts.hpBarTop : -44);
    }

    _buildHpBar(w, top) {
      const bar = document.createElement('div');
      bar.className = 'hpbar' + (this.clsTeam ? ' team-' + this.clsTeam : '');
      bar.style.width = w + 'px';
      bar.style.left = -w / 2 + 'px';
      bar.style.top = top + 'px';
      this.hpFill = document.createElement('div');
      this.hpFill.className = 'fill';
      bar.appendChild(this.hpFill);
      this.el.appendChild(bar);
      this.hpBar = bar;
      this._syncHp();
    }

    _syncHp() {
      if (!this.hpFill) return;
      const f = TS.clamp(this.hp / this.maxHp, 0, 1);
      this.hpFill.style.width = (f * 100).toFixed(1) + '%';
      this.hpBar.classList.toggle('low', f < 0.35);
    }

    mount(parent) {
      parent.appendChild(this.el);
      this.sync();
    }

    sync() {
      this.el.style.transform = `translate3d(${this.x.toFixed(1)}px,${this.y.toFixed(1)}px,0)`;
    }

    update(dt) {}

    takeDamage(amount, source) {
      if (this.dead || this.hp == null) return;
      this.hp = Math.max(0, this.hp - amount);
      this._syncHp();
      this.flashHit();
      if (this.hp <= 0) this.die(source);
      else if (this.onDamaged) this.onDamaged(amount, source);
    }

    flashHit() {
      const el = this.el;
      el.classList.remove('hit');
      void el.offsetWidth; // ép reflow để animation chạy lại
      el.classList.add('hit');
    }

    die(source) {
      this.dead = true;
      if (this.hpBar) this.hpBar.style.opacity = '0';
      if (this.onDestroyed) this.onDestroyed(source);
    }

    destroy() { this.el.remove(); }

    distTo(e) { return Math.hypot(e.x - this.x, e.y - this.y); }
  };
})();
