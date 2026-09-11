import { type SystemBlock } from './prompts/compose';

/**
 * Lớp trung gian giữa TFV AI và nhà cung cấp model.
 *
 * Mọi thứ trong interface này đều trung lập: không có khái niệm riêng của
 * Anthropic/OpenAI/Google. Nhờ vậy đổi "bộ não" là viết thêm một file trong
 * providers/ rồi đăng ký ở gateway.ts — prompt, dữ liệu và giao diện giữ nguyên.
 */
export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface CompletionRequest {
  model: string;
  system: SystemBlock[];
  messages: ChatMessage[];
  maxTokens: number;
  effort: 'low' | 'medium' | 'high';
}

export interface CompletionResult {
  text: string;
  /** Model thực sự đã trả lời — có thể khác model yêu cầu nếu provider fallback. */
  model: string;
  usage: {
    inputTokens: number;
    outputTokens: number;
    cachedInputTokens: number;
  };
}

export interface AiProvider {
  id: string;
  complete(request: CompletionRequest): Promise<CompletionResult>;
  /** Phát từng đoạn văn bản để hiển thị dần trên giao diện. */
  stream(request: CompletionRequest): AsyncGenerator<string>;
}

/** Lỗi có thể hiển thị cho người dùng cuối; các lỗi khác chỉ log ở server. */
export class AiError extends Error {
  constructor(
    message: string,
    readonly status: number = 502,
  ) {
    super(message);
    this.name = 'AiError';
  }
}
