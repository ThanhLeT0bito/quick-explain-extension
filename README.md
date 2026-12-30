# Quick Explain

Extension Chrome dịch và giải thích chữ tiếng Anh ngay trên trang web.

- **Double-click một từ:** giải thích luôn bằng AI.
- **Bôi đen chữ:** hiện icon; bấm icon để dịch, bấm **Giải thích** để hỏi AI.

## Cài

Cần Chrome 138 trở lên và Node.js.

1. Chạy `npm install` rồi `npm run build`.
2. Mở `chrome://extensions`, bật **Developer mode**.
3. Bấm **Load unpacked** và chọn thư mục `dist`.
4. Trong trang cài đặt vừa mở: chọn AI, nhập API key, bấm **Kiểm tra**. Bấm **Tải về** ở mục Dịch nhanh để dịch miễn phí
   ngay trên máy.
5. Tải lại các tab đã mở từ trước.

Sau khi sửa code: chạy lại `npm run build`, rồi bấm nút tải lại của extension trong `chrome://extensions`.

## Riêng tư

- Chữ được chọn và câu chứa nó chỉ gửi tới AI bạn chọn, khi bạn double-click hoặc bấm nút. Không gửi địa chỉ trang.
- API key lưu trong hồ sơ Chrome, không mã hóa. Trang web không đọc được key. Nên đặt hạn mức chi tiêu cho key.

## Không chạy ở đâu

Google Docs, trình xem PDF của Chrome, các trang `chrome://` và Chrome Web Store.

## Phát triển

| Lệnh | Việc |
| --- | --- |
| `npm run typecheck` | Kiểm tra kiểu |
| `npm test` | Unit test |
| `npm run e2e` | Build rồi chạy trên Chrome đã cài, hồ sơ riêng, AI giả. Đặt `CHROME_PATH` nếu Chrome nằm chỗ khác |

Thiết kế: [docs/design.md](docs/design.md).
