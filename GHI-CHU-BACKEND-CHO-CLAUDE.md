# Bàn giao cho Claude · Bánh cuốn Tây Sơn Thị Nở

> **Đã làm ngày 30/12/2026** (nhánh `backend/thi-no-tay-son`): mục 2, 3, 4, 5 và chống ghi trùng đơn. Bảng API dưới đây đã cập nhật theo bản mới. Chi tiết và phần còn lại: cuối file `TIEN-DO.md`.

## Phạm vi

Bản frontend dựa trên commit `d87762a`. Bản này giữ nguyên server, xác thực, trang quản trị, schema và dữ liệu mẫu. **Không cần migration hoặc endpoint mới để chạy demo.** Phần dưới là các điểm tích hợp cần giữ và các việc đề xuất cho bản bán thật. Chưa chạy thử với cơ sở dữ liệu thật.

## Phản hồi ở cuối trang chủ

`Feedback.tsx` hiển thị sáu bưu thiếp mẫu (chỉ khi chạy thử) từ `samplePostcards` trong `src/lib/feedback.ts`. Phần này chỉ đọc dữ liệu cục bộ, chưa thu thập nhận xét và chưa gọi API. Không cần sửa backend để xem demo.

Khi có phản hồi thật, có thể nối nguồn dữ liệu như sau.

- Chỉ gửi các đánh giá đã duyệt và được khách đồng ý công khai. Dùng tên hiển thị, địa phương ở mức khách cho phép, nội dung, số sao từ 1 đến 5, ảnh đã cho phép sử dụng và mô tả ảnh. Không gửi số điện thoại, địa chỉ giao hàng hoặc mã đơn xuống trình duyệt.
- Ánh xạ dữ liệu sang kiểu `Postcard`. Bổ sung mã định danh ổn định làm React key vì tên khách có thể trùng nhau. Mẫu tem `tower`, `boat`, `palm` có thể do frontend chọn.
- Đã làm (30/12/2026): mẫu chỉ hiện ở môi trường phát triển. Danh sách thật `postcards` còn trống nên bản build ẩn khối này. Dưới 5 thẻ thì dải đứng yên.

## Hợp đồng API hiện tại

| API | Frontend đang dùng | Lưu ý |
| --- | --- | --- |
| `GET /api/catalog` | `settings`, `categories`, `products` và `products[].options` | Trả danh sách món đang bán. Duy trì mảng rỗng khi không có topping. Giá là số nguyên VND. |
| `GET /api/products/:slug` | `product`, `product.category`, `product.options`, `isAvailable` | Trang chi tiết dùng slug làm khóa. Khi đổi món, số lượng về 1, xóa topping và ghi chú. |
| `POST /api/orders` | `customerName`, `customerPhone`, `deliveryAddress`, `orderNote`, `paymentMethod`, `items[]` gồm `productId`, `quantity`, `optionIds`, `itemNote`; thêm `expectedTotal` (tổng khách đang thấy) và `requestId` (chống trùng) | Tổng tiền, món hoặc topping đã đổi thì trả 409 với `code: "CART_CHANGED"`. Giữ phản hồi `{ order }` có mã, số điện thoại, chi tiết từng món, tạm tính, phí giao và tổng tiền. Server quyết định giá cuối cùng. Lỗi trả `{ error }` bằng tiếng Việt. |
| `POST /api/orders/track` với `{ code, last4 }` | `order`, `order.items`, `order.status` | Tên, số điện thoại, địa chỉ đã che; không trả ghi chú đơn. Một lần gửi biểu mẫu tạo một yêu cầu. Có thể tra lại cùng mã. Giữ các trạng thái trong `src/lib/commerce.ts`. |

Tìm kiếm không dấu và bộ lọc chạy trên trình duyệt. `q` và `danh-muc` trên `/menu` là tham số điều hướng React. Giỏ lưu trong `sessionStorage` của tab. Khi deploy cần phục vụ SPA tại `/menu/:slug`, `/track`, `/checkout` và `/admin`, đồng thời giữ đường dẫn `/api/*` cho server. Chỉ đưa thư mục dist lên hosting tĩnh sẽ thiếu API.

## Ưu tiên trước khi bán thật

1. **Cấu hình của quán.** Kiểm tra `src/db/seed.ts`, `src/db/thi-no-data.ts`, bảng `storeSettings` và luồng cập nhật ở `src/pages/AdminPage.tsx`. Frontend dùng hotline, địa chỉ, liên kết, ngân hàng và phí giao trong settings. Giá trị mẫu trong ngoặc vuông được bỏ qua qua `src/lib/settings.ts`. Nhờ chủ quán xác nhận thông tin kinh doanh và món đang bán trước khi đưa vào DB. Loại món thử với `isSample` khỏi danh mục thật nếu chưa xác nhận. Không ghi thông tin cá nhân thật vào repo.
2. **Chuyển khoản.** `src/pages/CheckoutPage.tsx` khóa lựa chọn này khi tên ngân hàng hoặc số tài khoản còn trống hoặc là dữ liệu mẫu. Đề xuất kiểm tra tương tự tại `createOrderServerAuthoritative` trước khi ghi đơn. Trả lỗi 400 bằng tiếng Việt cho yêu cầu chuyển khoản khi chưa có cấu hình, vẫn cho đặt COD. Thống nhất thêm điều kiện tên chủ tài khoản nếu cần. Chưa có xác nhận giao dịch tự động.
3. **Giá và tình trạng món.** `src/db/queries.ts` đã tính lại tiền từ DB khi tạo đơn. Giữ logic đó. Thanh giỏ chỉ hiển thị tiền món. Giỏ và thanh toán cộng phí từ `defaultShippingFee`, miễn giao khi đạt `freeShippingThreshold` dương. Kiểm tra tình huống giá, topping, phí hoặc danh mục thay đổi khi khách đang giữ giỏ. Đề xuất trả báo giá cập nhật để khách xác nhận lại nếu tổng tiền thay đổi. Việc này cần thống nhất API mới với frontend.
4. **Quyền riêng tư khi tra cứu.** Hiện mã đơn và bốn số cuối đi qua URL. Phản hồi tra cứu trả dữ liệu người nhận. Trước khi nhận đơn thật nên giới hạn trường trả về, che bớt thông tin liên hệ và tránh ghi dữ liệu tra cứu vào log. Nếu chuyển sang POST hoặc mã tra cứu riêng, cập nhật đồng thời `OrderTrackingPage.tsx` và liên kết trong `CheckoutPage.tsx`. Duy trì giới hạn tần suất và `no-store`.
5. **Đồng bộ dữ liệu công khai.** Kiểm tra cache của `getPublicCatalog` sau khi sửa món, giá hoặc thông tin quán. Khi tắt danh mục, kiểm tra cả trang chi tiết và tạo đơn với món thuộc danh mục đó. Đối chiếu thao tác lưu của Admin và kết quả khi tải lại tab khách.

## Hoàn thiện sau demo

- Nhãn giá hình tròn lấy giá nhỏ nhất trong danh mục `banh-cuon-tay-son`. Liên kết chả và nem dùng `dac-san-xu-nau`. Nếu đổi slug cần cập nhật đồng thời `HomePage.tsx`, `Header.tsx` và hằng số dùng chung. Nên bổ sung trường đơn vị bán thay cho tách chuỗi mô tả.
- Tiêu đề và nội dung mặc định của bản demo, dữ liệu chia sẻ mạng xã hội và JSON-LD trong `index.html` vẫn có giá, thương hiệu hoặc liên hệ cố định. Giá trong `heroSubtitle` là văn bản, có thể lệch với giá trên nhãn. Đề xuất tạo metadata theo cấu hình và đưa ảnh bìa, nội dung trang chủ vào Admin. Ảnh mâm bánh cùng tranh nền trong `public/thi-no` là minh họa tạo bằng AI. Xác nhận ảnh, khẩu phần và đơn vị bán trước khi dùng thương mại.
- Các sản phẩm thiếu ảnh dùng nền minh họa. Trên dữ liệu thử có 7 món thiếu ảnh, 4 món gắn cờ mẫu. Ảnh trùng chỉ hiện một lần trên dải gợi ý, thực đơn vẫn hiển thị từng món.
- Có thể bổ sung cơ chế chống ghi trùng đơn khi kết nối bị gián đoạn. Thống nhất trước cách truyền mã yêu cầu và xử lý khi thử lại. Nút đặt hiện bị khóa trong lúc chờ phản hồi.

## Kiểm thử bàn giao

Dùng Node 24, trong một bản sao không chứa cấu hình DB thật. Chạy từng lệnh từ thư mục gốc.

```sh
npm install --legacy-peer-deps --no-package-lock
npm run lint
node --import tsx --test src/lib/*.test.ts
npm run build
npm run dev:local
```

Lệnh cuối dùng PGlite tại `tools/devdb-data` và phục vụ ứng dụng ở `http://localhost:3000`. Dùng dữ liệu giả để đặt đơn.

- Gõ “banh cuon”, đổi danh mục, tải lại và bấm “Thực đơn”. Kết quả phải khớp URL.
- Mở bánh thường, đổi số lượng, nhập ghi chú rồi chuyển sang bánh đặc biệt trong menu. Số lượng phải về 1 và ghi chú trống.
- Kiểm tra 20.000 đ tiền món cộng 15.000 đ phí thành 35.000 đ. Kiểm tra miễn phí giao tại 200.000 đ theo seed.
- Thử sai số điện thoại, đặt COD, kiểm tra mã đơn hiển thị đầu trang và tra lại bằng bốn số cuối. Kiểm tra chế độ thiếu thông tin ngân hàng và chế độ đủ thông tin bằng dữ liệu thử.
- Xác nhận không có đơn thật phát sinh. Kiểm tra thêm trên Safari/iPhone và luồng quản trị Google bằng tài khoản được phép trước khi triển khai.
