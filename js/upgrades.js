/* ============================================================
   Upgrade turret trong trận (tab Turret của shop).
   Mỗi turret ally có 3 upgrade. Mỗi upgrade:
   - softCap : số cấp mua được bằng gold/điểm trong trận mặc định
   - hardCap : trần tuyệt đối — phần vượt softCap chỉ mở được qua
     node research "Max ... Gold Upgrade" (node3 của nhánh turret)
   - val(lvl): bảng giá trị theo cấp — giá trị TẠI cấp đó
   - apply(st, lvl): cộng vào stats của viên đạn khi computeStats
   Thêm turret mới → thêm spec (ally:true) + mảng upgrade ở đây.
   ============================================================ */
(function () {
  'use strict';
  const TS = (window.TS = window.TS || {});

  const DEG = Math.PI / 180;

  const DEFS = {
    cannon: [
      {
        id: 'dmg', name: 'Bullet Dmg', goldBase: 55,
        desc: (l) => `+${[8, 10, 12][Math.min(l, 3) - 1]} sát thương/viên`,
        softCap: 3, hardCap: 10,
        apply(st, lvl) { st.damage += [8, 10, 12][Math.min(lvl, 3) - 1]; },
      },
      {
        id: 'spd', name: 'Bullet Spd', goldBase: 70,
        desc: (l) => `Tốc đạn ${[140, 180, 220, 260, 300][Math.min(l, 5) - 1]}%`,
        softCap: 3, hardCap: 5,
        apply(st, lvl) { st.speed *= [1.4, 1.8, 2.2, 2.6, 3.0][Math.min(lvl, 5) - 1]; },
      },
      {
        id: 'explosive', name: 'Extra Explosive', goldBase: 65,
        desc: (l) => `${[2.5, 5, 7.5][Math.min(l, 3) - 1]}% phát nổ, lan ${[35, 40, 45][Math.min(l, 3) - 1]}% dmg`,
        softCap: 3, hardCap: 10,
        apply(st, lvl) {
          st.explosiveChance = [0.025, 0.05, 0.075][Math.min(lvl, 3) - 1];
          st.explosivePct = [0.35, 0.40, 0.45][Math.min(lvl, 3) - 1];
        },
      },
    ],

    autocannon: [
      {
        id: 'wrath', name: 'Piercing Wrath', goldBase: 60,
        desc: (l) => `Trọng kích ${[30, 35, 40][Math.min(l, 3) - 1]}% · xuyên ${[40, 45, 50][Math.min(l, 3) - 1]}% khi trọng kích`,
        softCap: 3, hardCap: 10,
        apply(st, lvl) {
          st.crit = [0.30, 0.35, 0.40][Math.min(lvl, 3) - 1];
          st.pierce = [0.40, 0.45, 0.50][Math.min(lvl, 3) - 1];
        },
      },
      {
        id: 'brutal', name: 'Piercing Brutal', goldBase: 70,
        desc: (l) => `Crit ${[240, 280, 320][Math.min(l, 3) - 1]}% · ricochet ${[3.5, 7, 10.5][Math.min(l, 3) - 1]}%`,
        softCap: 3, hardCap: 10,
        apply(st, lvl) {
          st.critMult = [2.4, 2.8, 3.2][Math.min(lvl, 3) - 1];
          st.ricochet = [0.035, 0.07, 0.105][Math.min(lvl, 3) - 1];
        },
      },
      {
        id: 'infernal', name: 'Piercing Infernal', goldBase: 80,
        desc: (l) => `Crit: [Hỏa hoạn] ${[3, 3.5, 4][Math.min(l, 3) - 1]}s + [Xuyên phá] ${[6, 6.5, 7][Math.min(l, 3) - 1]}s`,
        softCap: 3, hardCap: 10,
        apply(st, lvl) {
          st.fireDur = [3, 3.5, 4][Math.min(lvl, 3) - 1];
          st.piercedDur = [6, 6.5, 7][Math.min(lvl, 3) - 1];
        },
      },
    ],

    buckshot: [
      {
        id: 'accuracy', name: 'Improved Accuracy', goldBase: 55,
        desc: (l) => `Spread −${[4, 6, 8][Math.min(l, 3) - 1]}° · +${[1, 2, 3][Math.min(l, 3) - 1]} viên`,
        softCap: 3, hardCap: 5,
        apply(st, lvl, turret) {
          const cut = [4, 6, 8][Math.min(lvl, 3) - 1] * DEG;
          st.spread = Math.max(0.05, turret.spec.spread - cut);
          st.pellets = turret.spec.pellets + [1, 2, 3][Math.min(lvl, 3) - 1];
        },
      },
      {
        id: 'barrel', name: 'Improved Barrel', goldBase: 65,
        desc: (l) => `Muzzle & life ×${[1.3, 1.5, 1.7][Math.min(l, 3) - 1]}`,
        softCap: 3, hardCap: 7,
        apply(st, lvl) {
          const f = [1.3, 1.5, 1.7][Math.min(lvl, 3) - 1];
          st.speed *= f;
          st.life *= f;
        },
      },
      {
        id: 'madness', name: 'Improved Madness', goldBase: 60,
        desc: (l) => `+${[4, 9, 14][Math.min(l, 3) - 1]} sát thương/viên`,
        softCap: 3, hardCap: 10,
        apply(st, lvl) { st.damage += [4, 9, 14][Math.min(lvl, 3) - 1]; },
      },
    ],
  };

  // gán specId cho từng def + danh sách theo turret
  TS.TurretUpgrades = {};
  for (const specId in DEFS) {
    TS.TurretUpgrades[specId] = DEFS[specId].map((d) => Object.assign({ specId }, d));
  }

  // cap gold-upgrade trong trận = softCap + số node research đã nâng
  TS.upgradeCap = (def) =>
    Math.min(def.hardCap, def.softCap + TS.Profile.researchLvl(`cap.${def.specId}.${def.id}`));

  // giá gold cho lần nâng kế tiếp (nextLvl là cấp SAU khi nâng, bắt đầu từ 1)
  TS.upgradeGoldCost = (def, nextLvl) =>
    Math.round((def.goldBase * (1 + 0.85 * (nextLvl - 1))) / 5) * 5;

  /* ——— mua nâng cấp trong trận ———
     Có Upgrade Point → miễn phí (tiêu 1 điểm); không thì trả gold.
     Trả về { ok, msg } để shop hiển thị. */
  TS.buyTurretUpgrade = (player, def) => {
    const turret = player.turrets.find((t) => t.spec.id === def.specId);
    if (!turret) return { ok: false, msg: 'Không có turret này!' };
    const cur = turret.upgrades[def.id] || 0;
    const cap = TS.upgradeCap(def);
    if (cur >= cap) return { ok: false, msg: 'Đã đạt trần (nâng bằng research)' };
    const nextLvl = cur + 1;
    if (player.upgradePoints > 0) {
      player.upgradePoints--;
      turret.upgrades[def.id] = nextLvl;
      return { ok: true, msg: `Nâng ${def.name} bằng Điểm nâng cấp (Lv ${nextLvl})` };
    }
    const cost = TS.upgradeGoldCost(def, nextLvl);
    if (player.gold < cost) return { ok: false, msg: 'Không đủ vàng' };
    player.gold -= cost;
    turret.upgrades[def.id] = nextLvl;
    return { ok: true, msg: `Nâng ${def.name} → Lv ${nextLvl}` };
  };
})();
