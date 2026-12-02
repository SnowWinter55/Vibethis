/* ============================================================
   Shop + cấu hình "mềm" (soft caps).
   - TS.ShopConfig: mọi con số (trần đạn, số item mang theo,
     thời lượng buff, giá, thông số mìn, [hỏa hoạn]/[xuyên phá])
     đều nằm đây — scene khác MUỐN ĐỔI thì ghi đè trước khi vào
     trận, ví dụ TS.ShopConfig.ammoCap = 500.
   - TS.Settings: bật/tắt visual cue của turret (lazer ngắm,
     vòng phủ spread) — đổi trong cửa hàng (P).
   - TS.Shop: overlay 3 TAB —
       Turret     : nâng cấp 9 upgrade của 3 turret ally (gold hoặc
                    1 Upgrade Point miễn phí 1 lần)
       Tank       : hồ sơ tank + special (stub mở rộng sau)
       Consumable : đạn / mìn / khiên / tăng tốc / nam châm / hồi sửa
   Mở bằng P; mở thì game tạm dừng. Đóng: P hoặc Esc.
   ============================================================ */
(function () {
  'use strict';
  const TS = (window.TS = window.TS || {});

  TS.ShopConfig = {
    ammoCap: 300,     // trần MỀM kho đạn — scene khác có thể đổi
    ammoPack: 60,     // mỗi lần mua được +60 viên
    itemCaps: { mine: 3, shield: 3, speed: 3, magnet: 3, repair: 3 },
    durations: { shield: 8, speed: 8, magnet: 38, rapid: 8 },
    speedBoost: 0.45, // +45% tốc chạy khi buff
    slowFactor: 0.6,  // bị bẫy làm chậm còn 60% tốc
    repairHeal: 45,
    prices: { ammo: 40, mine: 35, shield: 45, speed: 40, magnet: 30, repair: 35 },
    mineDamage: 60,
    mineBlast: 95,    // bán kính nổ lan
    mineTrigger: 44,  // bán kính kích nổ khi địch bám vào
    // [hỏa hoạn]: (fireBase × tầng) sát thương mỗi (1/tầng) giây
    fireBase: 30,
    fireStackMax: 8,
    // [xuyên phá]: +4% sát thương phải nhận
    piercedBonus: 0.04,
  };

  TS.Settings = { laser: true, arcs: true };

  TS.Shop = {
    open: false,
    tab: 'turret', // 'turret' | 'tank' | 'consumable'

    toggle() { this.open ? this.close() : this.show(); },

    show() {
      const sc = TS.game.sm.current;
      if (!sc || !sc.player) return;
      this._prevPaused = !!sc.paused;
      sc.paused = true;
      TS.game.input.mouseDown = false; // tránh bắn nhầm sau khi đóng
      if (!this.el) this._build();
      this.el.classList.remove('hidden');
      this.open = true;
      this._refresh();
    },

    close() {
      if (!this.open) return;
      this.open = false;
      this.el.classList.add('hidden');
      const sc = TS.game.sm.current;
      if (sc) sc.paused = this._prevPaused;
    },

    _build() {
      this.el = document.createElement('div');
      this.el.className = 'shop-overlay hidden';
      this.el.innerHTML = `
        <div class="shop-panel">
          <div class="shop-head">
            <span>CỬA HÀNG</span>
            <span class="shop-wallet">
              <span data-role="shop-gold"></span> ·
              <span data-role="shop-points" title="Upgrade Point — nâng 1 lần miễn phí"></span>
            </span>
          </div>
          <div class="shop-tabs">
            <button class="shop-tab" data-tab="turret">Turret</button>
            <button class="shop-tab" data-tab="tank">Tank</button>
            <button class="shop-tab" data-tab="consumable">Consumable</button>
          </div>
          <div class="shop-body" data-role="shop-body"></div>
          <div class="shop-toggles">
            <label><input type="checkbox" data-setting="laser" checked> Lazer ngắm — Pháo chuẩn</label>
            <label><input type="checkbox" data-setting="arcs" checked> Vòng phủ spread — Liên thanh &amp; Buckshot</label>
          </div>
          <div class="shop-foot">P hoặc Esc — đóng · Upgrade Point: nâng cấp turret miễn phí 1 lần</div>
        </div>`;
      document.body.appendChild(this.el);
      this.el.addEventListener('mousedown', (e) => e.stopPropagation());
      this.el.addEventListener('click', (e) => {
        const tab = e.target.closest('[data-tab]');
        if (tab) { this.tab = tab.dataset.tab; this._refresh(); return; }
        const buy = e.target.closest('[data-buy]');
        if (buy) {
          const [kind, key] = buy.dataset.buy.split(':');
          this._buy(kind, key);
          return;
        }
      });
      this.el.querySelectorAll('[data-setting]').forEach((cb) => {
        cb.addEventListener('change', () => { TS.Settings[cb.dataset.setting] = cb.checked; });
      });
      this.bodyEl = this.el.querySelector('[data-role="shop-body"]');
      this.goldEl = this.el.querySelector('[data-role="shop-gold"]');
      this.pointsEl = this.el.querySelector('[data-role="shop-points"]');
    },

    _refresh() {
      const sc = TS.game.sm.current;
      const p = sc.player;
      this.goldEl.textContent = `Vàng: ${p.gold}`;
      this.pointsEl.textContent = `Điểm nâng: ${p.upgradePoints}`;
      this.el.querySelectorAll('.shop-tab').forEach((t) =>
        t.classList.toggle('active', t.dataset.tab === this.tab));
      if (this.tab === 'turret') this._renderTurret(p);
      else if (this.tab === 'tank') this._renderTank(sc, p);
      else this._renderConsumable(p);
    },

    /* ——— tab TURRET: 9 upgrade của turret ally ——— */
    _renderTurret(p) {
      const rows = [];
      for (const spec of TS.getAllyTurretSpecs()) {
        const turret = p.turrets.find((t) => t.spec.id === spec.id);
        rows.push(`<div class="shop-group">${spec.name}</div>`);
        for (const def of TS.TurretUpgrades[spec.id] || []) {
          const cur = turret ? (turret.upgrades[def.id] || 0) : 0;
          const cap = TS.upgradeCap(def);
          const atCap = cur >= cap;
          const nextLvl = cur + 1;
          const cost = TS.upgradeGoldCost(def, nextLvl);
          const free = p.upgradePoints > 0;
          const poor = !atCap && p.gold < cost && !free;
          const dis = atCap || poor || !turret;
          rows.push(`
            <div class="shop-row${dis ? ' off' : ''}">
              <div class="shop-info">
                <b>${def.name} <span class="shop-lvl">Lv ${cur}/${cap}</span></b>
                <small>${atCap
                  ? 'Đã đạt trần trong trận — nâng bằng node research tương ứng'
                  : `Cấp kế: ${def.desc(nextLvl)}`}</small>
              </div>
              <div class="shop-price">${atCap ? '—' : (free ? 'Điểm' : cost + ' vàng')}</div>
              <button class="shop-buy" data-buy="up:${def.specId}.${def.id}"${dis ? ' disabled' : ''}>
                ${atCap ? 'Trần' : (free ? 'Miễn phí' : 'Nâng')}
              </button>
            </div>`);
        }
      }
      this.bodyEl.innerHTML = rows.join('');
    },

    /* ——— tab TANK: hồ sơ tank (stub mở rộng sau) ——— */
    _renderTank(sc, p) {
      const sp = p.special();
      const turretList = sp && sp.turretList
        ? sp.turretList.map((s) => s.short).join(' · ')
        : '—';
      this.bodyEl.innerHTML = `
        <div class="shop-row tank-card">
          <div class="shop-info">
            <b>${p.kind === 'novice' ? 'Novice' : 'Tank'} ${p.kind === 'novice' ? '(tank khởi đầu)' : ''}</b>
            <small>HP ${Math.ceil(p.hp)}/${p.maxHp} · Tốc ${p.moveSpeed} · Chốt chặn: ${p.shieldCount}</small>
          </div>
        </div>
        <div class="shop-row tank-card">
          <div class="shop-info">
            <b>Special — ${sp ? sp.name : 'Không có'}</b>
            <small>${sp ? sp.desc + ' — turretList: ' + turretList : ''}</small>
          </div>
        </div>
        <div class="shop-row off">
          <div class="shop-info">
            <b>Trang bị tank & đặc biệt</b>
            <small>Stub — mua module tank / đổi characteristic trong trận sẽ tới sau.</small>
          </div>
        </div>`;
    },

    /* ——— tab CONSUMABLE: 6 món như cũ ——— */
    _ITEMS: [
      { key: 'ammo', name: 'Đạn dược',
        desc: () => `+${TS.ShopConfig.ammoPack} viên. Trần mềm kho: ${TS.ShopConfig.ammoCap} viên (scene khác được quyền đổi).` },
      { key: 'mine', name: 'Mìn',
        desc: () => `Đặt dưới chân xe (phím L), nổ lan khi xe địch bám vào. Mang tối đa ${TS.ShopConfig.itemCaps.mine}.` },
      { key: 'shield', name: 'Lá chắn',
        desc: () => `Giảm 55% sát thương trong ${TS.ShopConfig.durations.shield}s (phím K). Mang tối đa ${TS.ShopConfig.itemCaps.shield}.` },
      { key: 'speed', name: 'Tăng tốc',
        desc: () => `+${Math.round(TS.ShopConfig.speedBoost * 100)}% tốc chạy trong ${TS.ShopConfig.durations.speed}s (phím J). Mang tối đa ${TS.ShopConfig.itemCaps.speed}.` },
      { key: 'magnet', name: 'Nam châm',
        desc: () => `Hút vàng / đạn / powerup trên đất về xe trong ${TS.ShopConfig.durations.magnet}s (phím H). Mang tối đa ${TS.ShopConfig.itemCaps.magnet}.` },
      { key: 'repair', name: 'Bộ hồi sửa',
        desc: () => `Hồi +${TS.ShopConfig.repairHeal} HP tức thì (phím G). Mang tối đa ${TS.ShopConfig.itemCaps.repair}.` },
    ],

    _renderConsumable(p) {
      this.bodyEl.innerHTML = this._ITEMS.map((it) => {
        const price = TS.ShopConfig.prices[it.key];
        let owned, atCap;
        if (it.key === 'ammo') {
          atCap = p.ammo >= TS.ShopConfig.ammoCap;
          owned = `${Math.ceil(p.ammo)}/${TS.ShopConfig.ammoCap}`;
        } else {
          const cap = TS.ShopConfig.itemCaps[it.key];
          atCap = (p.items[it.key] || 0) >= cap;
          owned = `${p.items[it.key] || 0}/${cap}`;
        }
        const dis = atCap || p.gold < price;
        return `
          <div class="shop-row${dis ? ' off' : ''}">
            <div class="shop-info"><b>${it.name}</b><small>${it.desc()}</small></div>
            <div class="shop-owned">${owned}</div>
            <div class="shop-price">${price} vàng</div>
            <button class="shop-buy" data-buy="item:${it.key}"${dis ? ' disabled' : ''}>${atCap ? 'Đủ trần' : 'Mua'}</button>
          </div>`;
      }).join('');
    },

    _buy(kind, key) {
      const sc = TS.game.sm.current;
      const p = sc.player;
      let msg;
      if (kind === 'item') msg = this._buyItem(p, key);
      else if (kind === 'up') {
        const [specId, upId] = key.split('.');
        const def = (TS.TurretUpgrades[specId] || []).find((d) => d.id === upId);
        if (def) {
          const r = TS.buyTurretUpgrade(p, def);
          msg = r.msg;
        }
      }
      if (msg) TS.FX.floatText(sc, p.x, p.y - 36, msg, '#ffe08a');
      this._refresh();
    },

    _buyItem(p, key) {
      const price = TS.ShopConfig.prices[key];
      if (p.gold < price) return 'Không đủ vàng';
      if (key === 'ammo') {
        if (p.ammo >= TS.ShopConfig.ammoCap) return 'Kho đạn đã chạm trần mềm';
        p.gold -= price;
        p.ammo = Math.min(TS.ShopConfig.ammoCap, p.ammo + TS.ShopConfig.ammoPack);
        return 'Đã mua đạn';
      }
      const cap = TS.ShopConfig.itemCaps[key];
      if ((p.items[key] || 0) >= cap) return 'Đã đủ trần';
      p.gold -= price;
      p.items[key] = (p.items[key] || 0) + 1;
      return 'Đã mua';
    },
  };
})();
