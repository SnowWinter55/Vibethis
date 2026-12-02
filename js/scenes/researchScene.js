/* ============================================================
   Scene — RESEARCH TREE.
   - Root chính giữa: "Novice Player" lvl 1/1 (nâng sẵn) —
     Unlock Novice tank.
   - Bên PHẢI root: dải node hierarchy 2 turret (Turret Canon /
     Machinegun / Buckshot — thêm turret ally mới là tự có nhánh).
     Node hierarchy 3 ĐẦU TIÊN của mỗi turret = 3 node tăng trần
     gold-upgrade trong trận ("Max ... Gold Upgrade"). Node3 khác
     đang stub ("Sắp ra mắt").
   - PHÍA TRÊN root: node hierarchy 2 tank characteristic
     (USustain / UPierce / UCrit). USustain có node3 thật:
     UHP (+HP%), UShielding (chốt chặn), UShieldingDistributor
     (phân bổ chốt — stub). UPierce/UCrit: stub.
   - Nâng node: trả Metal alloy + Materials, HOẶC 1 Verdict token
     (không cần alloy/materials). Effects áp ngay vào ván sau.
   ============================================================ */
(function () {
  'use strict';
  const TS = window.TS;

  /* ——— dựng node layout mỗi lần mở scene (theo turret ally hiện có) ——— */
  function buildNodes() {
    const NODES = [
      {
        id: 'root', parent: null, name: 'Novice Player', tier: 'root',
        x: 560, y: 520, maxLvl: 1, lvl: 1,
        effect: () => 'Unlock Novice tank — tank khởi đầu với special: Arsenal',
      },
      // ——— tank characteristic (trên root) ———
      { id: 'u.sustain', parent: 'root', name: 'USustain', tier: '2',
        x: 360, y: 240, maxLvl: 1, lvl: 1,
        effect: () => 'Nhánh bền vững — mở các node U bên dưới' },
      { id: 'u.pierce', parent: 'root', name: 'UPierce', tier: '2 stub-branch',
        x: 560, y: 240, maxLvl: 1, lvl: 1,
        effect: () => 'Đạn & xuyên phá chung — node 3 sắp ra mắt' },
      { id: 'u.crit', parent: 'root', name: 'UCrit', tier: '2 stub-branch',
        x: 760, y: 240, maxLvl: 1, lvl: 1,
        effect: () => 'Trọng kích chung — node 3 sắp ra mắt' },
      { id: 'u.hp', parent: 'u.sustain', name: 'UHP', tier: '3',
        x: 240, y: 110, maxLvl: 10, researchKey: 'u.hp',
        costBase: 60, costStep: 45,
        effect: (lvl) => lvl > 0 ? `+${lvl * 3}% HP cơ bản (áp ván mới)` : '+3% HP cơ bản/cấp' },
      { id: 'u.shielding', parent: 'u.sustain', name: 'UShielding', tier: '3',
        x: 420, y: 110, maxLvl: 4, researchKey: 'u.shielding',
        costBase: 90, costStep: 70,
        effect: (lvl) => lvl > 0 ? `Nhận ${lvl} chốt chặn (áp ván mới)` : 'Nhận 1 chốt chặn/cấp' },
      { id: 'u.distributor', parent: 'u.sustain', name: 'UShieldingDistributor', tier: '3 stub',
        x: 600, y: 110, stub: true,
        effect: () => 'Phân bổ vị trí chốt chặn — sắp ra mắt' },
      { id: 'u.pierce.c1', parent: 'u.pierce', name: '???', tier: '3 stub',
        x: 560, y: 350, stub: true, effect: () => 'Sắp ra mắt' },
      { id: 'u.crit.c1', parent: 'u.crit', name: '???', tier: '3 stub',
        x: 760, y: 350, stub: true, effect: () => 'Sắp ra mắt' },
    ];

    // ——— dải turret bên phải (mỗi turret ally 1 nhánh) ———
    const specs = TS.getAllyTurretSpecs();
    specs.forEach((spec, idx) => {
      const y2 = 220 + idx * 280;
      NODES.push({
        id: `t.${spec.id}`, parent: 'root', name: `Turret ${spec.short}`, tier: '2',
        x: 900, y: y2, maxLvl: 1, lvl: 1,
        effect: () => `Nhánh nâng cấp ${spec.name} — 3 node tăng trần gold-upgrade`,
      });
      const defs = TS.TurretUpgrades[spec.id] || [];
      defs.forEach((def, i) => {
        NODES.push({
          id: `cap.${spec.id}.${def.id}`, parent: `t.${spec.id}`,
          name: `Max ${def.name} Gold Upgrade`, tier: '3',
          x: 1180, y: y2 + (i - 1) * 80, maxLvl: def.hardCap - def.softCap,
          researchKey: `cap.${spec.id}.${def.id}`,
          costBase: 70, costStep: 50,
          effect: (lvl) => `Trần nâng trong trận của ${def.name}: ${def.softCap} → ${def.softCap + lvl}`,
        });
      });
      NODES.push({
        id: `s.${spec.id}`, parent: `t.${spec.id}`, name: '???', tier: '3 stub',
        x: 1360, y: y2 - 55, stub: true,
        effect: () => 'Unlock characteristic / phản ứng sát thương / cơ chế mới — sắp ra mắt',
      });
    });

    return NODES;
  }

  TS.ResearchScene = class ResearchScene extends TS.Scene {
    mount(container) {
      super.mount(container);
      this.nodes = buildNodes();
      const d = TS.Profile.data;
      this.root.innerHTML = `
        <div class="rscene-head">
          <div>
            <b>RESEARCH TREE</b>
            <span class="rscene-player">${d.name} — Novice Player</span>
          </div>
          <div class="menu-wallet" data-role="wallet"></div>
          <button class="btn" data-role="back-menu">← Menu chính</button>
        </div>
        <div class="rscene-viewport">
          <div class="rscene-tree">
            <svg class="rscene-lines" data-role="lines"></svg>
            <div data-role="nodes"></div>
          </div>
        </div>
        <div class="rscene-detail" data-role="detail">
          <em>Chọn một node để xem chi tiết.</em>
        </div>`;

      this.root.querySelector('[data-role="back-menu"]').addEventListener('click', () => {
        this.game.sm.switchTo('menu');
      });
      this._renderNodes();
      this._renderWallet();
    }

    _node(id) { return this.nodes.find((n) => n.id === id); }

    _lvlOf(node) {
      if (node.tier === 'root' || node.tier === '2' || node.tier === '2 stub-branch') return 1;
      return node.stub ? 0 : TS.Profile.researchLvl(node.researchKey);
    }

    _renderNodes() {
      const wrap = this.root.querySelector('[data-role="nodes"]');
      const svg = this.root.querySelector('[data-role="lines"]');
      let lines = '';
      wrap.innerHTML = this.nodes.map((n) => {
        const lvl = this._lvlOf(n);
        const maxed = lvl >= n.maxLvl;
        if (n.parent) {
          const p = this._node(n.parent);
          lines += `<line x1="${p.x}" y1="${p.y}" x2="${n.x}" y2="${n.y}"
            class="${maxed || n.stub ? 'on' : ''}"/>`;
        }
        const cls = [
          'rnode',
          n.tier.includes('root') ? 'rnode-root' : '',
          n.tier.startsWith('2') ? 'rnode-2' : 'rnode-3',
          n.stub ? 'rnode-stub' : '',
          maxed ? 'maxed' : '',
        ].join(' ');
        return `
          <div class="${cls}" data-node="${n.id}"
            style="left:${n.x - 80}px;top:${n.y - 40}px">
            <b>${n.name}</b>
            ${n.stub ? '<small>Sắp ra mắt</small>'
              : `<small>Lv ${lvl}/${n.maxLvl}</small>`}
          </div>`;
      }).join('');
      svg.setAttribute('width', '1600');
      svg.setAttribute('height', '1120');
      svg.innerHTML = lines;

      wrap.addEventListener('click', (e) => {
        const el = e.target.closest('[data-node]');
        if (el) this._select(el.dataset.node);
      });
    }

    _select(id) {
      const n = this._node(id);
      const detail = this.root.querySelector('[data-role="detail"]');
      if (n.stub) {
        detail.innerHTML = `
          <b>${n.name}</b> — <em>Sắp ra mắt</em>
          <p>${n.effect(0)}</p>`;
        return;
      }
      const lvl = this._lvlOf(n);
      const maxed = lvl >= n.maxLvl;
      const canUp = !maxed && n.researchKey;
      const costA = canUp ? n.costBase + n.costStep * lvl : 0;
      const costM = canUp ? 1 + lvl : 0;
      detail.innerHTML = `
        <div class="rd-info">
          <b>${n.name}</b> <span class="rd-lvl">Lv ${lvl}/${n.maxLvl}</span>
          <p>${n.effect(lvl)}${canUp ? ` — nâng tiếp: ${n.effect(lvl + 1)}` : ''}</p>
        </div>
        ${canUp ? `
          <div class="rd-buy">
            <button class="btn small primary" data-up="${n.id}" ${TS.Profile.data.alloy < costA || TS.Profile.data.materials < costM ? 'disabled' : ''}>
              Nâng: ${costA} alloy + ${costM} materials
            </button>
            <button class="btn small" data-upv="${n.id}" ${TS.Profile.data.verdict < 1 ? 'disabled' : ''}>
              Nâng bằng Verdict (1 token)
            </button>
          </div>`
        : '<em class="rd-max">Đã đạt cấp tối đa.</em>'}`;
      detail.querySelectorAll('[data-up]').forEach((b) =>
        b.addEventListener('click', () => this._upgrade(n, false)));
      detail.querySelectorAll('[data-upv]').forEach((b) =>
        b.addEventListener('click', () => this._upgrade(n, true)));
    }

    _upgrade(node, useVerdict) {
      const d = TS.Profile.data;
      const lvl = TS.Profile.researchLvl(node.researchKey);
      if (lvl >= node.maxLvl) return;
      if (useVerdict) {
        if (d.verdict < 1) return;
        d.verdict -= 1;
      } else {
        const costA = node.costBase + node.costStep * lvl;
        const costM = 1 + lvl;
        if (d.alloy < costA || d.materials < costM) return;
        d.alloy -= costA;
        d.materials -= costM;
      }
      TS.Profile.setResearch(node.researchKey, lvl + 1);
      this._renderNodes();
      this._renderWallet();
      this._select(node.id);
    }

    _renderWallet() {
      const d = TS.Profile.data;
      const el = this.root.querySelector('[data-role="wallet"]');
      el.innerHTML = `
        <div><span>Metal alloy</span><b>${d.alloy}</b></div>
        <div><span>Materials</span><b>${d.materials}</b></div>
        <div class="rare"><span>Verdict token</span><b>${d.verdict}</b></div>`;
    }

    update(dt) { /* tree tĩnh */ }
  };
})();
