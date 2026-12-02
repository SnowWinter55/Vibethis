/* ============================================================
   Bullet — đạn. Bay thẳng, tự hủy khi hết life / ra khỏi map /
   chạm tường. Chỉ gây damage cho entity khác team.

   Móc khóa nâng cấp (từ Turret.computeStats):
   - crit        : đạn trọng kích — damage đã nhân sẵn critMult
   - pierce      : trọng kích xuyên qua kẻ địch trên quỹ đạo
                   (mỗi địch chỉ ăn 1 lần; tường/base vẫn chặn)
   - ricochet    : trọng kích nảy sang hướng khác 1 lần
                   (đạn ricochet KHÔNG còn khả năng xuyên)
   - fireDur / piercedDur : crit gắn [Hỏa hoạn] / [Xuyên phá]
   - explosiveChance/Pct : cannon extra explosive — trúng địch
                   có cơ hội nổ lan % sát thương trong phạm vi nhỏ
   - decel/maxRange      : buckshot — bay chậm dần, chết sau khoảng cách
   - homing              : tên lửa địch tự dẫn về phía player
   ============================================================ */
(function () {
  'use strict';
  const TS = (window.TS = window.TS || {});

  TS.Bullet = class Bullet extends TS.Entity {
    constructor(scene, owner, x, y, angle, opts = {}) {
      super(scene, x, y, {
        cls: `bullet b-${opts.style || 'cannon'} team-${owner.team}`,
        radius: opts.size || 4,
      });
      this.owner = owner;
      this.team = owner.team;
      this.angle = angle;
      this.speed = opts.speed || 500;
      this.damage = opts.damage || 10;
      this.life = opts.life || 1.2;
      this.decel = opts.decel || 0;         // buckshot: chậm dần đều (px/s²)
      this.maxRange = opts.maxRange || 0;   // buckshot: chết sau khoảng cách (px)
      this.traveled = 0;
      this.vx = Math.cos(angle) * this.speed;
      this.vy = Math.sin(angle) * this.speed;

      // ——— nâng cấp trọng kích / nổ lan ———
      this.pierce = !!opts.pierce;
      this.bounces = opts.ricochet ? 1 : 0;
      this.hitSet = new Set();
      this.fireDur = opts.fireDur || 0;
      this.piercedDur = opts.piercedDur || 0;
      this.explosiveChance = opts.explosiveChance || 0;
      this.explosivePct = opts.explosivePct || 0;

      // ——— tên lửa tự dẫn (địch) ———
      this.homingTurn = opts.homing ? 2.6 : 0;
      this.homingTarget = opts.homing ? scene.player : null;

      // turret nào bắn ra viên này (track quest/battle stats)
      this.turretId = opts.turretId || null;

      const dot = document.createElement('div');
      dot.className = 'b-dot' + (opts.crit ? ' crit' : '');
      this.el.appendChild(dot);
      this.sync();
    }

    sync() {
      this.el.style.transform =
        `translate3d(${this.x.toFixed(1)}px,${this.y.toFixed(1)}px,0) rotate(${this.angle.toFixed(3)}rad)`;
    }

    update(dt) {
      // homing: quay dần đạn về phía player (địch bắn)
      if (this.homingTurn > 0 && this.homingTarget && !this.homingTarget.dead) {
        const want = Math.atan2(this.homingTarget.y - this.y, this.homingTarget.x - this.x);
        const diff = TS.angleDiff(want, this.angle);
        this.angle += TS.clamp(diff, -this.homingTurn * dt, this.homingTurn * dt);
        this.vx = Math.cos(this.angle) * this.speed;
        this.vy = Math.sin(this.angle) * this.speed;
      }

      const step = Math.hypot(this.vx, this.vy) * dt;
      this.x += this.vx * dt;
      this.y += this.vy * dt;
      this.traveled += step;
      this.life -= dt;

      // buckshot: giảm tốc đều theo thời gian
      if (this.decel > 0) {
        this.speed = Math.max(90, this.speed - this.decel * dt);
        this.vx = Math.cos(this.angle) * this.speed;
        this.vy = Math.sin(this.angle) * this.speed;
      }

      // chết sau một khoảng cách bay (buckshot tự tan biến)
      if (this.maxRange > 0 && this.traveled >= this.maxRange) {
        this.dead = true;
        TS.FX.spark(this.scene, this.x, this.y, 0.5);
        return;
      }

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
        if (e.dead || this.hitSet.has(e)) continue;
        if (Math.hypot(e.x - this.x, e.y - this.y) <= e.radius + this.radius) {
          e.takeDamage(this.damage, this);
          // track sát thương theo turret (quest hôm nay, thống kê ngày)
          if (this.turretId && this.owner.isPlayer && this.scene.battleStats) {
            const bs = this.scene.battleStats;
            bs.dmg[this.turretId] = (bs.dmg[this.turretId] || 0) + this.damage;
          }
          // crit: gắn [Hỏa hoạn] / [Xuyên phá]
          if (this.fireDur && e.addStatus) {
            e.addStatus('fire', { stacks: 1, duration: this.fireDur, source: this.owner });
          }
          if (this.piercedDur && e.addStatus) {
            e.addStatus('pierced', { duration: this.piercedDur });
          }
          // cannon extra explosive: cơ hội nổ lan % dmg trong phạm vi nhỏ
          if (this.explosiveChance > 0 && Math.random() < this.explosiveChance) {
            this._explodeAoE(e);
          }
          // trọng kích xuyên: bay tiếp qua địch (mỗi địch ăn 1 lần)
          if (this.pierce) {
            this.hitSet.add(e);
            TS.FX.spark(this.scene, this.x, this.y, 0.9);
            continue;
          }
          // trọng kích ricochet: nảy sang hướng khác, mất khả năng xuyên
          if (this.bounces > 0) {
            this.bounces--;
            this.pierce = false;
            this.hitSet.add(e);
            this.angle += TS.rand(0.6, 1.6) * (Math.random() < 0.5 ? -1 : 1);
            this.vx = Math.cos(this.angle) * this.speed;
            this.vy = Math.sin(this.angle) * this.speed;
            TS.FX.spark(this.scene, this.x, this.y, 1.2);
            continue;
          }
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

    _explodeAoE(primary) {
      TS.FX.explosion(this.scene, this.x, this.y, 0.7);
      for (const e of this.scene.attackTargets(this.team)) {
        if (e.dead || e === primary || this.hitSet.has(e)) continue;
        if (Math.hypot(e.x - this.x, e.y - this.y) <= 60 + e.radius) {
          e.takeDamage(this.damage * this.explosivePct, this);
        }
      }
    }
  };
})();
