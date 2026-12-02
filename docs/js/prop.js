/* ============================================================
   Prop + Pickup.
   - Prop: vật thể trên map, AABB chặn tank + đạn (qua scene.solidRects).
     + UnbreakableProp (đá): không có HP, absorbing đạn, tồn tại mãi.
     + BreakableProp (thùng gỗ): có HP, bị đạn phá → rơi loot random
       (vàng / đạn / powerup).
   - Pickup: item rơi trên đất, nhấp nhô, hết hạn sau ~15s; chỉ
     xe người chơi nhặt được khi chạm vào.
   ============================================================ */
(function () {
  'use strict';
  const TS = (window.TS = window.TS || {});

  TS.Prop = class Prop extends TS.Entity {
    constructor(scene, x, y, w, h, opts = {}) {
      super(scene, x, y, {
        cls: 'prop ' + (opts.cls || ''),
        radius: Math.max(w, h) / 2,
      });
      this.w = w;
      this.h = h;
      this.hp = opts.hp != null ? opts.hp : null; // null = unbreakable
      this.maxHp = this.hp;
      this.breakable = this.hp != null;
      this.lootTable = opts.lootTable || null;

      if (this.breakable) {
        this._buildHpBar(opts.hpBarWidth || w, -(h / 2) - 12);
        this._syncHp();
      }

      const body = document.createElement('div');
      body.className = 'body';
      body.style.width = w + 'px';
      body.style.height = h + 'px';
      body.style.left = -w / 2 + 'px';
      body.style.top = -h / 2 + 'px';
      this.el.appendChild(body);
      this.body = body;
      this.sync();
    }

    get rect() {
      return { x: this.x - this.w / 2, y: this.y - this.h / 2, w: this.w, h: this.h, ref: this };
    }

    onDamaged() {
      if (!this.breakable) return;
      const f = this.hp / this.maxHp;
      this.body.classList.toggle('damaged', f < 0.55);
    }

    die() {
      super.die();
      TS.FX.explosion(this.scene, this.x, this.y, 0.9);
      if (this.lootTable) this._dropLoot();
    }

    // rút thăm loot theo trọng số { coin: 50, ammo: 30, powerup: 20 }
    _dropLoot() {
      const table = this.lootTable;
      const entries = Object.entries(table);
      const total = entries.reduce((s, [, w]) => s + w, 0);
      let roll = Math.random() * total;
      let type = entries[entries.length - 1][0];
      for (const [t, w] of entries) {
        roll -= w;
        if (roll <= 0) { type = t; break; }
      }
      if (type === 'powerup') {
        type = ['speed', 'rapid', 'shield', 'repair', 'magnet'][Math.floor(Math.random() * 5)];
      }
      this.scene.spawnPickup(this.x, this.y, type);
    }
  };

  TS.UnbreakableProp = class UnbreakableProp extends TS.Prop {
    constructor(scene, x, y, w, h) {
      super(scene, x, y, w, h, { cls: 'rock' });
    }
  };

  TS.BreakableProp = class BreakableProp extends TS.Prop {
    constructor(scene, x, y, w, h, opts = {}) {
      super(scene, x, y, w, h, Object.assign({
        cls: 'crate',
        hp: 35,
        lootTable: { coin: 46, ammo: 26, powerup: 16, upoint: 12 },
      }, opts));
    }
  };

  /* ---------- Pickup ---------- */

  const PICKUP_INFO = {
    coin:   { label: (v) => `+${v} vàng` },
    ammo:   { label: (v) => `+${v} đạn` },
    speed:  { label: () => 'Tăng tốc!' },
    rapid:  { label: () => 'Nổ nhanh!' },
    shield: { label: () => 'Khiên bật!' },
    repair: { label: () => 'Hồi sửa!' },
    magnet: { label: () => 'Nam châm!' },
    upoint: { label: () => 'Upgrade Point!' },
  };

  TS.Pickup = class Pickup extends TS.Entity {
    constructor(scene, x, y, type, value) {
      super(scene, x, y, { cls: `pickup pickup-${type}`, radius: 12 });
      this.type = type;
      this.value = value; // null → dùng TS.Pickup.defaults
      this.ttl = 15;
      this.phase = TS.rand(0, Math.PI * 2);

      const ring = document.createElement('div');
      ring.className = 'ring';
      const body = document.createElement('div');
      body.className = 'body';
      this.el.appendChild(ring);
      this.el.appendChild(body);
      this.sync();
    }

    sync() {
      // nhấp nhô nhẹ trên đất
      const bob = Math.sin(this.phase) * 3;
      this.el.style.transform =
        `translate3d(${this.x.toFixed(1)}px,${(this.y + bob).toFixed(1)}px,0)`;
    }

    update(dt) {
      this.phase += dt * 3;
      this.ttl -= dt;
      if (this.ttl <= 0) { this.dead = true; return; }

      // sắp hết hạn thì nhấp nháy mờ dần
      this.el.style.opacity = this.ttl < 3 ? (Math.sin(this.ttl * 9) > 0 ? 1 : 0.3) : '1';

      const p = this.scene.player;
      if (p && !p.dead) {
        // buff nam châm: hút item trên đất bay về phía xe
        const d = this.distTo(p);
        if (p.buffs && p.buffs.magnet > 0 && d > 1 && d < 300) {
          const pull = Math.min(230 * dt, d);
          this.x += (p.x - this.x) / d * pull;
          this.y += (p.y - this.y) / d * pull;
        }
        if (d < p.radius + 18) {
          p.collect(this.type, this.value || TS.Pickup.defaults[this.type]);
          TS.FX.spark(this.scene, this.x, this.y, 1.1);
          TS.FX.floatText(this.scene, this.x, this.y, PICKUP_INFO[this.type].label(this.value || TS.Pickup.defaults[this.type]));
          this.dead = true;
          return;
        }
      }
      this.sync();
    }
  };

  // giá trị mặc định theo loại pickup
  TS.Pickup.defaults = { coin: 15, ammo: 30, speed: 8, rapid: 8, shield: 8, repair: 45, magnet: 38, upoint: 1 };
})();
