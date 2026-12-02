/* ============================================================
   Profile — hồ sơ & tiền tệ dùng chung giữa các scene.
   - Metal alloy: tiền thường, nhận sau khi hoàn thành level.
   - Materials: nguyên liệu research (nguồn stub — level thả ít).
   - Verdict token: tiền hiếm (sự kiện hiếm: chốt 7 ngày đăng
     nhập / hạ boss — boss để sau). Nâng research mà không cần
     alloy + materials.
   - Upgrade points: điểm nâng cấp — trong trận 1 điểm = nâng
     một upgrade bằng gold MIỄN PHÍ 1 lần. Thùng gỗ rơi lẻ tẻ,
     căn cứ địch vỡ chắc chắn rơi.
   - Blueprints (turret blueprint common/uncommon/rare): vật
     phẩm research — hiện chỉ về kho, chưa có công dụng (stub).
   - research: { nodeId: lvl } — trạng thái cây research.
   Persist bằng localStorage.
   ============================================================ */
(function () {
  'use strict';
  const TS = (window.TS = window.TS || {});

  const DEFAULTS = {
    name: '',
    alloy: 0,
    materials: 0,
    verdict: 0,
    upgradePoints: 0,
    blueprints: { common: 0, uncommon: 0, rare: 0 },
    research: {},
    lastEventClaim: 0,
    unlockedLevels: ['level1'],
  };

  const WEEK = 7 * 24 * 3600 * 1000;

  TS.Profile = {
    KEY: 'ts_profile_v2',
    data: null,

    load() {
      let d = null;
      try { d = JSON.parse(localStorage.getItem(this.KEY)); } catch (e) { d = null; }
      this.data = Object.assign({}, DEFAULTS, d || {});
      this.data.blueprints = Object.assign({}, DEFAULTS.blueprints, (d && d.blueprints) || {});
      this.data.research = (d && d.research) || {};
      this.data.unlockedLevels = (d && d.unlockedLevels) || ['level1'];
      if (!this.data.name) this.data.name = 'Người chơi mới';
      return this.data;
    },

    save() {
      try { localStorage.setItem(this.KEY, JSON.stringify(this.data)); } catch (e) { /* private mode */ }
    },

    reset() {
      this.data = JSON.parse(JSON.stringify(DEFAULTS));
      this.data.name = 'Người chơi mới';
      this.save();
    },

    // ——— research ———
    researchLvl(nodeId) { return this.data.research[nodeId] || 0; },
    setResearch(nodeId, lvl) { this.data.research[nodeId] = lvl; this.save(); },

    // ——— nhận thưởng ———
    grant(rw) {
      const d = this.data;
      if (rw.alloy) d.alloy += rw.alloy;
      if (rw.materials) d.materials += rw.materials;
      if (rw.verdict) d.verdict += rw.verdict;
      if (rw.upgradePoints) d.upgradePoints += rw.upgradePoints;
      if (rw.blueprint) d.blueprints[rw.blueprint]++;
      this.save();
    },

    // ——— sự kiện hiếm: thưởng chốt 7 ngày đăng nhập (stub boss) ———
    canClaimEvent() { return Date.now() - (this.data.lastEventClaim || 0) >= WEEK; },
    daysUntilEvent() {
      const left = WEEK - (Date.now() - (this.data.lastEventClaim || 0));
      return Math.max(0, Math.ceil(left / 86400000));
    },
    claimEvent() {
      if (!this.canClaimEvent()) return false;
      this.data.verdict += 1;
      this.data.lastEventClaim = Date.now();
      this.save();
      return true;
    },
  };

  TS.Profile.load();
})();
