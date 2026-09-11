# TFV AI — lớp prompt & gateway

## 1. Sửa câu prompt tổng quát ở đâu

**`prompts/core.ts`** — một file duy nhất. Sửa ở đó là mọi khu vực AI đổi theo.

Một câu lệnh gửi lên model được ghép từ 4 tầng:

| Tầng | File | Nội dung | Ai sửa |
|---|---|---|---|
| 1. CORE | `prompts/core.ts` | Danh tính TFV, luật cứng, giọng văn, luật theo đối tượng đọc | Sửa 1 lần, áp cho tất cả |
| 2. AREA | `prompts/areas.ts` | Nhiệm vụ riêng của từng khu vực | Người phụ trách khu vực đó |
| 3. CONTEXT | `context.ts` → `prompts/compose.ts` | Dữ liệu TFV nạp lúc chạy (catalog, giá, tồn kho, lịch sử xe) | Tự động, từ database |
| 4. TURN | request | Câu hỏi thật của người dùng | — |

Trước đây "mỗi khu vực AI có 1 chức năng" nghĩa là mỗi chỗ tự viết prompt riêng,
sửa giọng văn phải sửa 5 nơi và vẫn lệch nhau. Bây giờ mỗi khu vực **chỉ khai báo
phần khác biệt**; phần chung được ghép tự động trong `prompts/compose.ts`.

Thêm khu vực mới = thêm một entry trong `AI_AREAS`. Không cần thêm route,
không cần sửa gateway. Endpoint `/api/ai/<tên khu vực>` có ngay.

## 2. Khác gì với "bọc áo ngoài, lõi là Claude"

Bọc áo là: nhận câu hỏi → chuyển thẳng cho model → trả nguyên văn. Bỏ lớp bọc đi
thì khách vẫn nhận được câu trả lời y hệt. Những gì ở đây khiến điều đó không đúng:

**Lớp luật (`core.ts`).** Model bị cấm khẳng định giá, tồn kho, bảo hành, thông số
nếu dữ liệu không nằm trong phần DỮ LIỆU TFV. Một model trần luôn sẵn sàng đoán
một con số nghe hợp lý — đó là thứ giết uy tín khi khách in ra và cầm đi so.

**Lớp dữ liệu (`context.ts`).** Dữ liệu do **server** nạp từ hệ thống TFV, client
không được gửi lên. Nếu để trình duyệt gửi context thì khách tự bịa được bảng giá
rồi bắt AI xác nhận. Đây là ranh giới quan trọng nhất của cả lớp này.

**Lớp phân quyền (`contextKeys` + `audience`).** Mỗi khu vực chỉ đọc được đúng
những mảnh dữ liệu của nó. Khu vực tư vấn cho khách không có `priceList` trong
`contextKeys` nên về mặt kỹ thuật không thể lộ giá vốn — không phụ thuộc vào việc
model có "ngoan" hay không.

**Lớp chống chèn lệnh.** Dữ liệu bơm vào được đóng khung rõ là *dữ liệu*, kèm lệnh
bỏ qua mọi câu ra lệnh nằm trong đó. Cần thiết vì dữ liệu có phần do khách nhập.

**Lớp gateway (`gateway.ts` + `provider.ts`).** Đổi model hoặc đổi nhà cung cấp AI
chỉ là đổi biến môi trường + thêm một file trong `providers/`. Prompt, dữ liệu,
giao diện không đụng tới. API key chỉ nằm ở server.

Nói ngắn: model là thứ thay được. Bốn lớp trên mới là TFV AI.

## 3. Dùng

```ts
import { ask } from '@/app/lib/ai';
import { loadContext } from '@/app/lib/ai/context';

const context = await loadContext('sales', { keyword: 'xe nâng điện 2 tấn' });
const { text } = await ask({
  area: 'sales',
  messages: [{ role: 'user', content: 'Kho em lối đi 2m8, nâng 1.5 tấn thì xe nào?' }],
  context,
});
```

Hoặc qua HTTP:

```bash
curl -X POST http://localhost:3000/api/ai/sales \
  -H 'Content-Type: application/json' \
  -d '{"messages":[{"role":"user","content":"Xe nâng điện 2 tấn giá bao nhiêu?"}]}'
```

Thêm `"stream": true` để nhận trả lời dần.

## 4. Còn phải làm

- **Nối `LOADERS` trong `context.ts` vào dữ liệu thật** (Sapo/ERP/CRM). Hiện các
  loader trả về rỗng — AI sẽ trả lời "chưa có dữ liệu", đúng như luật đặt ra,
  nhưng chưa hữu ích cho tới khi nối xong.
- **Chặn quyền truy cập** cho các khu vực `audience: 'staff'`
  (`quotation`, `service`, `content`, `lookup`) — route hiện chưa kiểm tra đăng nhập.
- **Giới hạn tần suất** trên `/api/ai/*` trước khi mở ra ngoài.
- **Ghi log** câu hỏi + dữ liệu đã nạp + câu trả lời, để còn dò lại khi AI trả lời sai.
