# StayAway (Roomi) — Screenshot Capture Script

Script Playwright tự động chụp ảnh giao diện hệ thống ở chế độ **chỉ đọc (read-only)** từ server đang chạy, nén PNG dưới ~600 KB, tạo bản `.webp` (quality 82) và ảnh bìa `cover.png` (1600×1000).

## Cài đặt (lần đầu)

```bash
cd scripts/screenshots
npm install
npx playwright install chromium
```

## Biến môi trường

| Biến | Bắt buộc | Mô tả |
|---|---|---|
| `ROOMI_URL` | Có | URL server (ví dụ `https://stay.shyit.id.vn`) |
| `ROOMI_USER` | Có | Tên đăng nhập tài khoản quản lý (`OWNER`) |
| `ROOMI_PASS` | Có | Mật khẩu tài khoản quản lý |
| `ROOMI_LOW_USER` | Tùy chọn | Tên đăng nhập tài khoản lễ tân (`RECEPTIONIST`) để chụp các màn hình tác nghiệp đặt phòng & buồng phòng |
| `ROOMI_LOW_PASS` | Tùy chọn | Mật khẩu tài khoản lễ tân |

> Không hardcode, không commit và không lưu cookie/`storageState` vào repo.

## Cách chạy

**PowerShell:**
```powershell
cd scripts/screenshots
$env:ROOMI_URL="https://stay.shyit.id.vn"; $env:ROOMI_USER="..."; $env:ROOMI_PASS="..."
# Tùy chọn (nếu cần chụp thêm màn hình đặt phòng & buồng phòng theo phân quyền lễ tân):
$env:ROOMI_LOW_USER="..."; $env:ROOMI_LOW_PASS="..."
npm run screenshots
```

**Bash / macOS / Linux:**
```bash
cd scripts/screenshots
ROOMI_URL="https://stay.shyit.id.vn" ROOMI_USER="..." ROOMI_PASS="..." npm run screenshots
```

Ảnh kết quả được lưu vào `docs/screenshots/`.
