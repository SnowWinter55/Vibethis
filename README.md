# Tank Shooter — Topdown 2D (DOM-based)

Game bắn xe tăng nhìn từ trên xuống, render 100% bằng DOM (không canvas).
Mở thẳng `index.html` bằng trình duyệt là chơi được — không cần build step,
không cần server.

## Cấu trúc thư mục

```
tank-shooter/
├── index.html              # điểm vào, khai báo thứ tự load script
├── css/
│   └── style.css           # toàn bộ visual: entity, HUD, fx, overlay, menu, research
└── js/
    ├── main.js             # bootstrap: input, đăng ký scene, game loop (rAF)
    ├── input.js            # bàn phím + chuột (edge-triggered justPressed)
    ├── scene.js            # Scene base + SceneManager (switchTo có params/onEnter)
    ├── entity.js           # Entity base (div anchor, hp bar, damage/die)
    ├── fx.js               # hiệu ứng nổ/tia lửa/zap/chặn (DOM, tự hủy)
    ├── currency.js         # TS.Profile: alloy/materials/verdict/upgrade points/
    │                       #   blueprints/research — persist localStorage
    ├── upgrades.js         # 9 upgrade turret (soft/hard cap) + mua trong trận
    ├── levels.js           # TS.Level/TS.Stage + registry level (stage, thưởng)
    ├── bullet.js           # Bullet: homing, pierce, ricochet, crit, nổ lan, decel
    ├── turret.js           # Turret (computeStats gom upgrades) + TurretSpecs
    ├── tank.js             # Tank base (1 turret, statuses, Chốt chặn, special)
    │                       #   + EnemyTank AI (guard/push, _moveAI/_attackAI)
    ├── enemytypes.js       # Tesla / Trapper / Homing / Steamliner + Trap + factory
    ├── playertank.js       # PlayerTank (WASD, items, upgrade points)
    │                       #   + NoviceTank (special: turretList — mọi turret ally)
    ├── base.js             # Base + PlayerBase + EnemyBase
    ├── wall.js             # vật cản tĩnh (block)
    ├── prop.js             # đá/thùng gỗ (loot) + Pickup (vàng/đạn/upoint/powerup)
    ├── shop.js             # TS.ShopConfig (soft caps) + Shop 3 tab
    ├── mine.js             # mìn (L) — nổ lan khi địch bám vào
    └── scenes/
        ├── menuScene.js       # MAIN MENU: hồ sơ, chọn tank/level, sự kiện hiếm
        ├── researchScene.js   # RESEARCH TREE (root + nhánh turret + characteristic)
        ├── levelPlayer.js     # Level/Stage flow: phá base từng stage → thưởng
        ├── stubScene2.js      # stub
        ├── stubScene3.js      # stub
        └── stubScene4.js      # stub
```

## Kiến trúc entity

```
Entity (div anchor 0x0, transform: translate3d)
├── Tank (team player/enemy, hull xoay riêng, hp bar không xoay)
│   ├── statuses: [Hỏa hoạn] (tick 30×tầng mỗi 1/tầng s) / [Xuyên phá] (+4% dmg nhận)
│   ├── Chốt chặn (Shielding): n ngưỡng HP, mỗi chốt chặn đúng 1 lần
│   ├── special(): kỹ năng riêng của từng class tank
│   ├── Turret ×1..N (xoay độc lập, computeStats() gom upgrades)
│   │   └── Bullet (team-aware, pierce/ricochet/homing/decel)
│   ├── PlayerTank  — WASD + chuột + items + upgrade points
│   │   └── NoviceTank — special: turretList = MỌI turret ally
│   └── EnemyTank   — AI: guard/push (tesla zap, trapper thả bẫy,
│                     homing tự dẫn, steamliner lao ngang đâm)
├── Base (PlayerBase / EnemyBase) — HP lớn, vật cản + mục tiêu stage
├── Mine (L) / Trap (trapper) — kích nổ theo team
└── Wall / Prop — chặn tank + đạn; thùng gỗ rơi loot + Upgrade Point
```

- Tank **mặc định 1 turret duy nhất**; NoviceTank dùng special (turretList)
  để swap mọi turret **ally** (enemy turret bị chặn). Thêm turret mới:
  spec mới `ally: true` + defs trong `upgrades.js` → tự vào arsenal + shop +
  research, không phải sửa Novice.

## Scenes (6)

| Tên | Trạng thái | Nội dung |
|---|---|---|
| `menu` | ✅ đầy đủ | MAIN MENU v2: content quanh mép (PFP+Lv/exp+UUID top-left, Inventory 3/8 chiều cao bên trái, group navigate BATTLE/DEVELOP, explore tags bên phải), tank art giữa (decor), modals: chọn level / tank manager / inventory / hồ sơ |
| `research` | ✅ phần lõi | RESEARCH TREE: root `Novice Player` (1/1) — nhánh turret bên phải (3 node tăng trần gold-upgrade mỗi turret), characteristic phía trên (USustain thật: UHP/UShielding; UPierce/UCrit + distributor: stub) |
| `levelPlayer` | ✅ đầy đủ | Level 1 có 3 stage: mỗi stage rebuild map + xe địch mới + base mới (450/550/700 HP); phá base → sang stage kế (giữ nguyên xe mình); hết stage → thưởng alloy/materials/upgrade points/blueprint |
| `stub2..4` | stub | chờ định hướng |

## Tiền tệ & research

- **Metal alloy** (thường): nhận khi hoàn thành level —
  `60 × số stage + 4 × kills` (cân bằng sau).
- **Materials**: +2 mỗi stage (nguồn stub).
- **Upgrade point**: thùng gỗ rơi ~12%, căn cứ địch vỡ chắc chắn rơi 2;
  trong trận 1 điểm = nâng 1 upgrade turret **miễn phí** 1 lần.
- **Verdict token** (hiếm): sự kiện 7 ngày đăng nhập (tag bên phải menu);
  nâng bất kỳ node research mà không cần alloy + blueprint.
- **Turret blueprint** common/uncommon/rare (70/25/5): rơi khi thắng level —
  là requirement của node research (ưu tiên tiêu common → uncommon → rare).
- Research node nâng bằng `metal alloy + turret blueprint` hoặc `1 verdict token`.
- Tree v3: root [1] giữa canvas, 4 nhánh 4 hướng = 4 category:
  · TOP Tank-up: chain dọc USustain→UPierce→UCrit; node3 hai bên (UHP,
    UShielding, UDeepPierce, USharpRounds, UCritEdge, UFireEdge) + node4
    (UShieldingDistributor stub, UArmorBreak stub, UCritDmg).
  · RIGHT Turrets: chain ngang 3 turret; stub trên; 3 cap ---+--- dưới;
    node4 dmg riêng turret (UHeavyBore/URapidTune/UPelletPolish).
  · BOTTOM Universal: UEconomy→UField→UStart; UAlloyWin, UAlloyKill (+node4
    UGoldPickup, UGoldKill), UHpReplenish, UShieldReplenish (+node4 ULives),
    UStartingGold, UStartingUpgrade — hook thật vào trận (dmg/crit/fire/
    pierce chung, gold khởi đầu, điểm nâng đầu trận, hồi phục qua stage,
    mạng hồi sinh, bonus alloy/kill).
  · LEFT Specialized: USpecialized + 3 gamemode stub (GMBossHunt /
    GMSurvival / GMConvoy).
- Thất bại vẫn nhận thưởng theo tiêu chí kill (UAlloyKill tích lũy + EXP
  theo số xe hạ + quest hôm nay) — KHÔNG tính thưởng hoàn thành level
  (materials / upgrade points / blueprint / daily ×2 / exp completion).
- **Daily**: mỗi ngày random 1 level nhận ×2 alloy (tag EXPLORE) + 1 quest
  (hạ xe / gây dmg theo turret — track từ trận thắng, claim ngay trên tag).

## Nâng cấp turret trong trận (shop → tab Turret)

| Turret | Upgrade | Soft cap | Hard cap | Node research mở cap |
|---|---|---|---|---|
| Canon | Bullet Dmg +8/10/12 | 3 | 10 | 7 lvl |
| Canon | Bullet Spd 140→300% | 3 | 5 | 2 lvl |
| Canon | Extra Explosive (2.5/5/7.5% · 35/40/45%) | 3 | 10 | 7 lvl |
| MG | Piercing Wrath (crit 30/35/40% · xuyên 40/45/50%) | 3 | 10 | 7 lvl |
| MG | Piercing Brutal (crit 240/280/320% · ricochet) | 3 | 10 | 7 lvl |
| MG | Piercing Infernal ([Hỏa hoạn] + [Xuyên phá] khi crit) | 3 | 10 | 7 lvl |
| Buckshot | Improved Accuracy (−spread, +viên) | 3 | 5 | 2 lvl |
| Buckshot | Improved Barrel (muzzle & life ×1.3/1.5/1.7) | 3 | 7 | 4 lvl |
| Buckshot | Improved Madness (+4/9/14 dmg/viên) | 3 | 10 | 7 lvl |

## Điều khiển (LevelPlayer)

| Phím | Chức năng |
|---|---|
| `W A S D` / mũi tên | di chuyển (thân xe bám vector di chuyển) |
| Chuột | ngắm (turret bám con trỏ) |
| `Click` / `Space` | bắn |
| `1 2 3` | chọn nhanh turret |
| `Q E` / lăn chuột | xoay vòng turret |
| `P` | cửa hàng 3 tab (Turret / Tank / Consumable, toggle visual cue) |
| `Esc` | tạm dừng |
| `L` | đặt mìn |
| `K` / `J` / `H` / `G` | dùng lá chắn / tăng tốc / nam châm / hồi sửa |

### Chốt chặn (Shielding)

Mỗi chốt là một ngưỡng HP, chặn đúng 1 lần: dmg vượt **xuống dưới** ngưỡng →
clamp về ngưỡng + phần dư vô hiệu + chốt hy sinh; dmg dừng **đúng tại**
ngưỡng → chốt giữ; đứng **ngay tại** ngưỡng → dmg tiếp theo vô hiệu toàn phần.
Số chốt từ node `UShielding`; phân bổ vị trí (distributor) đang stub.

## Ghi chú kỹ thuật

- Vòng lặp: `requestAnimationFrame`, dt clamp 0.05s (chống nhảy vọt khi
  tab bị freeze).
- Node namespace: mọi class gắn vào `window.TS` (classic scripts, chạy
  được cả khi mở `file://` — không dùng ES module để tránh CORS).
- Thứ tự load script trong `index.html` là bắt buộc (class `extends`
  evaluate lúc load). `currency.js` load sớm để `TS.Profile` sẵn sàng.
- Profile persist localStorage (`ts_profile_v2`).
- Collision: circle-circle (tank/bullet/base), circle-AABB (tank/wall),
  có tách cặp tank chồng nhau mỗi frame.
- Scene transition truyền dữ liệu qua `sm.switchTo(name, params)` +
  `onEnter(params)` (VD chọn level từ menu).
