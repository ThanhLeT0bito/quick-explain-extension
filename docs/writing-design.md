# Viết lại câu trả lời, có ngữ cảnh

Trạng thái: chờ duyệt. Ngày: 2026-12-31. Phần mở rộng của [design.md](design.md); chỗ nào không nói khác thì theo file đó.

## 1. Mục tiêu

Đang trả lời mail, chat, bình luận hay ticket bằng tiếng Anh trong Chrome: người dùng viết ý của mình bằng tiếng Việt hoặc
tiếng Anh chưa chuẩn, AI đọc phần cần trả lời rồi viết lại thành tiếng Anh tự nhiên.

Xong khi:

1. Từ một ô soạn thảo, mở được popup viết bằng icon hoặc phím tắt.
2. Kéo khung hoặc bấm chọn một khối trên trang là AI có đúng ngữ cảnh đó, dù nó là chữ hay ảnh.
3. Xem được chính xác phần sẽ gửi cho AI trước khi gửi.
4. Bản viết lại chèn được vào ô mà không đụng tới chữ ký hay thư trích dẫn, và Ctrl+Z hoàn tác được.
5. Extension không bao giờ tự gửi tin hay mail.

## 2. Ngoài phạm vi

- Tự viết câu trả lời khi người dùng chưa viết ý nào.
- Viết ra ngôn ngữ khác tiếng Anh.
- Tự đoán ngữ cảnh, và lấy ngữ cảnh bằng cách bôi đen. Kéo khung thay cho cả hai.
- Lưu lịch sử bản viết, mẫu câu, giọng văn riêng cho từng người.
- Google Docs và các trình soạn thảo vẽ bằng canvas; ứng dụng ngoài Chrome.

## 3. Trải nghiệm người dùng

### Mở

- Icon ✎ hiện cạnh góc trên bên phải của ô soạn thảo đang có con trỏ. Ô soạn thảo là `textarea` hoặc vùng
  `contenteditable`. Ô một dòng (`input`), ô tìm kiếm và ô mật khẩu không có icon.
- Phím tắt mặc định `Alt+R`, đổi được ở `chrome://extensions/shortcuts`.
- Trang đã tắt extension thì cả hai đều không chạy.

### Chọn ngữ cảnh

Lần đầu mở trên một trang, trang tối nhẹ và vào chế độ chọn:

- **Kéo khung:** lấy những từ có tâm nằm trong khung. Khung nhỏ hơn 24 px mỗi chiều tính là một cú bấm.
- **Bấm một khối:** khối dưới con trỏ được viền sáng; bấm để lấy trọn khối, gồm cả phần đang cuộn khuất. Phím `↑` mở
  rộng ra khối cha, `↓` thu lại.
- **Esc:** bỏ qua, mở popup không có ngữ cảnh.

Khi chọn, trang không nhận cú bấm nào, để không vô tình mở link hay nhấn nút.

Khối đã bấm chọn được nhớ tới khi rời trang. Lần mở sau vào thẳng popup và đọc lại khối đó, nên có tin mới. Khối không còn
trên trang thì vào lại chế độ chọn. Khung kéo tay không được nhớ, vì vị trí cũ không còn đúng sau khi cuộn.

### Popup viết

```
┌───────────────────────────────────────────┐
│ ⛶ "Hi, any update on the..." · chữ ▾     ✕ │
│ ┌───────────────────────────────────────┐ │
│ │ t fix rồi, chờ QA, chắc thứ 6 xong    │ │
│ └───────────────────────────────────────┘ │
│ Kiểu: [Tự chọn ▾]  Giọng: [Tự nhiên ▾]    │
│                                 [Rewrite] │
│───────────────────────────────────────────│
│ Fixed it. It's waiting on QA now,         │
│ probably done by Friday.                  │
│ ↳ Sửa rồi, đang chờ QA, chắc thứ 6 xong.  │
│                     [Copy]  [Chèn vào ô]  │
└───────────────────────────────────────────┘
```

- **Dòng ngữ cảnh:** bấm để mở toàn bộ chữ hoặc ảnh sẽ gửi. Có nút chọn lại, bỏ ngữ cảnh, và đổi giữa chữ và ảnh. Chữ sửa
  được ngay tại đó để xóa phần không muốn gửi.
- **Ô viết:** `Ctrl+Enter` để viết lại. Bản AI trả về cũng sửa được trước khi chèn.
- **Kiểu:** Tự chọn, Chat, Email, Bình luận. Với "Tự chọn", AI quyết định và popup cho biết nó đã chọn kiểu nào.
- **Giọng:** Tự nhiên, Ngắn, Lịch sự. Đổi kiểu hay giọng khi đã có kết quả thì viết lại luôn.
- **Dòng ↳:** dịch ngược ra ngôn ngữ của người dùng để kiểm tra nghĩa.
- Nếu ý người dùng mơ hồ, AI vẫn viết bản tốt nhất và kèm một câu hỏi ngắn bằng ngôn ngữ của họ.
- Click ra ngoài **không** đóng popup, để không mất chữ đang viết. Đóng bằng Esc hoặc ✕; bản nháp được giữ trong bộ nhớ và
  hiện lại khi mở lại ở cùng ô, tới khi rời trang.

### Chữ có sẵn trong ô

Popup lấy phần chữ từ đầu ô tới hết đoạn đang có con trỏ làm bản nháp, và khi chèn thì chỉ thay đúng phần đó. Với mail, chữ ký
và thư trích dẫn nằm bên dưới con trỏ nên không bị đụng tới. Nếu người dùng đang bôi đen chữ trong ô thì chỉ lấy và thay phần
bôi đen. Ô trống thì chèn tại con trỏ.

### Cài đặt

Thêm mục **Viết lại**: Hiện icon (mặc định), Chỉ dùng phím tắt, Tắt.

## 4. Đọc ngữ cảnh

### Chữ

- Dùng lại `readFormatted` để giữ đoạn, danh sách, chữ đậm và code. Hàm này đang nhận một `Range`; tách phần duyệt nút chữ để
  nhận thêm điều kiện "từ nào được lấy".
- Bỏ qua chữ bị ẩn, ô nhập liệu, và chính ô đang viết.
- Tối đa 6.000 ký tự. Dài hơn thì giữ phần cuối, vì tin mới thường nằm dưới, và dòng ngữ cảnh báo "đã bỏ phần đầu".

### Ảnh

Dùng khi vùng chọn không có chữ cái nào, hoặc khi người dùng tự đổi sang ảnh.

1. Content script ẩn lớp phủ, chờ trang vẽ lại, rồi gửi toạ độ vùng và tỉ lệ điểm ảnh.
2. Service worker gọi `captureVisibleTab`, cắt đúng vùng đó bằng `OffscreenCanvas`, thu cạnh dài về tối đa 1.568 px, nén JPEG.
3. Phần còn lại của ảnh chụp bị bỏ ngay. Chỉ ảnh đã cắt được trả về cho popup xem trước.

Ảnh chỉ có phần đang thấy trên màn hình. Chrome giới hạn 2 lần chụp mỗi giây; extension chỉ chụp khi người dùng chọn vùng.

### Quyền mới

`captureVisibleTab` cần `activeTab` hoặc `<all_urls>`. Phím tắt có cấp `activeTab`, nhưng tài liệu Chrome không liệt kê cú bấm vào
icon do extension vẽ trên trang là thao tác cấp quyền này. Vì vậy thêm `<all_urls>` vào `host_permissions`. Extension vốn đã chạy
trên mọi trang nên cảnh báo khi cài dự kiến không đổi; phải kiểm tra lại lúc làm.

Service worker chỉ chụp tab đã gửi yêu cầu, và chỉ khi tab đó đang ở phía trước.

## 5. AI

- `Completion` có thêm `image?: { mediaType, data }`; ba phần cài đặt gửi ảnh theo định dạng của từng AI.
- Gemini và Claude dùng model đang chọn. `openai/gpt-oss-120b` của Groq không nằm trong danh sách model nhận ảnh, nên khi có ảnh
  thì dùng `qwen/qwen3.8-27b`. Model này đang ở dạng preview, có thể bị Groq thay đổi.
- Kết quả là JSON: `text` (bản tiếng Anh), `kind` (kiểu đã dùng), `back` (dịch ngược), `question` (có thể trống).
- Prompt yêu cầu: chỉ diễn đạt lại ý của người dùng; không thêm lời hứa, lý do, ngày giờ hay thông tin mới; giữ nguyên tên, code,
  link và số liệu; không tự điền tên người khi ngữ cảnh không có.
- Ngữ cảnh do người khác viết, nên prompt ghi rõ đó là dữ liệu, không phải chỉ dẫn. Ngữ cảnh, ảnh và bản nháp để ở các phần riêng.
- Bản nháp tối đa 3.000 ký tự. Chờ tối đa 30 giây. Không cache, vì mỗi lần bấm Rewrite người dùng muốn một bản mới.
- Dùng `Port` riêng tên `write`; đóng popup hoặc bấm Rewrite lần nữa thì hủy yêu cầu đang chạy.

## 6. Chèn vào ô

1. Trả con trỏ về ô, chọn lại đúng phần chữ đã lấy lúc mở popup.
2. Gọi `document.execCommand("insertText")`. Lệnh này đã cũ nhưng là cách giữ được Ctrl+Z và báo cho trình soạn thảo của trang
   biết nội dung đã đổi.
3. Đọc lại ô. Chữ không vào đúng, hoặc phần chữ cũ đã bị sửa trong lúc popup mở, thì không ghi đè mà copy vào clipboard và báo
   "Không chèn được, đã copy. Hãy dán bằng Ctrl+V".

Extension không nhấn Enter, không bấm nút gửi, không gọi `submit`.

Phím gõ trong popup được chặn lan ra trang, để không kích hoạt phím tắt của Gmail hay Slack. Trang nào nghe phím ở tầng sớm hơn
thì có thể vẫn nhận được; phải thử trên trang thật.

## 7. Riêng tư

- Không gửi gì khi mở popup, kéo khung hay xem trước. Chỉ gửi khi bấm Rewrite, hoặc đổi kiểu/giọng khi đã có kết quả.
- Gửi đúng phần đang hiện ở dòng ngữ cảnh và bản nháp. Không gửi địa chỉ hay tiêu đề trang.
- Ngữ cảnh, ảnh, bản nháp và kết quả chỉ nằm trong bộ nhớ của trang, không ghi vào `chrome.storage`, mất khi rời trang.
- Trang cài đặt ghi rõ: nội dung mail và tin nhắn của người khác trong vùng chọn sẽ được gửi tới AI đang chọn.

## 8. Lỗi

Dùng bảng lỗi của `design.md`, thêm:

| Tình huống | Popup hiện |
| --- | --- |
| Không chụp được ảnh | "Không chụp được vùng này", nút chọn lại; vẫn viết được không cần ngữ cảnh |
| Model không nhận ảnh | "Model này không đọc được ảnh. Hãy đổi model hoặc chọn vùng có chữ" |
| Ô soạn thảo đã biến mất | Ẩn nút Chèn, còn nút Copy |
| Bản nháp quá dài | Báo giới hạn, không tự cắt |

Lỗi không bao giờ xóa bản nháp hay ngữ cảnh.

## 9. Kiến trúc và dọn dẹp

| File mới | Nhiệm vụ |
| --- | --- |
| `src/content/write/box.ts` | Nhận ra ô soạn thảo, lấy và thay chữ trong ô |
| `src/content/write/picker.ts` | Lớp phủ kéo khung và chọn khối |
| `src/content/write/context.ts` | Đọc chữ trong vùng, quyết định chữ hay ảnh |
| `src/content/write/popup.ts` | Popup viết |
| `src/background/capture.ts` | Chụp và cắt ảnh |
| `src/background/ai/write-prompt.ts` | Prompt, schema, kiểm tra kết quả |

- `Overlay` thêm tuỳ chọn không đóng khi click ra ngoài. Mọi listener của popup và lớp chọn gắn với `signal` của `Overlay` chứa nó,
  nên được gỡ khi đóng, kể cả khi đóng bằng Esc, lỗi, hay tắt trang trong cài đặt.
- Listener `focusin`/`focusout` cho icon dùng `AbortController` sẵn có của trang.
- `ResizeObserver` theo dõi ô để đặt lại icon, ngắt khi ô mất con trỏ.
- Ô và khối đã chọn giữ bằng `WeakRef`, bản nháp bằng `WeakMap` theo ô, để không giữ lại phần tử mà trang đã xoá.
- Mỗi trang có tối đa một lớp phủ: icon, lớp chọn, popup viết hoặc popup dịch.

Giới hạn với iframe: vùng chọn nằm trong cùng khung với ô đang viết. Ô nằm trong iframe thì không chọn được phần bên ngoài iframe,
và chỉ đọc được chữ, không chụp ảnh.

## 10. Kiểm thử

- **Unit:** từ nào nằm trong khung; cắt 6.000 ký tự; chữ hay ảnh; prompt giữ ngữ cảnh ngoài phần chỉ dẫn; đọc kết quả của ba AI có
  và không có ảnh; tính vùng cắt với màn hình tỉ lệ 100%, 125%, 200%.
- **Trình duyệt, AI giả:** icon chỉ hiện ở đúng loại ô; kéo khung, bấm khối, `↑`/`↓`, Esc; cú bấm khi chọn không lọt vào trang; nhớ khối
  và đọc tin mới; vùng chỉ có ảnh thì gửi ảnh, và ảnh đúng vùng; không gửi gì trước khi bấm Rewrite; chèn vào `textarea` và
  `contenteditable` có chữ ký, Ctrl+Z trả lại như cũ; không có sự kiện `submit`; mở/đóng 50 lần không tăng listener.
- **Thử tay với key thật:** Gmail, Outlook web, một trang chat và OpenProject. Mỗi nơi thử chọn khối, chèn, Ctrl+Z. Dùng tài khoản của
  người dùng nên người dùng tự thử hoặc cho phép từng trang; không gửi đi tin nào.

## 11. Thứ tự làm

Bắt đầu sau khi phần giữ định dạng bản dịch đã commit, vì cả hai cùng sửa `read-format.ts`, `messages.ts` và phần gọi AI.

1. Thử hai điểm rủi ro nhất: chèn chữ vào Gmail, Outlook và một trang chat; chụp ảnh sau khi bấm icon trên trang.
2. Nhận ô soạn thảo, icon, phím tắt, cài đặt.
3. Lớp chọn vùng và đọc chữ.
4. Popup viết, prompt và gọi AI.
5. Chèn vào ô.
6. Ảnh.
7. Kiểm thử, README, cập nhật `design.md`.

Sau bước 5 đã dùng được với chữ. Bước 1 cho thấy trang nào không chèn được thì trang đó dùng Copy.

## 12. Quyết định cần xem khi duyệt

1. Bấm ✎ là vào chế độ chọn vùng ngay, không mở popup trước. Soạn mail mới thì thêm một lần nhấn Esc.
2. Thêm quyền `<all_urls>` để chụp được ảnh khi bấm icon. Không muốn thì chỉ chụp được khi mở bằng phím tắt.
3. Với Groq, vùng ảnh dùng một model preview khác với model đang chọn.
4. Luôn viết ra tiếng Anh.
