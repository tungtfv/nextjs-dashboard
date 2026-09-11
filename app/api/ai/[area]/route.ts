import { NextResponse } from 'next/server';
import { z } from 'zod';
import { ask, askStream } from '@/app/lib/ai/gateway';
import { loadContext } from '@/app/lib/ai/context';
import { isAreaId } from '@/app/lib/ai/prompts/areas';
import { AiError } from '@/app/lib/ai/provider';

/**
 * Một route duy nhất cho mọi khu vực AI: /api/ai/sales, /api/ai/service, ...
 * Thêm khu vực mới chỉ cần khai báo trong prompts/areas.ts.
 */
export const runtime = 'nodejs';

const BodySchema = z.object({
  messages: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().min(1).max(8000),
      }),
    )
    .min(1)
    .max(40),
  // Chỉ khóa tra cứu, không phải dữ liệu. Dữ liệu do server tự nạp.
  query: z
    .object({
      productId: z.string().max(64).optional(),
      customerId: z.string().max(64).optional(),
      machineId: z.string().max(64).optional(),
      keyword: z.string().max(200).optional(),
    })
    .optional(),
  stream: z.boolean().optional(),
});

export async function POST(
  request: Request,
  { params }: { params: Promise<{ area: string }> },
) {
  const { area } = await params;

  if (!isAreaId(area)) {
    return NextResponse.json({ error: 'Khu vực AI không tồn tại.' }, { status: 404 });
  }

  const parsed = BodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: 'Dữ liệu gửi lên không hợp lệ.' }, { status: 400 });
  }

  const { messages, query, stream } = parsed.data;

  try {
    const context = await loadContext(area, query ?? {});

    if (stream) {
      return streamResponse(askStream({ area, messages, context }));
    }

    const result = await ask({ area, messages, context });
    return NextResponse.json({ text: result.text });
  } catch (error) {
    const aiError =
      error instanceof AiError
        ? error
        : new AiError('Trợ lý đang gặp sự cố, anh/chị thử lại sau.');
    if (!(error instanceof AiError)) console.error('[api/ai]', error);
    return NextResponse.json({ error: aiError.message }, { status: aiError.status });
  }
}

function streamResponse(chunks: AsyncGenerator<string>): Response {
  const encoder = new TextEncoder();

  const body = new ReadableStream({
    async start(controller) {
      try {
        for await (const chunk of chunks) {
          controller.enqueue(encoder.encode(chunk));
        }
      } catch (error) {
        console.error('[api/ai:stream]', error);
      } finally {
        controller.close();
      }
    },
  });

  return new Response(body, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}
