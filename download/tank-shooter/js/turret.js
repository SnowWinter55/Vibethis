/* ============================================================
   Turret — sub-entity gắn vào tank. Mỗi tank mặc định có 1
   turret; NoviceTank có nhiều turret (arsenal) và chỉ 1 active.
   Turret lưu góc TUYỆT ĐỐI theo world, xoay độc lập với hull.

   Mỗi attack style có turret + đạn + visual cue RIÊNG:
   - cannon   : turret pháo dài + lazer ngắm (tắt được trong shop P)
   - mg       : turret liên thanh có drum + vòng phủ spread
   - buckshot : turret 2 nòng + vòng phủ spread, đạn decel/maxRange

   Nâng cấp trong trận (tab Turret): this.upgrades { id: lvl } —
   computeStats() gom contribution từ TS.TurretUpgrades rồi bắn
   theo stats đó. Thêm turret mới: thêm spec (ally: true) + defs
   upgrade ở upgrades.js là Novice tự dùng được (special).
   ============================================================ */
(function () {
  'use strict';
  const TS = (window.TS = window.TS || {});

  TS.Turret = class Turret {
    constructor(tank, spec) {
      this.tank = tank;
      this.spec = spec;
      this.angle = tank.hullAngle || 0;
      this.cd = 0;
      this.upgrades = {}; // upgradeId → level trong trận

      this.el = document.createElement('div');
      this.el.className = 'turret ' + (spec.turretClass || 't-cannon');

      // ——— cụm nòng: art khác nhau theo class (CSS ẩn/hiện) ———
      const art = document.createElement('div');
      art.className = 't-art';
      art.innerHTML = `
        <div class="t-barrel"></div>
        <div class="t-barrel sub"></div>
        <div class="t-drum"></div>
        <div class="t-brake"></div>`;

      const barrel = art.querySelector('.t-barrel');
      barrel.style.width = spec.barrelLen + 'px';
      barrel.style.height = spec.barrelW + 'px';
      barrel.style.marginTop = (-spec.barrelW / 2) + 'px';

      // nòng thứ 2 (buckshot): song song dưới nòng chính
      const sub = art.querySelector('.t-barrel.sub');
      sub.style.width = Math.round(spec.barrelLen * 0.85) + 'px';
      sub.style.height = Math.max(5, spec.barrelW - 3) + 'px';
      sub.style.marginTop = Math.round(spec.barrelW / 2 + 1) + 'px';

      // drum magazine (liên thanh): hộp đạn tròn dưới nòng
      const drum = art.querySelector('.t-drum');
      drum.style.marginTop = Math.round(spec.barrelW / 2 + 2) + 'px';

      // muzzle brake (pháo chuẩn): khối đầu nòng
      const brake = art.querySelector('.t-brake');
      brake.style.left = (30 + spec.barrelLen - 8) + 'px';

      // ——— visual cues ———
      // lazer ngắm (cannon): vệt đỏ chỉ hướng nòng
      const laser = document.createElement('div');
      laser.className = 't-laser';
      laser.style.left = (30 + spec.barrelLen - 2) + 'px';

      // nêm spread (mg / buckshot): gradient mờ dần, cao theo spread
      const arc = document.createElement('div');
      arc.className = 't-arc';

      const base = document.createElement('div');
      base.className = 't-base';

      this.el.appendChild(art);
      this.el.appendChild(laser);
      this.el.appendChild(arc);
      this.el.appendChild(base);
      this.laserEl = laser;
      this.arcEl = arc;
      this.sync();
    }

    get ready() { return this.cd <= 0; }

    resetUpgrades() { this.upgrades = {}; this.sync(); }

    /* ——— stats hiện hành = spec gốc + contribution upgrades ——— */
    computeStats() {
      const s = this.spec;
      const st = {
        damage: s.damage, speed: s.bulletSpeed, spread: s.spread,
        pellets: s.pellets, life: s.life,
        crit: 0, critMult: 2.0, pierce: 0, ricochet: 0,
        fireDur: 0, piercedDur: 0,
        explosiveChance: 0, explosivePct: 0,
      };
      const defs = TS.TurretUpgrades[s.id];
      if (defs) {
        for (const def of defs) {
          const lvl = this.upgrades[def.id] || 0;
          if (lvl > 0) def.apply(st, lvl, this);
        }
      }
      return st;
    }

    aimAt(tx, ty) {
      this.angle = Math.atan2(ty - this.tank.y, tx - this.tank.x);
    }

    update(dt) {
      if (this.cd > 0) this.cd = Math.max(0, this.cd - dt);
    }

    sync() {
      this.el.style.transform = `rotate(${this.angle.toFixed(3)}rad)`;
      // cue chỉ hiện cho xe người chơi (địch giữ bí mật chiến thuật :))
      const isPlayer = !!this.tank.isPlayer;
      this.laserEl.style.display =
        (isPlayer && this.spec.laser && TS.Settings.laser) ? 'block' : 'none';
      this.arcEl.style.display =
        (isPlayer && this.spec.arc && TS.Settings.arcs) ? 'block' : 'none';
      // nêm spread co/giãn theo spread hiện hành (buckshot accuracy)
      const arcLen = 220;
      const cur = this.computeStats().spread;
      this.arcEl.style.height = Math.round(2 * arcLen * Math.tan(cur)) + 'px';
    }

    tryFire() {
      if (!this.ready || this.tank.dead) return false;
      const s = this.spec, t = this.tank;
      const st = this.computeStats();
      // ——— research characteristic (chỉ xe người chơi) ———
      let fireRoll = 0, deepPierceRoll = 0;
      if (t.isPlayer) {
        const P = TS.Profile, rl = (k) => P.researchLvl(k);
        // UPierce.sharp: +4%/cấp dmg mọi đạn; t.dmg.<branch>: +6%/cấp dmg riêng turret đó
        st.damage *= (1 + 0.04 * rl('u.pierce.sharp')) * (1 + 0.06 * rl('t.dmg.' + s.id));
        st.crit += 0.05 * rl('u.crit.edge');       // UCrit.edge: +5%/cấp tỉ lệ trọng kích
        st.critMult += 0.25 * rl('u.crit.dmg');    // UCrit.dmg (node 4): hệ số crit sâu hơn
        fireRoll = 0.08 * rl('u.crit.fire');       // UCrit.fire: phát thường vẫn có cơ hội hỏa hoạn
        deepPierceRoll = 0.10 * rl('u.pierce.deep'); // UPierce.deep: phát thường xuyên mục tiêu
      }
      const n = st.pellets;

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
        // buckshot: góc NGẪU NHIÊN trong ±spread (không dàn đều);
        // đơn phát: lệch ngẫu nhiên nhẹ quanh hướng nòng
        const spread = TS.rand(-st.spread, st.spread);
        let dmg = st.damage;
        const isCrit = st.crit > 0 && Math.random() < st.crit;
        let pierce = false, ricochet = false, fireDur = 0, piercedDur = 0;
        if (isCrit) {
          dmg *= st.critMult;
          pierce = st.pierce > 0 && Math.random() < st.pierce;
          ricochet = !pierce && st.ricochet > 0 && Math.random() < st.ricochet;
          fireDur = st.fireDur;
          piercedDur = st.piercedDur;
        } else {
          // research: phát thường vẫn có cơ hội gắn [Hỏa hoạn] (chỉ turret
          // đã research fire upgrade) hoặc xuyên mục tiêu
          if (fireRoll > 0 && st.fireDur > 0 && Math.random() < fireRoll) fireDur = st.fireDur;
          if (deepPierceRoll > 0 && Math.random() < deepPierceRoll) pierce = true;
        }
        const b = new TS.Bullet(t.scene, t, mx, my, this.angle + spread, {
          damage: dmg,
          speed: st.speed,
          life: st.life,
          size: s.bulletSize,
          style: s.style,
          decel: s.decel,
          maxRange: s.maxRange,
          crit: isCrit,
          pierce,
          ricochet,
          fireDur,
          piercedDur,
          explosiveChance: st.explosiveChance,
          explosivePct: st.explosivePct,
          homing: s.homing,
          turretId: s.id, // để track quest/battle stats theo turret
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

  /* ---------- bảng thông số turret ----------
     style       : loại đạn (quyết định art đạn trong CSS)
     turretClass : art turret trong CSS
     laser/arc   : visual cue (bật tắt được trong shop)
     ally        : Novice special (turretList) chỉ dùng được turret ally
     decel/maxRange: buckshot — bay chậm dần đều + chết sau khoảng cách */
  TS.TurretSpecs = {
    // pháo mặc định của tank địch
    enemyGun: {
      id: 'enemyGun', name: 'Pháo địch', short: 'Pháo địch', desc: '',
      damage: 14, cooldown: 1.15, bulletSpeed: 470, spread: 0.06,
      pellets: 1, life: 1.5, barrelLen: 34, barrelW: 9, bulletSize: 4,
      style: 'cannon', turretClass: 't-cannon', ally: false,
    },
    // turret tesla của địch — không bắn đạn, zap tức thời (TeslaTank)
    teslaGun: {
      id: 'teslaGun', name: 'Tesla', short: 'Tesla', desc: '',
      damage: 16, cooldown: 2.2, bulletSpeed: 0, spread: 0,
      pellets: 1, life: 0, barrelLen: 26, barrelW: 12, bulletSize: 0,
      style: 'tesla', turretClass: 't-tesla', ally: false,
    },
    // turret tên lửa tự dẫn của địch
    enemyHoming: {
      id: 'enemyHoming', name: 'Homing Missile', short: 'Homing', desc: '',
      damage: 18, cooldown: 2.9, bulletSpeed: 300, spread: 0.05,
      pellets: 1, life: 3.2, barrelLen: 32, barrelW: 8, bulletSize: 4.5,
      style: 'homing', turretClass: 't-cannon', ally: false, homing: true,
    },
    // arsenal của NoviceTank (đổi được giữa trận) — turret ally
    cannon: {
      id: 'cannon', name: 'Pháo chuẩn tắc', short: 'Pháo chuẩn',
      desc: 'Đạn xuyên một phát — có lazer ngắm chỉ hướng',
      damage: 26, cooldown: 0.55, bulletSpeed: 560, spread: 0.035,
      pellets: 1, life: 1.4, barrelLen: 38, barrelW: 10, bulletSize: 5,
      style: 'cannon', turretClass: 't-cannon', laser: true, ally: true,
    },
    autocannon: {
      id: 'autocannon', name: 'Pháo liên thanh', short: 'Liên thanh',
      desc: 'Bắn nhanh — vòng vàng hiện vùng spread',
      damage: 9, cooldown: 0.14, bulletSpeed: 640, spread: 0.09,
      pellets: 1, life: 0.9, barrelLen: 30, barrelW: 6, bulletSize: 3,
      style: 'mg', turretClass: 't-mg', arc: true, ally: true,
    },
    buckshot: {
      id: 'buckshot', name: 'Buckshot', short: 'Buckshot',
      desc: '4 mảnh random — đầu nòng nhanh, bay chậm dần, hết tầm tự tan',
      damage: 9, cooldown: 0.8, bulletSpeed: 640, spread: 0.34,
      pellets: 4, life: 1.2, barrelLen: 26, barrelW: 13, bulletSize: 3.5,
      style: 'buck', turretClass: 't-buck', arc: true,
      randomSpread: true, decel: 380, maxRange: 330, ally: true,
    },
  };

  // Novice special: dùng được MỌI turret ally trong game (enemy thì không)
  TS.getAllyTurretSpecs = () => Object.values(TS.TurretSpecs).filter((s) => s.ally);
})();
