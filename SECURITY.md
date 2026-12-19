# Chính sách bảo mật

## Phiên bản được hỗ trợ

Chỉ nhánh `main` (bản đang chạy tại https://stay.shyit.id.vn) nhận bản vá bảo mật.

## Báo cáo lỗ hổng

**Vui lòng không mở issue công khai cho lỗ hổng bảo mật.**

Hãy báo cáo riêng qua **GitHub → tab Security → Report a vulnerability** (Private vulnerability reporting) của repo này. Nội dung nên có:

- Mô tả lỗ hổng và mức ảnh hưởng
- Các bước tái hiện (request mẫu, vai trò tài khoản đã dùng)
- Đề xuất cách khắc phục (nếu có)

Cam kết phản hồi:

| Mốc | Thời gian |
| :--- | :--- |
| Xác nhận đã nhận báo cáo | trong 3 ngày làm việc |
| Đánh giá mức độ và hướng xử lý | trong 7 ngày |
| Phát hành bản vá (mức nghiêm trọng / cao) | trong 30 ngày |

Người báo cáo hợp lệ sẽ được ghi nhận trong ghi chú phát hành (nếu đồng ý).

## Phạm vi

**Trong phạm vi:** mã nguồn trong repo này và bản triển khai tại `stay.shyit.id.vn`.

**Ngoài phạm vi:** tấn công từ chối dịch vụ (DoS), dò quét tự động khối lượng lớn, social engineering, và các dịch vụ bên thứ ba (Cloudinary, Resend, AWS, GitHub).

Khi kiểm thử, vui lòng chỉ dùng tài khoản của chính bạn, không truy cập hoặc sửa dữ liệu của người khác, và dừng lại ngay khi đã chứng minh được lỗ hổng.

## Biện pháp bảo mật hiện có

- Xác thực bằng session token lưu phía server, thu hồi được và tự hết hạn
- Phân quyền 5 vai trò, kiểm tra ở phía server
- Che CCCD và số điện thoại với vai trò không đủ quyền
- Lọc XSS ở body request; truy vấn tham số hóa qua JPA
- CI/CD đăng nhập AWS bằng OIDC (không có khóa AWS dài hạn); cổng SSH chỉ mở tạm thời cho runner lúc deploy
- Secret lưu trong GitHub Environments, không nằm trong mã nguồn
- Quét mã nguồn bằng CodeQL, cập nhật thư viện bằng Dependabot

## Sự cố đã xử lý

| Ngày | Sự cố | Xử lý |
| :--- | :--- | :--- |
| 12/2026 | API key Cloudinary và token Telegram từng bị hardcode trong mã nguồn | Đã thu hồi và cấp key mới; chuyển toàn bộ cấu hình sang biến môi trường; bật secret scanning |
