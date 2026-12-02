/* ============================================================
   Shop + cấu hình "mềm" (soft caps).
   - TS.ShopConfig: mọi con số (trần đạn, số item mang theo,
     thời lượng buff, giá, thông số mìn) đều nằm đây — scene
     khác MUỐN ĐỔI thì ghi đè trước khi vào trận, ví dụ:
         TS.ShopConfig.ammoCap = 500;
     → đó là lý do các cap là "soft" (mặc định 300 đạn /
       3 item mỗi loại, 8s khiên/tăng tốc, 38s nam châm,
       +45% tốc).
   - TS.Settings: bật/tắt visual cue của turret (lazer ngắm,
     vòng phủ spread) — đổi trong cửa hàng (P).
   - TS.Shop: overlay mua hàng, mở bằng P; mở thì game tạm dừng.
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
    repairHeal: 45,
    prices: { ammo: 40, mine: 35, shield: 45, speed: 40, magnet: 30, repair: 35 },
    mineDamage: 60,
    mineBlast: 95,    // bán kính nổ lan
    mineTrigger: 44,  // bán kính kích nổ khi địch bám vào
  };

  TS.Settings = { laser: true, arcs: true };

  TS.Shop = {
    open: false,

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
            <span class="shop-gold" data-role="shop-gold"></span>
          </div>
          <div class="shop-rows" data-role="shop-rows"></div>
          <div class="shop-toggles">
            <label><input type="checkbox" data-setting="laser" checked> Lazer ngắm — Pháo chuẩn</label>
            <label><input type="checkbox" data-setting="arcs" checked> Vòng phủ spread — Liên thanh &amp; Buckshot</label>
          </div>
          <div class="shop-foot">P hoặc Esc — đóng cửa hàng · Dùng đồ: L mìn · K khiên · J tăng tốc · H nam châm · G hồi sửa</div>
        </div>`;
      document.body.appendChild(this.el);
      this.el.addEventListener('mousedown', (e) => e.stopPropagation());
      this.el.addEventListener('click', (e) => {
        const buy = e.target.closest('[data-buy]');
        if (buy) this.buy(buy.dataset.buy);
      });
      this.el.querySelectorAll('[data-setting]').forEach((cb) => {
        cb.addEventListener('change', () => { TS.Settings[cb.dataset.setting] = cb.checked; });
      });
      this.rowsEl = this.el.querySelector('[data-role="shop-rows"]');
      this.goldEl = this.el.querySelector('[data-role="shop-gold"]');
    },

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

    _refresh() {
      const p = TS.game.sm.current.player;
      this.goldEl.textContent = `Vàng: ${p.gold}`;
      this.rowsEl.innerHTML = this._ITEMS.map((it) => {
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
            <button class="shop-buy" data-buy="${it.key}"${dis ? ' disabled' : ''}>${atCap ? 'Đủ trần' : 'Mua'}</button>
          </div>`;
      }).join('');
    },

    buy(key) {
      const sc = TS.game.sm.current;
      const p = sc.player;
      const price = TS.ShopConfig.prices[key];
      if (p.gold < price) return;
      if (key === 'ammo') {
        if (p.ammo >= TS.ShopConfig.ammoCap) return;
        p.gold -= price;
        p.ammo = Math.min(TS.ShopConfig.ammoCap, p.ammo + TS.ShopConfig.ammoPack);
      } else {
        const cap = TS.ShopConfig.itemCaps[key];
        if ((p.items[key] || 0) >= cap) return;
        p.gold -= price;
        p.items[key] = (p.items[key] || 0) + 1;
      }
      TS.FX.floatText(sc, p.x, p.y - 36, 'Đã mua', '#ffe08a');
      if (this.open) this._refresh(); // panel chưa build (mua bằng code/API) thì bỏ qua
      return true;
    },
  };
})();
