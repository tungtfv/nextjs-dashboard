# HANDOFF — bàn giao sang phiên local (tfv-one-37)

**Nhánh:** `claude/ai-system-prompt-config-020yqr` (đã push lên origin, chưa merge vào `main`, chưa mở PR)
**Phiên cloud:** dừng theo lệnh anh Tùng, không làm tiếp tính năng.

## 1. Mục tiêu anh Tùng giao

Anh Tùng hỏi hai việc:

1. Hệ thống AI của TFV khác gì với "bọc áo ngoài mà lõi là Claude"?
2. **Vào đâu để cấu hình câu lệnh (system prompt) chung cho cả hệ thống?** — vấn đề thực tế: mỗi khu vực AI đang có prompt riêng, sửa giọng văn / luật chung phải sửa nhiều nơi và vẫn lệch nhau.

## 2. Phát hiện quan trọng cần biết trước khi làm tiếp

Repo `nextjs-dashboard` này **trước đó không có một dòng code AI nào** — vẫn đúng nguyên bản template Next.js App Router tutorial (chỉ có dashboard/invoices/customers). Không tồn tại "các khu vực AI" nào trong repo này để đi sửa.

Nghĩa là hệ thống mà anh Tùng đang gặp vấn đề nằm ở **codebase khác**. Những gì làm ở đây là **lớp chuẩn dựng mới**, để bê sang app thật.

**Phiên local cần xác nhận với anh Tùng:** app TFV AI thật nằm ở repo nào? Nếu có, việc tiếp theo là port lớp này sang đó, không phải phát triển tiếp trong repo tutorial này.

## 3. Đã xong gì

**Commit `0602d94`** — "Add centralized system prompt layer and AI gateway" (commit duy nhất của nhánh này).

Đã thêm:

| File | Vai trò |
|---|---|
| `app/lib/ai/prompts/core.ts` | **Câu prompt tổng quát — một chỗ duy nhất.** BRAND, IDENTITY, HARD_RULES, STYLE, AUDIENCE_RULES |
| `app/lib/ai/prompts/areas.ts` | 5 khu vực: `sales`, `quotation`, `service`, `content`, `lookup` — chỉ khai báo phần khác biệt |
| `app/lib/ai/prompts/compose.ts` | Ghép CORE + AREA + CONTEXT, giữ phần ổn định lên trước để cache được |
| `app/lib/ai/context.ts` | Nạp dữ liệu TFV **ở server**, lọc theo `contextKeys` của từng khu vực |
| `app/lib/ai/provider.ts` | Interface trung lập giữa app và nhà cung cấp model |
| `app/lib/ai/providers/anthropic.ts` | Provider Anthropic (SDK chính thức, có cache + fallback khi bị từ chối) |
| `app/lib/ai/gateway.ts` | `ask()` / `askStream()` — cửa duy nhất vào AI |
| `app/lib/ai/index.ts` | Barrel export |
| `app/api/ai/[area]/route.ts` | Một route cho mọi khu vực: `/api/ai/sales`, `/api/ai/service`... |
| `app/lib/ai/README.md` | Giải thích 4 tầng prompt + trả lời câu hỏi "khác gì bọc áo" |

Đã sửa: `.env.example` (thêm `AI_PROVIDER`, `AI_MODEL`, `ANTHROPIC_API_KEY`), `package.json` + `pnpm-lock.yaml` (thêm `@anthropic-ai/sdk` 0.125.0).

**Đã kiểm tra:** `npx tsc --noEmit` sạch, cả 10 file mới đều nằm trong phạm vi typecheck.

**CHƯA kiểm tra:** chưa chạy `pnpm dev`, chưa gọi API thật một lần nào (không có `ANTHROPIC_API_KEY` trong môi trường cloud). Đường đi từ route → gateway → Anthropic **chưa được chạy thử end-to-end**.

## 4. Migration / database

**Không có.** Phiên này không viết migration nào, không chạm vào Neon (không tạo branch, không chạy SQL), không chạy gì trên production. Lớp AI chưa đọc/ghi database — các loader trong `context.ts` hiện trả về rỗng.

## 5. Còn dở gì — bước tiếp theo cụ thể

Theo thứ tự ưu tiên:

1. **Xác nhận repo đích với anh Tùng** (xem mục 2). Nếu lớp này phải port sang app khác thì các bước dưới làm ở đó.
2. **Chạy thử end-to-end** — đặt `ANTHROPIC_API_KEY` vào `.env.local`, `pnpm dev`, rồi:
   ```bash
   curl -X POST http://localhost:3000/api/ai/sales \
     -H 'Content-Type: application/json' \
     -d '{"messages":[{"role":"user","content":"Kho lối đi 2m8, nâng 1.5 tấn thì xe nào?"}]}'
   ```
   Kiểm tra cả `"stream": true`.
3. **Nối `LOADERS` trong `app/lib/ai/context.ts` vào dữ liệu thật** (Sapo / ERP / CRM). Hiện tất cả trả về `[]` hoặc `null`, nên AI sẽ trả lời "chưa có dữ liệu" — đúng luật đã đặt, nhưng chưa dùng được. Đây là phần việc lớn nhất còn lại.
4. **Chặn quyền truy cập** cho 4 khu vực `audience: 'staff'` (`quotation`, `service`, `content`, `lookup`). `app/api/ai/[area]/route.ts` hiện **không kiểm tra đăng nhập** — ai cũng gọi được. Repo có `next-auth` trong dependencies nhưng chưa cấu hình.
5. **Giới hạn tần suất** trên `/api/ai/*` trước khi mở ra ngoài internet.
6. **Ghi log** câu hỏi + dữ liệu đã nạp + câu trả lời, để dò lại khi AI trả lời sai.

## 6. Quyết định còn treo, cần anh Tùng duyệt

1. **Repo đích** — mục 2 ở trên. Đây là câu hỏi chặn, nên hỏi trước.
2. **Sửa prompt bằng code hay bằng giao diện?** Hiện `core.ts` là file code: sửa phải commit + deploy. Anh Tùng đã hỏi "vào đâu để cấu hình", nên có thể anh muốn một trang admin sửa được không cần lập trình viên. Nếu đúng thì phải chuyển phần CORE xuống database + làm trang quản trị + versioning — việc riêng, chưa làm.
3. **Đa nhà cung cấp?** Ảnh chụp ChatGPT anh Tùng gửi có nhắc "AI Gateway để đổi Claude ↔ GPT ↔ Gemini". Phiên này mới dựng **khe cắm** (`provider.ts`) và **một provider Anthropic**. Provider OpenAI/Gemini chưa viết. Cần anh Tùng xác nhận có thật sự cần đổi qua lại hay chỉ cần một nhà cung cấp.
4. **Model mặc định** đang đặt `claude-opus-5` trong `.env.example`. Chưa đo chi phí thực tế trên tải của TFV.

## 7. Không làm gì (theo đúng lệnh dừng)

- Không merge, không push vào `main`.
- Không mở PR.
- Không migrate production.
