# 🏨 Lưu Trú Số (StayAway PMS)

**Nền tảng quản lý cơ sở lưu trú (khách sạn, homestay, căn hộ dịch vụ) theo quy trình vận hành thực tế tại Việt Nam.**

<p align="center">
  <a href="https://github.com/dargits/roomi/actions/workflows/deploy.yml"><img src="https://github.com/dargits/roomi/actions/workflows/deploy.yml/badge.svg?branch=main" alt="CI/CD" /></a>
  <a href="https://github.com/dargits/roomi/actions/workflows/codeql.yml"><img src="https://github.com/dargits/roomi/actions/workflows/codeql.yml/badge.svg?branch=main" alt="CodeQL" /></a>
  <a href="https://stay.shyit.id.vn"><img src="https://img.shields.io/badge/Live_demo-stay.shyit.id.vn-6366F1?logo=googlechrome&logoColor=white" alt="Live demo" /></a>
  <a href="./LICENSE"><img src="https://img.shields.io/badge/License-MIT-green" alt="License MIT" /></a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Java-17-ED8B00?logo=openjdk&logoColor=white" alt="Java 17" />
  <img src="https://img.shields.io/badge/Spring_Boot-4-6DB33F?logo=springboot&logoColor=white" alt="Spring Boot" />
  <img src="https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black" alt="React 18" />
  <img src="https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/MySQL-8.4-4479A1?logo=mysql&logoColor=white" alt="MySQL 8.4" />
  <img src="https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white" alt="Docker Compose" />
  <img src="https://img.shields.io/badge/AWS-EC2-FF9900?logo=amazonwebservices&logoColor=white" alt="AWS EC2" />
</p>

Lưu Trú Số số hóa trọn vòng đời vận hành một cơ sở lưu trú: cổng đặt phòng tự phục vụ, check-in bằng QR trên CCCD gắn chip, giá động theo mùa và ngày lễ, buồng phòng nghiệm thu 2 bước, đồng bộ lịch OTA qua iCal, thanh toán VietQR, duyệt công nợ nhiều cấp và báo cáo ADR / RevPAR / Occupancy.

---

## 🖼️ Ảnh giao diện

<p align="center">
  <img src="docs/screenshots/cover.png" alt="StayAway PMS — Sơ đồ phòng theo tầng" width="100%" />
</p>

| | |
| :---: | :---: |
| ![Trang đăng nhập](docs/screenshots/01-login.png)<br/>**Trang đăng nhập** | ![Tổng quan hệ thống](docs/screenshots/02-dashboard.png)<br/>**Tổng quan quản trị (Dashboard)** |
| ![Sơ đồ phòng](docs/screenshots/03-room-map.png)<br/>**Sơ đồ phòng theo tầng & trạng thái màu** | ![Lịch đặt phòng](docs/screenshots/04-booking-calendar.png)<br/>**Lịch / timeline đặt phòng** |
| ![Màn hình nhận phòng](docs/screenshots/06-checkin.png)<br/>**Nhận phòng (Check-in) & cập nhật CCCD** | ![Chi tiết hóa đơn](docs/screenshots/07-invoice.png)<br/>**Chi tiết hóa đơn & lịch sử thanh toán** |
| ![Quản lý buồng phòng](docs/screenshots/08-housekeeping.png)<br/>**Danh sách công việc buồng phòng** | ![Báo cáo doanh thu](docs/screenshots/09-reports.png)<br/>**Báo cáo doanh thu & biểu đồ theo ngày** |
| ![Quản lý nhân sự và vai trò](docs/screenshots/10-roles.png)<br/>**Quản lý nhân sự & phân quyền vai trò** | |

---

## 📑 Mục lục

- [Ảnh giao diện](#️-ảnh-giao-diện)
- [Tính năng](#-tính-năng)
- [Phân quyền (RBAC)](#-phân-quyền-rbac)
- [Kiến trúc](#️-kiến-trúc)
- [Bảo mật](#-bảo-mật)
- [CI/CD & triển khai](#-cicd--triển-khai)
- [Chạy thử trên máy](#-chạy-thử-trên-máy)
- [Kiểm thử](#-kiểm-thử)
- [Cập nhật ảnh chụp màn hình](#-cập-nhật-ảnh-chụp-màn-hình)
- [Cấu trúc thư mục](#-cấu-trúc-thư-mục)
- [Tài liệu khác](#-tài-liệu-khác)

---

## 🌟 Tính năng

| Phân hệ | Điểm chính |
| :--- | :--- |
| 🛎️ **Đặt phòng & lưu trú** | Đặt phòng đơn/đoàn, kiểm tra trùng lịch theo thời gian thực, tự gán phòng; check-in bằng QR CCCD; import lịch sử từ Excel/CSV có xem trước và giao dịch nguyên tử |
| 💵 **Giá & chính sách** | Giá theo mùa, phụ thu cuối tuần và lễ Tết; chính sách cọc và phí hủy lũy tiến; hợp đồng giá B2B; gợi ý giá theo tỷ lệ lấp đầy |
| 🧹 **Buồng phòng** | Sơ đồ trạng thái phòng; nghiệm thu 2 bước trước khi mở bán; đo thời gian dọn so với định mức; quản lý đồ thất lạc |
| 💳 **Tài chính** | VietQR động theo từng hóa đơn; duyệt ghi nợ nhiều cấp; chốt sổ quỹ theo ca, đối soát tiền mặt / ngân hàng / QR |
| 🔄 **Channel manager** | Đồng bộ 2 chiều iCal với Airbnb, Booking.com, Agoda; cảnh báo trùng lịch |
| 📊 **Báo cáo** | ADR, RevPAR, Occupancy; so sánh PoP và YoY; xuất CSV |
| 🌐 **Cổng khách hàng** | Tra cứu phòng trống, đặt phòng trực tuyến, tự hủy bằng mã đơn + SĐT, xem hóa đơn qua đường dẫn bảo mật |

---

## 👥 Phân quyền (RBAC)

5 vai trò, quyền được kiểm tra ở **phía server** trong controller (không chỉ ẩn nút trên giao diện).

| Chức năng | 👑 Chủ cơ sở | 🛠️ Quản trị | 🛎️ Lễ tân | 📊 Kế toán | 🧹 Buồng phòng |
| :--- | :---: | :---: | :---: | :---: | :---: |
| Đặt phòng, check-in/out | Toàn quyền | Xem | Tạo, sửa, check-in/out | Xem | — |
| Bảng giá, mùa vụ, lễ Tết | Toàn quyền | Toàn quyền | Áp dụng | Xem | — |
| Chính sách cọc & hủy | Cấu hình | Xem | Xem | Xem | — |
| Duyệt công nợ & chiết khấu | Duyệt | Duyệt | Gửi yêu cầu | Duyệt | — |
| Thu tiền & chốt sổ ca | Khóa sổ | Kiểm tra | Thu theo ca | Đối soát | — |
| Dọn phòng & nghiệm thu | Nghiệm thu | Nghiệm thu | Nghiệm thu | — | Cập nhật tiến độ |
| Báo cáo & xuất file | Đầy đủ | Đầy đủ | Cơ bản | Tài chính | — |
| Người dùng & hệ thống | Toàn quyền | Toàn quyền | — | — | — |

---

## 🏗️ Kiến trúc

```mermaid
flowchart LR
    U[Trình duyệt] -->|HTTPS 443| N[Nginx trên host<br/>Let's Encrypt]
    subgraph EC2["AWS EC2 · Docker Compose"]
        N -->|127.0.0.1:3000| F[Frontend<br/>React 18 + Vite<br/>Nginx Alpine]
        F -->|/api/v1| B[Backend<br/>Spring Boot · Java 17]
        B --> D[(MySQL 8.4<br/>volume riêng)]
    end
    B -.-> C[Cloudinary<br/>ảnh]
    B -.-> R[Resend<br/>email]
    B -.-> O[OTA iCal<br/>Airbnb / Booking]
```

- Chỉ Nginx trên host mở ra Internet (80/443). Frontend và backend bind vào `127.0.0.1`, MySQL **không publish cổng**, chỉ backend trong mạng Docker nội bộ truy cập được.
- Container có giới hạn RAM (MySQL 400 MB, backend 600 MB với heap 320 MB) để chạy ổn định trên máy 1 GB RAM + 2 GB swap.

---

## 🔐 Bảo mật

Những gì dự án đang làm, và những gì còn đang cải thiện:

**Ứng dụng**
- **Xác thực bằng session token phía server:** token ngẫu nhiên (UUID) lưu trong bảng `Session`, thu hồi được ngay (đăng xuất, khóa tài khoản, quản trị viên kết thúc phiên từ xa) và tự hết hạn khi không thao tác theo thời gian do chủ cơ sở cấu hình.
- **RBAC 5 vai trò** kiểm tra ở server (controller đọc vai trò từ phiên đăng nhập, không tin dữ liệu client gửi lên).
- **Che dữ liệu cá nhân:** CCCD và SĐT được che một phần trong response với vai trò không đủ quyền (`PersonalDataMaskingResponseAdvice`).
- **Lọc XSS** ở body request (`XssSanitizingRequestBodyAdvice`); truy vấn qua Spring Data JPA (tham số hóa, tránh SQL injection).
- 🚧 *Đang cải thiện:* chuyển băm mật khẩu sang **BCrypt** (có salt, chống brute-force) và giới hạn số lần đăng nhập sai.

**Hạ tầng & CI/CD**
- **Không lưu khóa AWS dài hạn:** GitHub Actions đăng nhập AWS bằng **OIDC**, role chỉ có đúng 2 quyền mở/đóng rule trên một security group.
- **Cổng SSH đóng mặc định:** mỗi lần deploy, workflow mở cổng 22 cho đúng IP `/32` của runner rồi **luôn đóng lại**, kể cả khi job lỗi.
- **Secret nằm trong GitHub Environments**, ghi ra file `.env` quyền `600` trên server lúc deploy; không có secret nào trong mã nguồn.
- **Image gắn theo commit SHA**, nên biết chính xác phiên bản đang chạy và rollback được.
- Quét mã nguồn bằng **CodeQL**, cập nhật thư viện bằng **Dependabot**.

> Từng có API key bị hardcode trong lịch sử repo. Các key đó **đã được thu hồi và thay mới**, đồng thời chuyển toàn bộ cấu hình sang biến môi trường. Xem [SECURITY.md](./SECURITY.md) để báo cáo lỗ hổng.

---

## 🚀 CI/CD & triển khai

```mermaid
flowchart LR
    P[Push lên main] --> T1[Backend tests<br/>JUnit 5]
    P --> T2[Frontend tests<br/>Vitest + build]
    T1 --> BI[Build & push image<br/>GHCR, tag = commit SHA]
    T2 --> BI
    BI --> O[OIDC → AWS<br/>mở cổng 22 cho IP runner]
    O --> S[SSH deploy<br/>pull + compose up + health check]
    S --> X[Đóng cổng 22<br/>luôn chạy]
```

Server chỉ **pull image đã build sẵn**, không build Maven/npm trên máy chủ. Chi tiết hạ tầng, biến môi trường và xử lý sự cố: [docs/DEPLOYMENT.md](./docs/DEPLOYMENT.md).

---

## 💻 Chạy thử trên máy

### Cách 1: Docker Compose

```bash
git clone https://github.com/dargits/roomi.git && cd roomi
cp .env.example .env          # điền DB_ROOT_PASSWORD, DB_PASSWORD (bắt buộc)
docker compose up -d --build
```

- Web: `http://localhost:3000` · API: `http://localhost:8080/api/v1`
- Lần đầu chạy, `DataSeeder` tạo dữ liệu mẫu và 5 tài khoản demo (mỗi vai trò một tài khoản). **Chỉ dùng cho môi trường local**, hãy đổi mật khẩu ngay nếu chạy ở nơi công khai.

### Cách 2: Chạy riêng từng phần

```bash
# Backend: cần JDK 17 và MySQL 8.x (database "stay")
cd backend && ./mvnw spring-boot:run          # http://localhost:8080

# Frontend: cần Node.js 20
cd frontend && npm ci --legacy-peer-deps && npm run dev   # http://localhost:5173
```

---

## 🧪 Kiểm thử

| Phần | Công cụ | Số lượng |
| :--- | :--- | :--- |
| Backend | JUnit 5 + Mockito + H2 in-memory | ~290 test |
| Frontend | Vitest + React Testing Library | ~170 test |

```bash
cd backend && ./mvnw test
cd frontend && npm test
```

Mọi pull request và mọi lần push đều chạy toàn bộ test trên GitHub Actions; chỉ khi tất cả đều qua thì mới build image và deploy.

---

## 📸 Cập nhật ảnh chụp màn hình

Bộ ảnh trong `docs/screenshots/` được chụp tự động ở chế độ **chỉ đọc** bằng Playwright (`scripts/screenshots/capture.mjs`) và tối ưu PNG/WebP bằng `sharp`.

Các biến môi trường cần thiết:
- `ROOMI_URL`: địa chỉ server cần chụp.
- `ROOMI_USER`, `ROOMI_PASS`: tài khoản quản lý (`OWNER`) để chụp tổng quan, sơ đồ phòng, báo cáo, phân quyền.
- `ROOMI_LOW_USER`, `ROOMI_LOW_PASS` *(tùy chọn)*: tài khoản lễ tân (`RECEPTIONIST`) để chụp lịch đặt phòng, check-in, hóa đơn, buồng phòng.

Ví dụ chạy trên PowerShell (chạy `npm install` và `npx playwright install chromium` trong `scripts/screenshots` ở lần đầu):

```powershell
cd scripts/screenshots
$env:ROOMI_URL="https://stay.shyit.id.vn"; $env:ROOMI_USER="..."; $env:ROOMI_PASS="..."
$env:ROOMI_LOW_USER="..."; $env:ROOMI_LOW_PASS="..."
npm run screenshots
```

---

## 📁 Cấu trúc thư mục

```
roomi/
├── .github/
│   ├── workflows/          # deploy.yml (CI/CD), codeql.yml (quét bảo mật)
│   └── dependabot.yml
├── backend/                # Spring Boot · Java 17
│   └── src/main/java/plant/stay/
│       ├── config/         # Scheduler, CORS, masking, XSS filter, seeder
│       ├── controller/     # REST controllers
│       ├── service/        # Nghiệp vụ
│       ├── repository/     # Spring Data JPA
│       ├── model/ dto/     # Entity, DTO
│       └── util/           # AuthUtil, PersonalDataMasker...
├── frontend/               # React 18 · Vite · TypeScript · Tailwind
│   └── src/ (features/, components/, services/, context/, layouts/)
├── docs/                   # Tài liệu triển khai & tổng quan nghiệp vụ
├── docker-compose.yml
├── .env.example
├── SECURITY.md
└── LICENSE
```

---

## 📚 Tài liệu khác

- [docs/DEPLOYMENT.md](./docs/DEPLOYMENT.md): hạ tầng AWS, luồng CI/CD, biến môi trường, vận hành
- [SECURITY.md](./SECURITY.md): chính sách bảo mật

---

<p align="center">
  Phát triển bởi <a href="https://github.com/dargits">@dargits</a> và các cộng sự · Giấy phép <a href="./LICENSE">MIT</a>
</p>
