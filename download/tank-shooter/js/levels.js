/* ============================================================
   Level + Stage — mỗi level gồm 1..n stage đánh tuần tự.
   - Mục tiêu mỗi stage: phá căn cứ địch của stage đó.
   - Base vỡ → xe địch của stage nổ theo → sang stage kế (xe
     người chơi giữ nguyên máu/đạn/đồ).
   - Hết stage cuối → hoàn thành level → thưởng Metal alloy +
     materials + upgrade points + blueprint (công thức rough,
     user sẽ tự balance sau).
   Thêm level mới: push vào TS.LEVELS — Menu tự list.
   ============================================================ */
(function () {
  'use strict';
  const TS = (window.TS = window.TS || {});

  TS.Stage = class Stage {
    constructor(def) {
      Object.assign(this, def); // { title, baseHp, enemies: [{ kind, x, y, opts }] }
    }
  };

  TS.Level = class Level {
    constructor(def) {
      Object.assign(this, def); // { id, name, desc, stages: [...] , locked }
      this.stages = def.stages.map((s) => new TS.Stage(s));
    }

    stageCount() { return this.stages.length; }

    /* công thức thưởng (thô — cân bằng sau):
       alloy     = 60 × số stage + 4 × số xe địch đã hạ
       materials = 2 × số stage (nguồn stub)
       upoints   = 1 + số stage */
    reward(kills) {
      const n = this.stageCount();
      return {
        alloy: 60 * n + 4 * kills,
        materials: 2 * n,
        upgradePoints: 1 + n,
      };
    }
  };

  /* kind: 'guard' | 'push' | 'tesla' | 'trapper' | 'homing' | 'liner' */
  TS.LEVELS = [
    new TS.Level({
      id: 'level1',
      name: 'Thung lũng Chữ L',
      desc: 'Level mở đầu — 3 stage, mỗi stage thêm loại xe địch mới.',
      stages: [
        {
          title: 'Tiền đồn',
          baseHp: 450,
          enemies: [
            { kind: 'guard', x: 1620, y: 360, opts: { preferredDist: 300 } },
            { kind: 'guard', x: 1620, y: 940, opts: { preferredDist: 300 } },
            { kind: 'push', x: 1380, y: 650, opts: { preferredDist: 480, aggroRange: 560 } },
          ],
        },
        {
          title: 'Dòng điện & Bẫy',
          baseHp: 550,
          enemies: [
            { kind: 'guard', x: 1650, y: 300, opts: { preferredDist: 300 } },
            { kind: 'tesla', x: 1300, y: 240, opts: { mode: 'guard', anchor: { x: 1300, y: 240 }, preferredDist: 340 } },
            { kind: 'trapper', x: 1500, y: 980, opts: { mode: 'guard', anchor: { x: 1500, y: 980 }, preferredDist: 380 } },
            { kind: 'guard', x: 1750, y: 980, opts: { preferredDist: 300 } },
          ],
        },
        {
          title: 'Ác mộng thép',
          baseHp: 700,
          enemies: [
            { kind: 'homing', x: 1350, y: 250, opts: { mode: 'guard', anchor: { x: 1350, y: 250 }, preferredDist: 420 } },
            { kind: 'liner', x: 1950, y: 650, opts: { anchor: { x: 1950, y: 650 } } },
            { kind: 'guard', x: 1700, y: 900, opts: { preferredDist: 300 } },
            { kind: 'tesla', x: 1560, y: 620, opts: { mode: 'guard', anchor: { x: 1560, y: 620 }, preferredDist: 340 } },
            { kind: 'push', x: 1600, y: 1050, opts: { preferredDist: 480, aggroRange: 560 } },
          ],
        },
      ],
    }),

    // ——— stub các level sau ———
    new TS.Level({
      id: 'level2',
      name: 'Công trường Rỉ Sét',
      desc: 'Sẽ mở sau (stub).',
      locked: true,
      stages: [{ title: 'stub', baseHp: 500, enemies: [] }],
    }),
    new TS.Level({
      id: 'level3',
      name: 'Nhà máy Verdict',
      desc: 'Sẽ mở sau (stub) — boss cấp level.',
      locked: true,
      stages: [{ title: 'stub', baseHp: 500, enemies: [] }],
    }),
  ];

  TS.levelById = (id) => TS.LEVELS.find((l) => l.id === id) || TS.LEVELS[0];

  /* rút thăm blueprint khi hoàn thành level: common 70 / uncommon 25 / rare 5 */
  TS.rollBlueprint = () => {
    const r = Math.random() * 100;
    if (r < 70) return 'common';
    if (r < 95) return 'uncommon';
    return 'rare';
  };
})();
