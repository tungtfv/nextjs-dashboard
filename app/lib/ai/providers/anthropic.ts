import Anthropic from '@anthropic-ai/sdk';
import {
  AiError,
  type AiProvider,
  type CompletionRequest,
  type CompletionResult,
} from '../provider';
import { type SystemBlock } from '../prompts/compose';

/** Chỉ đọc khi thực sự gọi API, để build không cần key. */
let client: Anthropic | undefined;

function getClient(): Anthropic {
  if (!client) {
    if (!process.env.ANTHROPIC_API_KEY) {
      throw new AiError('Chưa cấu hình ANTHROPIC_API_KEY trên server.', 500);
    }
    client = new Anthropic();
  }
  return client;
}

/**
 * Khối cuối cùng của phần ổn định được đánh dấu cache: lần gọi sau chỉ trả tiền
 * ~10% cho toàn bộ prompt chung thay vì gửi lại từ đầu.
 */
function toSystemParam(blocks: SystemBlock[]) {
  return blocks.map((block) => ({
    type: 'text' as const,
    text: block.text,
    ...(block.cacheable ? { cache_control: { type: 'ephemeral' as const } } : {}),
  }));
}

function baseParams(request: CompletionRequest) {
  return {
    model: request.model,
    max_tokens: request.maxTokens,
    system: toSystemParam(request.system),
    messages: request.messages,
    thinking: { type: 'adaptive' as const },
    output_config: { effort: request.effort },
    // Model từ chối vì bộ lọc an toàn thì tự chạy lại trên model dự phòng,
    // thay vì trả về một lượt trống cho khách.
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default' as const,
  };
}

export const anthropicProvider: AiProvider = {
  id: 'anthropic',

  async complete(request: CompletionRequest): Promise<CompletionResult> {
    try {
      const response = await getClient().beta.messages.create(
        baseParams(request),
      );

      if (response.stop_reason === 'refusal') {
        throw new AiError(
          'Yêu cầu này nằm ngoài phạm vi hỗ trợ. Anh/chị liên hệ trực tiếp TFV giúp em.',
          422,
        );
      }

      const text = response.content
        .filter((block) => block.type === 'text')
        .map((block) => block.text)
        .join('');

      return {
        text,
        model: response.model,
        usage: {
          inputTokens: response.usage.input_tokens,
          outputTokens: response.usage.output_tokens,
          cachedInputTokens: response.usage.cache_read_input_tokens ?? 0,
        },
      };
    } catch (error) {
      throw toAiError(error);
    }
  },

  async *stream(request: CompletionRequest): AsyncGenerator<string> {
    try {
      const stream = getClient().beta.messages.stream(baseParams(request));

      for await (const event of stream) {
        if (
          event.type === 'content_block_delta' &&
          event.delta.type === 'text_delta'
        ) {
          yield event.delta.text;
        }
      }
    } catch (error) {
      throw toAiError(error);
    }
  },
};

function toAiError(error: unknown): AiError {
  if (error instanceof AiError) return error;

  if (error instanceof Anthropic.RateLimitError) {
    return new AiError('Hệ thống đang quá tải, anh/chị thử lại sau ít phút.', 429);
  }
  if (error instanceof Anthropic.AuthenticationError) {
    return new AiError('Cấu hình khóa API không hợp lệ.', 500);
  }
  if (error instanceof Anthropic.APIError) {
    console.error('[ai/anthropic]', error.status, error.message);
    return new AiError('Trợ lý đang gặp sự cố, anh/chị thử lại sau.', 502);
  }

  console.error('[ai/anthropic]', error);
  return new AiError('Trợ lý đang gặp sự cố, anh/chị thử lại sau.', 502);
}
