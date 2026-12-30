# Tiến độ thiết kế lại (skill design-taste-frontend)

Ghi chú để tiếp tục công việc ở phiên sau.

## Đã làm

- Kit của skill chép vào `public/assets` (system.css/js, motion, layout, moments/picture-develops, ui), nạp bằng thẻ `<link>`/`<script>`; không sửa file kit.
- `index.html`: khối `:root` do `start.mjs css` in ra (bảng màu white-signal-red, cặp phông source-serif = Source Serif 4 / Libre Franklin, cả hai có bộ chữ tiếng Việt), thẻ meta, favicon, script `m-enter` và `mo-js`.
- React gắn thẳng vào `<body>` (`src/main.tsx`) để khung trang là `header.nav`, `main`, `footer`, `nav.actionbar`.
- `src/App.tsx`: trang Quản trị giữ giao diện cũ (`src/components/admin/AdminShell*.tsx`, kit bị tắt trên `/admin` qua `src/lib/kit.ts`); các trang còn lại dùng kit.
- Viết lại theo kit: `Header`, `Footer`, `ActionBar`, `CartBar`, `HomePage`, `MenuPage`, `ProductCard`, `ProductDetailPage`, `CheckoutPage`, `OrderTrackingPage`, `CartDrawer`. Logic giỏ hàng và đặt hàng giữ nguyên từng dòng, chỉ đổi phần hiển thị.
- CSS riêng của trang: `src/storefront.css`.
- `src/lib/settings.ts`: `filled()` bỏ qua giá trị mẫu của seed (số 0900 000 000, link zalo.me và maps.google.com trống, chuỗi trong ngoặc vuông).

## Chạy thử trên máy

```bash
npm install --legacy-peer-deps --no-package-lock
npm run dev:local
```

`npm run dev:local` (file `tools/dev-local.mjs`) bật một cơ sở dữ liệu nhúng (PGlite) tại `tools/devdb-data`, tự tạo bảng và dữ liệu mẫu ở lần đầu, rồi chạy `npm run dev`. Mở `http://localhost:3000`. Xoá thư mục `tools/devdb-data` để làm lại từ đầu. Chỉ dùng để thử; bản thật dùng PostgreSQL qua các biến `SQL_*` trong `.env` và `npm run dev`.

## Trạng thái (17/11/2026)

- Gate của skill trên trang chủ: `GATE: PASS` (vòng 2 trên 3), 1 miễn trừ (`.taste-skill/waivers.json`).
- Thực đơn, Chi tiết món, Thanh toán, Theo dõi đơn, giỏ hàng: đã chuyển sang hệ thiết kế mới; đã chạy thử trọn luồng đặt hàng trên máy.
- `npm run build` chạy được.
- Đã chạy bộ kiểm trên bốn trang đặt hàng và sửa các lỗi thật (tương phản chữ, nhãn ô tìm kiếm, thanh mua trên điện thoại). Các FAIL còn lại ở đó là luật bố cục của trang giới thiệu, không áp dụng cho trang đặt hàng.
- Chưa thử: đăng nhập trang Quản trị (cần tài khoản Google khớp `ADMIN_EMAIL`).

## Việc của quán

- Điền địa chỉ, số điện thoại, Zalo, link bản đồ và thông tin ngân hàng thật trong Trang Quản trị (đang là giá trị mẫu nên trang không hiển thị).
- Thêm ảnh thật của quán nếu muốn trang chủ dài hơn (hiện có 6 ảnh nên dùng bố cục trang ngắn 3 màn hình).
- Thêm tên miền vào thẻ `canonical` trong `index.html` khi có.

## Cập nhật 07/12/2026: ảnh và thông tin của quán Thị Nở

- Ảnh từ thư mục `Images/`: 4 ảnh chả (chả bò, chả ớt xiêm xanh, chả thẻ heo, chả ram tôm đất) đã cắt bỏ nhãn chữ, lưu ở `src/assets/images/`. Ba tấm poster có chữ in sẵn không dùng làm ảnh trang.
- Tên quán Thị Nở, số 0947 877 389, bánh cuốn 20.000đ và 25.000đ một cuốn, danh mục "Đặc Sản Xứ Nẫu" 11 món (gộp hai bảng giá). Dữ liệu nằm ở `src/db/thi-no-data.ts`.
- Cơ sở dữ liệu đã có sẵn (bản thật): chạy `npm run data:thi-no` (dùng các biến `SQL_*` trong `.env`). Script chỉ thay giá trị còn là giá trị mẫu, chạy lại nhiều lần không sao.
- Trang chủ thành bản "gọn" 5 màn hình: hero, liên hệ, thực đơn bánh cuốn (dải 4 ảnh), chả và nem (ảnh dọc lớn, moment picture-develops), phần đóng. Gate: PASS, 4 miễn trừ (2 cho số điện thoại quán cung cấp).
- Thanh điều hướng có thêm "Chả và nem"; `/menu?danh-muc=dac-san-xu-nau` mở thực đơn đã lọc sẵn.
- Chưa có ảnh: nem chua, chả lụa, chả pha bò, chả cá, nem chiếc, chả dăm bông, chả ram giòn (thẻ hiện tên món). Chưa có đơn vị: chả dăm bông, chả ram giòn.

## Cập nhật 30/12/2026: giao diện của GPT và phần backend

Nhánh `backend/thi-no-tay-son`, dựa trên `frontend/thi-no-tay-son` của GPT. Giao diện mới của GPT thay cho giao diện cũ mô tả ở trên. Không cần đổi cấu trúc cơ sở dữ liệu.

- **Chuyển khoản:** máy chủ từ chối (400) khi thiếu tên ngân hàng, số hoặc chủ tài khoản. Giao diện dùng chung một điều kiện (`bankTransferReady` trong `src/lib/orders.ts`).
- **Giá, phí, món đổi khi khách đang giữ giỏ:** máy chủ trả 409 `CART_CHANGED`, giỏ tự cập nhật, khách xem tổng mới rồi xác nhận lại.
- **Tra cứu đơn:** chuyển sang POST, mã đơn và 4 số cuối không còn trên URL. Tên, số điện thoại, địa chỉ được che. Sai mã và sai số cho cùng một câu trả lời.
- **Danh mục bị tắt:** món trong đó biến mất khỏi thực đơn, trang chi tiết và không đặt được.
- **Sửa trong Quản trị hiện ngay:** bỏ bộ nhớ đệm phía trình duyệt cho thực đơn.
- **Chống trùng đơn:** gửi lại cùng một đơn trong 10 phút chỉ tạo một đơn. Bộ nhớ nằm trong tiến trình máy chủ, nên chạy nhiều máy chủ song song thì cần cột trong cơ sở dữ liệu.
- **Khác:** ảnh món không còn tải bản JPG gốc, ảnh chia sẻ `public/share.jpg` theo giao diện mới, bỏ giá cố định khỏi phần đầu trang.

Còn lại, cần chủ quán quyết định: 4 món gắn cờ "Món mẫu", ảnh minh họa AI ở trang chủ, trường đơn vị bán (cần đổi cơ sở dữ liệu và trang Quản trị).

**Quyền quản trị (30/12/2026):** chỉ email Google khai trong `ADMIN_EMAIL` ở `.env` vào được trang Quản trị (nhiều email thì cách nhau bằng dấu phẩy). Người đăng nhập đầu tiên không còn tự thành quản trị viên. Để trống thì không ai vào được. Sửa `.env` xong phải khởi động lại máy chủ; bản thật cần khai biến này trên máy chủ đó.

**Đã gộp commit `ce73be2` của GPT (bưu thiếp phản hồi):** sáu nhận xét trong đó là ví dụ bịa, nên chỉ hiện khi chạy thử trên máy. Khi có nhận xét thật, được khách đồng ý, thêm vào `postcards` trong `src/lib/feedback.ts`.
