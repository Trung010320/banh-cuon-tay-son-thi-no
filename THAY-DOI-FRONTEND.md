# Thị Nở · Ghi chú thay đổi frontend

Nhánh `frontend/thi-no-tay-son` dựa trên phiên bản `d87762a`. Bản thiết kế đầu tiên nằm ở commit `4aada1a`.

## Thư gửi nhà Nở

Mở trang chủ ở `/#phan-hoi` hoặc chọn **Phản hồi** ở chân trang. Ngay trước phần liên hệ là sáu bưu thiếp trên nền tranh đồng quê, với tem vẽ tháp Chăm, thuyền buồm và hàng dừa Bình Định. Máy bay giấy cùng đường bay nét đứt gợi hình ảnh gửi thư.

**Đây là phản hồi minh họa.** Tên, nơi ở, nội dung và số sao đều là ví dụ. Ảnh lấy từ bộ ảnh món ăn của quán trong repo. Chưa có đánh giá thực của khách trong phần này. Các mẫu này **chỉ hiện khi chạy thử trên máy**; bản build cho khách ẩn cả khối và liên kết ở chân trang cho tới khi có nhận xét thật trong danh sách `postcards` ở `src/lib/feedback.ts`.

- Trên máy tính có chuột từ 1024 px, bưu thiếp trôi sang phải. Đưa chuột vào dải thẻ để dừng đọc. Tấm đang xem sẽ thẳng lại, ảnh đen trắng chuyển sang màu và con tem nghiêng nhẹ.
- Dùng hai nút mũi tên hoặc phím ← và → khi đang chọn khu vực phản hồi để chuyển từng thẻ. Nếu đã chuyển thủ công, bấm nút phát để cuộn tiếp.
- Trên điện thoại, ảnh luôn có màu. Vuốt ngang để xem từng tấm. Khi thiết bị bật giảm chuyển động, trang tắt tự cuộn và hiệu ứng máy bay giấy.
- Sửa nội dung ở `src/lib/feedback.ts`, hành vi ở `src/components/Feedback.tsx`, hình tem ở `src/components/Postage.tsx` và bố cục ở `src/components/feedback.css`.

### Tham khảo thiết kế

Dải ảnh liên tục của [Graza](https://www.graza.co/), cách trình bày lời nhận xét của [Marou](https://www.marouchocolate.com/) và hiệu ứng dừng khi rê chuột của [Fly By Jing](https://flybyjing.com/) gợi ý cách trình bày. Phần tem và chuyển động được viết riêng cho Thị Nở.

## Những thay đổi khách hàng nhìn thấy

- Trang chủ có logo mới, tông xanh lá và đỏ gạch, phông chữ tiếng Việt lưu cục bộ. Mâm bánh và tranh đồng quê là hình minh họa tạo bằng AI. Nhãn giá lấy giá thấp nhất trong danh mục bánh cuốn.
- Thực đơn hỗ trợ tìm không dấu, lưu bộ lọc trong URL và mở đúng món từ menu máy tính. Khi đổi món, số lượng trở về 1, ghi chú và topping được xóa.
- Giỏ hàng tách tiền món khỏi phí giao. Nút thanh toán không còn đè lên số tiền trên điện thoại nhỏ. Khi giỏ mở, Tab ở trong hộp thoại và Escape đóng giỏ.
- Thanh toán đưa khách đến ô nhập sai, hiện mã đơn ở đầu trang khi thành công và khóa lựa chọn chuyển khoản nếu thiếu tên ngân hàng hoặc số tài khoản.
- Tra cứu đơn gửi một yêu cầu mỗi lần bấm. Khách có thể tra lại cùng mã để cập nhật trạng thái.

## Kiểm tra và bàn giao

Đã build, kiểm tra TypeScript, chạy thành công 8 bài kiểm thử và thử giao diện trên Chromium ở 6 chiều rộng từ 320 đến 1440 px. Đơn thử dùng PGlite cục bộ. Chưa thử Safari trên thiết bị thật hoặc thanh toán thật.

Giữ nguyên backend, API và cấu trúc cơ sở dữ liệu. Không cần migration cho demo. Xem [ghi chú tích hợp backend cho Claude](GHI-CHU-BACKEND-CHO-CLAUDE.md) trước khi triển khai.
