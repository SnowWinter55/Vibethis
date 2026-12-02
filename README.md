# Tank Shooter — Topdown 2D (DOM-based)

Game bắn xe tăng nhìn từ trên xuống, render 100% bằng DOM (không canvas).
Mở thẳng `index.html` bằng trình duyệt là chơi được — không cần build step,
không cần server.

## Cấu trúc thư mục

```
tank-shooter/
├── index.html              # điểm vào, khai báo thứ tự load script
├── css/
│   └── style.css           # toàn bộ visual: entity, HUD, fx, overlay
└── js/
    ├── main.js             # bootstrap: input, đăng ký scene, game loop (rAF)
    ├── input.js            # bàn phím + chuột (edge-triggered justPressed)
    ├── scene.js            # Scene base + SceneManager
    ├── entity.js           # Entity base (div anchor, hp bar, damage/die)
    ├── fx.js               # hiệu ứng nổ/tia lửa (DOM, tự hủy)
    ├── bullet.js           # class Bullet (sub-entity)
    ├── turret.js           # class Turret (sub-entity) + bảng TurretSpecs
    ├── tank.js             # Tank base (1 turret) + EnemyTank (AI)
    ├── playertank.js       # PlayerTank + NoviceTank (N turret, đổi giữa trận)
    ├── base.js             # Base + PlayerBase + EnemyBase
    ├── wall.js             # vật cản tĩnh (block)
    └── scenes/
        ├── levelPlayer.js  # Scene 1: map chơi thật (2200×1300, camera, HUD)
        ├── stubScene2.js   # Scene 2 — stub
        ├── stubScene3.js   # Scene 3 — stub
        └── stubScene4.js   # Scene 4 — stub
```

## Kiến trúc entity

```
Entity (div anchor 0x0, transform: translate3d)
├── Tank (team player/enemy, hull xoay riêng, hp bar không xoay)
│   ├── Turret ×1..N (xoay độc lập theo góc tuyệt đối world)
│   │   └── bắn ra Bullet (team-aware, tự hủy)
│   ├── PlayerTank  — WASD + chuột
│   │   └── NoviceTank — arsenal 3 turret, switch runtime
│   └── EnemyTank   — AI: guard / push, giữ khoảng cách, ngắm+bắn
├── Base (PlayerBase / EnemyBase) — HP lớn, là vật cản + mục tiêu
└── Wall — chặn tank + đạn
```

- Mỗi tank **mặc định 1 turret**; NoviceTank mang **nhiều turret**
  (Pháo chuẩn / Liên thanh / Tán xạ), chỉ 1 active tại 1 thời điểm,
  cooldown riêng cho từng khẩu.
- Đạn chỉ ăn entity **khác team**; bay qua căn cứ cùng team;
  tường chặn mọi đạn.
- Tank chết để lại xác (wreck) trên map; base chết nổ 3 bubbly.

## Scenes (4)

| Tên | Trạng thái | Nội dung |
|---|---|---|
| `levelPlayer` | ✅ đầy đủ | Map chơi: phá EnemyBase để thắng; thua nếu PlayerBase hoặc xe mình vỡ |
| `stub2` | stub | chờ định hướng |
| `stub3` | stub | chờ định hướng |
| `stub4` | stub | chờ định hướng |

- Đăng ký scene trong `main.js` (`sm.register(tên, lớp)`).
- Panel góc phải-dưới (`SCENES`) để nhảy nhanh giữa 4 scene lúc dev.
- Scene mới: viết lớp kế thừa `TS.Scene`, override `mount/unmount/update`,
  nếu có map thì gán `this.world/worldW/worldH` và override `solidRects()`.

## Điều khiển (LevelPlayer)

| Phím | Chức năng |
|---|---|
| `W A S D` / mũi tên | di chuyển (W lên, S xuống, A trái, D phải — thân xe bám vector di chuyển) |
| Chuột | ngắm (turret bám con trỏ) |
| `Click` / `Space` | bắn |
| `1 2 3` | chọn nhanh turret |
| `Q E` / lăn chuột | xoay vòng turret |
| `P` | cửa hàng (mua đạn / mìn / khiên / tăng tốc / nam châm / hồi sửa, toggle visual cue) |
| `Esc` | tạm dừng |
| `L` | đặt mìn |
| `K` / `J` / `H` / `G` | dùng lá chắn / tăng tốc / nam châm / hồi sửa |

Click trực tiếp vào ô pháo ở HUD cũng đổi được (không gây bắn nhầm).
Các nút tròn dọc mép phải giữa màn hình là rack đồ dùng (click để dùng).

### Cửa hàng & soft caps

Mọi con số của shop nằm trong `TS.ShopConfig` (`js/shop.js`): trần kho đạn
300, mỗi loại item mang tối đa 3, khiên/tăng tốc 8s (+45% tốc), nam châm 38s,
giá từng món, thông số mìn. Đây là các cap **mềm** — scene khác được quyền
ghi đè trước khi vào trận (VD `TS.ShopConfig.ammoCap = 500`) mà không phải
sửa shop hay playertank.

## Ghi chú kỹ thuật

- Vòng lặp: `requestAnimationFrame`, dt clamp 0.05s (chống nhảy vọt khi
  tab bị freeze).
- Node namespace: mọi class gắn vào `window.TS` (classic scripts, chạy
  được cả khi mở `file://` — không dùng ES module để tránh CORS).
- Thứ tự load script trong `index.html` là bắt buộc (class `extends`
  evaluate lúc load).
- Collision: circle-circle (tank/bullet/base), circle-AABB (tank/wall),
  có tách cặp tank chồng nhau mỗi frame.
