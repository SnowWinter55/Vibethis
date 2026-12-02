/* ============================================================
   Scene — MAIN MENU: hồ sơ, chọn tank (stub), chọn level,
   vào trận / research / nhận thưởng sự kiện hiếm.
   Wallet + tiến trình lưu localStorage qua TS.Profile.
   ============================================================ */
(function () {
  'use strict';
  const TS = window.TS;

  TS.MenuScene = class MenuScene extends TS.Scene {
    constructor(game, name) {
      super(game, name);
      this.selectedLevel = 'level1';
      this.selectedTank = 'novice';
    }

    mount(container) {
      super.mount(container);
      const P = TS.Profile.data;
      this.root.innerHTML = `
        <div class="menu-wrap">
          <div class="menu-title">
            <h1>TANK SHOOTER</h1>
            <div class="menu-sub">topdown 2D · DOM engine · SCENE · MAIN MENU</div>
          </div>

          <div class="menu-grid">
            <div class="menu-card menu-profile">
              <h3>HỒ SƠ</h3>
              <label class="menu-field">Tên người chơi
                <input type="text" maxlength="18" data-role="player-name" value="${P.name}">
              </label>
              <div class="menu-wallet" data-role="wallet"></div>
              <button class="btn small" data-role="claim-event"></button>
              <button class="btn small ghost" data-role="reset-profile">Đặt lại hồ sơ</button>
              <div class="menu-toast" data-role="toast"></div>
            </div>

            <div class="menu-card">
              <h3>CHỌN TANK</h3>
              <div class="menu-tanks" data-role="tank-list"></div>
            </div>

            <div class="menu-card">
              <h3>CHỌN LEVEL</h3>
              <div class="menu-levels" data-role="level-list"></div>
            </div>
          </div>

          <div class="menu-actions">
            <button class="btn primary big" data-role="go-battle">VÀO TRẬN</button>
            <button class="btn big" data-role="go-research">RESEARCH</button>
          </div>
        </div>`;
      this._bind();
      this._renderAll();
    }

    _bind() {
      const $ = (sel) => this.root.querySelector(sel);
      const nameInput = $('[data-role="player-name"]');
      nameInput.addEventListener('change', () => {
        TS.Profile.data.name = nameInput.value.trim() || 'Người chơi mới';
        TS.Profile.save();
        this._toast('Đã lưu tên người chơi');
      });

      this.root.addEventListener('click', (e) => {
        const tankCard = e.target.closest('[data-tank]');
        if (tankCard && !tankCard.classList.contains('locked')) {
          this.selectedTank = tankCard.dataset.tank;
          this._renderTanks();
          return;
        }
        const lvlCard = e.target.closest('[data-level]');
        if (lvlCard && !lvlCard.classList.contains('locked')) {
          this.selectedLevel = lvlCard.dataset.level;
          this._renderLevels();
          return;
        }
        const role = e.target.closest('[data-role]');
        if (!role) return;
        if (role.dataset.role === 'go-battle') {
          if (this.selectedTank !== 'novice') { this._toast('Tank này chưa mở khóa!'); return; }
          TS.game.pendingLevelId = this.selectedLevel;
          this.game.sm.switchTo('levelPlayer', { levelId: this.selectedLevel });
        } else if (role.dataset.role === 'go-research') {
          this.game.sm.switchTo('research');
        } else if (role.dataset.role === 'claim-event') {
          if (TS.Profile.claimEvent()) {
            this._toast('Nhận thưởng sự kiện: +1 Verdict Token!');
            this._renderAll();
          }
        } else if (role.dataset.role === 'reset-profile') {
          TS.Profile.reset();
          nameInput.value = TS.Profile.data.name;
          this.selectedLevel = 'level1';
          this._renderAll();
          this._toast('Đã đặt lại hồ sơ');
        }
      });
    }

    _renderAll() {
      this._renderWallet();
      this._renderEvent();
      this._renderTanks();
      this._renderLevels();
    }

    _renderWallet() {
      const d = TS.Profile.data;
      const el = this.root.querySelector('[data-role="wallet"]');
      el.innerHTML = `
        <div><span>Metal alloy</span><b>${d.alloy}</b></div>
        <div><span>Materials</span><b>${d.materials}</b></div>
        <div class="rare"><span>Verdict token</span><b>${d.verdict}</b></div>
        <div><span>Upgrade point</span><b>${d.upgradePoints}</b></div>
        <div><span>Blueprint (C/U/R)</span><b>${d.blueprints.common}/${d.blueprints.uncommon}/${d.blueprints.rare}</b></div>`;
    }

    _renderEvent() {
      const btn = this.root.querySelector('[data-role="claim-event"]');
      if (TS.Profile.canClaimEvent()) {
        btn.disabled = false;
        btn.textContent = 'NHẬN THƯỞNG SỰ KIỆN (7 ngày)';
        btn.classList.add('glow');
      } else {
        btn.disabled = true;
        btn.textContent = `Sự kiện hiếm — còn ${TS.Profile.daysUntilEvent()} ngày`;
        btn.classList.remove('glow');
      }
    }

    _renderTanks() {
      const TANKS = [
        { id: 'novice', name: 'Novice', desc: 'Tank khởi đầu — special: Arsenal (mọi turret ally)', owned: true },
        { id: 'brawler', name: 'Brawler', desc: 'Sẽ mở qua research (stub)', owned: false },
        { id: 'marksman', name: 'Marksman', desc: 'Sẽ mở qua research (stub)', owned: false },
      ];
      const el = this.root.querySelector('[data-role="tank-list"]');
      el.innerHTML = TANKS.map((t) => `
        <div class="menu-item ${this.selectedTank === t.id ? 'selected' : ''} ${t.owned ? '' : 'locked'}" data-tank="${t.id}">
          <b>${t.name}${t.owned ? '' : ' 🔒'}</b>
          <small>${t.desc}</small>
        </div>`).join('');
    }

    _renderLevels() {
      const el = this.root.querySelector('[data-role="level-list"]');
      el.innerHTML = TS.LEVELS.map((l) => {
        const sel = this.selectedLevel === l.id ? 'selected' : '';
        const lock = l.locked ? 'locked' : '';
        return `
          <div class="menu-item ${sel} ${lock}" data-level="${l.id}">
            <b>${l.name}${l.locked ? ' 🔒' : ''}</b>
            <small>${l.desc}${l.locked ? '' : ` — ${l.stageCount()} stage`}</small>
          </div>`;
      }).join('');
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
