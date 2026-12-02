/* ============================================================
   Scene — LEVEL PLAYER: đánh theo LEVEL/STAGE.
   - Level lấy từ menu (TS.game.pendingLevelId / onEnter params).
   - Mỗi stage: tường/props rebuild + xe địch mới + căn cứ địch
     mới (máu tăng theo stage). Mục tiêu stage: PHÁ CĂN CỨ ĐỊCH.
   - Base vỡ → xe địch còn lại nổ theo → banner → stage kế
     (xe người chơi GIỮ nguyên máu/đạn/đồ/nâng cấp đã mua).
   - Hết stage cuối: hoàn thành level → thưởng Metal alloy +
     materials + upgrade points + blueprint (vào TS.Profile).
   - Thua: xe mình hoặc căn cứ mình vỡ.
   ============================================================ */
(function () {
  'use strict';
  const TS = window.TS;

  const WORLD_W = 2200;
  const WORLD_H = 1300;

  function fmtTime(t) {
    const m = Math.floor(t / 60);
    const s = Math.floor(t % 60);
    return `${m}:${String(s).padStart(2, '0')}`;
  }

  TS.LevelPlayerScene = class LevelPlayerScene extends TS.Scene {
    constructor(game, name) {
      super(game, name);
      this.worldW = WORLD_W;
      this.worldH = WORLD_H;
      this.cam = { x: 0, y: 0 };
      this.state = 'playing';
      this.paused = false;
      this.kills = 0;
      this.levelId = null;
      this.level = null;
      this.stageIndex = 0;
      this._lastPlayerHp = null;
    }

    onEnter(params) {
      const lv = (params && params.levelId) || TS.game.pendingLevelId || 'level1';
      TS.game.pendingLevelId = null;
      this._startLevel(lv);
    }

    mount(container) {
      super.mount(container);

      // ——— world (chỉ khung; entity dựng trong _buildStage) ———
      this.world = document.createElement('div');
      this.world.className = 'world';
      const surface = document.createElement('div');
      surface.className = 'world-surface';
      surface.style.width = WORLD_W + 'px';
      surface.style.height = WORLD_H + 'px';
      this.world.appendChild(surface);
      this.root.appendChild(this.world);

      this._buildHud();
    }

    /* ==================================================
       Level / Stage
       ================================================== */
    _startLevel(levelId) {
      this.levelId = levelId;
      this.level = TS.levelById(levelId);
      this.kills = 0;
      this.stageIndex = 0;
      this.state = 'playing';
      this.paused = false;
      this._lastPlayerHp = null;
      // ——— research Universal ———
      this.livesLeft = TS.Profile.researchLvl('u.lives'); // mạng dự phòng
      this.bonusAlloy = 0; // alloy tích lũy từ UAlloyKill (thắng/thất bại đều nhận)

      // dọn sạch mọi entity còn lại (đạn, xác, pickup...)
      for (const e of this.entities.slice()) e.destroy();
      this.entities = [];
      this.player = null;

      // thống kê trận (dmg/kills theo turret — dùng cho quest hôm nay)
      this.battleStats = { dmg: {}, kills: {} };

      this._buildStage(0);
      this._buildTurretSlots(this.turretWrap);
      this._updateCamera(0, true);
    }

    _buildStage(i) {
      this.stageIndex = i;
      const stage = this.level.stages[i];

      // ——— căn cứ ———
      this.playerBase = this.addEntity(new TS.PlayerBase(this, 210, WORLD_H / 2));
      this.enemyBase = this.addEntity(new TS.EnemyBase(this, WORLD_W - 210, WORLD_H / 2, { hp: stage.baseHp }));

      // ——— xe người chơi: stage 0 tạo mới, stage sau GIỮ nguyên ———
      if (!this.player || this.player.dead) {
        this.player = this.addEntity(new TS.NoviceTank(this, 430, WORLD_H / 2, { hullAngle: 0 }));
        // research UStartingUpgrade: điểm nâng cấp miễn phí đầu trận
        this.player.upgradePoints += TS.Profile.researchLvl('u.start.up');
      }

      // ——— xe địch của stage ———
      this.enemies = stage.enemies.map((ed) =>
        TS.spawnEnemy(this, ed.kind, ed.x, ed.y, Object.assign({ anchor: { x: ed.x, y: ed.y } }, ed.opts)));

      // ——— tường chắn ———
      const walls = [
        [1100, 360, 40, 240],
        [1100, 940, 40, 240],
        [700, 430, 200, 40],
        [700, 870, 200, 40],
        [1700, 430, 200, 40],
        [1700, 870, 200, 40],
        [950, 530, 60, 60],
        [950, 770, 60, 60],
      ];
      for (const [x, y, w, h] of walls) this.addEntity(new TS.Wall(this, x, y, w, h));

      // ——— props: đá (không phá được) + thùng gỗ (phá được, rơi loot) ———
      const rocks = [
        [800, 180], [1400, 180], [800, 1120], [1400, 1120], [1180, 300], [1180, 1000],
      ];
      for (const [x, y] of rocks) this.addEntity(new TS.UnbreakableProp(this, x, y, 62, 62));

      const crates = [
        [600, 500], [600, 800], [950, 650], [1250, 500], [1250, 800], [1450, 650], [1750, 650],
      ];
      for (const [x, y] of crates) this.addEntity(new TS.BreakableProp(this, x, y, 54, 54, { hp: 35 }));

      // research UStartingGold: vàng khởi đầu mỗi stage
      if (this.player) {
        this.player.gold += 40 * TS.Profile.researchLvl('u.start.gold');
      }

      this._refreshStageTag();
    }

    // base địch vỡ → nổ nốt xe địch còn sống → sang stage kế / thắng
    _onStageCleared() {
      for (const e of this.enemies || []) {
        if (!e.dead) e.takeDamage(99999, null);
      }
      this.enemies = [];
      // ——— research Universal: hồi phục qua stage ———
      const p = this.player, rl = (k) => TS.Profile.researchLvl(k);
      if (p && !p.dead) {
        const hpR = rl('u.hp.replenish');
        if (hpR > 0 && p.hp < p.maxHp) {
          p.hp = Math.min(p.maxHp, Math.round(p.hp + p.maxHp * 0.25 * hpR));
        }
        const shR = rl('u.shield.replenish');
        if (shR > 0 && Math.random() < 0.2 * shR) p.setShielding(p.shieldCount + 1);
      }
      const next = this.stageIndex + 1;
      if (next >= this.level.stageCount()) {
        this._end(true);
        return;
      }
      this._showStageBanner(next);
      this._buildStage(next);
    }

    _refreshStageTag() {
      if (this.stageTagEl) {
        this.stageTagEl.textContent =
          `STAGE ${this.stageIndex + 1}/${this.level.stageCount()} · ${this.level.name.toUpperCase()} — ${this.level.stages[this.stageIndex].title.toUpperCase()}`;
      }
    }

    _showStageBanner(i) {
      if (!this.stageBannerEl) return;
      const el = this.stageBannerEl;
      el.innerHTML = `<b>STAGE ${i + 1}/${this.level.stageCount()}</b> — ${this.level.stages[i].title}`;
      el.classList.remove('show');
      void el.offsetWidth;
      el.classList.add('show');
      clearTimeout(this._bannerT);
      this._bannerT = setTimeout(() => el.classList.remove('show'), 2200);
    }

    solidRects() {
      const out = [];
      for (const e of this.entities) {
        if (e instanceof TS.Wall) out.push(e.rect);
        else if (e instanceof TS.Prop && !e.dead) out.push(e.rect);
        else if (e.isBase && !e.dead) out.push(e.rect);
      }
      return out;
    }

    // rơi loot ra đất (gọi từ Prop.die / khi xe địch vỡ)
    spawnPickup(x, y, type, value) {
      const p = this.addEntity(new TS.Pickup(this, x, y, type, value || null));
      TS.clampToScene(this, p);
      return p;
    }

    /* ==================================================
       HUD
       ================================================== */
    _buildHud() {
      const hud = document.createElement('div');
      hud.className = 'hud';

      // panel trái: xe + căn cứ mình
      const left = document.createElement('div');
      left.className = 'hud-top-left';
      left.innerHTML = `
        <div class="hud-box">
          <div class="hud-label">Xe của bạn — Novice Tank</div>
          <div class="bar"><div class="fill hp-player"></div></div>
          <div class="hud-value" data-role="hp-player-text"></div>
        </div>
        <div class="hud-box">
          <div class="hud-label">Căn cứ của bạn</div>
          <div class="bar"><div class="fill hp-player-base"></div></div>
          <div class="hud-value" data-role="hp-base-text"></div>
        </div>
        <div class="hud-box">
          <div class="hud-label">Tài nguyên</div>
          <div class="hud-value" data-role="res-text"></div>
          <div class="hud-value" data-role="buff-text"></div>
        </div>`;
      hud.appendChild(left);

      // panel phải: căn cứ địch
      const right = document.createElement('div');
      right.className = 'hud-top-right';
      right.innerHTML = `
        <div class="hud-box">
          <div class="hud-label">Căn cứ địch — MỤC TIÊU CỦA STAGE</div>
          <div class="bar"><div class="fill hp-enemy-base"></div></div>
          <div class="hud-value" data-role="hp-enemy-text"></div>
        </div>`;
      hud.appendChild(right);

      // tag stage + level
      this.stageTagEl = document.createElement('div');
      this.stageTagEl.className = 'scene-tag';
      hud.appendChild(this.stageTagEl);

      // banner giữa màn khi sang stage mới
      this.stageBannerEl = document.createElement('div');
      this.stageBannerEl.className = 'stage-banner';
      hud.appendChild(this.stageBannerEl);

      // ô chọn turret (arsenal của NoviceTank — tự gồm turret ally mới)
      // slots dựng trong _startLevel (player tạo lúc đó)
      this.turretWrap = document.createElement('div');
      this.turretWrap.className = 'turrets';
      hud.appendChild(this.turretWrap);

      // hints
      const hints = document.createElement('div');
      hints.className = 'hints';
      hints.innerHTML = `
        <kbd>W A S D</kbd> lái xe &nbsp;·&nbsp; <kbd>Chuột</kbd> ngắm &nbsp;·&nbsp; <kbd>Click / Space</kbd> bắn<br>
        <kbd>1 2 3</kbd> / <kbd>Q E</kbd> — đổi pháo &nbsp;·&nbsp; <kbd>P</kbd> cửa hàng &nbsp;·&nbsp; <kbd>Esc</kbd> tạm dừng<br>
        <kbd>L</kbd> mìn &nbsp;·&nbsp; <kbd>K</kbd> khiên &nbsp;·&nbsp; <kbd>J</kbd> tăng tốc &nbsp;·&nbsp; <kbd>H</kbd> nam châm &nbsp;·&nbsp; <kbd>G</kbd> hồi sửa`;
      hud.appendChild(hints);

      // rack đồ dùng — nút tròn dọc mép phải giữa màn hình
      const rack = document.createElement('div');
      rack.className = 'item-rack';
      this.itemBtns = {};
      const ITEM_DEFS = [
        ['mine', 'L', 'Mìn — nổ lan khi địch bám vào'],
        ['shield', 'K', 'Lá chắn — giảm 55% sát thương'],
        ['speed', 'J', 'Tăng tốc — +45% tốc chạy'],
        ['magnet', 'H', 'Nam châm — hút item trên đất'],
        ['repair', 'G', 'Hồi sửa — hồi HP tức thì'],
      ];
      for (const [key, hotkey, tip] of ITEM_DEFS) {
        const btn = document.createElement('button');
        btn.className = 'item-btn item-' + key;
        btn.title = `${tip} (${hotkey})`;
        btn.innerHTML = `<span class="ico"></span><span class="cnt">0</span><span class="hk">${hotkey}</span>`;
        btn.addEventListener('mousedown', (e) => e.stopPropagation());
        btn.addEventListener('click', () => this.player.useItem(key));
        rack.appendChild(btn);
        this.itemBtns[key] = { el: btn, cnt: btn.querySelector('.cnt') };
      }
      hud.appendChild(rack);

      // mũi tên chỉ căn cứ địch khi ra khỏi màn hình
      this.arrowEl = document.createElement('div');
      this.arrowEl.className = 'obj-arrow';
      this.arrowEl.innerHTML = '<div class="ring"></div><div class="tri"></div>';
      hud.appendChild(this.arrowEl);

      // vignette trúng đạn
      this.vignetteEl = document.createElement('div');
      this.vignetteEl.className = 'vignette';
      hud.appendChild(this.vignetteEl);

      // overlay pause / kết thúc
      this.overlay = document.createElement('div');
      this.overlay.className = 'overlay hidden';
      hud.appendChild(this.overlay);

      this.ui = {
        hpPlayerFill: left.querySelector('.hp-player'),
        hpPlayerText: left.querySelector('[data-role="hp-player-text"]'),
        hpBaseFill: left.querySelector('.hp-player-base'),
        hpBaseText: left.querySelector('[data-role="hp-base-text"]'),
        resText: left.querySelector('[data-role="res-text"]'),
        buffText: left.querySelector('[data-role="buff-text"]'),
        hpEnemyFill: right.querySelector('.hp-enemy-base'),
        hpEnemyText: right.querySelector('[data-role="hp-enemy-text"]'),
      };

      this.root.appendChild(hud);
      this.hud = hud;
    }

    // turret slots: dựng khi player mới (player giữ qua stage)
    _buildTurretSlots(twrap) {
      twrap.innerHTML = '';
      this.turretSlots = this.player.turrets.map((t, i) => {
        const slot = document.createElement('div');
        slot.className = 'turret-slot';
        slot.innerHTML = `
          <div class="slot-head"><span class="key">${i + 1}</span><span class="tname">${t.spec.short}</span></div>
          <div class="tdesc">${t.spec.desc}</div>
          <div class="cd"></div>`;
        slot.addEventListener('mousedown', (e) => e.stopPropagation());
        slot.addEventListener('click', () => this.player.selectTurret(i));
        twrap.appendChild(slot);
        return { el: slot, cd: slot.querySelector('.cd') };
      });
    }

    _setText(el, s) {
      if (el._t !== s) { el._t = s; el.textContent = s; }
    }

    /* ==================================================
       Vòng update mỗi frame
       ================================================== */
    update(dt) {
      // P — cửa hàng; Esc — tạm dừng
      if (this.state === 'playing') {
        if (this.game.input.pressed('KeyP')) TS.Shop.toggle();
        else if (this.game.input.pressed('Escape')) {
          if (TS.Shop.open) TS.Shop.close();
          else this._togglePause();
        }
      }
      if (this.paused || this.state !== 'playing') return;

      // input người chơi trước, rồi mới update entity (đạn, AI, va chạm)
      this.player.handleInput(this.game.input, this._mouseWorld(), dt);
      super.update(dt);
      this._separateTanks();
      this._updateCamera(dt);
      this._updateHud();
      this._checkEnd();
    }

    _mouseWorld() {
      return { x: this.game.input.mouse.x + this.cam.x, y: this.game.input.mouse.y + this.cam.y };
    }

    _separateTanks() {
      const tanks = this.entities.filter((e) => e instanceof TS.Tank && !e.dead);
      for (let i = 0; i < tanks.length; i++) {
        for (let j = i + 1; j < tanks.length; j++) {
          const a = tanks[i], b = tanks[j];
          const dx = b.x - a.x, dy = b.y - a.y;
          const d = Math.hypot(dx, dy) || 0.01;
          const min = a.radius + b.radius;
          if (d < min) {
            const push = (min - d) / 2;
            const nx = dx / d, ny = dy / d;
            a.x -= nx * push; a.y -= ny * push;
            b.x += nx * push; b.y += ny * push;
          }
        }
      }
    }

    _updateCamera(dt, snap) {
      const vw = window.innerWidth, vh = window.innerHeight;
      const tx = TS.clamp(this.player.x - vw / 2, 0, Math.max(0, WORLD_W - vw));
      const ty = TS.clamp(this.player.y - vh / 2, 0, Math.max(0, WORLD_H - vh));
      if (snap) { this.cam.x = tx; this.cam.y = ty; }
      else {
        this.cam.x += (tx - this.cam.x) * Math.min(1, dt * 6);
        this.cam.y += (ty - this.cam.y) * Math.min(1, dt * 6);
      }
      this.world.style.transform = `translate3d(${-Math.round(this.cam.x)}px,${-Math.round(this.cam.y)}px,0)`;
    }

    _updateHud() {
      const p = this.player, pb = this.playerBase, eb = this.enemyBase, ui = this.ui;

      ui.hpPlayerFill.style.width = (p.hp / p.maxHp * 100).toFixed(1) + '%';
      this._setText(ui.hpPlayerText, `HP xe: ${Math.ceil(p.hp)} / ${p.maxHp}${p.shieldCount ? ` · Chốt chặn: ${p.shieldMarks.length}/${p.shieldCount}` : ''}`);
      ui.hpBaseFill.style.width = (pb.hp / pb.maxHp * 100).toFixed(1) + '%';
      this._setText(ui.hpBaseText, `HP căn cứ: ${Math.ceil(pb.hp)} / ${pb.maxHp}`);
      ui.hpEnemyFill.style.width = (eb.hp / eb.maxHp * 100).toFixed(1) + '%';
      this._setText(ui.hpEnemyText, `HP căn cứ địch: ${Math.ceil(eb.hp)} / ${eb.maxHp}`);

      // tài nguyên (vàng / đạn / điểm nâng cấp) + buff đang chạy
      const ammoStr = p.ammo <= 0 ? 'HẾT ĐẠN!' : Math.ceil(p.ammo) + ' viên';
      this._setText(ui.resText, `Vàng: ${p.gold} · Đạn: ${ammoStr} · Điểm nâng: ${p.upgradePoints}`);
      ui.resText.classList.toggle('no-ammo', p.ammo <= 0);
      const buffNames = { speed: 'Tăng tốc', rapid: 'Nổ nhanh', shield: 'Khiên', magnet: 'Nam châm', slow: 'Bị chậm' };
      const buffParts = [];
      for (const k of ['speed', 'rapid', 'shield', 'magnet', 'slow']) {
        if (p.buffs[k] > 0) buffParts.push(`${buffNames[k]} ${Math.ceil(p.buffs[k])}s`);
      }
      this._setText(ui.buffText, buffParts.length ? buffParts.join(' · ') : '—');

      // turret slots: active + cooldown
      this.turretSlots.forEach((slot, i) => {
        const t = p.turrets[i];
        slot.el.classList.toggle('active', i === p.activeTurret);
        slot.cd.style.height = t.ready ? '0%' : (t.cd / t.spec.cooldown * 100).toFixed(0) + '%';
      });

      // rack đồ dùng: số lượng + trạng thái còn/không còn
      for (const key in this.itemBtns) {
        const def = this.itemBtns[key];
        const n = p.items[key] || 0;
        def.cnt.textContent = n;
        def.el.classList.toggle('empty', n <= 0);
      }

      // nháy viền khi xe trúng đạn
      if (this._lastPlayerHp == null) this._lastPlayerHp = p.hp;
      if (p.hp < this._lastPlayerHp) {
        const v = this.vignetteEl;
        v.classList.remove('hurt');
        void v.offsetWidth;
        v.classList.add('hurt');
      }
      this._lastPlayerHp = p.hp;

      this._updateArrow();
    }

    _updateArrow() {
      const b = this.enemyBase;
      if (!b || b.dead) { this.arrowEl.style.opacity = '0'; return; }
      const sx = b.x - this.cam.x, sy = b.y - this.cam.y;
      const vw = window.innerWidth, vh = window.innerHeight;
      const onScreen = sx > 40 && sx < vw - 40 && sy > 40 && sy < vh - 40;
      if (onScreen) { this.arrowEl.style.opacity = '0'; return; }
      const cx = vw / 2, cy = vh / 2;
      const dx = sx - cx, dy = sy - cy;
      const k = Math.min((vw / 2 - 46) / Math.abs(dx || 0.001), (vh / 2 - 46) / Math.abs(dy || 0.001));
      const px = cx + dx * k, py = cy + dy * k;
      const ang = Math.atan2(dy, dx);
      this.arrowEl.style.opacity = '1';
      this.arrowEl.style.left = px + 'px';
      this.arrowEl.style.top = py + 'px';
      this.arrowEl.style.transform = `rotate(${ang}rad)`;
    }

    /* ==================================================
       Sự kiện từ entity
       ================================================== */
    onTankDestroyed(tank, source) {
      if (tank.team === 'enemy') {
        this.kills++;
        // xe địch vỡ rơi 2 xu vàng quanh xác
        for (let i = 0; i < 2; i++) {
          this.spawnPickup(tank.x + TS.rand(-45, 45), tank.y + TS.rand(-45, 45), 'coin', 20);
        }
        // track kill theo turret (chỉ đếm xe người chơi hạ bằng đạn của mình)
        this.battleStats.kills._any = (this.battleStats.kills._any || 0) + 1;
        if (source && source.owner && source.owner.isPlayer && source.turretId) {
          this.battleStats.kills[source.turretId] = (this.battleStats.kills[source.turretId] || 0) + 1;
        }
        // ——— research Universal: thưởng theo kill ———
        const rl = (k) => TS.Profile.researchLvl(k);
        this.bonusAlloy += 2 * rl('u.alloy.kill'); // tích lũy, nhận khi trận kết thúc
        if (this.player) this.player.gold += 2 * rl('u.gold.kill'); // vàng trong trận
      }
    }

    // căn cứ địch vỡ: rơi chắc chắn Upgrade Point + vàng
    onBaseDestroyed(base) {
      if (base.team === 'enemy') {
        for (let i = 0; i < 2; i++) {
          this.spawnPickup(base.x + TS.rand(-50, 50), base.y + TS.rand(-50, 50), 'upoint');
        }
        for (let i = 0; i < 3; i++) {
          this.spawnPickup(base.x + TS.rand(-70, 70), base.y + TS.rand(-70, 70), 'coin', 20);
        }
      }
    }

    _checkEnd() {
      if (this.state !== 'playing') return;
      if (this.enemyBase.dead) this._onStageCleared();
      else if (this.playerBase.dead) this._end(false);
      else if (this.player.dead) {
        // ——— research Universal: mạng dự phòng — còn mạng thì hồi sinh ———
        if (this.livesLeft > 0) {
          this.livesLeft--;
          this._revivePlayer();
        } else {
          this._end(false);
        }
      }
    }

    _revivePlayer() {
      const p = this.player;
      p.dead = false;
      p.hp = Math.round(p.maxHp * 0.5);
      p.el.classList.remove('wrecked', 'moving');
      if (p.hpBar) p.hpBar.style.opacity = '1';
      TS.FX.spark(this, p.x, p.y, 1.6);
    }

    _end(win) {
      if (this.state !== 'playing') return;
      this.state = win ? 'won' : 'lost';

      // hoàn thành level → thưởng vào hồ sơ (metal alloy + materials
      // + upgrade points + blueprint random common/uncommon/rare)
      let body;
      const backBtns = [
        { label: 'Về menu chính', primary: true, onClick: () => this.game.sm.switchTo('menu') },
        { label: 'Chơi lại', onClick: () => this.game.sm.switchTo('levelPlayer', { levelId: this.levelId }) },
      ];
      if (win) {
        const rw = this.level.reward(this.kills);
        const bp = TS.rollBlueprint();
        // buff hôm nay: level trùng dailyBuff → alloy ×2; UAlloyWin: +10%/cấp
        const dbl = TS.Profile.data.dailyBuff &&
          TS.Profile.data.dailyBuff.levelId === this.levelId;
        const alloyGain = Math.round(
          rw.alloy * (dbl ? 2 : 1) * (1 + 0.1 * TS.Profile.researchLvl('u.alloy.win'))
        ) + this.bonusAlloy;
        TS.Profile.grant({
          alloy: alloyGain, materials: rw.materials,
          upgradePoints: rw.upgradePoints, blueprint: bp,
        });
        // thống kê ngày + exp (level up có thể xảy ra)
        TS.Profile.addBattleStats(this.battleStats);
        const expGain = 80 * this.level.stageCount() + 10 * this.kills;
        const lvlUps = TS.Profile.addExp(expGain);
        body = `
          <div class="stat-line">Thời gian: <b>${fmtTime(this.time)}</b></div>
          <div class="stat-line">Xe địch đã hạ: <b>${this.kills}</b></div>
          <div class="reward-line">Metal alloy: <b>+${alloyGain}</b>${dbl ? ' <span class="dbl">×2 buff hôm nay!</span>' : ''}${this.bonusAlloy ? ` <span class="dbl">(gồm +${this.bonusAlloy} bonus kill)</span>` : ''}</div>
          <div class="reward-line">Materials: <b>+${rw.materials}</b> (stub)</div>
          <div class="reward-line">Upgrade points: <b>+${rw.upgradePoints}</b></div>
          <div class="reward-line">Turret blueprint: <b>${bp}</b></div>
          <div class="reward-line">EXP: <b>+${expGain}</b>${lvlUps ? ` <span class="dbl">LÊN CẤP ${TS.Profile.data.playerLvl}!</span>` : ''}</div>`;
      } else {
        // ——— thất bại: vẫn nhận thưởng theo tiêu chí kill (UAlloyKill +
        //     exp theo số xe hạ + quest hôm nay). KHÔNG tính thưởng hoàn
        //     thành level và các tiêu chí liên quan (materials/upgrade
        //     points/blueprint/daily buff ×2/exp completion). ———
        TS.Profile.grant({ alloy: this.bonusAlloy });
        TS.Profile.addBattleStats(this.battleStats);
        const expGain = 10 * this.kills;
        TS.Profile.addExp(expGain);
        body = `
          <div class="stat-line">Thời gian: <b>${fmtTime(this.time)}</b></div>
          <div class="stat-line">Xe địch đã hạ: <b>${this.kills}</b></div>
          <div class="stat-line">${this.playerBase.dead
            ? 'Căn cứ của bạn đã bị phá hủy.'
            : 'Xe của bạn đã bị phá hủy.'}</div>
          <div class="reward-title">Thưởng khi thất bại — theo tiêu chí hạ xe (không tính thưởng hoàn thành level)</div>
          <div class="reward-line">Metal alloy (bonus kill): <b>+${this.bonusAlloy}</b></div>
          <div class="reward-line">EXP (theo số xe hạ): <b>+${expGain}</b></div>
          <div class="reward-line">Quest hôm nay: <b>đã cập nhật tiến độ</b></div>`;
      }
      this._showOverlay({
        cls: win ? 'win' : 'lose',
        title: win ? 'HOÀN THÀNH LEVEL!' : 'THẤT BẠI',
        body,
        buttons: backBtns,
      });
    }

    _togglePause() {
      if (this.paused) {
        this.paused = false;
        this._hideOverlay();
        return;
      }
      this.paused = true;
      this._showOverlay({
        cls: '',
        title: 'TẠM DỪNG',
        body: 'Nhấn <b>Esc</b> hoặc nút bên dưới để tiếp tục.',
        buttons: [
          { label: 'Tiếp tục', primary: true, onClick: () => this._togglePause() },
          { label: 'Về menu chính', onClick: () => this.game.sm.switchTo('menu') },
        ],
      });
    }

    _showOverlay({ cls = '', title, body = '', buttons = [] }) {
      this.overlay.className = 'overlay ' + cls;
      const card = document.createElement('div');
      card.className = 'card';
      const h = document.createElement('h1');
      h.textContent = title;
      card.appendChild(h);
      const b = document.createElement('div');
      b.className = 'overlay-body';
      b.innerHTML = body;
      card.appendChild(b);
      const row = document.createElement('div');
      row.className = 'btn-row';
      for (const def of buttons) {
        const btn = document.createElement('button');
        btn.className = 'btn' + (def.primary ? ' primary' : '');
        btn.textContent = def.label;
        btn.addEventListener('click', () => { btn.blur(); def.onClick(); });
        row.appendChild(btn);
      }
      card.appendChild(row);
      this.overlay.innerHTML = '';
      this.overlay.appendChild(card);
    }

    _hideOverlay() { this.overlay.classList.add('hidden'); }

    onResize() { this._updateCamera(0, true); }
  };
})();
