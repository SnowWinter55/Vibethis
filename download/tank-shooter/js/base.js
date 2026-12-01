/* ============================================================
   Base (PlayerBase / EnemyBase) — công trình có HP.
   - Là vật cản hình chữ nhật cho tank (qua scene.solidRects)
   - Là mục tiêu cho đạn (qua scene.attackTargets)
   - EnemyBase chết => thắng; PlayerBase chết => thua.
   ============================================================ */
(function () {
  'use strict';
  const TS = (window.TS = window.TS || {});

  TS.Base = class Base extends TS.Entity {
    constructor(scene, x, y, team, opts = {}) {
      const S = opts.size || 150;
      super(scene, x, y, {
        cls: `base team-${team}`,
        radius: opts.radius || S * 0.5,
        hp: opts.hp || 500,
        hpBarWidth: opts.hpBarWidth || 150,
        hpBarTop: -(S / 2) - 16,
      });
      this.team = team;
      this.isBase = true;
      this.keepOnDeath = true;
      this.size = S;

      const st = document.createElement('div');
      st.className = 'structure';
      st.style.width = S + 'px';
      st.style.height = S + 'px';
      st.style.left = -S / 2 + 'px';
      st.style.top = -S / 2 + 'px';

      const core = document.createElement('div');
      core.className = 'core';
      const flag = document.createElement('div');
      flag.className = 'flag';

      st.appendChild(flag);
      st.appendChild(core);
      this.el.appendChild(st);
      this.structure = st;
    }

    // chữ nhật vật cản trong world coords
    get rect() {
      return { x: this.x - this.size / 2, y: this.y - this.size / 2, w: this.size, h: this.size, ref: this };
    }

    die(source) {
      super.die(source);
      TS.FX.explosion(this.scene, this.x, this.y, 3.2);
      TS.FX.explosion(this.scene, this.x - 40, this.y + 30, 1.8);
      TS.FX.explosion(this.scene, this.x + 45, this.y - 25, 1.8);
      this.el.classList.add('ruined');
      if (this.scene.onBaseDestroyed) this.scene.onBaseDestroyed(this, source);
    }
  };

  TS.PlayerBase = class PlayerBase extends TS.Base {
    constructor(scene, x, y, opts = {}) {
      super(scene, x, y, 'player', Object.assign({ hp: 450 }, opts));
    }
  };

  TS.EnemyBase = class EnemyBase extends TS.Base {
    constructor(scene, x, y, opts = {}) {
      super(scene, x, y, 'enemy', Object.assign({ hp: 600, size: 170 }, opts));
    }
  };
})();
