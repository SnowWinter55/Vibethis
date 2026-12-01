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
        this.x += vx * this.moveSpeed * dt;
        this.y += vy * this.moveSpeed * dt;
        this.el.classList.add('moving');
        // hull xoay mượt về hướng đang di chuyển
        const want = Math.atan2(vy, vx);
        const diff = TS.angleDiff(want, this.hullAngle);
        this.hullAngle += TS.clamp(diff, -this.turnSpeed * dt, this.turnSpeed * dt);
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
          TS.TurretSpecs.scatter,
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
    }
  };
})();
