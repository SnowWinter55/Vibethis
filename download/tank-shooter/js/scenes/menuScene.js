/* ============================================================
   Scene — MAIN MENU (v2). KHÔNG có content ở giữa màn hình:
   - Top-left : PFP vuông + tên + Lv/exp + UUID
   - Trái     : nút vuông INVENTORY (cao 3/8 màn hình) rồi group
                navigate (Start Game / Change Tank / Research)
   - Phải     : group explore — tag buff ×2 alloy hôm nay, tag
                quest hôm nay, tag sự kiện hiếm (label căn phải,
                nằm bên trái nút vuông của tag)
   - Giữa     : chỉ có ART trang trí (tank lớn, pointer-events:none)
   - Đáy giữa : dòng version nhỏ (center bottom)
   Sub-modals: chọn level / tank manager / inventory / hồ sơ.
   ============================================================ */
(function () {
  'use strict';
  const TS = window.TS;

  /* ---------- art ---------- */
  const ART = {
    tankBig: `<svg viewBox="0 0 220 140">
      <defs>
        <linearGradient id="g-hull" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#5f7d54"/><stop offset="1" stop-color="#324729"/>
        </linearGradient>
        <linearGradient id="g-tur" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#79966b"/><stop offset="1" stop-color="#3c5530"/>
        </linearGradient>
      </defs>
      <ellipse cx="110" cy="126" rx="86" ry="9" fill="#000" opacity=".45"/>
      <rect x="22" y="96" width="176" height="26" rx="13" fill="#1d2417"/>
      <circle cx="45" cy="109" r="9" fill="#39442c"/><circle cx="73" cy="109" r="9" fill="#39442c"/>
      <circle cx="101" cy="109" r="9" fill="#39442c"/><circle cx="129" cy="109" r="9" fill="#39442c"/>
      <circle cx="157" cy="109" r="9" fill="#39442c"/><circle cx="175" cy="109" r="9" fill="#39442c"/>
      <rect x="34" y="62" width="132" height="44" rx="14" fill="url(#g-hull)" stroke="#141a10" stroke-width="2.5"/>
      <rect x="26" y="70" width="18" height="26" rx="6" fill="#2b3a20" stroke="#141a10" stroke-width="2"/>
      <rect x="86" y="40" width="66" height="34" rx="12" fill="url(#g-tur)" stroke="#141a10" stroke-width="2.5"/>
      <rect x="150" y="48" width="58" height="12" rx="6" fill="#232e18" stroke="#141a10" stroke-width="2"/>
      <rect x="206" y="44" width="9" height="20" rx="3" fill="#1a2212"/>
      <circle cx="104" cy="57" r="9" fill="#a9c494"/>
      <circle cx="104" cy="57" r="4" fill="#ffe08a"/>
    </svg>`,
    tankSmall: '<svg viewBox="0 0 24 24"><rect x="3" y="17" width="18" height="3" rx="1.5" fill="currentColor" opacity=".8"/><rect x="5" y="9" width="14" height="7" rx="2" fill="currentColor"/><rect x="9" y="5.5" width="7" height="4.5" rx="1.5" fill="currentColor"/><rect x="15.5" y="6.8" width="7" height="2" rx="1" fill="currentColor"/></svg>',
    box: '<svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="3" fill="currentColor" opacity=".9"/><path d="M3 9 H21 M12 9 V21" stroke="#0b0f0b" stroke-width="1.6"/></svg>',
    play: '<svg viewBox="0 0 24 24"><path d="M7 4 L20 12 L7 20 Z" fill="currentColor"/></svg>',
    swap: '<svg viewBox="0 0 24 24"><path d="M4 8 H17 L14 4 M20 16 H7 L10 20" stroke="currentColor" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    flask: '<svg viewBox="0 0 24 24"><path d="M10 3 H14 M11 3 V9 L5.5 18 A2 2 0 0 0 7.2 21 H16.8 A2 2 0 0 0 18.5 18 L13 9 V3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="11" cy="17" r="1.4" fill="currentColor"/><circle cx="14" cy="14.5" r="1.1" fill="currentColor"/></svg>',
    alloy: '<svg viewBox="0 0 24 24"><path d="M12 3 L20 8 V16 L12 21 L4 16 V8 Z" fill="currentColor"/></svg>',
    verdict: '<svg viewBox="0 0 24 24"><path d="M12 2 L15 8 L21.5 8.8 L16.7 13.4 L18 20 L12 16.6 L6 20 L7.3 13.4 L2.5 8.8 L9 8 Z" fill="currentColor"/></svg>',
    quest: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="3.2" fill="currentColor"/></svg>',
    check: '<svg viewBox="0 0 24 24"><path d="M4 12.5 L9.5 18 L20 6.5" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  };

  TS.MenuScene = class MenuScene extends TS.Scene {
    mount(container) {
      super.mount(container);
      this.root.innerHTML = `
        <div class="mm-root">

          <!-- ——— TOP-LEFT: PFP + tên + Lv/exp + UUID ——— -->
          <div class="mm-profile" data-role="profile-open">
            <div class="mm-pfp">${ART.tankSmall}</div>
            <div class="mm-pinfo">
              <b data-role="p-name"></b>
              <span class="mm-uuid" data-role="p-uuid"></span>
              <div class="mm-expbar"><div data-role="p-expfill"></div></div>
              <span class="mm-exptext" data-role="p-exp"></span>
            </div>
          </div>

          <!-- ——— TRÁI: inventory 3/8 chiều cao + group navigate ——— -->
          <div class="mm-left">
            <button class="mm-inventory" data-role="open-inventory" title="Inventory">
              <span class="ico">${ART.box}</span>
              <span class="lbl">INVENTORY</span>
            </button>
            <div class="mm-nav">
              <span class="mm-group-label">BATTLE</span>
              <button class="mm-navbtn primary" data-role="start-game">
                <i>${ART.play}</i>START GAME
              </button>
              <button class="mm-navbtn" data-role="change-tank">
                <i>${ART.swap}</i>CHANGE TANK
              </button>
              <span class="mm-group-label">DEVELOP</span>
              <button class="mm-navbtn" data-role="go-research">
                <i>${ART.flask}</i>RESEARCH
              </button>
            </div>
          </div>

          <!-- ——— PHẢI: group explore (tag: label phải + nút vuông bên phải label) ——— -->
          <div class="mm-right">
            <span class="mm-group-label">EXPLORE — HÔM NAY</span>
            <div class="mm-tag" data-role="buff-tag">
              <div class="mm-tag-label" data-role="buff-label"></div>
              <button class="mm-tag-btn" data-role="buff-btn"><i>${ART.alloy}</i></button>
            </div>
            <div class="mm-tag" data-role="quest-tag">
              <div class="mm-tag-label" data-role="quest-label"></div>
              <button class="mm-tag-btn" data-role="quest-btn"><i>${ART.quest}</i></button>
            </div>
            <span class="mm-group-label">SỰ KIỆN HIẾM</span>
            <div class="mm-tag" data-role="event-tag">
              <div class="mm-tag-label" data-role="event-label"></div>
              <button class="mm-tag-btn" data-role="event-btn"><i>${ART.verdict}</i></button>
            </div>
          </div>

          <!-- ——— GIỮA: chỉ ART trang trí ——— -->
          <div class="mm-art">${ART.tankBig}</div>
          <div class="mm-art-shadow"></div>

          <!-- ——— ĐÁY GIỮA: version ——— -->
          <div class="mm-footer" data-role="footer"></div>

          <!-- ——— modals ——— -->
          <div class="mm-modal hidden" data-role="modal">
            <div class="mm-modal-card" data-role="modal-card"></div>
          </div>

          <div class="mm-toast" data-role="toast"></div>
        </div>`;

      this._bind();
      this._renderAll();
    }

    _bind() {
      this.root.addEventListener('click', (e) => {
        const role = e.target.closest('[data-role]');
        if (!role) return;
        const r = role.dataset.role;
        if (r === 'profile-open') this._openProfile();
        else if (r === 'start-game') this._openLevelSelect();
        else if (r === 'change-tank') this._openTankManager();
        else if (r === 'go-research') this.game.sm.switchTo('research');
        else if (r === 'open-inventory') this._openInventory();
        else if (r === 'quest-btn') this._onQuestBtn();
        else if (r === 'event-btn') this._onEventBtn();
        else if (r === 'buff-btn') this._toast('Buff tiền tệ hôm nay: hoàn thành level được nhắc bên dưới để nhận ×2 Metal alloy!');
        else if (r === 'modal-close') this._closeModal();
      });
    }

    /* ==================================================
       render các vùng quanh mép
       ================================================== */
    _renderAll() {
      TS.Profile.ensureDaily();
      this._renderProfile();
      this._renderExplore();
      const d = TS.Profile.data;
      this.root.querySelector('[data-role="footer"]').textContent =
        `TANK SHOOTER v0.4 · ID #${d.uuid} · save tự động trên máy này`;
    }

    _renderProfile() {
      const d = TS.Profile.data;
      this.root.querySelector('[data-role="p-name"]').textContent = d.name;
      this.root.querySelector('[data-role="p-uuid"]').textContent = `Lv ${d.playerLvl} · #${d.uuid}`;
      this.root.querySelector('[data-role="p-expfill"]').style.width =
        Math.min(100, d.exp / TS.Profile.expNeeded() * 100).toFixed(0) + '%';
      this.root.querySelector('[data-role="p-exp"]').textContent =
        `EXP ${d.exp}/${TS.Profile.expNeeded()}`;
    }

    _renderExplore() {
      const d = TS.Profile.data;
      const lvl = TS.levelById(d.dailyBuff.levelId);
      this.root.querySelector('[data-role="buff-label"]').innerHTML =
        `<b>×2 Metal alloy</b><small>${lvl.name} — chỉ hôm nay</small>`;

      // quest hôm nay
      const q = TS.Profile.questDef();
      const quest = d.quest;
      const btn = this.root.querySelector('[data-role="quest-btn"]');
      const lbl = this.root.querySelector('[data-role="quest-label"]');
      if (q && quest) {
        if (quest.claimed) {
          lbl.innerHTML = `<b>${q.desc}</b><small>Đã nhận +${q.alloy} alloy — hẹn ngày mai</small>`;
          btn.classList.add('done');
          btn.innerHTML = `<i>${ART.check}</i>`;
          btn.disabled = true;
        } else if (quest.progress >= q.target) {
          lbl.innerHTML = `<b>${q.desc}</b><small>Hoàn tất! Nhận +${q.alloy} alloy</small>`;
          btn.classList.add('ready');
          btn.innerHTML = `<i>${ART.check}</i>`;
          btn.disabled = false;
        } else {
          lbl.innerHTML = `<b>${q.desc}</b><small>Tiến độ ${quest.progress}/${q.target} — reward +${q.alloy} alloy</small>`;
          btn.classList.remove('ready', 'done');
          btn.innerHTML = `<i>${ART.quest}</i>`;
          btn.disabled = true;
        }
      }

      // sự kiện hiếm 7 ngày
      const eBtn = this.root.querySelector('[data-role="event-btn"]');
      const eLbl = this.root.querySelector('[data-role="event-label"]');
      if (TS.Profile.canClaimEvent()) {
        eLbl.innerHTML = `<b>Chốt 7 ngày đăng nhập</b><small>Nhận 1 Verdict token!</small>`;
        eBtn.classList.add('ready');
        eBtn.innerHTML = `<i>${ART.verdict}</i>`;
        eBtn.disabled = false;
      } else {
        eLbl.innerHTML = `<b>Chốt 7 ngày đăng nhập</b><small>Còn ${TS.Profile.daysUntilEvent()} ngày để nhận token</small>`;
        eBtn.classList.remove('ready');
        eBtn.innerHTML = `<i>${ART.verdict}</i>`;
        eBtn.disabled = true;
      }
    }

    _onQuestBtn() {
      if (TS.Profile.claimQuest()) {
        this._toast('Đã nhận reward quest hôm nay!');
        this._renderExplore();
        this._renderProfile();
      }
    }

    _onEventBtn() {
      if (TS.Profile.claimEvent()) {
        this._toast('Nhận thưởng sự kiện: +1 Verdict Token!');
        this._renderExplore();
      }
    }

    /* ==================================================
       sub-modals
       ================================================== */
    _openModal(html) {
      const modal = this.root.querySelector('[data-role="modal"]');
      const card = this.root.querySelector('[data-role="modal-card"]');
      card.innerHTML = `<button class="mm-modal-close" data-role="modal-close">✕</button>` + html;
      modal.classList.remove('hidden');
      const close = card.querySelector('[data-role="modal-close"]');
      if (close) close.addEventListener('click', () => this._closeModal());
    }

    _closeModal() {
      this.root.querySelector('[data-role="modal"]').classList.add('hidden');
    }

    _openProfile() {
      const d = TS.Profile.data;
      this._openModal(`
        <h3>HỒ SƠ</h3>
        <label class="mm-field">Tên người chơi
          <input type="text" maxlength="18" value="${d.name}" data-role="name-input">
        </label>
        <div class="mm-modal-row">UUID <b>#${d.uuid}</b> · Cấp <b>${d.playerLvl}</b> · EXP <b>${d.exp}/${TS.Profile.expNeeded()}</b></div>
        <button class="btn primary" data-role="save-name">Lưu tên</button>
        <button class="btn ghost danger" data-role="reset-profile">Đặt lại toàn bộ hồ sơ</button>`);
      const card = this.root.querySelector('[data-role="modal-card"]');
      card.querySelector('[data-role="save-name"]').addEventListener('click', () => {
        const v = card.querySelector('[data-role="name-input"]').value.trim();
        TS.Profile.data.name = v || 'Người chơi mới';
        TS.Profile.save();
        this._renderProfile();
        this._closeModal();
        this._toast('Đã lưu tên người chơi');
      });
      card.querySelector('[data-role="reset-profile"]').addEventListener('click', () => {
        TS.Profile.reset();
        this._renderAll();
        this._closeModal();
        this._toast('Đã đặt lại hồ sơ');
      });
    }

    _openLevelSelect() {
      const d = TS.Profile.data;
      const cards = TS.LEVELS.map((l) => {
        const locked = !!l.locked;
        const buffed = d.dailyBuff && d.dailyBuff.levelId === l.id;
        return `
          <div class="mm-lvl-card ${locked ? 'locked' : ''}" data-lvl="${l.id}">
            <b>${l.name}${locked ? ' 🔒' : ''}${buffed ? ' <span class="dbl">×2 ALLOY</span>' : ''}</b>
            <small>${l.desc}${locked ? '' : ` — ${l.stageCount()} stage`}</small>
          </div>`;
      }).join('');
      this._openModal(`
        <h3>CHỌN LEVEL</h3>
        <div class="mm-lvl-list">${cards}</div>`);
      this.root.querySelector('[data-role="modal-card"]').addEventListener('click', (e) => {
        const el = e.target.closest('[data-lvl]');
        if (!el || el.classList.contains('locked')) {
          if (el) this._toast('Level này chưa mở khóa (stub)');
          return;
        }
        TS.game.pendingLevelId = el.dataset.lvl;
        this.game.sm.switchTo('levelPlayer', { levelId: el.dataset.lvl });
      });
    }

    _openTankManager() {
      const d = TS.Profile.data;
      const tanks = [
        { id: 'novice', name: 'Novice', desc: 'Tank khởi đầu — special: Arsenal (dùng được mọi turret ally)', owned: true },
        { id: 'brawler', name: 'Brawler', desc: 'Tank cận chiến — sẽ mở qua research (stub)', owned: false },
        { id: 'marksman', name: 'Marksman', desc: 'Tank bắn xa — sẽ mở qua research (stub)', owned: false },
      ];
      this._openModal(`
        <h3>TANK MANAGER</h3>
        <div class="mm-lvl-list">${tanks.map((t) => `
          <div class="mm-lvl-card tank ${t.owned ? '' : 'locked'} ${(d.activeTank || 'novice') === t.id ? 'selected' : ''}" data-tank="${t.id}">
            <b>${t.name}${t.owned ? '' : ' 🔒'}</b>
            <small>${t.desc}</small>
          </div>`).join('')}</div>
        <div class="mm-modal-row">Tank đang chọn: <b>${(d.activeTank || 'novice') === 'novice' ? 'Novice' : d.activeTank}</b></div>`);
      this.root.querySelector('[data-role="modal-card"]').addEventListener('click', (e) => {
        const el = e.target.closest('[data-tank]');
        if (!el) return;
        if (el.classList.contains('locked')) {
          this._toast('Tank này chưa mở khóa — sẽ có qua research');
          return;
        }
        TS.Profile.data.activeTank = el.dataset.tank;
        TS.Profile.save();
        this._renderAll();
        this._closeModal();
        this._toast(`Đã chọn ${el.dataset.tank === 'novice' ? 'Novice' : el.dataset.tank} làm tank chính`);
      });
    }

    _openInventory() {
      const d = TS.Profile.data;
      const bp = d.blueprints;
      this._openModal(`
        <h3>INVENTORY</h3>
        <div class="mm-inv-grid">
          <div><i>${ART.alloy}</i>Metal alloy<b>${d.alloy}</b></div>
          <div><i>${ART.box}</i>Materials<b>${d.materials}</b></div>
          <div><i>${ART.verdict}</i>Verdict token<b>${d.verdict}</b></div>
          <div><i>${ART.play}</i>Upgrade point<b>${d.upgradePoints}</b></div>
          <div><i>${ART.box}</i>Blueprint common<b>${bp.common}</b></div>
          <div><i>${ART.box}</i>Blueprint uncommon<b>${bp.uncommon}</b></div>
          <div><i>${ART.box}</i>Blueprint rare<b>${bp.rare}</b></div>
        </div>
        <div class="mm-modal-row">Blueprint là vật phẩm research — dùng khi nâng node trong Research Tree (stub: chưa có công dụng khác).</div>`);
    }

    _toast(msg) {
      const t = this.root.querySelector('[data-role="toast"]');
      t.textContent = msg;
      t.classList.remove('show');
      void t.offsetWidth;
      t.classList.add('show');
    }

    update(dt) { /* menu tĩnh */ }
  };
})();
