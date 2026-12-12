import { Body, Controller, Get, Post, Res, Req } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { ApiCookieAuth, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { Queue } from 'bullmq';
import type { Request, Response } from 'express';
import { Public, Roles } from '../common/decorators/auth.decorators';
import { AssistantDto } from '../common/zod';
import { PrismaService } from '../prisma/prisma.service';
import { Jobs, Queues } from '../jobs/queues';
import { AiService } from './ai.service';

@ApiTags('ai')
@Controller('ai')
export class AiController {
  constructor(
    private readonly ai: AiService,
    private readonly prisma: PrismaService,
    @InjectQueue(Queues.Ai) private readonly aiQueue: Queue,
  ) {}

  /**
   * Streams the assistant answer as Server-Sent Events:
   *   data: {"type":"products","products":[...]}   ← retrieved context, rendered as cards
   *   data: {"type":"delta","text":"..."}           ← tokens
   *   data: {"type":"done"}
   */
  @Public()
  @Throttle({ default: { limit: 15, ttl: 60_000 } })
  @Post('assistant')
  async assistant(@Body() dto: AssistantDto, @Req() req: Request, @Res() res: Response) {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders();
    const send = (data: unknown) => res.write(`data: ${JSON.stringify(data)}\n\n`);

    const abort = new AbortController();
    req.on('close', () => abort.abort());

    try {
      const lastUser = [...dto.messages].reverse().find((m) => m.role === 'user')!;
      const products = await this.ai.retrieveForAssistant(lastUser.content);
      send({ type: 'products', products: products.slice(0, 4) });
      for await (const text of this.ai.assistantStream(dto.messages, products, abort.signal)) send({ type: 'delta', text });
      send({ type: 'done' });
    } catch (e) {
      if (!abort.signal.aborted) send({ type: 'error', message: 'The assistant is unavailable right now' });
    } finally {
      res.end();
    }
  }

  @ApiCookieAuth()
  @Roles('ADMIN')
  @Get('status')
  status() {
    return this.ai.status();
  }

  /** Re-embed the whole catalog (e.g. after switching the embedding model) */
  @ApiCookieAuth()
  @Roles('ADMIN')
  @Post('reindex')
  async reindex() {
    const products = await this.prisma.product.findMany({ select: { id: true } });
    await this.aiQueue.addBulk(
      products.map((p) => ({ name: Jobs.EmbedProduct, data: { productId: p.id }, opts: { attempts: 3, removeOnComplete: 100 } })),
    );
    return { queued: products.length };
  }
}
