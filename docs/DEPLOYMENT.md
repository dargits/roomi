# Triển khai & vận hành

Tài liệu mô tả hạ tầng production của Lưu Trú Số, luồng CI/CD và các thao tác vận hành thường gặp.

## 1. Hạ tầng

| Thành phần | Giá trị |
| :--- | :--- |
| Cloud | AWS EC2, region `ap-southeast-1` (Singapore) |
| Máy chủ | `t3.micro` (2 vCPU, 1 GB RAM) + 2 GB swap, Ubuntu, ổ gp3 20 GB |
| IP | Elastic IP gắn cố định vào instance |
| Domain | `stay.shyit.id.vn` (bản ghi A → Elastic IP) |
| HTTPS | Let's Encrypt qua `certbot --nginx`, tự gia hạn |
| Reverse proxy | Nginx trên host: 80/443 → `127.0.0.1:3000` |
| Ứng dụng | Docker Compose: `db` (MySQL 8.4), `backend`, `frontend` |
| Registry | GitHub Container Registry (`ghcr.io/dargits/roomi-*`) |

### Security group

| Cổng | Nguồn | Ghi chú |
| :--- | :--- | :--- |
| 80, 443 | `0.0.0.0/0` | Web |
| 22 | IP quản trị viên `/32` | Thêm tạm thời IP runner khi deploy, xóa ngay sau đó |
| 3306, 8080, 3000 | **không mở** | Chỉ truy cập nội bộ |

## 2. Luồng CI/CD (`.github/workflows/deploy.yml`)

1. **Test:** JUnit (backend) và Vitest + build (frontend) chạy song song cho mọi push và pull request.
2. **Build & push:** chỉ khi push lên `main`. Build image `linux/amd64`, gắn tag `latest` và **commit SHA**, đẩy lên GHCR.
3. **Deploy** (environment `production`):
   1. Đăng nhập AWS bằng **GitHub OIDC** vào role `gha-roomi-deploy`. Role chỉ có quyền `ec2:AuthorizeSecurityGroupIngress` / `RevokeSecurityGroupIngress` trên đúng security group của server.
   2. Thêm rule cổng 22 cho IP `/32` của runner.
   3. SSH vào server: cập nhật `docker-compose.yml` từ repo, ghi `.env` (quyền 600) từ GitHub Secrets, dọn image cũ, pull image theo SHA, `docker compose up -d`, health check tối đa khoảng 200 giây.
   4. **Luôn** xóa rule cổng 22 (`if: always()`).

### IAM

- **Identity provider:** `token.actions.githubusercontent.com`, audience `sts.amazonaws.com`
- **Trust policy:** chỉ cho phép `repo:dargits/roomi:environment:production`
- **Permission policy:** 2 action trên ARN của security group (xem `deploy/iam-*.json` nếu có)

## 3. GitHub Secrets (environment `production`)

| Secret | Mô tả |
| :--- | :--- |
| `AWS_DEPLOY_ROLE_ARN` | ARN của role OIDC |
| `AWS_SG_ID` | ID security group của server |
| `SERVER_HOST`, `SERVER_USER` | Elastic IP, `ubuntu` |
| `SSH_PRIVATE_KEY` | Khóa ed25519 dành riêng cho deploy (không dùng khóa quản trị) |
| `DB_ROOT_PASSWORD`, `DB_PASSWORD` | Mật khẩu MySQL (`openssl rand -hex 32`) |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Lưu ảnh |
| `RESEND_API_KEY`, `RESEND_FROM_EMAIL` | Gửi email |
| `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID` | Sao lưu qua Telegram (tùy chọn) |
| `GEMINI_API_KEY` | Chatbot AI (tùy chọn) |

Biến (Variables): `TELEGRAM_BACKUP_ENABLED` (mặc định `false`).

> `DB_PASSWORD` chỉ được MySQL áp dụng **lần đầu** khởi tạo volume. Muốn đổi mật khẩu sau này phải đổi cả trong MySQL (`ALTER USER`).

## 4. Vận hành

Tất cả lệnh chạy trong `~/stayaway` trên server.

### Xem trạng thái & log

```bash
docker compose ps
docker logs stayaway_backend --tail=100 -f
free -h && df -h /
```

### Deploy lại thủ công

GitHub → **Actions** → *CI/CD - StayAway Production Pipeline* → **Run workflow**.

### Rollback về phiên bản trước

```bash
sed -i "s/^IMAGE_TAG=.*/IMAGE_TAG='<commit-sha-cũ>'/" .env
docker compose pull && docker compose up -d
```

(Image GHCR riêng tư thì cần `docker login ghcr.io` bằng một token chỉ có quyền `read:packages`.)

### Sao lưu & khôi phục database

```bash
# Sao lưu
docker exec stayaway_db sh -c 'mysqldump -u root -p"$MYSQL_ROOT_PASSWORD" --single-transaction stay' \
  | gzip > backups/stay-$(date +%F).sql.gz

# Khôi phục
gunzip -c backups/stay-YYYY-MM-DD.sql.gz \
  | docker exec -i stayaway_db sh -c 'mysql -u root -p"$MYSQL_ROOT_PASSWORD" stay'
```

## 5. Xử lý sự cố

| Triệu chứng | Nguyên nhân thường gặp | Cách xử lý |
| :--- | :--- | :--- |
| Deploy lỗi `UnauthorizedOperation` | Role thiếu inline policy hoặc sai ID security group | Kiểm tra IAM → Roles → `gha-roomi-deploy` → Permissions |
| `ssh.ParsePrivateKey: no key found` | Secret khóa SSH thiếu dòng `BEGIN`/`END` | Copy lại bằng `Get-Content key -Raw \| Set-Clipboard` |
| `unable to authenticate` | Public key không có trong `~/.ssh/authorized_keys` | Thêm lại public key của khóa deploy |
| `no space left on device` | Ổ đầy do image cũ | `docker image prune -af && docker builder prune -af`; cân nhắc tăng dung lượng EBS |
| Backend `Restarting`, log `Multiple garbage collectors` | Trùng cờ GC | Chỉ đặt `JAVA_OPTS` trong compose, không dùng `JAVA_TOOL_OPTIONS` |
| Web báo 502 | Backend chưa khởi động xong hoặc đã crash | `docker logs stayaway_backend`; Spring Boot cần 1–2 phút trên t3.micro |
| Không SSH được từ máy quản trị | IP nhà mạng đổi | Security group → sửa rule 22 → **My IP** |

## 6. Chi phí & dọn dẹp

Ước tính khoảng 14–15 USD/tháng (EC2 + IPv4 công khai + EBS 20 GB), trừ vào credit Free Tier. Khi không dùng nữa: **Disassociate + Release Elastic IP**, terminate instance, xóa volume và snapshot còn sót.
