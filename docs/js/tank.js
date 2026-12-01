/* ============================================================
   Tank + EnemyTank.
   - Tank: lớp gốc, mặc định có 1 turret (this.turrets.length = 1)
   - EnemyTank: AI đơn giản — guard quanh điểm neo / push về
     căn cứ người chơi, giữ khoảng cách rồi bắn.
   ============================================================ */
(function () {
  'use strict';
  const TS = (window.TS = window.TS || {});

  TS.Tank = class Tank extends TS.Entity {
    constructor(scene, x, y, team, opts = {}) {
      super(scene, x, y, {
        cls: `tank team-${team}`,
        radius: opts.radius || 26,
        hp: opts.hp || 100,
        hpBarWidth: opts.hpBarWidth || 56,
        hpBarTop: opts.hpBarTop != null ? opts.hpBarTop : -44,
      });
      this.team = team;
      this.hullAngle = opts.hullAngle || 0;
      this.moveSpeed = opts.moveSpeed || 150;
      this.turnSpeed = opts.turnSpeed || 2.6; // rad/s
      this.kills = 0;
      this.isPlayer = false;
      this.keepOnDeath = true; // để lại xác trên map

      // hull DOM (xoay riêng, hpbar nằm ngoài nên không bị xoay theo)
      this.hull = document.createElement('div');
      this.hull.className = 'hull';
      const hatch = document.createElement('div');
      hatch.className = 'hatch';
      this.hull.appendChild(hatch);
      this.el.appendChild(this.hull);

      // turrets — mặc định 1; NoviceTank truyền nhiều spec vào opts
      const specs = opts.turretSpecs || [TS.TurretSpecs.cannon];
      this.turrets = specs.map((s) => new TS.Turret(this, s));
      this.activeTurret = 0;
      for (const t of this.turrets) this.el.appendChild(t.el);
      this._applyActiveTurret();
    }

    get turret() { return this.turrets[this.activeTurret]; }

    _applyActiveTurret() {
      this.turrets.forEach((t, i) => {
        t.el.style.display = i === this.activeTurret ? '' : 'none';
      });
    }

    selectTurret(i) {
      if (i < 0 || i >= this.turrets.length || i === this.activeTurret) return false;
      this.activeTurret = i;
      this._applyActiveTurret();
      return true;
    }

    cycleTurret(dir) {
      const n = this.turrets.length;
      this.selectTurret((this.activeTurret + dir + n) % n);
    }

    // throttle: -1..1 (lùi/tiến), turn: -1..1 (quay hull)
    drive(throttle, turn, dt) {
      this.hullAngle += turn * this.turnSpeed * dt;
      const sp = this.moveSpeed * throttle;
      this.x += Math.cos(this.hullAngle) * sp * dt;
      this.y += Math.sin(this.hullAngle) * sp * dt;
      this.el.classList.toggle('moving', Math.abs(throttle) > 0.05);
    }

    update(dt) {
      for (const t of this.turrets) t.update(dt);
      if (!this.dead) this._collideSolids();
      TS.clampToScene(this.scene, this);
      this.sync();
      for (const t of this.turrets) t.sync();
    }

    // đẩy tank ra khỏi tường + căn cứ (circle vs AABB)
    _collideSolids() {
      for (const r of this.scene.solidRects()) {
        const cx = TS.clamp(this.x, r.x, r.x + r.w);
        const cy = TS.clamp(this.y, r.y, r.y + r.h);
        const dx = this.x - cx, dy = this.y - cy;
        const d2 = dx * dx + dy * dy;
        if (d2 < this.radius * this.radius) {
          if (d2 === 0) { // hiếm: tâm nằm trong hình — đẩy thẳng ra cạnh gần nhất
            const l = this.x - r.x, rr = r.x + r.w - this.x;
            const tt = this.y - r.y, bb = r.y + r.h - this.y;
            const m = Math.min(l, rr, tt, bb);
            if (m === l) this.x = r.x - this.radius;
            else if (m === rr) this.x = r.x + r.w + this.radius;
            else if (m === tt) this.y = r.y - this.radius;
            else this.y = r.y + r.h + this.radius;
            continue;
          }
          const d = Math.sqrt(d2);
          const push = this.radius - d;
          this.x += (dx / d) * push;
          this.y += (dy / d) * push;
        }
      }
    }

    die(source) {
      super.die(source);
      TS.FX.explosion(this.scene, this.x, this.y, 1.6);
      this.el.classList.add('wrecked');
      this.el.classList.remove('moving');
      // cộng kill cho chủ nhân viên đạn
      if (source && source.owner && source.owner.kills != null) source.owner.kills++;
      if (this.scene.onTankDestroyed) this.scene.onTankDestroyed(this, source);
    }
  };

  /* ---------- EnemyTank ---------- */
  TS.EnemyTank = class EnemyTank extends TS.Tank {
    constructor(scene, x, y, opts = {}) {
      super(scene, x, y, 'enemy', Object.assign({
        hp: 90,
        moveSpeed: 120,
        turnSpeed: 2.2,
        turretSpecs: [TS.TurretSpecs.enemyGun],
      }, opts));
      this.mode = opts.mode || 'guard'; // 'guard' | 'push'
      this.anchor = opts.anchor || { x, y };
      this.aggroRange = opts.aggroRange || 680;
      this.preferredDist = opts.preferredDist || 300;
      this.scanPhase = TS.rand(0, Math.PI * 2);
    }

    update(dt) {
      if (!this.dead && this.scene.state === 'playing') this._think(dt);
      super.update(dt);
    }

    _think(dt) {
      const scene = this.scene;
      const player = scene.player;
      const playerBase = scene.playerBase;

      const dPlayer = player && !player.dead ? this.distTo(player) : Infinity;
      let target = null;
      let moveGoal = null; // {x,y} | 'back' | null

      if (dPlayer < this.aggroRange) {
        // phát hiện người chơi: giữ cự ly ưa thích rồi bắn
        target = player;
        if (dPlayer > this.preferredDist + 60) moveGoal = player;
        else if (dPlayer < this.preferredDist - 80) moveGoal = 'back';
      } else if (this.mode === 'push' && playerBase && !playerBase.dead) {
        // xe đẩy: tiến thẳng về căn cứ người chơi, dừng trong tầm bắn
        target = playerBase;
        if (this.distTo(playerBase) > this.preferredDist + 40) moveGoal = playerBase;
      } else {
        // tuần tra chậm quanh điểm neo
        this.scanPhase += dt * 0.7;
        moveGoal = {
          x: this.anchor.x + Math.cos(this.scanPhase) * 90,
          y: this.anchor.y + Math.sin(this.scanPhase) * 90,
        };
      }

      // ——— điều khiển hull ———
      if (moveGoal) {
        let gx, gy;
        if (moveGoal === 'back') {
          const d = Math.max(1, dPlayer);
          gx = this.x + ((this.x - player.x) / d) * 120;
          gy = this.y + ((this.y - player.y) / d) * 120;
        } else {
          gx = moveGoal.x; gy = moveGoal.y;
        }
        const want = Math.atan2(gy - this.y, gx - this.x);
        const diff = TS.angleDiff(want, this.hullAngle);
        const turn = TS.clamp(diff * 3, -1, 1);
        const throttle = Math.abs(diff) < 1.2 ? 1 : 0.25;
        this.drive(throttle, turn, dt);
      } else {
        this.drive(0, 0, dt);
      }

      // ——— ngắm + bắn ———
      if (target && !target.dead) {
        this.turret.aimAt(target.x, target.y);
        this.turret.angle += TS.rand(-0.05, 0.05); // độ lệch ngẫu nhiên như "run tay"
        const trueAngle = Math.atan2(target.y - this.y, target.x - this.x);
        const aimed = Math.abs(TS.angleDiff(this.turret.angle, trueAngle)) < 0.14;
        if (aimed) this.turret.tryFire();
      }
    }
  };
})();
