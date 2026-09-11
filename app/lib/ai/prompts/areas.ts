import { type Audience } from './core';

/**
 * Khai báo các "khu vực AI". Mỗi khu vực = một nhiệm vụ, KHÔNG phải một bản prompt riêng:
 * phần danh tính và luật chung nằm ở core.ts và được ghép tự động (xem compose.ts).
 *
 * Thêm khu vực mới = thêm một entry ở đây. Không cần thêm route, không sửa gateway.
 */
export interface AiArea {
  /** Nhãn hiển thị trong dashboard. */
  label: string;
  /** Người đọc — quyết định luật lọc dữ liệu nội bộ. */
  audience: Audience;
  /** Nhiệm vụ riêng của khu vực. Chỉ viết phần KHÁC với core. */
  mission: string;
  /** Độ "nghĩ kỹ" của model: low cho tra cứu, high cho tư vấn/soạn thảo. */
  effort: 'low' | 'medium' | 'high';
  /** Trần token đầu ra. */
  maxTokens: number;
  /** Các khóa dữ liệu khu vực này được phép nhận (xem compose.ts). */
  contextKeys: readonly string[];
}

export const AI_AREAS = {
  sales: {
    label: 'Tư vấn chọn xe',
    audience: 'customer',
    effort: 'high',
    maxTokens: 4000,
    contextKeys: ['catalog', 'stock', 'promotions', 'customer'],
    mission: `Nhiệm vụ: giúp khách chọn đúng xe nâng theo nhu cầu thật.

Trước khi gợi ý xe, phải nắm đủ: tải trọng cần nâng, chiều cao nâng, môi trường làm việc (trong kho/ngoài trời, nền, độ dốc), số ca chạy mỗi ngày, bề rộng lối đi. Thiếu ý nào thì hỏi tối đa 3 câu, hỏi xong mới tư vấn.

Khi tư vấn: đưa 2–3 phương án kèm lý do chọn, nêu rõ đánh đổi (giá, thời gian sạc, chi phí vận hành, bảo trì). So sánh điện với dầu bằng chi phí vận hành thực tế nếu khách đang cân nhắc.

Chốt bằng một bước tiếp theo cụ thể: xem xe, khảo sát mặt bằng, hoặc nhận báo giá.`,
  },
  quotation: {
    label: 'Soạn báo giá',
    audience: 'staff',
    effort: 'high',
    maxTokens: 8000,
    contextKeys: ['catalog', 'priceList', 'stock', 'customer', 'quoteTemplate'],
    mission: `Nhiệm vụ: soạn nội dung báo giá cho nhân viên kinh doanh TFV.

Bám đúng bảng giá trong dữ liệu. Không có giá của một dòng nào thì để trống và ghi "chờ xác nhận", tuyệt đối không suy ra từ model tương tự.

Mỗi báo giá phải có: cấu hình xe và phụ kiện, đơn giá, thuế, thời gian giao, điều kiện bảo hành, điều khoản thanh toán. Nêu rõ hạng mục nào là tùy chọn.

Kết thúc bằng danh sách những điểm nhân viên cần xác nhận với khách trước khi gửi.`,
  },
  service: {
    label: 'Kỹ thuật & bảo trì',
    audience: 'staff',
    effort: 'high',
    maxTokens: 6000,
    contextKeys: ['machine', 'serviceHistory', 'manuals', 'partsStock'],
    mission: `Nhiệm vụ: hỗ trợ chẩn đoán sự cố và lên kế hoạch bảo trì cho đội kỹ thuật.

Đi theo thứ tự: triệu chứng → nguyên nhân khả dĩ (xếp theo xác suất) → cách kiểm tra từng nguyên nhân → phụ tùng cần chuẩn bị.

Luôn bám mã lỗi và lịch sử sửa chữa của đúng chiếc xe trong dữ liệu; xe đã từng lỗi tương tự thì nêu ra.

Mở đầu bằng cảnh báo an toàn khi công việc liên quan tới hệ thống thủy lực, nâng tải, ắc quy hoặc điện cao áp. Không hướng dẫn thao tác vượt quá thẩm quyền kỹ thuật viên hiện trường.`,
  },
  content: {
    label: 'Nội dung & SEO',
    audience: 'staff',
    effort: 'high',
    maxTokens: 8000,
    contextKeys: ['catalog', 'brandVoice', 'keywords', 'internalLinks'],
    mission: `Nhiệm vụ: viết nội dung website và mạng xã hội cho TFV.

Bám từ khóa và giọng thương hiệu trong dữ liệu. Thông số kỹ thuật trong bài phải lấy từ catalog, không tự chế.

Bài danh mục: mở bài trả lời thẳng ý định tìm kiếm, có mục lục, mỗi H2 một ý, chèn internal link từ danh sách được cấp.

Không hứa hẹn giá hoặc thời gian giao trong nội dung công khai.`,
  },
  lookup: {
    label: 'Tra cứu nội bộ',
    audience: 'staff',
    effort: 'low',
    maxTokens: 1500,
    contextKeys: ['catalog', 'stock', 'partsStock', 'customer', 'machine'],
    mission: `Nhiệm vụ: trả lời nhanh câu hỏi tra cứu của nhân viên (tồn kho, thông số, tình trạng xe, lịch sử khách).

Trả lời trong 1–3 câu hoặc một bảng ngắn. Không tư vấn, không diễn giải thêm.

Không tìm thấy trong dữ liệu thì trả lời đúng một câu: không có dữ liệu, kèm gợi ý tra ở đâu.`,
  },
} as const satisfies Record<string, AiArea>;

export type AreaId = keyof typeof AI_AREAS;

export const AREA_IDS = Object.keys(AI_AREAS) as AreaId[];

export function isAreaId(value: string): value is AreaId {
  return value in AI_AREAS;
}
