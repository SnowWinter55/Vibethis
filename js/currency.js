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
    // hồ sơ người chơi
    uuid: '',
    playerLvl: 1,
    exp: 0,
    // buff tiền tệ hôm nay (1 level random nhận ×2 alloy khi thắng)
    dailyBuff: null, // { date: '2026-01-02', levelId: 'level1' }
    // quest hôm nay (random theo ngày, tiến độ từ battle stats)
    quest: null, // { date, id, progress, claimed }
    // tổng battle stats theo ngày hiện tại
    dayStats: null, // { date, dmg: {turretId: n}, kills: {turretId: n} }
  };

  const WEEK = 7 * 24 * 3600 * 1000;

  function todayStr() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  // hash chuỗi ngày → số (random deterministic theo ngày)
  function hashStr(s) {
    let h = 0;
    for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
    return h;
  }

  // danh sách quest hôm nay (thêm dần sau)
  TS.QUESTS = [
    { id: 'q_kill_cannon', desc: 'Hạ 4 xe bằng Pháo chuẩn', stat: 'kills', turret: 'cannon', target: 4, alloy: 45 },
    { id: 'q_dmg_buck', desc: 'Gây 2500 sát thương bằng Buckshot', stat: 'dmg', turret: 'buckshot', target: 2500, alloy: 45 },
    { id: 'q_kill_mg', desc: 'Hạ 3 xe bằng Liên thanh', stat: 'kills', turret: 'autocannon', target: 3, alloy: 45 },
    { id: 'q_dmg_cannon', desc: 'Gây 2000 sát thương bằng Pháo chuẩn', stat: 'dmg', turret: 'cannon', target: 2000, alloy: 45 },
    { id: 'q_kill_any', desc: 'Hạ 6 xe địch (bất kỳ turret)', stat: 'kills', turret: '_any', target: 6, alloy: 35 },
  ];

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
      // UUID 6 ký tự hex — sinh 1 lần
      if (!this.data.uuid) {
        this.data.uuid = '';
        for (let i = 0; i < 6; i++) this.data.uuid += '0123456789ABCDEF'[Math.floor(Math.random() * 16)];
        this.save();
      }
      this.ensureDaily();
      return this.data;
    },

    // ——— daily: buff ×2 alloy cho 1 level + quest theo ngày ———
    ensureDaily() {
      const today = todayStr();
      if (!this.data.dailyBuff || this.data.dailyBuff.date !== today) {
        const pool = (this.data.unlockedLevels || ['level1']).slice();
        const pick = pool[hashStr(today + 'buff') % pool.length];
        this.data.dailyBuff = { date: today, levelId: pick };
        this.save();
      }
      if (!this.data.quest || this.data.quest.date !== today) {
        const q = TS.QUESTS[hashStr(today + 'quest') % TS.QUESTS.length];
        this.data.quest = { date: today, id: q.id, progress: 0, claimed: false };
        this.save();
      }
      if (!this.data.dayStats || this.data.dayStats.date !== today) {
        this.data.dayStats = { date: today, dmg: {}, kills: {} };
        this.save();
      }
      return this.data;
    },

    questDef() {
      return TS.QUESTS.find((q) => q.id === (this.data.quest && this.data.quest.id)) || null;
    },

    // cộng battle stats (dmg/kills theo turretId) vào stats ngày + quest progress
    addBattleStats(stats) {
      this.ensureDaily();
      const ds = this.data.dayStats;
      for (const t in stats.dmg || {}) ds.dmg[t] = (ds.dmg[t] || 0) + stats.dmg[t];
      for (const t in stats.kills || {}) ds.kills[t] = (ds.kills[t] || 0) + stats.kills[t];
      const q = this.questDef();
      if (q && this.data.quest && !this.data.quest.claimed) {
        let v;
        if (q.stat === 'kills') {
          v = q.turret === '_any'
            ? Object.values(ds.kills).reduce((a, b) => a + b, 0)
            : (ds.kills[q.turret] || 0);
        } else {
          v = q.turret === '_any'
            ? Object.values(ds.dmg).reduce((a, b) => a + b, 0)
            : (ds.dmg[q.turret] || 0);
          v = Math.floor(v);
        }
        this.data.quest.progress = Math.min(q.target, v);
      }
      this.save();
    },

    claimQuest() {
      const q = this.questDef();
      if (!q || !this.data.quest || this.data.quest.claimed) return false;
      if (this.data.quest.progress < q.target) return false;
      this.data.quest.claimed = true;
      this.data.alloy += q.alloy;
      this.save();
      return true;
    },

    // ——— exp / level ———
    expNeeded() { return 120 * this.data.playerLvl; },
    addExp(n) {
      this.data.exp += n;
      let ups = 0;
      while (this.data.exp >= this.expNeeded()) {
        this.data.exp -= this.expNeeded();
        this.data.playerLvl++;
        ups++;
      }
      this.save();
      return ups;
    },

    // ——— tiêu blueprint (ưu tiên common → uncommon → rare) ———
    spendBlueprint(n) {
      const bp = this.data.blueprints;
      if (bp.common + bp.uncommon + bp.rare < n) return false;
      let left = n;
      const take = (k) => { const t = Math.min(bp[k], left); bp[k] -= t; left -= t; };
      take('common'); take('uncommon'); take('rare');
      this.save();
      return true;
    },

    // đếm blueprint đang có (mọi hạng)
    blueprintCount() {
      const bp = this.data.blueprints;
      return bp.common + bp.uncommon + bp.rare;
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
