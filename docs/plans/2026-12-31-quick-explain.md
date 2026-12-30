# Quick Explain Implementation Plan

**Goal:** Extension Chrome MV3 dịch và giải thích chữ được chọn, theo [design.md](../design.md).

**Kết quả thử nghiệm (Chrome 159, 2026-12-31):** Translator API chạy được trong offscreen document sau khi bộ dịch được
tải bằng một cú bấm ở trang options. Bản dịch tiếng Việt trả về đúng. Giữ nguyên kiến trúc trong spec.

**Chỉnh so với spec:**
- Mỗi phần (dịch, giải thích) dùng một `Port` riêng, vì service worker có thể ngủ giữa hai lần bấm và làm đứt `Port` chung.
- Lời giải thích AI kèm luôn bản dịch theo ngữ cảnh và thay bản dịch nhanh. Ở chế độ "Giải thích luôn" chỉ tốn một lượt AI.
- Trang có `lang` trùng ngôn ngữ đích (ví dụ báo tiếng Việt): double-click chỉ hiện icon, để không tốn lượt AI vô ích.
- Kiểm thử trình duyệt dùng `puppeteer-core` với Chrome đã cài, vì Chrome bản chính thức không còn nhận `--load-extension`.

## Task 1: Khung và phần dùng chung
- `package.json`, `tsconfig.json`, `build.mjs`, `static/`
- `src/shared/settings.ts`: `Settings`, `loadSettings()`, `normalize()`, `pageSettings()`
- `src/shared/languages.ts`: `LANGUAGES`, `findLanguage()`
- `src/shared/text.ts`: `kindOf()`, `sentenceAt()`, `cleanText()`
- `src/shared/messages.ts`: kiểu tin nhắn và mã lỗi
- Test: `tests/unit/shared.test.ts`

## Task 2: Service worker
- `ai/prompt.ts` (prompt, schema, kiểm tra kết quả), `ai/claude.ts`, `ai/gemini.ts`, `ai/groq.ts`, `ai/errors.ts`
- `cache.ts`: LRU 200 mục trong `storage.session`
- `translate.ts` và `src/offscreen/index.ts`: bộ dịch của Chrome
- `index.ts`: nối các phần, hủy khi `Port` đóng
- Test: `tests/unit/ai.test.ts`, `tests/unit/cache.test.ts`

## Task 3: Content script
- `position.ts`, `selection.ts`, `popup.ts`, `index.ts`
- Test: `tests/unit/position.test.ts`

## Task 4: Trang cài đặt và nút thanh công cụ
- `src/options/`, `src/toolbar/`

## Task 5: Kiểm thử trên Chrome thật và README
- `tests/e2e/run.mjs`: các kịch bản ở mục 9 của spec, AI giả bằng cách thay `fetch` trong service worker

**Lệnh kiểm tra:** `npm run typecheck`, `npm test`, `npm run build`, `npm run e2e`.
