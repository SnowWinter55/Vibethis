/* ============================================================
   4 loại xe địch mới (stage 2/3 của level default):
   - TeslaTank    : turret tesla — zap tức thời lên player trong tầm
                    (tia điện xuyên tường), không bắn đạn.
   - TrapperTank  : bắn pháo thường yếu hơn + thả bẫy trên đất;
                    dẫm bẫy → mất máu + bị làm chậm 2s.
   - HomingTank   : turret tên lửa tự dẫn (đạn Bullet homing).
   - SteamlinerTank: không bắn — lao ngang qua map nhanh, đâm
                    player gây contact damage lớn.
   + TS.Trap: bẫy của TrapperTank (đặt dưới đất, arm 0.8s).
   Thêm stage mới: kind trong levels.js → chọn class ở đây qua
   TS.spawnEnemy(scene, kind, x, y, opts).
   ============================================================ */
(function () {
  'use strict';
  const TS = (window.TS = window.TS || {});

  /* ---------- Tesla — zap tức thời ---------- */
  TS.TeslaTank = class TeslaTank extends TS.EnemyTank {
    constructor(scene, x, y, opts = {}) {
      super(scene, x, y, Object.assign({
        hp: 100,
        turretSpecs: [TS.TurretSpecs.teslaGun],
      }, opts));
      this.zapRange = 360;
    }

    _attackAI(dt, target) {
      this.turret.aimAt(target.x, target.y);
      if (!this.turret.ready) return;
      if (this.distTo(target) > this.zapRange) return;
      this.turret.cd = this.turret.spec.cooldown;
      TS.FX.zap(this.scene, this.x, this.y, target.x, target.y);
      target.takeDamage(this.turret.spec.damage, this);
    }
  };

  /* ---------- Trapper — thả bẫy làm chậm ---------- */
  TS.TrapperTank = class TrapperTank extends TS.EnemyTank {
    constructor(scene, x, y, opts = {}) {
      super(scene, x, y, Object.assign({
        hp: 85,
        turretSpecs: [TS.TurretSpecs.enemyGun],
      }, opts));
      this.trapT = 2.6;
    }

    update(dt) {
      super.update(dt);
      if (this.dead || this.scene.state !== 'playing') return;
      this.trapT -= dt;
      if (this.trapT <= 0) {
        this.trapT = 3.4;
        // tối đa 3 bẫy đang sống của chính mình
        const mine = this.scene.entities.filter(
          (e) => e instanceof TS.Trap && !e.dead && e.ownerTank === this
        );
        if (mine.length < 3) {
          const trap = new TS.Trap(this.scene, this.x + TS.rand(-30, 30), this.y + TS.rand(-30, 30));
          trap.ownerTank = this;
          this.scene.addEntity(trap);
        }
      }
    }
  };

  /* ---------- Homing — tên lửa tự dẫn ---------- */
  TS.HomingTank = class HomingTank extends TS.EnemyTank {
    constructor(scene, x, y, opts = {}) {
      super(scene, x, y, Object.assign({
        hp: 95,
        turretSpecs: [TS.TurretSpecs.enemyHoming],
      }, opts));
    }
  };

  /* ---------- Steamliner — lao ngang, đâm người ---------- */
  TS.SteamlinerTank = class SteamlinerTank extends TS.EnemyTank {
    constructor(scene, x, y, opts = {}) {
      super(scene, x, y, Object.assign({
        hp: 130,
        moveSpeed: 210,
        turretSpecs: [TS.TurretSpecs.enemyGun],
      }, opts));
      this.linerDir = -1;
      this._contactCd = 0;
      this.contactDamage = 24;
      this.el.classList.add('steamliner');
    }

    update(dt) {
      if (!this.dead && this.scene.state === 'playing') {
        // patrol ngang quanh anchor, đổi đầu khi tới biên
        const lo = this.anchor.x - 430, hi = this.anchor.x + 430;
        if (this.x < lo) this.linerDir = 1;
        if (this.x > hi) this.linerDir = -1;
        this.hullAngle = this.linerDir > 0 ? 0 : Math.PI;
        this.x += this.linerDir * this.moveSpeed * dt;
        this.el.classList.add('moving');

        // đâm player
        const p = this.scene.player;
        if (p && !p.dead) {
          this._contactCd -= dt;
          if (this._contactCd <= 0 && this.distTo(p) < this.radius + p.radius) {
            this._contactCd = 1.0;
            p.takeDamage(this.contactDamage, this);
            TS.FX.spark(this.scene, p.x, p.y, 1.6);
          }
        }
      }
      // bỏ AI guard/push của EnemyTank — chỉ update turret/collision/sync
      TS.Tank.prototype.update.call(this, dt);
    }
  };

  /* ---------- Bẫy ---------- */
  TS.Trap = class Trap extends TS.Entity {
    constructor(scene, x, y) {
      super(scene, x, y, { cls: 'trap', radius: 12, team: 'enemy' });
      this.armT = 0.8;
      this.damage = 14;
      const body = document.createElement('div');
      body.className = 'trap-body';
      const led = document.createElement('div');
      led.className = 'trap-led';
      this.el.appendChild(body);
      this.el.appendChild(led);
      this.sync();
    }

    update(dt) {
      if (this.armT > 0) { this.armT -= dt; return; }
      if (!this.el.classList.contains('armed')) this.el.classList.add('armed');
      const p = this.scene.player;
      if (p && !p.dead && this.distTo(p) < this.radius + p.radius) {
        this.dead = true;
        TS.FX.explosion(this.scene, this.x, this.y, 0.8);
        p.takeDamage(this.damage, this);
        p.buffs.slow = Math.max(p.buffs.slow || 0, 2.0);
        TS.FX.floatText(this.scene, p.x, p.y - 34, 'Bị làm chậm!', '#7fe3ff');
      }
    }
  };

  /* ---------- factory theo kind trong levels.js ---------- */
  TS.spawnEnemy = (scene, kind, x, y, opts = {}) => {
    const map = {
      guard: TS.EnemyTank,
      push: TS.EnemyTank,
      tesla: TS.TeslaTank,
      trapper: TS.TrapperTank,
      homing: TS.HomingTank,
      liner: TS.SteamlinerTank,
    };
    const Cls = map[kind] || TS.EnemyTank;
    const merged = Object.assign(
      { mode: kind === 'push' ? 'push' : 'guard' },
      opts
    );
    return scene.addEntity(new Cls(scene, x, y, merged));
  };
})();
