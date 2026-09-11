import { AI_AREAS, type AreaId } from './prompts/areas';
import { type AiContextData } from './prompts/compose';

/**
 * Nơi nạp dữ liệu TFV cho một lượt hỏi.
 *
 * QUAN TRỌNG: dữ liệu phải được nạp ở server, không nhận từ trình duyệt. Nếu để
 * client gửi lên thì khách tự bịa được giá và tồn kho rồi bắt AI xác nhận.
 * Client chỉ được gửi "khóa tra cứu" (mã xe, mã khách), server tự đi lấy dữ liệu.
 */
export interface ContextQuery {
  productId?: string;
  customerId?: string;
  machineId?: string;
  keyword?: string;
}

type Loader = (query: ContextQuery) => Promise<unknown>;

/**
 * Mỗi khóa ở đây tương ứng một khóa trong contextKeys của khu vực (areas.ts).
 * Nối vào truy vấn thật của TFV ở chỗ đánh dấu.
 */
const LOADERS: Record<string, Loader> = {
  // Ví dụ: return fetchProducts(query.keyword) — Sapo/ERP catalog.
  catalog: async () => [],
  // Ví dụ: return fetchStock(query.productId) — tồn kho theo kho.
  stock: async () => [],
  // Ví dụ: return fetchPriceList(query.productId) — bảng giá đang hiệu lực.
  priceList: async () => [],
  promotions: async () => [],
  customer: async () => null,
  machine: async () => null,
  serviceHistory: async () => [],
  partsStock: async () => [],
  manuals: async () => [],
  quoteTemplate: async () => null,
  brandVoice: async () => null,
  keywords: async () => [],
  internalLinks: async () => [],
};

/**
 * Nạp đúng những mảnh dữ liệu mà khu vực được phép đọc — không hơn.
 * Khu vực "Tư vấn chọn xe" không bao giờ chạm được vào bảng giá vốn vì
 * priceList không nằm trong contextKeys của nó.
 */
export async function loadContext(
  area: AreaId,
  query: ContextQuery = {},
): Promise<AiContextData> {
  const keys = AI_AREAS[area].contextKeys as readonly string[];

  const entries = await Promise.all(
    keys.map(async (key) => {
      const loader = LOADERS[key];
      if (!loader) return null;
      const value = await loader(query);
      return value === null || (Array.isArray(value) && value.length === 0)
        ? null
        : ([key, value] as const);
    }),
  );

  return Object.fromEntries(entries.filter((entry) => entry !== null));
}
