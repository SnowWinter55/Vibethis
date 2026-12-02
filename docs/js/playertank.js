/* ============================================================
   PlayerTank + NoviceTank.
   - PlayerTank: điều khiển bằng WASD + chuột (W lên, S xuống,
     A trái, D phải; hull tự xoay theo hướng di chuyển,
     turret bám con trỏ chuột).
   - NoviceTank: tank khởi đầu, miễn phí, không chuyên — mang
     NHIỀU turret trong arsenal, đổi giữa trận bằng 1/2/3,
     Q/E hoặc lăn chuột.
   ============================================================ */
(function () {
  'use strict';
  const TS = (window.TS = window.TS || {});

  TS.PlayerTank = class PlayerTank extends TS.Tank {
    constructor(scene, x, y, opts = {}) {
      super(scene, x, y, 'player', Object.assign({
        hp: 140,
        moveSpeed: 170,
        turnSpeed: 3.0,
      }, opts));
      this.isPlayer = true;

      // tài nguyên + buff tạm thời + đồ dùng mua trong shop (P)
      this.gold = 0;
      this.ammo = 80;
      this.buffs = { speed: 0, rapid: 0, shield: 0, magnet: 0 }; // giây còn lại
      this.items = { mine: 0, shield: 0, speed: 0, magnet: 0, repair: 0 };
    }

    // trần đạn MỀM — đọc live từ TS.ShopConfig để scene khác đổi được
    get ammoMax() { return TS.ShopConfig.ammoCap; }

    // tốc độ thực có tính buff tăng tốc (+TS.ShopConfig.speedBoost %)
    get effSpeed() {
      return this.moveSpeed * (1 + (this.buffs.speed > 0 ? TS.ShopConfig.speedBoost : 0));
    }

    update(dt) {
      for (const k of ['speed', 'rapid', 'shield', 'magnet']) {
        if (this.buffs[k] > 0) this.buffs[k] = Math.max(0, this.buffs[k] - dt);
      }
      super.update(dt);
    }

    takeDamage(amount, source) {
      if (this.buffs.shield > 0) amount *= 0.45; // khiên giảm 55% damage
      super.takeDamage(amount, source);
    }

    // nhặt pickup trên đất
    collect(type, value) {
      if (type === 'coin') {
        this.gold += value;
        return `+${value} vàng`;
      }
      if (type === 'ammo') {
        this.ammo = Math.min(this.ammoMax, this.ammo + value);
        return `+${value} đạn`;
      }
      if (type === 'repair') {
        const healed = Math.min(this.maxHp - this.hp, TS.ShopConfig.repairHeal);
        this.hp = Math.min(this.maxHp, this.hp + TS.ShopConfig.repairHeal);
        this._syncHp();
        return `+${Math.ceil(healed)} HP`;
      }
      // speed / rapid / shield / magnet: kéo dài thời gian buff
      const dur = TS.ShopConfig.durations[type] != null
        ? TS.ShopConfig.durations[type]
        : TS.Pickup.defaults[type];
      this.buffs[type] = dur;
      return {
        speed: 'Tăng tốc!', rapid: 'Nổ nhanh!', shield: 'Khiên bật!', magnet: 'Nam châm!',
      }[type];
    }

    // dùng đồ đã mua (L/K/J/H/G hoặc nút tròn bên phải màn hình)
    useItem(type) {
      if (this.dead) return;
      if ((this.items[type] || 0) <= 0) return;
      if (type === 'mine') {
        if (!this._plantMine()) return;
      } else if (type === 'shield') {
        this.buffs.shield = TS.ShopConfig.durations.shield;
      } else if (type === 'speed') {
        this.buffs.speed = TS.ShopConfig.durations.speed;
      } else if (type === 'magnet') {
        this.buffs.magnet = TS.ShopConfig.durations.magnet;
      } else if (type === 'repair') {
        const healed = Math.min(this.maxHp - this.hp, TS.ShopConfig.repairHeal);
        this.hp = Math.min(this.maxHp, this.hp + TS.ShopConfig.repairHeal);
        this._syncHp();
        TS.FX.floatText(this.scene, this.x, this.y - 34, `+${Math.ceil(healed)} HP`, '#9fe894');
      }
      this.items[type]--;
      if (type !== 'repair') {
        const label = { mine: 'Mìn!', shield: 'Khiên bật!', speed: 'Tăng tốc!', magnet: 'Nam châm!' }[type];
        TS.FX.floatText(this.scene, this.x, this.y - 34, label);
      }
    }

    _plantMine() {
      const mx = this.x + Math.cos(this.hullAngle) * 46;
      const my = this.y + Math.sin(this.hullAngle) * 46;
      const mine = new TS.Mine(this.scene, mx, my);
      TS.clampToScene(this.scene, mine);
      this.scene.addEntity(mine);
      return true;
    }

    handleInput(input, mouseWorld, dt) {
      if (this.dead) return;
      // chuẩn topdown: W lên, S xuống, A trái, D phải (kết hợp được chéo)
      const dx =
        (input.isDown('KeyD', 'ArrowRight') ? 1 : 0) -
        (input.isDown('KeyA', 'ArrowLeft') ? 1 : 0);
      const dy =
        (input.isDown('KeyS', 'ArrowDown') ? 1 : 0) -
        (input.isDown('KeyW', 'ArrowUp') ? 1 : 0);

      if (dx !== 0 || dy !== 0) {
        // chuẩn hóa vector chéo để đi chéo không nhanh hơn đi thẳng
        const len = Math.hypot(dx, dy);
        const vx = dx / len, vy = dy / len;
        this.x += vx * this.effSpeed * dt;
        this.y += vy * this.effSpeed * dt;
        this.el.classList.add('moving');
        // thân xe bám sát vector di chuyển
        this.hullAngle = Math.atan2(vy, vx);
      } else {
        this.el.classList.remove('moving');
      }

      this.turret.aimAt(mouseWorld.x, mouseWorld.y);
      if (input.mouseDown || input.isDown('Space')) this.turret.tryFire();
    }
  };

  TS.NoviceTank = class NoviceTank extends TS.PlayerTank {
    constructor(scene, x, y, opts = {}) {
      super(scene, x, y, Object.assign({
        turretSpecs: [
          TS.TurretSpecs.cannon,
          TS.TurretSpecs.autocannon,
          TS.TurretSpecs.buckshot,
        ],
      }, opts));
      this.kind = 'novice';
      this.el.classList.add('novice');
    }

    handleInput(input, mouseWorld, dt) {
      super.handleInput(input, mouseWorld, dt);
      if (this.dead) return;
      // chọn nhanh 1/2/3
      for (let i = 0; i < this.turrets.length; i++) {
        if (input.pressed('Digit' + (i + 1))) this.selectTurret(i);
      }
      // xoay vòng Q/E hoặc lăn chuột
      if (input.pressed('KeyQ')) this.cycleTurret(-1);
      if (input.pressed('KeyE')) this.cycleTurret(1);
      const w = input.consumeWheel();
      if (w) this.cycleTurret(w > 0 ? 1 : -1);
      // đồ dùng: L mìn · K khiên · J tăng tốc · H nam châm · G hồi sửa
      const useMap = { KeyL: 'mine', KeyK: 'shield', KeyJ: 'speed', KeyH: 'magnet', KeyG: 'repair' };
      for (const code in useMap) {
        if (input.pressed(code)) this.useItem(useMap[code]);
      }
    }
  };
})();
