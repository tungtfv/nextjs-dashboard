# Bàn giao — Cấu hình câu lệnh (system prompt) chung cho TFV AI

**Phiên:** cloud, repo `tungtfv/nextjs-dashboard`
**Nhánh chứa code:** `claude/ai-system-prompt-config-020yqr` (đã push, **chưa merge vào `main`**, chưa mở PR)
**Nhánh chứa file này:** `claude/ban-giao-ai-system-prompt` (tách từ `origin/main`, chỉ có tài liệu)

---

## 1. Anh Tùng giao gì — trích nguyên câu

> "hệ thống AI mà TFV đang xây có gì khác biệt với việc bọc áo ngoài mà lõi là Claude, anh ko biết chỗ nào để cấu hình câu prompt tổng quát, giờ mỗi khu vực AI có 1 chức năng"

> "vào đâu để cấu hình câu lệnh chung cho hệ thống?"

Kèm một ảnh chụp màn hình ChatGPT tóm tắt kiến trúc TFV AI (luồng Khách → TFV AI → Server TFV → Claude/GPT API → Server TFV → Khách; API key ở server; nên có AI Gateway/Model Router để đổi Claude ↔ GPT ↔ Gemini).

Sau đó là hai lệnh dừng/bàn giao từ phiên local, không phải yêu cầu tính năng.

---

## 2. Đã xong gì

### Phát hiện quan trọng nhất

Repo `nextjs-dashboard` **trước đó không có một dòng code AI nào** — vẫn đúng nguyên bản template Next.js App Router tutorial (dashboard / invoices / customers). Không tồn tại "các khu vực AI" nào trong repo này để đi sửa.

Nghĩa là hệ thống mà anh Tùng đang gặp vấn đề ("mỗi khu vực AI có 1 chức năng") nằm ở **codebase khác**. Những gì phiên này làm là **lớp chuẩn dựng mới** trong repo tutorial, để bê sang app thật.

### Code đã viết

**Commit `0602d94`** trên nhánh `claude/ai-system-prompt-config-020yqr` — "Add centralized system prompt layer and AI gateway":

| File | Vai trò |
|---|---|
| `app/lib/ai/prompts/core.ts` | **Câu prompt tổng quát — chỗ duy nhất để sửa.** `BRAND`, `IDENTITY`, `HARD_RULES`, `STYLE`, `AUDIENCE_RULES` |
| `app/lib/ai/prompts/areas.ts` | 5 khu vực (`sales`, `quotation`, `service`, `content`, `lookup`), mỗi khu vực chỉ khai báo phần khác biệt |
| `app/lib/ai/prompts/compose.ts` | Ghép CORE + AREA + CONTEXT, giữ phần ổn định lên trước để cache được |
| `app/lib/ai/context.ts` | Nạp dữ liệu TFV **ở server**, lọc theo `contextKeys` của từng khu vực |
| `app/lib/ai/provider.ts` | Interface trung lập giữa app và nhà cung cấp model |
| `app/lib/ai/providers/anthropic.ts` | Provider Anthropic (SDK chính thức, prompt caching, fallback khi model từ chối) |
| `app/lib/ai/gateway.ts` | `ask()` / `askStream()` — cửa duy nhất vào AI |
| `app/lib/ai/index.ts` | Barrel export |
| `app/api/ai/[area]/route.ts` | Một route cho mọi khu vực: `/api/ai/sales`, `/api/ai/service`... |
| `app/lib/ai/README.md` | 4 tầng prompt + trả lời câu hỏi "khác gì bọc áo" |

Sửa kèm: `.env.example` (thêm `AI_PROVIDER`, `AI_MODEL`, `ANTHROPIC_API_KEY`), `package.json` + `pnpm-lock.yaml` (thêm `@anthropic-ai/sdk` 0.125.0).

**Commit `c27e259`** cùng nhánh — `HANDOFF.md` ở gốc repo (bản bàn giao lần trước, nội dung tương đương file này).

### Trả lời câu hỏi của anh Tùng

**Chỗ sửa câu lệnh chung:** `app/lib/ai/prompts/core.ts` — một file, sửa xong cả 5 khu vực đổi theo. Trong đó `HARD_RULES` (dòng 34) là chỗ sẽ sửa nhiều nhất.

**Khác gì "bọc áo ngoài":** bốn lớp mà model trần không có — (a) luật cứng cấm khẳng định giá/tồn kho/bảo hành khi không có dữ liệu; (b) dữ liệu nạp ở server, client chỉ gửi khóa tra cứu nên khách không bịa được bảng giá rồi bắt AI xác nhận; (c) phân quyền theo `contextKeys` nên khu vực tư vấn khách **về mặt kỹ thuật** không chạm được vào giá vốn; (d) gateway để đổi model mà không đụng prompt/dữ liệu/giao diện.

### Kiểm thử

- `npx tsc --noEmit` sạch; cả 10 file mới nằm trong phạm vi typecheck.
- **Chưa chạy `pnpm dev`, chưa gọi API thật lần nào** — môi trường cloud không có `ANTHROPIC_API_KEY`. Đường route → gateway → Anthropic **chưa được chạy thử end-to-end**.
- Chưa test trên Chrome (lớp này là API, chưa có giao diện).

### Đã lên `main` chưa

**Chưa.** Cả hai commit chỉ nằm trên `claude/ai-system-prompt-config-020yqr`. Không mở PR. Không đụng `main`.

---

## 3. Còn dở gì — bước tiếp theo cụ thể

Theo thứ tự:

1. **Xác nhận repo đích** (xem câu hỏi 1 ở mục 4). Đây là việc chặn — nếu lớp này phải port sang app khác thì mọi bước dưới làm ở đó, không làm trong repo tutorial này.
2. **Chạy thử end-to-end:** đặt `ANTHROPIC_API_KEY` vào `.env.local`, `pnpm dev`, rồi
   ```bash
   curl -X POST http://localhost:3000/api/ai/sales \
     -H 'Content-Type: application/json' \
     -d '{"messages":[{"role":"user","content":"Kho lối đi 2m8, nâng 1.5 tấn thì xe nào?"}]}'
   ```
   Thử cả `"stream": true`.
3. **Nối `LOADERS` trong `app/lib/ai/context.ts` vào dữ liệu thật** (Sapo / ERP / CRM). Hiện mọi loader trả về `[]` hoặc `null`, nên AI trả lời "chưa có dữ liệu" — đúng luật đã đặt, nhưng chưa dùng được. Đây là phần việc lớn nhất còn lại.
4. **Chặn quyền truy cập** cho 4 khu vực `audience: 'staff'` (`quotation`, `service`, `content`, `lookup`).
5. **Giới hạn tần suất** trên `/api/ai/*` trước khi mở ra internet.
6. **Ghi log** câu hỏi + dữ liệu đã nạp + câu trả lời, để dò lại khi AI trả lời sai.

---

## 4. Câu hỏi đang chờ anh Tùng trả lời

### Câu hỏi 1 — App TFV AI thật nằm ở repo nào? (CHẶN mọi việc khác)

Repo này không có code AI. Phương án:

- **(a) Cho phiên local quyền truy cập repo thật, port lớp này sang đó** — *đề xuất chọn phương án này.* Vấn đề anh Tùng nêu ("mỗi khu vực AI có 1 chức năng") nằm ở repo đó; sửa ở repo tutorial không giải quyết được gì.
- (b) Giữ ở repo này làm bản mẫu, tự port tay sau.
- (c) Không có repo thật, TFV AI đang là ý tưởng — thì đây là điểm khởi đầu, merge vào `main` rồi phát triển tiếp tại đây.

### Câu hỏi 2 — Sửa prompt bằng code hay bằng giao diện quản trị?

Hiện `core.ts` là file code: sửa phải commit + deploy, cần lập trình viên. Anh Tùng hỏi "vào đâu để cấu hình" nên có thể anh muốn một trang admin.

- **(a) Giữ bằng code** — *đề xuất chọn, ít nhất cho giai đoạn đầu.* Có lịch sử git, review được trước khi lên, rollback dễ. Prompt chung là thứ sửa vài tháng một lần, không phải hàng ngày.
- (b) Chuyển phần CORE xuống database + làm trang admin + versioning. Sửa được không cần lập trình viên, nhưng mất review và rollback, và một câu sai có thể làm hỏng cả 5 khu vực ngay lập tức. Là một dự án riêng, chưa làm.
- (c) Lai: luật cứng giữ trong code, phần giọng văn (`STYLE`) cho sửa qua admin.

### Câu hỏi 3 — Có thật sự cần đa nhà cung cấp (Claude ↔ GPT ↔ Gemini)?

Ảnh ChatGPT anh Tùng gửi có nhắc AI Gateway. Phiên này mới dựng **khe cắm** (`provider.ts`) và **một provider Anthropic**; provider OpenAI/Gemini chưa viết.

- **(a) Giữ khe cắm, chỉ chạy Anthropic** — *đề xuất chọn.* Đổi nhà cung cấp là việc hiếm; đã có sẵn chỗ cắm nên sau này thêm chỉ tốn một file, không phải sửa lại kiến trúc.
- (b) Viết luôn provider OpenAI + Gemini. Tốn công gấp ba, phải test ba lần mỗi khi sửa prompt, và mỗi nhà cung cấp lại phản ứng khác nhau với cùng một câu lệnh.

### Câu hỏi 4 — Model mặc định và chi phí

Đang đặt `claude-opus-5` trong `.env.example`. Chưa đo chi phí trên tải thực tế của TFV.

- **(a) Giữ `claude-opus-5` cho `sales` / `quotation` / `service`, hạ xuống model rẻ hơn cho `lookup`** — *đề xuất chọn.* `lookup` chỉ tra cứu, không cần suy luận sâu.
- (b) Dùng một model cho tất cả, đơn giản nhưng trả tiền thừa cho khu vực tra cứu.

Cần anh Tùng cho biết ước lượng số lượt hỏi mỗi ngày để tính ra con số cụ thể.

---

## 5. Phát hiện / lỗi đã thấy mà chưa sửa

1. **`/api/ai/*` chưa kiểm tra đăng nhập.** Bốn khu vực nội bộ (`quotation`, `service`, `content`, `lookup`) hiện ai cũng gọi được nếu biết URL. Repo có `next-auth` trong dependencies nhưng chưa cấu hình (không có `auth.ts`). **Phải chặn trước khi deploy ra internet.**
2. **Chưa có giới hạn tần suất.** Route gọi thẳng API trả tiền theo token; một vòng lặp gọi liên tục là hoá đơn thật.
3. **Chưa chạy thử lần nào.** Typecheck sạch không đảm bảo chạy được — tham số gửi lên API chưa được API thật xác nhận.
4. **Các loader trong `context.ts` đều rỗng.** Không phải lỗi, là phần chưa nối; nhưng nếu ai đó demo cho khách ở trạng thái này thì AI sẽ trả lời "chưa có dữ liệu" cho mọi câu hỏi về giá và tồn kho.
5. **Chưa có log.** Khi AI trả lời sai, hiện không có cách truy lại nó đã nhận dữ liệu gì.

---

## 6. Migration / branch Neon / dữ liệu thử

**Không có gì cả.**

- Không viết migration nào.
- Không tạo branch Neon, không chạy SQL, không đụng vào database dưới bất kỳ hình thức nào.
- Không chạy gì trên production.
- Không tạo dữ liệu thử.

Lớp AI hiện chưa đọc/ghi database — đó chính là việc số 3 ở mục 3.
