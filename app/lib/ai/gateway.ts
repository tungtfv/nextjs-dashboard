import { AI_CONFIG } from './config';
import { AI_AREAS, type AreaId } from './prompts/areas';
import { buildSystemBlocks, type AiContextData } from './prompts/compose';
import { anthropicProvider } from './providers/anthropic';
import {
  AiError,
  type AiProvider,
  type ChatMessage,
  type CompletionRequest,
  type CompletionResult,
} from './provider';

/**
 * Cửa duy nhất mà phần còn lại của ứng dụng gọi vào AI.
 *
 * Thêm nhà cung cấp mới: viết providers/<tên>.ts theo interface AiProvider rồi
 * đăng ký vào đây. Không khu vực nào phải sửa.
 */
const PROVIDERS: Record<string, AiProvider> = {
  [anthropicProvider.id]: anthropicProvider,
};

function resolveProvider(): AiProvider {
  const provider = PROVIDERS[AI_CONFIG.provider];
  if (!provider) {
    throw new AiError(
      `Chưa đăng ký provider "${AI_CONFIG.provider}" trong app/lib/ai/gateway.ts.`,
      500,
    );
  }
  return provider;
}

export interface AskOptions {
  area: AreaId;
  messages: ChatMessage[];
  /** Dữ liệu TFV cho lượt này; sẽ bị lọc theo contextKeys của khu vực. */
  context?: AiContextData;
}

function buildRequest({ area, messages, context }: AskOptions): CompletionRequest {
  const settings = AI_AREAS[area];

  return {
    model: AI_CONFIG.model,
    system: buildSystemBlocks(area, context),
    messages,
    maxTokens: settings.maxTokens,
    effort: settings.effort,
  };
}

export function ask(options: AskOptions): Promise<CompletionResult> {
  return resolveProvider().complete(buildRequest(options));
}

export function askStream(options: AskOptions): AsyncGenerator<string> {
  return resolveProvider().stream(buildRequest(options));
}
