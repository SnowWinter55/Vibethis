/* ============================================================
   main.js — bootstrap: khởi tạo input, đăng ký scene, chạy
   vòng lặp requestAnimationFrame, dựng panel dev chuyển scene.
   ============================================================ */
(function () {
  'use strict';
  const TS = window.TS;

  TS.game = {
    input: new TS.Input(),
    sm: null,
  };

  const container = document.getElementById('app');
  const sm = new TS.SceneManager(TS.game, container);
  TS.game.sm = sm;

  sm.register('menu', TS.MenuScene);
  sm.register('research', TS.ResearchScene);
  sm.register('levelPlayer', TS.LevelPlayerScene);
  sm.register('stub2', TS.StubScene2);
  sm.register('stub3', TS.StubScene3);
  sm.register('stub4', TS.StubScene4);

  // panel dev chuyển scene
  const dev = document.createElement('div');
  dev.className = 'dev-scenes';
  dev.innerHTML =
    '<span class="dev-label">SCENES</span>' +
    ['menu', 'research', 'levelPlayer', 'stub2']
      .map((n) => `<button data-scene="${n}">${n}</button>`)
      .join('');
  document.body.appendChild(dev);
  dev.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-scene]');
    if (btn) { btn.blur(); sm.switchTo(btn.dataset.scene); }
  });

  sm.switchTo('menu');

  // ——— vòng lặp chính ———
  let last = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (sm.current) sm.current.update(dt);
    TS.game.input.endFrame();
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);

  window.addEventListener('resize', () => {
    if (sm.current && sm.current.onResize) sm.current.onResize();
  });
})();
