/* ============================================================
   Turret — sub-entity gắn vào tank. Mỗi tank mặc định có 1
   turret; NoviceTank có nhiều turret (arsenal) và chỉ 1 active.
   Turret lưu góc TUYỆT ĐỐI theo world, xoay độc lập với hull.
   ============================================================ */
(function () {
  'use strict';
  const TS = (window.TS = window.TS || {});

  TS.Turret = class Turret {
    constructor(tank, spec) {
      this.tank = tank;
      this.spec = spec; // { id, name, short, desc, damage, cooldown, bulletSpeed, spread, pellets, spreadStep, life, barrelLen, barrelW, bulletSize }
      this.angle = tank.hullAngle || 0;
      this.cd = 0;

      this.el = document.createElement('div');
      this.el.className = 'turret';

      const barrel = document.createElement('div');
      barrel.className = 't-barrel';
      barrel.style.width = spec.barrelLen + 'px';
      barrel.style.height = spec.barrelW + 'px';
      barrel.style.marginTop = (-spec.barrelW / 2) + 'px';

      const base = document.createElement('div');
      base.className = 't-base';

      this.el.appendChild(barrel);
      this.el.appendChild(base);
      this.sync();
    }

    get ready() { return this.cd <= 0; }

    aimAt(tx, ty) {
      this.angle = Math.atan2(ty - this.tank.y, tx - this.tank.x);
    }

    update(dt) {
      if (this.cd > 0) this.cd = Math.max(0, this.cd - dt);
    }

    sync() {
      this.el.style.transform = `rotate(${this.angle.toFixed(3)}rad)`;
    }

    tryFire() {
      if (!this.ready || this.tank.dead) return false;
      const s = this.spec, t = this.tank;
      const n = s.pellets || 1;

      // tank người chơi có kho đạn: mỗi pellet tốn 1 viên, hết đạn thì không bắn
      if (t.ammo != null) {
        if (t.ammo < n) return false;
        t.ammo -= n;
      }

      // buff "nổ nhanh" giảm cooldown
      this.cd = s.cooldown * (t.buffs && t.buffs.rapid > 0 ? 0.55 : 1);

      // đầu nòng trong world coords
      const mx = t.x + Math.cos(this.angle) * s.barrelLen;
      const my = t.y + Math.sin(this.angle) * s.barrelLen;

      for (let i = 0; i < n; i++) {
        // tán xạ: dàn đều các pellet; đơn phát: lệch ngẫu nhiên nhẹ
        const spread = n > 1
          ? (i - (n - 1) / 2) * (s.spreadStep || 0.14) + TS.rand(-s.spread, s.spread)
          : TS.rand(-s.spread, s.spread);
        const b = new TS.Bullet(t.scene, t, mx, my, this.angle + spread, {
          damage: s.damage,
          speed: s.bulletSpeed,
          life: s.life,
          size: s.bulletSize,
        });
        t.scene.addEntity(b);
      }

      const el = this.el;
      el.classList.remove('recoil', 'firing');
      void el.offsetWidth;
      el.classList.add('recoil', 'firing');
      clearTimeout(this._fxT);
      this._fxT = setTimeout(() => el.classList.remove('firing'), 100);
      return true;
    }
  };

  /* ---------- bảng thông số turret ---------- */
  TS.TurretSpecs = {
    // pháo mặc định của tank địch
    enemyGun: {
      id: 'enemyGun', name: 'Pháo địch', short: 'Pháo địch', desc: '',
      damage: 14, cooldown: 1.15, bulletSpeed: 470, spread: 0.06,
      pellets: 1, life: 1.5, barrelLen: 34, barrelW: 9, bulletSize: 4,
    },
    // arsenal của NoviceTank (đổi được giữa trận)
    cannon: {
      id: 'cannon', name: 'Pháo chuẩn tắc', short: 'Pháo chuẩn',
      desc: 'Cân bằng — ổn ở mọi tầm đánh',
      damage: 26, cooldown: 0.55, bulletSpeed: 560, spread: 0.035,
      pellets: 1, life: 1.4, barrelLen: 36, barrelW: 9, bulletSize: 4.5,
    },
    autocannon: {
      id: 'autocannon', name: 'Pháo liên thanh', short: 'Liên thanh',
      desc: 'Bắn nhanh, áp sát cực hiệu quả',
      damage: 9, cooldown: 0.14, bulletSpeed: 640, spread: 0.09,
      pellets: 1, life: 0.9, barrelLen: 30, barrelW: 6, bulletSize: 3,
    },
    scatter: {
      id: 'scatter', name: 'Pháo tán xạ', short: 'Tán xạ',
      desc: '4 mảnh/viên — cần bám sát mục tiêu',
      damage: 11, cooldown: 0.85, bulletSpeed: 470, spread: 0.05,
      pellets: 4, spreadStep: 0.13, life: 0.55, barrelLen: 26, barrelW: 12, bulletSize: 3.5,
    },
  };
})();
