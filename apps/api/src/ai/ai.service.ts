import { Injectable, Logger } from '@nestjs/common';
import { z } from 'zod';
import type { ProductDto } from '@store/shared';
import { AppConfig } from '../config/app-config.service';
import { PrismaService } from '../prisma/prisma.service';
import { productSelect, toProductDto } from '../common/mappers';
import { OllamaChat, OllamaEmbeddings } from './providers/ollama.provider';
import { OpenRouterChat, OpenRouterEmbeddings } from './providers/openrouter.provider';
import type { ChatMessage, ChatProvider, EmbeddingProvider } from './providers/types';

const toVector = (v: number[]) => `[${v.join(',')}]`;


const summarySchema = z.object({
  summary: z.string().min(1).max(800),
  pros: z.array(z.string().max(120)).max(5).default([]),
  cons: z.array(z.string().max(120)).max(5).default([]),
});

type ProductRow = {
  id: string;
  name: string;
  company: string;
  description: string;
  featured: boolean;
  image: string;
  price: number;
  stock: number;
  createdAt: Date;
  updatedAt: Date;
  distance?: number;
};

@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name);
  readonly chatProvider: ChatProvider | null;
  readonly embedder: EmbeddingProvider | null;
  /**
   * Cosine-distance cut-offs: the absolute ceiling keeps nonsense queries
   * ("pizza recipe") from returning random furniture, the relative window drops
   * hits much worse than the best one. Defaults are tuned for bge-m3.
   */
  private readonly maxDistance: number;
  private readonly window: number;

  constructor(
    private readonly prisma: PrismaService,
    config: AppConfig,
  ) {
    this.maxDistance = config.get('AI_SEARCH_MAX_DISTANCE');
    this.window = config.get('AI_SEARCH_WINDOW');
    const ollama = config.get('OLLAMA_BASE_URL');
    const orUrl = config.get('OPENROUTER_BASE_URL');
    const orKey = config.get('OPENROUTER_API_KEY') ?? '';

    this.chatProvider =
      config.get('AI_PROVIDER') === 'ollama'
        ? new OllamaChat(ollama, config.get('AI_CHAT_MODEL'))
        : config.get('AI_PROVIDER') === 'openrouter'
          ? new OpenRouterChat(orUrl, orKey, config.get('AI_CHAT_MODEL'), config.get('WEB_URL'))
          : null;

    this.embedder =
      config.get('AI_EMBED_PROVIDER') === 'ollama'
        ? new OllamaEmbeddings(ollama, config.get('AI_EMBED_MODEL'))
        : config.get('AI_EMBED_PROVIDER') === 'openrouter'
          ? new OpenRouterEmbeddings(orUrl, orKey, config.get('AI_EMBED_MODEL'))
          : null;
  }

  async status() {
    const probe = async (fn: () => Promise<unknown>) => {
      const t = Date.now();
      try {
        await fn();
        return { ok: true, latencyMs: Date.now() - t };
      } catch (e) {
        return { ok: false, error: (e as Error).message.slice(0, 200) };
      }
    };
    const [indexed, total] = await Promise.all([
      this.prisma.product.count({ where: { embeddingModel: this.embedder?.model ?? '__none__' } }),
      this.prisma.product.count(),
    ]);
    return {
      chat: this.chatProvider
        ? { provider: this.chatProvider.name, model: this.chatProvider.model, ...(await probe(() => this.chatProvider!.chat([{ role: 'user', content: 'Reply with OK' }]))) }
        : { provider: 'none' },
      embeddings: this.embedder
        ? { provider: this.embedder.name, model: this.embedder.model, indexed, total, ...(await probe(() => this.embedder!.embed(['ping'], 'query'))) }
        : { provider: 'none' },
    };
  }

  /* ---------------- embeddings / vector search ---------------- */

  async embedProduct(productId: string) {
    if (!this.embedder) return false;
    const p = await this.prisma.product.findUnique({ where: { id: productId } });
    if (!p) return false;
    const [vector] = await this.embedder.embed([`${p.name} by ${p.company}. ${p.description}`], 'document');
    await this.prisma.$executeRaw`
      UPDATE "Product" SET embedding = ${toVector(vector)}::vector, "embeddingModel" = ${this.embedder.model}
      WHERE id = ${productId}`;
    return true;
  }

  /** Returns null when AI is unavailable so callers can fall back to text search */
  async semanticSearch(query: string, limit: number): Promise<ProductDto[] | null> {
    if (!this.embedder) return null;
    try {
      const [vector] = await this.embedder.embed([query], 'query');
      const rows = await this.prisma.$queryRaw<ProductRow[]>`
        SELECT id, name, company, description, featured, image, price, stock, "createdAt", "updatedAt",
               embedding <=> ${toVector(vector)}::vector AS distance
        FROM "Product"
        WHERE embedding IS NOT NULL AND "embeddingModel" = ${this.embedder.model}
        ORDER BY distance
        LIMIT ${limit}`;
      const best = Number(rows[0]?.distance ?? 1);
      const cutoff = Math.min(this.maxDistance, best + this.window);
      return rows.filter((r) => Number(r.distance) <= cutoff).map(({ distance, ...p }) => toProductDto(p));
    } catch (e) {
      this.logger.warn(`Semantic search failed, falling back: ${(e as Error).message}`);
      return null;
    }
  }

  async similarProducts(productId: string, limit: number): Promise<ProductDto[]> {
    const rows = await this.prisma.$queryRaw<ProductRow[]>`
      SELECT p.id, p.name, p.company, p.description, p.featured, p.image, p.price, p.stock, p."createdAt", p."updatedAt"
      FROM "Product" p, (SELECT embedding, "embeddingModel" FROM "Product" WHERE id = ${productId}) src
      WHERE p.id <> ${productId} AND p.embedding IS NOT NULL AND src.embedding IS NOT NULL
        AND p."embeddingModel" = src."embeddingModel"
      ORDER BY p.embedding <=> src.embedding
      LIMIT ${limit}`;
    if (rows.length) return rows.map(toProductDto);
    // not indexed yet → same brand first, then anything
    const fallback = await this.prisma.product.findMany({
      where: { id: { not: productId } },
      select: productSelect,
      orderBy: [{ featured: 'desc' }, { createdAt: 'desc' }],
      take: limit,
    });
    return fallback.map(toProductDto);
  }

  /* ---------------- review summary ---------------- */

  async summarizeReviews(productId: string) {
    if (!this.chatProvider) return false;
    const [product, reviews] = await Promise.all([
      this.prisma.product.findUnique({ where: { id: productId }, select: { name: true } }),
      this.prisma.review.findMany({ where: { productId }, orderBy: { createdAt: 'desc' }, take: 60 }),
    ]);
    if (!product) return false;
    if (reviews.length < 2) {
      await this.prisma.reviewSummary.deleteMany({ where: { productId } });
      return false;
    }

    const raw = await this.chatProvider.chat(
      [
        {
          role: 'system',
          content:
            'You analyse customer reviews for an online furniture store. Respond ONLY with JSON: ' +
            '{"summary": string (2-3 sentences, neutral tone), "pros": string[] (max 4, short), "cons": string[] (max 4, short)}. ' +
            'Base everything strictly on the reviews. Write in English.',
        },
        {
          role: 'user',
          content: `Product: ${product.name}\nReviews:\n${reviews.map((r) => `- (${r.rating}/5) ${r.comment.replace(/\s+/g, ' ')}`).join('\n')}`,
        },
      ],
      { json: true, temperature: 0.2 },
    );

    const parsed = summarySchema.safeParse(JSON.parse(raw.slice(raw.indexOf('{'), raw.lastIndexOf('}') + 1)));
    if (!parsed.success) throw new Error(`LLM returned invalid summary: ${raw.slice(0, 200)}`);

    const data = { ...parsed.data, reviewCount: reviews.length, model: this.chatProvider.model };
    await this.prisma.reviewSummary.upsert({ where: { productId }, create: { productId, ...data }, update: data });
    return true;
  }

  /* ---------------- shopping assistant (RAG) ---------------- */

  async retrieveForAssistant(question: string) {
    const semantic = await this.semanticSearch(question, 6);
    if (semantic?.length) return semantic;
    const words = question.split(/\W+/).filter((w) => w.length > 3).slice(0, 5);
    const rows = await this.prisma.product.findMany({
      where: words.length ? { OR: words.flatMap((w) => [{ name: { contains: w, mode: 'insensitive' as const } }, { description: { contains: w, mode: 'insensitive' as const } }]) } : { featured: true },
      select: productSelect,
      take: 6,
    });
    return rows.map(toProductDto);
  }

  assistantStream(history: { role: 'user' | 'assistant'; content: string }[], products: ProductDto[], signal: AbortSignal) {
    if (!this.chatProvider) throw new Error('AI is disabled');
    const catalog = products
      .map((p) => `- id=${p.id} | ${p.name} by ${p.company} | $${p.price} | ${p.stock > 0 ? `${p.stock} in stock` : 'OUT OF STOCK'} | ${p.description.slice(0, 220)}`)
      .join('\n');
    const messages: ChatMessage[] = [
      {
        role: 'system',
        content:
          'You are the friendly shopping assistant of "Next Store", a furniture and home-decor shop. ' +
          'Help the customer choose products. Recommend ONLY products from the catalog excerpt below; never invent products, prices or stock. ' +
          'When you mention a product, link it in markdown as [Product name](/products/<id>). ' +
          'Be concise (max ~120 words). Answer in the language the customer uses.\n\n' +
          `Catalog excerpt:\n${catalog || '(no matching products)'}`,
      },
      ...history.slice(-10),
    ];
    return this.chatProvider.chatStream(messages, { temperature: 0.4, signal });
  }
}
