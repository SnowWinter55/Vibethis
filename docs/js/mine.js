/* ============================================================
   Mìn — đặt xuống đất (phím L / nút rack), kích nổ khi xe địch
   bám vào trong bán kính trigger, nổ lan gây damage theo bán
   kính blast. Cấu hình nằm ở TS.ShopConfig (soft, scene khác
   được đổi).
   ============================================================ */
(function () {
  'use strict';
  const TS = (window.TS = window.TS || {});

  TS.Mine = class Mine extends TS.Entity {
    constructor(scene, x, y) {
      super(scene, x, y, { cls: 'mine', radius: 10, team: 'player' });
      this.damage = TS.ShopConfig.mineDamage;
      this.blastR = TS.ShopConfig.mineBlast;
      this.triggerR = TS.ShopConfig.mineTrigger;
      this.armT = 0.6; // thời gian kích hoạt sau khi đặt

      const body = document.createElement('div');
      body.className = 'mine-body';
      const led = document.createElement('div');
      led.className = 'mine-led';
      this.el.appendChild(body);
      this.el.appendChild(led);
      this.sync();
    }

    update(dt) {
      if (this.armT > 0) { this.armT -= dt; return; }
      if (!this.el.classList.contains('armed')) this.el.classList.add('armed');

      for (const e of this.scene.entities) {
        if (e.dead || e.team !== 'enemy') continue;
        if (this.distTo(e) < this.triggerR + (e.radius || 0)) {
          this._explode();
          return;
        }
      }
    }

    _explode() {
      this.dead = true;
      TS.FX.explosion(this.scene, this.x, this.y, 1.5);
      for (const e of this.scene.entities.slice()) {
        if (e.dead) continue;
        const isEnemy = e.team === 'enemy';
        const isCrate = e instanceof TS.Prop && e.breakable;
        if (!isEnemy && !isCrate) continue;
        if (this.distTo(e) <= this.blastR + (e.radius || 0)) {
          e.takeDamage(this.damage, this);
        }
      }
    }
  };
})();
