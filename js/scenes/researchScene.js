/* ============================================================
   Scene — RESEARCH TREE (v2).
   - Node là ô VUÔNG có art SVG; nối bằng đường mạch (SVG).
   - Layout dạng chain: root [1] — hàng ngang [2]—[2]—[2]…
     · Nhánh TURRET (phải root): 3 node2 chain ngang; mỗi node2
       có 1 node3 stub nối DỌC lên trên và 3 node3 cap nối
       xuống theo ---+--- (tăng trần gold-upgrade trong trận).
     · Nhánh CHARACTERISTIC (trên root): USustain—UPierce—UCrit
       chain ngang; USustain có 3 node3 (UHP / UShielding /
       UDistributor) nối lên theo ---+---; UPierce/UCrit có
       node3 stub.
   - Click node → SIDEBAR bên phải: tên, lvl/max, effect hiện
     tại & kế tiếp, yêu cầu (metal alloy + turret blueprint),
     nút Nâng + nút Nâng bằng Verdict token (xám khi không có).
   - Nâng node: alloy + blueprint common→rare, HOẶC 1 verdict.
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
    quest: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="3.2" fill="currentColor"/></svg>',
    alloy: '<svg viewBox="0 0 24 24"><path d="M12 3 L20 8 V16 L12 21 L4 16 V8 Z" fill="currentColor" opacity=".9"/></svg>',
    bp: '<svg viewBox="0 0 24 24"><rect x="5" y="4" width="14" height="17" rx="2" fill="currentColor"/><path d="M9 9 H15 M9 12.5 H15 M9 16 H12.5" stroke="#0b0f0b" stroke-width="1.8" stroke-linecap="round"/></svg>',
    verdict: '<svg viewBox="0 0 24 24"><path d="M12 2 L15 8 L21.5 8.8 L16.7 13.4 L18 20 L12 16.6 L6 20 L7.3 13.4 L2.5 8.8 L9 8 Z" fill="currentColor"/></svg>',
  };
  const art = (k) => ART[k] || ART.quest;

  /* ---------- dựng node layout mỗi lần mở scene ---------- */
  function buildNodes() {
    const NODES = [
      {
        id: 'root', parent: null, name: 'Novice Player', art: 'tank', tier: 'root',
        x: 150, y: 470, maxLvl: 1, lvl: 1,
        effect: (lvl) => lvl > 0 ? 'Unlock Novice tank — special: Arsenal (mọi turret ally)' : '',
        effectsAll: ['Unlock Novice tank', 'Dùng được mọi turret ally qua turretList'],
      },
      // ——— characteristic chain (TRÊN root) ———
      { id: 'u.sustain', parent: 'root', name: 'USustain', art: 'heart', tier: '2',
        x: 520, y: 160, maxLvl: 1, lvl: 1, chain: true,
        effect: () => 'Nhánh bền vững — mở các node U', effectsAll: ['Mở 3 node U'] },
      { id: 'u.pierce', parent: 'u.sustain', name: 'UPierce', art: 'pierce', tier: '2',
        x: 820, y: 160, maxLvl: 1, lvl: 1, chain: true, stubTop: true,
        effect: () => 'Đạn & xuyên phá chung — sắp ra mắt', effectsAll: ['Sắp ra mắt'] },
      { id: 'u.crit', parent: 'u.pierce', name: 'UCrit', art: 'crit', tier: '2',
        x: 1120, y: 160, maxLvl: 1, lvl: 1, chain: true, stubTop: true,
        effect: () => 'Trọng kích chung — sắp ra mắt', effectsAll: ['Sắp ra mắt'] },
      { id: 'u.hp', parent: 'u.sustain', name: 'UHP', art: 'heart', tier: '3', stack: 'top',
        x: 430, y: 45, maxLvl: 10, researchKey: 'u.hp', costBase: 60, costStep: 45,
        effect: (lvl) => lvl > 0 ? `+${lvl * 3}% HP cơ bản (áp ván mới)` : '+3% HP cơ bản mỗi cấp',
        effectsAll: ['+3%/cấp HP cơ bản — tối đa +30%'] },
      { id: 'u.shielding', parent: 'u.sustain', name: 'UShielding', art: 'shield', tier: '3', stack: 'top',
        x: 520, y: 45, maxLvl: 4, researchKey: 'u.shielding', costBase: 90, costStep: 70,
        effect: (lvl) => lvl > 0 ? `Nhận ${lvl} chốt chặn (áp ván mới)` : 'Nhận 1 chốt chặn mỗi cấp',
        effectsAll: ['Chốt chặn chặn đúng 1 lần sát thương vượt ngưỡng'] },
      { id: 'u.distributor', parent: 'u.sustain', name: 'UShieldingDistributor', art: 'dist', tier: '3 stub', stack: 'top',
        x: 610, y: 45, stub: true,
        effect: () => 'Phân bổ vị trí chốt chặn — sắp ra mắt', effectsAll: ['Sắp ra mắt'] },
      { id: 'u.pierce.c1', parent: 'u.pierce', name: '???', art: 'quest', tier: '3 stub', stack: 'top',
        x: 820, y: 45, stub: true, effect: () => 'Sắp ra mắt', effectsAll: ['Sắp ra mắt'] },
      { id: 'u.crit.c1', parent: 'u.crit', name: '???', art: 'quest', tier: '3 stub', stack: 'top',
        x: 1120, y: 45, stub: true, effect: () => 'Sắp ra mắt', effectsAll: ['Sắp ra mắt'] },
    ];

    // ——— dải turret (PHẢI root): chain ngang [2]—[2]—[2] ———
    const specs = TS.getAllyTurretSpecs();
    specs.forEach((spec, idx) => {
      const x2 = 520 + idx * 300;
      NODES.push({
        id: `t.${spec.id}`, parent: idx === 0 ? 'root' : `t.${specs[idx - 1].id}`,
        name: spec.name, art: spec.id === 'cannon' ? 'cannon' : spec.id === 'autocannon' ? 'mg' : 'buck',
        tier: '2', x: x2, y: 470, maxLvl: 1, lvl: 1, chain: true, stubTop: true,
        effect: () => `Nhánh ${spec.name} — 3 node tăng trần gold-upgrade`,
        effectsAll: ['Nâng cap trong trận của từng upgrade'],
      });
      const defs = TS.TurretUpgrades[spec.id] || [];
      defs.forEach((def, i) => {
        NODES.push({
          id: `cap.${spec.id}.${def.id}`, parent: `t.${spec.id}`,
          name: def.name, art: 'cap', tier: '3', stack: 'bottom', chain: true,
          x: x2 + (i - 1) * 92, y: 700, maxLvl: def.hardCap - def.softCap,
          researchKey: `cap.${spec.id}.${def.id}`,
          costBase: 70, costStep: 50,
          effect: (lvl) => lvl > 0
            ? `Trần nâng trong trận ${def.name}: ${def.softCap + lvl}/${def.hardCap}`
            : `+1 trần nâng trong trận cho ${def.name}`,
          effectsAll: [`Mỗi cấp: trần gold-upgrade ${def.name} +1 (tối đa ${def.hardCap})`],
        });
      });
      NODES.push({
        id: `s.${spec.id}`, parent: `t.${spec.id}`, name: '???', art: 'quest', tier: '3 stub', stack: 'top',
        x: x2, y: 300, stub: true,
        effect: () => 'Unlock characteristic / phản ứng sát thương / cơ chế mới — sắp ra mắt',
        effectsAll: ['Sắp ra mắt'],
      });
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
      return node.tier === 'root' ? 120 : (node.tier === '2' ? 92 : 72);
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

        // ——— đường nối mạch ———
        if (n.parent) {
          const p = this._node(n.parent);
          const pHalf = this._sizeOf(p) / 2;
          const done = maxed || n.tier === '2' || n.tier === 'root';
          const on = done ? 'on' : '';

          if (n.tier === '3' && n.stack === 'bottom') {
            // node3 dưới node2: node2 → dọc xuống junction → ngang ---+--- → dọc xuống node3
            const jy = n.y - 62;
            lines += `<polyline points="${p.x},${p.y + pHalf} ${p.x},${jy}" class="${on}"/>`;
            lines += `<polyline points="${n.x},${jy} ${n.x},${n.y - half}" class="${maxed ? 'on' : ''}"/>`;
            const sibs = this._bottomSiblings(p);
            if (n === sibs[0]) {
              const x0 = Math.min(...sibs.map((s) => s.x));
              const x1 = Math.max(...sibs.map((s) => s.x));
              const all = sibs.every((s) => this._lvlOf(s) >= s.maxLvl);
              lines += `<polyline points="${x0},${jy} ${x1},${jy}" class="${all ? 'on' : ''}"/>`;
            }
          } else if (n.tier === '3' && n.stack === 'top') {
            const sibs = this._topSiblings(p);
            if (sibs.length > 1) {
              if (n === sibs[0]) {
                const x0 = Math.min(...sibs.map((s) => s.x));
                const x1 = Math.max(...sibs.map((s) => s.x));
                const all = sibs.every((s) => s.stub || this._lvlOf(s) >= s.maxLvl);
                lines += `<polyline points="${x0},${n.y + half + 18} ${x1},${n.y + half + 18}" class="${all ? 'on' : ''}"/>`;
                for (const s of sibs) {
                  const sOn = s.stub ? '' : (this._lvlOf(s) >= s.maxLvl ? 'on' : '');
                  lines += `<polyline points="${s.x},${n.y + half + 18} ${s.x},${p.y - pHalf}" class="${sOn}"/>`;
                }
              }
            } else {
              lines += `<polyline points="${n.x},${n.y + half} ${n.x},${p.y - pHalf}" class="${n.stub ? '' : 'on'}"/>`;
            }
          } else if (n.tier === '2') {
            // chain ngang [2]—[2]—[2] (hoặc root → [2] đầu tiên)
            const x0 = n.parent === 'root' ? p.x + pHalf : p.x + pHalf + 6;
            lines += `<polyline points="${x0},${n.y} ${n.x - half},${n.y}" class="${on}"/>`;
          }
        }

        const cls = [
          'rnode',
          'rnode-s' + size,
          n.tier === 'root' ? 'rnode-root' : '',
          n.tier === '2' ? 'rnode-2' : '',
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

      svg.setAttribute('width', '1500');
      svg.setAttribute('height', '800');
      svg.innerHTML = lines;

      if (!this._boundClick) {
        this._boundClick = true;
        wrap.addEventListener('click', (e) => {
          const el = e.target.closest('[data-node]');
          if (el) this._select(el.dataset.node);
        });
      }
    }

    _bottomSiblings(p) {
      return this.nodes.filter((x) => x.parent === p.id && x.stack === 'bottom');
    }
    _topSiblings(p) {
      return this.nodes.filter((x) => x.parent === p.id && x.stack === 'top');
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
          <div class="rsb-lvl">Node cấp ${n.tier.includes('3') ? '3' : '2'} — SẮP RA MẮT</div>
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
