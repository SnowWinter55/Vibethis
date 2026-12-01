/* ============================================================
   Scene 2 — STUB. Chưa định nghĩa, chờ định hướng sau.
   Muốn thay thật: viết lớp mới kế thừa TS.Scene rồi đổi đăng
   ký trong main.js.
   ============================================================ */
(function () {
  'use strict';
  const TS = window.TS;

  TS.StubScene2 = class StubScene2 extends TS.Scene {
    mount(container) {
      super.mount(container);
      const wrap = document.createElement('div');
      wrap.className = 'stub-wrap';
      wrap.innerHTML = `
        <div class="stub-card">
          <div class="stub-badge">SCENE 2 / 4 — STUB</div>
          <h1>Scene 2</h1>
          <p>Scene này chưa được định nghĩa. Khung Scene + SceneManager đã sẵn sàng —
             khi có định hướng cụ thể, chỉ cần viết lớp kế thừa <code>TS.Scene</code>
             và đăng ký lại trong <code>main.js</code>.</p>
          <div class="stub-nav">
            <button class="btn primary" data-goto="levelPlayer">▶ Vào LevelPlayer</button>
            <button class="btn" data-goto="stub3">Scene 3 →</button>
          </div>
        </div>`;
      this.root.appendChild(wrap);
      this.listen(wrap, 'click', (e) => {
        const btn = e.target.closest('button[data-goto]');
        if (btn) this.game.sm.switchTo(btn.dataset.goto);
      });
    }
  };
})();
