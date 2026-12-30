# Quick Explain: extension Chrome dịch và giải thích chữ được chọn

Trạng thái: đã duyệt. Ngày: 2026-12-31. Tên "Quick Explain" là tên tạm.

Đây là dự án độc lập, không dùng chung code, dữ liệu hay cài đặt với dự án nào khác.

## 1. Mục tiêu

Đang đọc trang web tiếng Anh, gặp chữ không hiểu thì xem được bản dịch và lời giải thích ngay tại chỗ.

Xong khi:

1. Double-click một từ thì popup hiện ngay dưới từ đó và tự giải thích bằng AI.
2. Bôi đen chữ thì hiện icon nhỏ; bấm icon mới mở popup.
3. Đổi được hai hành vi trên trong trang cài đặt, áp dụng ngay cho các tab đang mở.
4. Chỉ cần nhập một API key là dùng được phần AI.

## 2. Ngoài phạm vi

- Lưu từ, flashcard, lịch sử tra cứu, đồng bộ giữa các máy.
- Dịch cả trang.
- Trang Chrome chặn extension (`chrome://`, Chrome Web Store), trình xem PDF của Chrome, và trang vẽ chữ bằng
  canvas như Google Docs.
- Firefox, Safari, Chrome trên điện thoại.
- Đưa lên Chrome Web Store. Bản đầu cài bằng "Load unpacked".

## 3. Trải nghiệm người dùng

### Thao tác

| Thao tác | Mặc định | Đổi được thành |
| --- | --- | --- |
| Double-click một từ | Giải thích luôn | Chỉ dịch, Hiện icon, Tắt |
| Bôi đen bằng chuột | Hiện icon | Giải thích luôn, Chỉ dịch, Tắt |

- Icon nằm cạnh cuối vùng chọn, biến mất khi bỏ chọn, cuộn trang hoặc nhấn Esc.
- Popup nằm dưới vùng chọn; thiếu chỗ thì lật lên trên. Đóng bằng Esc, nút ✕ hoặc click ra ngoài.
- Triple-click chọn cả đoạn cũng sinh ra double-click. Vì vậy chờ 250 ms sau double-click rồi mới gửi; nếu vùng chọn
  đã đổi thì tính là bôi đen.
- Trang có ngôn ngữ (`lang`) trùng ngôn ngữ đích: double-click chỉ hiện icon, để không tốn lượt AI khi đọc báo tiếng Việt.
- Không phản ứng trong ô nhập liệu, vùng soạn thảo, và khi double-click vào nút.
- Dài tối đa 1.000 ký tự. Dài hơn thì popup báo chọn ngắn lại, không tự cắt.

### Popup

Từ hoặc cụm từ (tối đa 5 từ, không có dấu kết câu):

```
┌──────────────────────────────────┐
│ resilient  /rɪˈzɪliənt/  adj  🔊 ✕│
│ kiên cường, mau phục hồi         │  bản dịch
│──────────────────────────────────│
│ Trong câu này: chỉ hệ thống vẫn  │  AI giải thích
│ chạy được sau sự cố.             │
│ VD: She is resilient under stress│
│                    Copy   Cài đặt│
└──────────────────────────────────┘
```

Câu hoặc đoạn: bản dịch, ý chính, và tối đa 3 điểm từ vựng hoặc ngữ pháp đáng chú ý.

Khi mở từ icon, bản dịch hiện trước và có nút **Explain**. Khi ở chế độ "Giải thích luôn", cả hai phần chạy ngay.
Popup theo chế độ sáng/tối của hệ điều hành.

### Trang cài đặt

- **AI:** chọn Gemini, Groq hoặc Claude; nhập key; chọn model; nút **Kiểm tra**.
- **Thao tác:** hai ô chọn như bảng trên.
- **Ngôn ngữ:** dịch sang tiếng nào (mặc định tiếng Việt), và giải thích bằng tiếng đó hay tiếng Anh.
- **Dịch bằng:** bộ dịch của Chrome (mặc định) hoặc AI. Chọn AI thì mục Dịch nhanh ẩn đi.
- **Dịch nhanh:** nút tải bộ dịch của Chrome cho ngôn ngữ đang chọn.
- **Trang đã tắt:** danh sách các trang, xóa được từng mục.

Bấm icon trên thanh công cụ: bật/tắt cho trang đang xem, và mở trang cài đặt. Cài xong thì trang cài đặt tự mở một lần.

Ngôn ngữ: `vi`, `zh-Hans`, `zh-Hant`, `ko`, `ja`, `th`, `id`, `hi`, `ne`, `es`, `pt`, `fr`, `ru`.
Chữ của extension là tiếng Việt hoặc tiếng Anh, theo ngôn ngữ của Chrome.

## 4. Kiến trúc

Manifest V3, TypeScript, đóng gói bằng esbuild. Không dùng framework giao diện.

| Phần | Nhiệm vụ |
| --- | --- |
| Content script | Bắt thao tác chọn chữ, lấy câu chứa từ, hiện icon và popup trong shadow DOM |
| Service worker | Giữ key, gọi AI, cache, hủy yêu cầu. Là nơi duy nhất ra mạng |
| Offscreen document | Chạy bộ dịch của Chrome |
| Options, toolbar popup | Cài đặt |

Luồng: mỗi phần (dịch, giải thích) mở một `Port` riêng tới service worker, gửi `{kind, text, sentence}` và nhận một trả
lời; phần nào xong trước hiện trước. Lời giải thích của AI kèm bản dịch theo ngữ cảnh và thay bản dịch nhanh, nên "Giải
thích luôn" chỉ tốn một lượt AI. Đóng popup là ngắt các `Port`, và service worker hủy `fetch` đang chạy.

Content script không gọi AI trực tiếp: Chrome áp CORS của trang web cho nó. Service worker có `host_permissions` thì gọi
được. Service worker chỉ nhận loại yêu cầu và chữ, không nhận URL từ content script.

### Quyền

- `storage`, `offscreen`, `tts`, `activeTab`.
- `host_permissions`: `api.anthropic.com`, `generativelanguage.googleapis.com`, `api.groq.com`.
- Content script chạy trên mọi trang `http` và `https`, gồm cả iframe. Chrome sẽ cảnh báo extension "đọc và thay đổi dữ
  liệu trên mọi trang web"; đây là quyền bắt buộc với cách dùng này.

## 5. Dịch và giải thích

### Dịch

1. Nếu "Dịch bằng" là Chrome: dùng Translator API có sẵn (desktop, từ Chrome 138) nếu dùng được với ngôn ngữ đang chọn.
2. Nếu chọn AI: hiện bản dịch Chrome trước (nếu có), AI xong thì thay; AI lỗi thì giữ bản Chrome. Chrome không dịch được thì
   chỉ dùng AI. Tiếng Nepal luôn dùng AI vì không có trong danh sách của Chrome.
3. Không có cả hai thì popup dẫn tới trang cài đặt.

Tải bộ dịch cần thao tác của người dùng, nên việc tải nằm ở nút trong trang cài đặt.

Đã thử trên Chrome 159: API chạy được trong offscreen document sau khi tải ngôn ngữ bằng nút ở trang cài đặt. Tài liệu
Chrome không cam kết điều này; nếu Chrome đổi, extension tự chuyển sang AI.

### Giữ định dạng

- Khi chọn câu hoặc đoạn, content script đọc cấu trúc của trang thành một phần nhỏ của Markdown: mỗi đoạn một dòng, tiêu đề,
  danh sách (nhiều cấp, có số), chữ đậm và code. Không giữ màu, link, chữ nghiêng và bảng; mỗi ô của bảng là một dòng.
- Bộ dịch của Chrome không hiểu định dạng, nên dịch từng dòng và thay code bằng `{0}`, `{1}`; nó giữ nguyên các ký hiệu này.
  Dịch xong thì trả lại code nguyên văn. AI nhận Markdown và được yêu cầu giữ cấu trúc, không dịch code.
- Popup dựng lại định dạng bằng phần tử và `textContent`, không dùng HTML từ trang hay từ AI.

### AI

- Một interface `explain(request, signal)` với ba phần cài đặt. Claude dùng SDK chính thức `@anthropic-ai/sdk`; Gemini
  và Groq dùng `fetch`.
- Model mặc định: Claude `claude-haiku-5-5`, Gemini `gemini-3.8-flash`, Groq `openai/gpt-oss-120b`. Chọn loại nhẹ vì đây
  là tra cứu ngắn, cần nhanh. Tên model của Gemini và Groq phải kiểm tra lại lúc làm. Người dùng gõ được tên model khác.
- Gemini báo quá tải (503) hoặc quá 5 giây chưa trả lời: hỏi thêm `gemini-3.5-flash-lite`, bên nào xong trước thì dùng. Trong
  5 phút sau đó hỏi thẳng model này. Hai AI còn lại chưa có model dự phòng.
- Kết quả là JSON theo schema cố định và được kiểm tra trước khi hiện. Với Claude, kiểm tra `stop_reason` trước khi đọc.
- Chữ trên trang là dữ liệu, không phải chỉ dẫn; prompt ghi rõ điều này. Kết quả hiện bằng `textContent`, không dùng
  `innerHTML`.
- Với từ, gửi kèm câu chứa nó (tối đa 500 ký tự) để giải thích đúng nghĩa. Không gửi URL hay tiêu đề trang.
- Cache 200 kết quả gần nhất trong `chrome.storage.session`, mất khi đóng Chrome. Khóa gồm chữ, câu, ngôn ngữ, AI và
  model.

## 6. Riêng tư và API key

- Chữ chỉ rời máy khi người dùng double-click, bấm icon hoặc bấm nút, hay bôi đen ở chế độ "Giải thích luôn"
  hoặc "Chỉ dịch" (khi dịch bằng AI).
- Key nằm trong `chrome.storage.local`, **không được mã hóa**. Ai vào được hồ sơ Chrome trên máy thì đọc được. Trang cài
  đặt ghi rõ điều này và khuyên đặt hạn mức chi tiêu cho key.
- Giới hạn `storage.local` cho phần tin cậy của extension (`setAccessLevel`), nên content script không đọc được key.
- Key chỉ gửi tới AI tương ứng, không ghi log, và hiện dạng che trong trang cài đặt.
- Không có máy chủ riêng, không thu thập số liệu.

## 7. Lỗi

| Tình huống | Popup hiện |
| --- | --- |
| Chưa có key | Bản dịch nếu có, và nút mở cài đặt |
| Key sai (401, 403) | "Key không hợp lệ", nút mở cài đặt |
| Quá tải (503, 529) | "AI đang quá tải", nút thử lại |
| Hết lượt (429) | Báo hết lượt, nút thử lại. Không tự gửi lại |
| Mất mạng, hoặc quá 20 giây | Báo lỗi, nút thử lại |
| AI trả sai định dạng hoặc từ chối | "AI chưa trả lời được", nút thử lại |
| Extension vừa cập nhật | "Tải lại trang để dùng tiếp" |

Bản dịch và lời giải thích lỗi độc lập với nhau.

## 8. Dọn dẹp tài nguyên

- Listener của content script dùng chung một `AbortController`, gỡ hết khi trang bị tắt trong cài đặt hoặc extension mất kết nối.
- Listener chỉ cần khi popup mở (Esc, click ngoài, cuộn) có `AbortController` riêng, hủy khi popup đóng.
- Mỗi khung trang có tối đa một icon hoặc một popup. Mở cái mới thì đóng cái cũ trước.
- Timer 250 ms bị hủy khi vùng chọn đổi hoặc trang đóng. Không có polling.
- Bộ dịch gọi `destroy()` khi đổi ngôn ngữ. Đóng popup thì dừng phát âm.

## 9. Kiểm thử

- **Unit (Vitest):** phân loại từ/câu, tách câu chứa từ, đặt vị trí popup, khóa cache, đọc kết quả của từng AI với phản
  hồi giả, từng dòng trong bảng lỗi.
- **Trình duyệt (`puppeteer-core` với Chrome đã cài, AI giả):** double-click, bôi đen, triple-click, Esc, đổi cài đặt khi tab
  đang mở, tắt theo trang, ô nhập liệu, iframe, đóng popup thì yêu cầu bị hủy, mở/đóng 50 lần không tăng listener.
- **Thử tay với key thật:** một trang báo, Wikipedia, GitHub, YouTube; giao diện sáng và tối.

## 10. Thứ tự làm

1. Thử Translator API trong extension, và gọi ba AI từ service worker.
2. Khung dự án, cài đặt, lưu key.
3. Chọn chữ, icon, popup với dữ liệu giả.
4. Nối AI, bộ dịch, cache, hủy yêu cầu và lỗi.
5. Phát âm, tắt theo trang, kiểm thử trình duyệt, README hướng dẫn cài.

## 11. Quyết định cần xem khi duyệt

1. Double-click là gửi AI luôn, nên double-click theo thói quen cũng tốn lượt. Có cache và nút tắt.
2. Dùng model nhẹ làm mặc định, không dùng model mạnh nhất.
3. Không lưu lịch sử tra cứu.
4. Tên "Quick Explain" và thư mục `C:\Dev\quick-explain-extension`.
