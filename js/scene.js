/* ============================================================
   Scene + SceneManager.
   - Mỗi scene tự xây DOM của mình trong scene-root (world + hud)
   - SceneManager đăng ký scene theo tên, switchTo() thay scene:
     unmount scene cũ (hủy listener, dọn DOM) rồi mount scene mới.
   - Scene cho 3 API để entity dùng: addEntity, attackTargets,
     solidRects.
   ============================================================ */
(function () {
  'use strict';
  const TS = (window.TS = window.TS || {});

  TS.Scene = class Scene {
    constructor(game, name) {
      this.game = game;
      this.name = name;
      this.entities = [];
      this.root = document.createElement('div');
      this.root.className = 'scene-root';
      this.world = null;   // scene có map sẽ gán world div
      this.worldW = 0;     // 0 = scene không có world (stub...)
      this.worldH = 0;
      this.time = 0;       // thời gian đã chơi của scene này
      this._listeners = [];
      this._cleanupCounter = 0;
    }

    mount(container) { container.appendChild(this.root); }

    unmount() {
      for (const [target, type, fn] of this._listeners) target.removeEventListener(type, fn);
      this._listeners = [];
      for (const e of this.entities) e.destroy();
      this.entities = [];
      this.root.remove();
    }

    listen(target, type, fn) {
      target.addEventListener(type, fn);
      this._listeners.push([target, type, fn]);
    }

    addEntity(e) {
      this.entities.push(e);
      e.mount(this.world || this.root);
      return e;
    }

    update(dt) {
      this.time += dt;
      const snapshot = this.entities.slice(); // đạn bắn ra trong frame này update từ frame sau
      for (const e of snapshot) if (!e.dead) e.update(dt);

      // entity chết mà không giữ xác (đạn...) => dọn DOM ngay
      for (const e of this.entities) {
        if (e.dead && !e.keepOnDeath && !e._destroyed) {
          e._destroyed = true;
          e.destroy();
        }
      }
      // dọn mảng định kỳ cho nhẹ
      if (++this._cleanupCounter >= 120) {
        this.entities = this.entities.filter((e) => !e._destroyed);
        this._cleanupCounter = 0;
      }
    }

    /* ——— API cho đạn / collision ——— */

    attackTargets(team) {
      return this.entities.filter((e) => !e.dead && e.team && e.team !== team && e.hp != null);
    }

    solidRects() { return []; } // scene có map override

    onResize() {}
  };

  TS.SceneManager = class SceneManager {
    constructor(game, container) {
      this.game = game;
      this.container = container;
      this.current = null;
      this.registry = new Map();
    }

    register(name, cls) { this.registry.set(name, cls); }

    switchTo(name, params) {
      if (this.current) this.current.unmount();
      this.game.input.reset();
      const Cls = this.registry.get(name);
      if (!Cls) throw new Error('Scene chưa đăng ký: ' + name);
      this.current = new Cls(this.game, name);
      this.current.mount(this.container);
      if (this.current.onEnter) this.current.onEnter(params);
      return this.current;
    }
  };
})();
