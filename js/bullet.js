/* ============================================================
   Bullet — đạn. Bay thẳng, tự hủy khi hết life / ra khỏi map /
   chạm tường. Chỉ gây damage cho entity khác team.
   ============================================================ */
(function () {
  'use strict';
  const TS = (window.TS = window.TS || {});

  TS.Bullet = class Bullet extends TS.Entity {
    constructor(scene, owner, x, y, angle, opts = {}) {
      super(scene, x, y, { cls: `bullet team-${owner.team}`, radius: opts.size || 4 });
      this.owner = owner;
      this.team = owner.team;
      this.angle = angle;
      this.speed = opts.speed || 500;
      this.damage = opts.damage || 10;
      this.life = opts.life || 1.2;
      this.vx = Math.cos(angle) * this.speed;
      this.vy = Math.sin(angle) * this.speed;

      const dot = document.createElement('div');
      dot.className = 'b-dot';
      this.el.appendChild(dot);
      this.sync();
    }

    sync() {
      this.el.style.transform =
        `translate3d(${this.x.toFixed(1)}px,${this.y.toFixed(1)}px,0) rotate(${this.angle.toFixed(3)}rad)`;
    }

    update(dt) {
      this.x += this.vx * dt;
      this.y += this.vy * dt;
      this.life -= dt;

      if (this.life <= 0) {
        this.dead = true;
        TS.FX.spark(this.scene, this.x, this.y, 0.5);
        return;
      }

      // ra ngoài biên world
      const W = this.scene.worldW, H = this.scene.worldH;
      if (W && (this.x < 0 || this.y < 0 || this.x > W || this.y > H)) {
        this.dead = true;
        return;
      }

      // 1) chạm mục tiêu khác team (tank, base)
      for (const e of this.scene.attackTargets(this.team)) {
        if (e.dead) continue;
        if (Math.hypot(e.x - this.x, e.y - this.y) <= e.radius + this.radius) {
          e.takeDamage(this.damage, this);
          this.dead = true;
          TS.FX.spark(this.scene, this.x, this.y, 1.2);
          return;
        }
      }

      // 2) chạm tường / prop / căn cứ — cùng team thì bỏ qua, khác team
      //    thì vỡ; thùng gỗ (breakable prop) ăn damage theo viên đạn
      for (const r of this.scene.solidRects()) {
        if (r.ref && r.ref.team === this.team) continue;
        if (this.x > r.x - 2 && this.x < r.x + r.w + 2 &&
            this.y > r.y - 2 && this.y < r.y + r.h + 2) {
          if (r.ref && r.ref.takeDamage) r.ref.takeDamage(this.damage, this);
          this.dead = true;
          TS.FX.spark(this.scene, this.x, this.y, 1);
          return;
        }
      }

      this.sync();
    }
  };
})();
