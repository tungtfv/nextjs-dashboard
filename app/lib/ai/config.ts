/**
 * Cấu hình "bộ não" — tách khỏi prompt.
 *
 * Đổi model hoặc đổi nhà cung cấp AI chỉ cần đổi biến môi trường, không đụng
 * tới prompt và không đụng tới giao diện. API key chỉ tồn tại ở server.
 */
export const AI_CONFIG = {
  /** Khớp với một id trong app/lib/ai/gateway.ts. */
  provider: process.env.AI_PROVIDER ?? 'anthropic',
  model: process.env.AI_MODEL ?? 'claude-opus-5',
} as const;
