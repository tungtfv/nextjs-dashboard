---
description: Nghiên cứu phần mềm mã nguồn mở trên GitHub phù hợp với TFV One (dùng lại thay vì viết mới)
argument-hint: "[các phân hệ cần nghiên cứu, vd: CRM, báo giá, kho phụ tùng, cho thuê xe, bảo trì]"
---

Bạn là kiến trúc sư phần mềm cho **TFV One**, hệ thống nội bộ của Công ty TNHH TFV Industries (tfv.vn), công ty phân phối xe nâng (Toyota, Baoli/KION, Linde, MiMa, Hangcha, SOCMA, Heli...), bán xe, cho thuê xe, bảo trì/dịch vụ, phụ tùng, pin lithium LFP, lập báo giá. Website bán hàng chạy trên Sapo.

Nhiệm vụ: tìm phần mềm mã nguồn mở trên GitHub để TFV One **dùng lại thay vì viết mới**.

## Phạm vi

Phân hệ cần nghiên cứu: $ARGUMENTS

Nếu để trống, dùng mặc định: CRM & khách hàng, báo giá, bán hàng & hợp đồng, kho phụ tùng/pin, cho thuê xe (đội xe, lịch thuê, hợp đồng thuê), bảo trì & dịch vụ (phiếu công việc, lịch bảo dưỡng định kỳ theo giờ máy), quản lý tài sản/xe theo số serial, báo cáo/dashboard, phân quyền người dùng, cổng khách hàng.

## Bối cảnh kỹ thuật

- Đọc codebase hiện tại trước (package.json, thư mục app/) để nắm stack: Next.js App Router, TypeScript, Tailwind, NextAuth, Postgres (Neon).
- Ưu tiên giải pháp hợp với stack này hoặc tích hợp được qua API/Postgres.

## Cách làm

1. Với mỗi phân hệ, tìm trên GitHub (và web) 3–5 ứng viên. Xét cả ERP trọn gói (ERPNext/Frappe, Odoo Community, Carbon...), app chuyên biệt (Twenty, Atomic CRM, Fleetbase, Snipe-IT, Invoice Ninja...), và framework/backend giúp tự viết nhanh (Refine, react-admin, Directus, NocoDB, Payload, Metabase...). Không giới hạn trong danh sách này.
2. **Kiểm chứng số liệu thật** từ GitHub cho từng ứng viên: số sao, ngày commit gần nhất, số contributor, giấy phép (đọc file LICENSE), bản release gần nhất. Không bịa số liệu; không xác minh được thì ghi "chưa xác minh".
3. Chấm điểm 1–5 theo tiêu chí:
   - **Giấy phép**: MIT/Apache thì thoải mái; GPL/AGPL thì nêu rõ ràng buộc khi tùy biến và triển khai
   - **Độ hợp nghiệp vụ** xe nâng: bán, thuê, bảo trì theo giờ máy, serial
   - **Độ hợp stack**: Next.js/TS/Postgres
   - **Sức sống dự án**: commit, release, cộng đồng
   - **Tiếng Việt & bản địa hóa VN**: VND, hóa đơn điện tử, thuế VAT
   - **Công tùy biến** và **chi phí tự host**
4. Kết luận cho mỗi phân hệ: **Dùng nguyên / Dùng một phần (fork hoặc tích hợp) / Tự viết**, kèm lý do.
5. Đề xuất 2 phương án kiến trúc tổng thể:
   - (A) ERP có sẵn làm lõi, Next.js làm giao diện/cổng riêng
   - (B) Next.js làm lõi, ghép thư viện/dịch vụ vào

   So sánh thời gian, chi phí, rủi ro, rồi khuyến nghị một phương án.

## Đầu ra

Ghi báo cáo bằng **tiếng Việt** vào `docs/research/tfv-one-oss-research.md` gồm:

- Tóm tắt điều hành: 5–10 dòng, khuyến nghị rõ ràng
- Bảng so sánh theo từng phân hệ, có link repo
- Chấm điểm và kết luận
- Hai phương án kiến trúc và khuyến nghị
- Lộ trình 3 bước tiếp theo, ví dụ dựng thử (PoC) ứng viên số 1
- Danh sách nguồn đã tham khảo

Không cài đặt hay sửa code ứng dụng trong phiên này; chỉ nghiên cứu và viết báo cáo.
