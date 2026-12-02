/* ============================================================
   Scene — RESEARCH TREE (v3). Root [1] ở GIỮA canvas, 4 nhánh
   tỏa 4 hướng = 4 category:
   - TOP  Tank-up (characteristic): chain dọc USustain → UPierce
          → UCrit; mỗi node2 có node3 tỏa hai bên (row top);
          node3 phải kéo tiếp node4 sang phải.
   - RIGHT Turrets: chain ngang cannon → autocannon → buckshot;
          mỗi node2 có stub trên + 3 node cap nối xuống theo
          ---+---; cap giữa kéo node4 (dmg riêng turret) xuống.
   - BOTTOM Universal: chain dọc UEconomy → UField → UStart;
          node3 tỏa hai bên (row bottom); node4 kéo ngang/xuống.
   - LEFT Specialized: chain ngang trái USpecialized; 3 node3
          gamemode stub (Boss Hunt / Survival / Convoy).
   Node là ô VUÔNG có art SVG (node4 nhỏ hơn, tím). Click node →
   sidebar phải: tên, lvl/max, effect hiện tại & kế tiếp, yêu
   cầu (metal alloy + turret blueprint), nút Nâng + nút Nâng
   bằng Verdict ×1 (xám khi không sở hữu).
   ============================================================ */
(function () {
  'use strict';
  const TS = window.TS;

  /* ---------- art SVG cho từng loại node ---------- */
  const ART = {
    tank: '<svg viewBox="0 0 24 24"><rect x="3" y="17" width="18" height="3" rx="1.5" fill="currentColor" opacity=".8"/><rect x="5" y="9" width="14" height="7" rx="2" fill="currentColor"/><rect x="9" y="5.5" width="7" height="4.5" rx="1.5" fill="currentColor"/><rect x="15.5" y="6.8" width="7" height="2" rx="1" fill="currentColor"/></svg>',
    cannon: '<svg viewBox="0 0 24 24"><circle cx="8" cy="13" r="5" fill="currentColor"/><rect x="11" y="11" width="11" height="3.5" rx="1.2" fill="currentColor"/><rect x="20" y="10" width="2" height="5.5" rx="1" fill="currentColor"/></svg>',
    mg: '<svg viewBox="0 0 24 24"><circle cx="7" cy="13" r="4.5" fill="currentColor"/><rect x="10" y="11.5" width="9" height="2.6" rx="1" fill="currentColor"/><rect x="10" y="15" width="6" height="2" rx="1" fill="currentColor" opacity=".7"/><circle cx="5.5" cy="6.5" r="2.6" fill="currentColor" opacity=".85"/></svg>',
    buck: '<svg viewBox="0 0 24 24"><circle cx="7" cy="12.5" r="5" fill="currentColor"/><rect x="10.5" y="7.5" width="10" height="2.8" rx="1" fill="currentColor"/><rect x="10.5" y="14" width="10" height="2.8" rx="1" fill="currentColor"/></svg>',
    cap: '<svg viewBox="0 0 24 24"><path d="M12 4 L18 11 H14.5 V20 H9.5 V11 H6 Z" fill="currentColor"/></svg>',
    heart: '<svg viewBox="0 0 24 24"><path d="M12 20 C5 14 3.5 10 5.5 7 C7.2 4.7 10.4 5 12 7.6 C13.6 5 16.8 4.7 18.5 7 C20.5 10 19 14 12 20 Z" fill="currentColor"/></svg>',
    shield: '<svg viewBox="0 0 24 24"><path d="M12 3 L19 6 V12 C19 17 15.8 19.8 12 21 C8.2 19.8 5 17 5 12 V6 Z" fill="currentColor"/></svg>',
    dist: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3" fill="currentColor"/><path d="M12 9 V4 M12 15 V20 M9 12 H4 M15 12 H20" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>',
    pierce: '<svg viewBox="0 0 24 24"><path d="M4 12 H16" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/><path d="M14 8 L20 12 L14 16 Z" fill="currentColor"/><rect x="6" y="6" width="3" height="12" rx="1" fill="currentColor" opacity=".55"/></svg>',
    crit: '<svg viewBox="0 0 24 24"><path d="M12 3 L14 9.5 L21 10 L16 14.3 L17.7 21 L12 17.2 L6.3 21 L8 14.3 L3 10 L10 9.5 Z" fill="currentColor"/></svg>',
    star: '<svg viewBox="0 0 24 24"><path d="M12 2 L14.4 8 L21 8.6 L16 13 L17.6 20 L12 16.4 L6.4 20 L8 13 L3 8.6 L9.6 8 Z" fill="currentColor"/></svg>',
    quest: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="3.2" fill="currentColor"/></svg>',
    alloy: '<svg viewBox="0 0 24 24"><path d="M12 3 L20 8 V16 L12 21 L4 16 V8 Z" fill="currentColor" opacity=".9"/></svg>',
    bp: '<svg viewBox="0 0 24 24"><rect x="5" y="4" width="14" height="17" rx="2" fill="currentColor"/><path d="M9 9 H15 M9 12.5 H15 M9 16 H12.5" stroke="#0b0f0b" stroke-width="1.8" stroke-linecap="round"/></svg>',
    verdict: '<svg viewBox="0 0 24 24"><path d="M12 2 L15 8 L21.5 8.8 L16.7 13.4 L18 20 L12 16.6 L6 20 L7.3 13.4 L2.5 8.8 L9 8 Z" fill="currentColor"/></svg>',
    coin: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5" fill="currentColor"/><circle cx="12" cy="12" r="5.5" fill="none" stroke="#0b0f0b" stroke-width="1.6"/><path d="M12 8.5 V15.5 M9.8 10.2 H13.4 A1.6 1.6 0 0 1 13.4 13.4 H10.6 A1.6 1.6 0 0 0 10.6 16.6 H14.6" stroke="#0b0f0b" stroke-width="1.5" fill="none" stroke-linecap="round"/></svg>',
  };
  const art = (k) => ART[k] || ART.quest;

  /* ---------- dựng node layout mỗi lần mở scene ---------- */
  function buildNodes() {
    const NODES = [];
    const add = (o) => { NODES.push(o); return o; };

    // ——— ROOT: giữa canvas ———
    add({
      id: 'root', parent: null, name: 'Novice Player', art: 'tank', tier: 'root',
      x: 800, y: 560, maxLvl: 1, lvl: 1,
      effect: (lvl) => lvl > 0 ? 'Unlock Novice tank — special: Arsenal (mọi turret ally)' : '',
      effectsAll: ['Unlock Novice tank', 'Dùng được mọi turret ally qua turretList'],
    });

    /* ==================================================
       TOP — TANK UP (characteristic): chain dọc lên
       ================================================== */
    add({
      id: 'u.sustain', parent: 'root', dir: 'up', name: 'USustain', art: 'heart', tier: '2',
      x: 800, y: 420, maxLvl: 1, lvl: 1,
      effect: () => 'Nhánh bền vững — HP và chốt chặn', effectsAll: ['Mở UHP / UShielding'],
    });
    add({
      id: 'u.pierce', parent: 'u.sustain', dir: 'up', name: 'UPierce', art: 'pierce', tier: '2',
      x: 800, y: 280, maxLvl: 1, lvl: 1,
      effect: () => 'Nhánh xuyên phá chung mọi đạn', effectsAll: ['Mở node xuyên phá'],
    });
    add({
      id: 'u.crit', parent: 'u.pierce', dir: 'up', name: 'UCrit', art: 'crit', tier: '2',
      x: 800, y: 140, maxLvl: 1, lvl: 1,
      effect: () => 'Nhánh trọng kích chung', effectsAll: ['Mở node trọng kích'],
    });
    add({
      id: 'u.hp', parent: 'u.sustain', row: 'top', name: 'UHP', art: 'heart', tier: '3',
      x: 690, y: 340, maxLvl: 10, researchKey: 'u.hp', costBase: 60, costStep: 45,
      effect: (lvl) => lvl > 0 ? `+${lvl * 3}% HP cơ bản (áp ván mới)` : '+3% HP cơ bản mỗi cấp',
      effectsAll: ['+3%/cấp HP cơ bản — tối đa +30%'],
    });
    add({
      id: 'u.shielding', parent: 'u.sustain', row: 'top', name: 'UShielding', art: 'shield', tier: '3',
      x: 910, y: 340, maxLvl: 4, researchKey: 'u.shielding', costBase: 90, costStep: 70,
      effect: (lvl) => lvl > 0 ? `Nhận ${lvl} chốt chặn (áp ván mới)` : 'Nhận 1 chốt chặn mỗi cấp',
      effectsAll: ['Chốt chặn chặn đúng 1 lần sát thương vượt ngưỡng'],
    });
    add({
      id: 'u.distributor', parent: 'u.shielding', dir: 'right', name: 'UShieldingDistributor', art: 'dist', tier: '4 stub',
      x: 1020, y: 340, stub: true,
      effect: () => 'Phân bổ vị trí chốt chặn — sắp ra mắt', effectsAll: ['Sắp ra mắt'],
    });
    add({
      id: 'u.pierce.deep', parent: 'u.pierce', row: 'top', name: 'UDeepPierce', art: 'pierce', tier: '3',
      x: 690, y: 200, maxLvl: 3, researchKey: 'u.pierce.deep', costBase: 80, costStep: 60,
      effect: (lvl) => lvl > 0 ? `Phát THƯỜNG có +${lvl * 10}% cơ hội xuyên mục tiêu` : 'Phát thường +10%/cấp cơ hội xuyên',
      effectsAll: ['Áp mọi turret người chơi — không cần trọng kích'],
    });
    add({
      id: 'u.pierce.sharp', parent: 'u.pierce', row: 'top', name: 'USharpRounds', art: 'star', tier: '3',
      x: 910, y: 200, maxLvl: 5, researchKey: 'u.pierce.sharp', costBase: 70, costStep: 55,
      effect: (lvl) => lvl > 0 ? `+${lvl * 4}% sát thương mọi đạn người chơi` : '+4% sát thương đạn chung mỗi cấp',
      effectsAll: ['Nhân vào mọi turret, mọi phát bắn'],
    });
    add({
      id: 'u.pierce.break', parent: 'u.pierce.sharp', dir: 'right', name: 'UArmorBreak', art: 'quest', tier: '4 stub',
      x: 1020, y: 200, stub: true,
      effect: () => 'Đạn bỏ qua % giáp địch — sắp ra mắt', effectsAll: ['Sắp ra mắt'],
    });
    add({
      id: 'u.crit.edge', parent: 'u.crit', row: 'top', name: 'UCritEdge', art: 'crit', tier: '3',
      x: 690, y: 60, maxLvl: 4, researchKey: 'u.crit.edge', costBase: 90, costStep: 70,
      effect: (lvl) => lvl > 0 ? `+${lvl * 5}% tỉ lệ trọng kích chung` : '+5% tỉ lệ trọng kích mỗi cấp',
      effectsAll: ['Cộng vào tỉ lệ crit của mọi turret'],
    });
    add({
      id: 'u.crit.fire', parent: 'u.crit', row: 'top', name: 'UFireEdge', art: 'star', tier: '3',
      x: 910, y: 60, maxLvl: 4, researchKey: 'u.crit.fire', costBase: 90, costStep: 70,
      effect: (lvl) => lvl > 0 ? `Phát thường +${lvl * 8}% cơ hội [Hỏa hoạn]` : 'Phát thường +8%/cấp cơ hội hỏa hoạn',
      effectsAll: ['Chỉ với turret đã research nâng [Hỏa hoạn] trong shop'],
    });
    add({
      id: 'u.crit.dmg', parent: 'u.crit.fire', dir: 'right', name: 'UCritDmg', art: 'star', tier: '4',
      x: 1020, y: 60, maxLvl: 3, researchKey: 'u.crit.dmg', costBase: 120, costStep: 90,
      effect: (lvl) => lvl > 0 ? `Hệ số trọng kích ${(2 + 0.25 * lvl).toFixed(2)}× (mặc định 2.0×)` : 'Hệ số trọng kích +0.25 mỗi cấp',
      effectsAll: ['Sát thương một cú trọng kích của mọi turret'],
    });

    /* ==================================================
       RIGHT — TURRETS: chain ngang phải
       ================================================== */
    const specs = TS.getAllyTurretSpecs();
    const node4Name = { cannon: 'UHeavyBore', autocannon: 'URapidTune', buckshot: 'UPelletPolish' };
    specs.forEach((spec, idx) => {
      const x2 = 1080 + idx * 280;
      add({
        id: `t.${spec.id}`, parent: idx === 0 ? 'root' : `t.${specs[idx - 1].id}`, dir: 'right',
        name: spec.name, art: spec.id === 'cannon' ? 'cannon' : spec.id === 'autocannon' ? 'mg' : 'buck',
        tier: '2', x: x2, y: 560, maxLvl: 1, lvl: 1,
        effect: () => `Nhánh ${spec.name} — cap trong trận + tinh chỉnh đạn`,
        effectsAll: ['Nâng trần gold-upgrade của từng upgrade'],
      });
      add({
        id: `s.${spec.id}`, parent: `t.${spec.id}`, row: 'top', name: '???', art: 'quest', tier: '3 stub',
        x: x2, y: 445, stub: true,
        effect: () => 'Unlock characteristic / phản ứng sát thương — sắp ra mắt',
        effectsAll: ['Sắp ra mắt'],
      });
      const defs = TS.TurretUpgrades[spec.id] || [];
      defs.forEach((def, i) => {
        add({
          id: `cap.${spec.id}.${def.id}`, parent: `t.${spec.id}`, row: 'bottom',
          name: def.name, art: 'cap', tier: '3',
          x: x2 + (i - 1) * 95, y: 700, maxLvl: def.hardCap - def.softCap,
          researchKey: `cap.${spec.id}.${def.id}`,
          costBase: 70, costStep: 50,
          effect: (lvl) => lvl > 0
            ? `Trần nâng trong trận ${def.name}: ${def.softCap + lvl}/${def.hardCap}`
            : `+1 trần nâng trong trận cho ${def.name}`,
          effectsAll: [`Mỗi cấp: trần gold-upgrade ${def.name} +1 (tối đa ${def.hardCap})`],
        });
      });
      // node4: tinh chỉnh sát thương riêng turret — kéo xuống từ cap giữa
      const midDef = defs[Math.floor(defs.length / 2)] || { id: 'dmg' };
      add({
        id: `t.dmg.${spec.id}`, parent: `cap.${spec.id}.${midDef.id}`, dir: 'down',
        name: node4Name[spec.id] || 'UTune', art: 'star', tier: '4',
        x: x2, y: 785, maxLvl: 4, researchKey: `t.dmg.${spec.id}`, costBase: 100, costStep: 80,
        effect: (lvl) => lvl > 0 ? `${spec.name}: +${lvl * 6}% sát thương đạn` : `+6% sát thương đạn ${spec.name} mỗi cấp`,
        effectsAll: ['Chỉ áp cho turret này — nhân cả trọng kích'],
      });
    });

    /* ==================================================
       BOTTOM — UNIVERSAL: chain dọc xuống
       ================================================== */
    add({
      id: 'u.economy', parent: 'root', dir: 'down', name: 'UEconomy', art: 'alloy', tier: '2',
      x: 800, y: 680, maxLvl: 1, lvl: 1,
      effect: () => 'Nhánh kinh tế — alloy từ chiến trường', effectsAll: ['Mở node alloy'],
    });
    add({
      id: 'u.alloy.win', parent: 'u.economy', row: 'bottom', name: 'UAlloyWin', art: 'alloy', tier: '3',
      x: 690, y: 780, maxLvl: 5, researchKey: 'u.alloy.win', costBase: 80, costStep: 60,
      effect: (lvl) => lvl > 0 ? `Thắng level: +${lvl * 10}% Metal alloy thưởng` : 'Thắng level +10%/cấp Metal alloy',
      effectsAll: ['Nhân cả daily buff ×2 nếu có'],
    });
    add({
      id: 'u.alloy.kill', parent: 'u.economy', row: 'bottom', name: 'UAlloyKill', art: 'alloy', tier: '3',
      x: 930, y: 780, maxLvl: 5, researchKey: 'u.alloy.kill', costBase: 80, costStep: 60,
      effect: (lvl) => lvl > 0 ? `Hạ xe địch: +${lvl * 2} Metal alloy` : 'Hạ xe địch +2 Metal alloy mỗi cấp',
      effectsAll: ['Nhận cả khi THẤT BẠI (tiêu chí kill)'],
    });
    add({
      id: 'u.gold.pickup', parent: 'u.economy', dir: 'right', name: 'UGoldPickup', art: 'coin', tier: '4',
      x: 890, y: 680, maxLvl: 5, researchKey: 'u.gold.pickup', costBase: 100, costStep: 70,
      effect: (lvl) => lvl > 0 ? `Gold nhặt được +${lvl * 10}% giá trị` : 'Gold nhặt được +10%/cấp giá trị',
      effectsAll: ['Xu từ xe địch / thùng gỗ vỡ'],
    });
    add({
      id: 'u.gold.kill', parent: 'u.alloy.win', dir: 'left', name: 'UGoldKill', art: 'coin', tier: '4',
      x: 580, y: 780, maxLvl: 5, researchKey: 'u.gold.kill', costBase: 100, costStep: 70,
      effect: (lvl) => lvl > 0 ? `Hạ xe địch: +${lvl * 2} vàng trong trận` : 'Hạ xe địch +2 vàng mỗi cấp (trong trận)',
      effectsAll: ['Vàng trận — dùng nâng cấp gold trong shop trận'],
    });
    add({
      id: 'u.field', parent: 'u.economy', dir: 'down', name: 'UField', art: 'heart', tier: '2',
      x: 800, y: 800, maxLvl: 1, lvl: 1,
      effect: () => 'Nhánh trụ trận — hồi phục qua stage', effectsAll: ['Mở node hồi phục / mạng'],
    });
    add({
      id: 'u.hp.replenish', parent: 'u.field', row: 'bottom', name: 'UHpReplenish', art: 'heart', tier: '3',
      x: 690, y: 900, maxLvl: 3, researchKey: 'u.hp.replenish', costBase: 90, costStep: 70,
      effect: (lvl) => lvl > 0 ? `Qua stage: hồi ${lvl * 25}% HP tối đa cho xe` : 'Qua stage hồi 25% HP mỗi cấp',
      effectsAll: ['Áp khi base địch stage vừa vỡ, xe còn sống'],
    });
    add({
      id: 'u.shield.replenish', parent: 'u.field', row: 'bottom', name: 'UShieldReplenish', art: 'shield', tier: '3',
      x: 930, y: 900, maxLvl: 3, researchKey: 'u.shield.replenish', costBase: 90, costStep: 70,
      effect: (lvl) => lvl > 0 ? `Qua stage: ${lvl * 20}% cơ hội nhận 1 chốt chặn` : 'Qua stage +20%/cấp cơ hội nhận chốt chặn',
      effectsAll: ['Cộng thêm chốt chặn của UShielding'],
    });
    add({
      id: 'u.lives', parent: 'u.hp.replenish', dir: 'left', name: 'ULives', art: 'tank', tier: '4',
      x: 580, y: 900, maxLvl: 2, researchKey: 'u.lives', costBase: 130, costStep: 100,
      effect: (lvl) => lvl > 0 ? `Xe vỡ: hồi sinh ${lvl} lần với 50% HP` : 'Xe vỡ hồi sinh 1 lần mỗi cấp (50% HP)',
      effectsAll: ['Mỗi trận — căn cứ vỡ vẫn thua ngay'],
    });
    add({
      id: 'u.start', parent: 'u.field', dir: 'down', name: 'UStart', art: 'cap', tier: '2',
      x: 800, y: 920, maxLvl: 1, lvl: 1,
      effect: () => 'Nhánh khởi đầu — lợi thế lúc mở trận', effectsAll: ['Mở node starting gold / upgrade'],
    });
    add({
      id: 'u.start.gold', parent: 'u.start', row: 'bottom', name: 'UStartingGold', art: 'coin', tier: '3',
      x: 690, y: 1020, maxLvl: 3, researchKey: 'u.start.gold', costBase: 70, costStep: 55,
      effect: (lvl) => lvl > 0 ? `Mỗi stage bắt đầu: +${lvl * 40} vàng` : 'Mỗi stage +40 vàng khởi đầu mỗi cấp',
      effectsAll: ['Cộng vào vàng trận lúc mở stage'],
    });
    add({
      id: 'u.start.up', parent: 'u.start', row: 'bottom', name: 'UStartingUpgrade', art: 'cap', tier: '3',
      x: 930, y: 1020, maxLvl: 2, researchKey: 'u.start.up', costBase: 110, costStep: 85,
      effect: (lvl) => lvl > 0 ? `Mở trận: +${lvl} Điểm nâng cấp miễn phí` : 'Mở trận +1 Điểm nâng cấp mỗi cấp',
      effectsAll: ['Điểm nâng dùng nâng turret miễn phí 1 lần'],
    });

    /* ==================================================
       LEFT — SPECIALIZED / GAMEMODES: chain ngang trái
       ================================================== */
    add({
      id: 'u.specialized', parent: 'root', dir: 'left', name: 'USpecialized', art: 'quest', tier: '2',
      x: 570, y: 560, maxLvl: 1, lvl: 1,
      effect: () => 'Nhánh chuyên sâu — chế độ chơi mới', effectsAll: ['Mở 3 gamemode (stub)'],
    });
    add({
      id: 'gm.boss', parent: 'u.specialized', row: 'bottom', name: 'GMBossHunt', art: 'quest', tier: '3 stub',
      x: 470, y: 680, stub: true,
      effect: () => 'Chế độ SĂN BOSS — đối đầu 1 boss khủng lồ, không stage — sắp ra mắt',
      effectsAll: ['Sắp ra mắt'],
    });
    add({
      id: 'gm.survival', parent: 'u.specialized', row: 'bottom', name: 'GMSurvival', art: 'quest', tier: '3 stub',
      x: 570, y: 680, stub: true,
      effect: () => 'Chế độ SINH TỒN — wave vô tận, sống càng lâu alloy càng cao — sắp ra mắt',
      effectsAll: ['Sắp ra mắt'],
    });
    add({
      id: 'gm.convoy', parent: 'u.specialized', row: 'bottom', name: 'GMConvoy', art: 'quest', tier: '3 stub',
      x: 670, y: 680, stub: true,
      effect: () => 'Chế độ HỘ TỐNG — bảo vệ xe chở hàng đến đích — sắp ra mắt',
      effectsAll: ['Sắp ra mắt'],
    });

    return NODES;
  }

  TS.ResearchScene = class ResearchScene extends TS.Scene {
    mount(container) {
      super.mount(container);
      this.nodes = buildNodes();
      this.selected = null;
      this.root.innerHTML = `
        <div class="rscene-head">
          <button class="btn" data-role="back-menu">← Menu</button>
          <b class="rscene-title">RESEARCH TREE</b>
          <div class="menu-wallet inline" data-role="wallet"></div>
        </div>
        <div class="rscene-viewport">
          <div class="rscene-tree">
            <svg class="rscene-lines" data-role="lines"></svg>
            <div data-role="nodes"></div>
          </div>
        </div>
        <aside class="rsidebar hidden" data-role="sidebar"></aside>`;

      this.root.querySelector('[data-role="back-menu"]').addEventListener('click', () => {
        this.game.sm.switchTo('menu');
      });
      this._renderNodes();
      this._renderWallet();
    }

    _node(id) { return this.nodes.find((n) => n.id === id); }

    _lvlOf(node) {
      if (node.tier === 'root' || node.tier === '2') return 1;
      return node.stub ? 0 : TS.Profile.researchLvl(node.researchKey);
    }

    _sizeOf(node) {
      if (node.tier === 'root') return 120;
      if (node.tier === '2') return 92;
      if (node.tier[0] === '4') return 64;
      return 72;
    }

    _renderNodes() {
      const wrap = this.root.querySelector('[data-role="nodes"]');
      const svg = this.root.querySelector('[data-role="lines"]');
      let lines = '';

      wrap.innerHTML = this.nodes.map((n) => {
        const lvl = this._lvlOf(n);
        const maxed = !n.stub && lvl >= n.maxLvl;
        const size = this._sizeOf(n);
        const half = size / 2;
        const t0 = n.tier[0];

        // ——— đường nối mạch ———
        if (n.parent) {
          const p = this._node(n.parent);
          const pH = this._sizeOf(p) / 2;
          if (t0 === '2') {
            // chain: nối parent → node2 theo hướng dir
            const seg = {
              up: `${p.x},${p.y - pH} ${n.x},${n.y + half}`,
              down: `${p.x},${p.y + pH} ${n.x},${n.y - half}`,
              right: `${p.x + pH},${p.y} ${n.x - half},${n.y}`,
              left: `${p.x - pH},${p.y} ${n.x + half},${n.y}`,
            }[n.dir || 'right'];
            lines += `<polyline points="${seg}" class="on"/>`;
          } else if (t0 === '3') {
            // cụm node3 quanh node2: row 'top' (---+--- đảo) / 'bottom' (---+---)
            const sibs = this.nodes.filter((s) => s.parent === p.id && s.row === n.row);
            if (sibs.length > 1 && n === sibs[0]) {
              const x0 = Math.min(...sibs.map((s) => s.x));
              const x1 = Math.max(...sibs.map((s) => s.x));
              const top = n.row === 'top';
              const jy = top
                ? (p.y - pH + n.y + half) / 2
                : (p.y + pH + n.y - half) / 2;
              lines += `<polyline points="${p.x},${top ? p.y - pH : p.y + pH} ${p.x},${jy}" class="on"/>`;
              lines += `<polyline points="${x0},${jy} ${x1},${jy}" class="on"/>`;
              for (const s of sibs) {
                const sOn = s.stub ? '' : (this._lvlOf(s) >= s.maxLvl ? 'on' : '');
                const sh = this._sizeOf(s) / 2;
                lines += `<polyline points="${s.x},${jy} ${s.x},${top ? s.y + sh : s.y - sh}" class="${sOn}"/>`;
              }
            } else if (sibs.length === 1) {
              const top = n.row === 'top';
              lines += `<polyline points="${n.x},${top ? n.y + half : n.y - half} ${p.x},${top ? p.y - pH : p.y + pH}" class="on"/>`;
            }
          } else {
            // node4: kéo tiếp từ node3 theo dir
            const seg = {
              up: `${p.x},${p.y - pH} ${n.x},${n.y + half}`,
              down: `${p.x},${p.y + pH} ${n.x},${n.y - half}`,
              right: `${p.x + pH},${p.y} ${n.x - half},${n.y}`,
              left: `${p.x - pH},${p.y} ${n.x + half},${n.y}`,
            }[n.dir || 'right'];
            const on = n.stub ? '' : (this._lvlOf(n) >= n.maxLvl ? 'on' : '');
            lines += `<polyline points="${seg}" class="${on}"/>`;
          }
        }

        const cls = [
          'rnode',
          'rnode-s' + size,
          t0 === '2' ? 'rnode-2' : '',
          t0 === '4' ? 'rnode-4' : '',
          n.tier === 'root' ? 'rnode-root' : '',
          n.tier.includes('stub') ? 'rnode-stub' : '',
          maxed ? 'maxed' : '',
          this.selected === n.id ? 'selected' : '',
        ].join(' ');

        return `
          <div class="${cls}" data-node="${n.id}"
            style="left:${n.x - half}px;top:${n.y - half}px">
            <span class="nart">${art(n.art)}</span>
            ${n.stub
              ? '<span class="rq">?</span>'
              : `<span class="rlvl">${lvl}/${n.maxLvl}</span>`}
          </div>`;
      }).join('');

      svg.setAttribute('width', '1800');
      svg.setAttribute('height', '1090');
      svg.innerHTML = lines;

      if (!this._boundClick) {
        this._boundClick = true;
        wrap.addEventListener('click', (e) => {
          const el = e.target.closest('[data-node]');
          if (el) this._select(el.dataset.node);
        });
      }
    }

    /* ---------- sidebar phải ---------- */
    _select(id) {
      const n = this._node(id);
      this.selected = id;
      this.root.querySelectorAll('[data-node]').forEach((el) =>
        el.classList.toggle('selected', el.dataset.node === id));
      const sb = this.root.querySelector('[data-role="sidebar"]');
      const lvl = this._lvlOf(n);
      const maxed = !n.stub && lvl >= n.maxLvl;
      const size = this._sizeOf(n);

      const closeHtml = '<button class="rsb-close" data-role="rsb-close">✕</button>';

      if (n.stub) {
        sb.classList.remove('hidden');
        sb.innerHTML = `
          ${closeHtml}
          <div class="rsb-art stub">${art(n.art)}</div>
          <h3>${n.name}</h3>
          <div class="rsb-lvl">Node cấp ${n.tier[0]} — SẮP RA MẮT</div>
          <div class="rsb-effects">
            <div class="eff"><span>Nội dung</span>${n.effect(0)}</div>
          </div>`;
        this._bindSidebar();
        return;
      }

      const costA = maxed ? 0 : n.costBase + n.costStep * lvl;
      const costBP = maxed ? 0 : 1 + Math.floor(lvl / 2);
      const d = TS.Profile.data;
      const canAlloy = !maxed && d.alloy >= costA && TS.Profile.blueprintCount() >= costBP;
      const canVerdict = !maxed && d.verdict >= 1;

      sb.classList.remove('hidden');
      sb.innerHTML = `
        ${closeHtml}
        <div class="rsb-art${maxed ? ' maxed' : ''}" style="--s:${Math.max(size, 84)}px">${art(n.art)}</div>
        <h3>${n.name}</h3>
        <div class="rsb-lvl">Cấp hiện tại <b>${lvl}/${n.maxLvl}</b>${maxed ? ' — TỐI ĐA' : ''}</div>
        <div class="rsb-effects">
          <div class="eff"><span>Hiện tại</span>${lvl > 0 ? n.effect(lvl) : '<em>Chưa nâng — chưa có hiệu lực</em>'}</div>
          ${!maxed ? `<div class="eff next"><span>Kế tiếp</span>${n.effect(lvl + 1)}</div>` : ''}
          ${(n.effectsAll || []).map((e) => `<div class="eff all"><span>Chung</span>${e}</div>`).join('')}
        </div>
        ${!maxed ? `
          <div class="rsb-req">
            <span class="req-label">YÊU CẦU NÂNG CẤP</span>
            <div class="req-items">
              <span class="req-item ${d.alloy < costA ? 'poor' : ''}"><i>${art('alloy')}</i>Metal alloy ×${costA}</span>
              <span class="req-item ${TS.Profile.blueprintCount() < costBP ? 'poor' : ''}"><i>${art('bp')}</i>Blueprint ×${costBP}</span>
            </div>
          </div>
          <button class="rsb-up" data-role="rsb-up" ${canAlloy ? '' : 'disabled'}>NÂNG CẤP</button>
          <button class="rsb-up verdict" data-role="rsb-upv" ${canVerdict ? '' : 'disabled'}>
            <i>${art('verdict')}</i>NÂNG BẰNG VERDICT ×1
          </button>`
        : ''}`;
      this._bindSidebar();
    }

    _bindSidebar() {
      const sb = this.root.querySelector('[data-role="sidebar"]');
      const close = sb.querySelector('[data-role="rsb-close"]');
      if (close) close.addEventListener('click', () => {
        sb.classList.add('hidden');
        this.selected = null;
        this.root.querySelectorAll('[data-node].selected').forEach((el) => el.classList.remove('selected'));
      });
      const up = sb.querySelector('[data-role="rsb-up"]');
      const upv = sb.querySelector('[data-role="rsb-upv"]');
      const node = this.selected && this._node(this.selected);
      if (up && node) up.addEventListener('click', () => this._upgrade(node, false));
      if (upv && node) upv.addEventListener('click', () => this._upgrade(node, true));
    }

    _upgrade(node, useVerdict) {
      const d = TS.Profile.data;
      const lvl = TS.Profile.researchLvl(node.researchKey);
      if (lvl >= node.maxLvl) return;
      if (useVerdict) {
        if (d.verdict < 1) return;
        d.verdict -= 1;
        TS.Profile.save();
      } else {
        const costA = node.costBase + node.costStep * lvl;
        const costBP = 1 + Math.floor(lvl / 2);
        if (d.alloy < costA || !TS.Profile.spendBlueprint(costBP)) return;
        d.alloy -= costA;
        TS.Profile.save();
      }
      TS.Profile.setResearch(node.researchKey, lvl + 1);
      this._renderNodes();
      this._renderWallet();
      this._select(node.id);
    }

    _renderWallet() {
      const d = TS.Profile.data;
      const el = this.root.querySelector('[data-role="wallet"]');
      if (!el) return;
      el.innerHTML = `
        <div><span>Metal alloy</span><b>${d.alloy}</b></div>
        <div><span>Blueprint</span><b>${TS.Profile.blueprintCount()}</b></div>
        <div class="rare"><span>Verdict</span><b>${d.verdict}</b></div>`;
    }

    update(dt) { /* tree tĩnh */ }
  };
})();
