/* ============================================================
   Scene 3 — STUB. Chưa định nghĩa, chờ định hướng sau.
   ============================================================ */
(function () {
  'use strict';
  const TS = window.TS;

  TS.StubScene3 = class StubScene3 extends TS.Scene {
    mount(container) {
      super.mount(container);
      const wrap = document.createElement('div');
      wrap.className = 'stub-wrap';
      wrap.innerHTML = `
        <div class="stub-card">
          <div class="stub-badge">SCENE 3 / 4 — STUB</div>
          <h1>Scene 3</h1>
          <p>Scene này chưa được định nghĩa. Khung Scene + SceneManager đã sẵn sàng —
             khi có định hướng cụ thể, chỉ cần viết lớp kế thừa <code>TS.Scene</code>
             và đăng ký lại trong <code>main.js</code>.</p>
          <div class="stub-nav">
            <button class="btn" data-goto="stub2">← Scene 2</button>
            <button class="btn primary" data-goto="levelPlayer">▶ Vào LevelPlayer</button>
            <button class="btn" data-goto="stub4">Scene 4 →</button>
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
