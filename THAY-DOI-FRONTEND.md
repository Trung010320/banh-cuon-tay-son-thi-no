# Thị Nở · Ghi chú thay đổi frontend

Frontend cập nhật ở commit `4aada1a`, dựa trên phiên bản `d87762a`.

## Những thay đổi khách hàng nhìn thấy

- Trang chủ có logo mới, tông xanh lá và đỏ gạch, phông chữ tiếng Việt lưu cục bộ. Mâm bánh và tranh đồng quê là hình minh họa tạo bằng AI. Nhãn giá lấy giá thấp nhất trong danh mục bánh cuốn.
- Thực đơn hỗ trợ tìm không dấu, lưu bộ lọc trong URL và mở đúng món từ menu máy tính. Khi đổi món, số lượng trở về 1, ghi chú và topping được xóa.
- Giỏ hàng tách tiền món khỏi phí giao. Nút thanh toán không còn đè lên số tiền trên điện thoại nhỏ. Khi giỏ mở, Tab ở trong hộp thoại và Escape đóng giỏ.
- Thanh toán đưa khách đến ô nhập sai, hiện mã đơn ở đầu trang khi thành công và khóa lựa chọn chuyển khoản nếu thiếu tên ngân hàng hoặc số tài khoản.
- Tra cứu đơn gửi một yêu cầu mỗi lần bấm. Khách có thể tra lại cùng mã để cập nhật trạng thái.

## Kiểm tra và bàn giao

Đã build, kiểm tra TypeScript, chạy thành công 8 bài kiểm thử và thử giao diện trên Chromium ở 6 chiều rộng từ 320 đến 1440 px. Đơn thử dùng PGlite cục bộ. Chưa thử Safari trên thiết bị thật hoặc thanh toán thật.

Giữ nguyên backend, API và cấu trúc cơ sở dữ liệu. Không cần migration cho demo. Xem [ghi chú tích hợp backend cho Claude](GHI-CHU-BACKEND-CHO-CLAUDE.md) trước khi triển khai.
