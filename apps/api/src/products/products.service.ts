import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import type { Queue } from 'bullmq';
import type { Paginated, ProductDto, ProductInput, ProductQuery } from '@store/shared';
import { PrismaService } from '../prisma/prisma.service';
import { StorageService } from '../storage/storage.service';
import { RealtimeGateway } from '../realtime/realtime.gateway';
import { CacheService } from '../redis/redis.module';
import { AiService } from '../ai/ai.service';
import { Jobs, Queues } from '../jobs/queues';
import { productSelect, toProductDto } from '../common/mappers';
import type { Prisma } from '../generated/prisma/client';

@Injectable()
export class ProductsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
    private readonly realtime: RealtimeGateway,
    private readonly cache: CacheService,
    private readonly ai: AiService,
    @InjectQueue(Queues.Ai) private readonly aiQueue: Queue,
  ) {}

  async list(q: ProductQuery): Promise<Paginated<ProductDto> & { mode: 'text' | 'semantic' }> {
    if (q.search && q.mode === 'semantic') {
      const hits = await this.ai.semanticSearch(q.search, q.limit);
      if (hits) return { items: hits, total: hits.length, page: 1, limit: q.limit, mode: 'semantic' };
      // AI unavailable → graceful fallback to text search
    }
    const where: Prisma.ProductWhereInput = {
      ...(q.featured !== undefined && { featured: q.featured }),
      ...(q.search && {
        OR: [
          { name: { contains: q.search, mode: 'insensitive' } },
          { company: { contains: q.search, mode: 'insensitive' } },
        ],
      }),
    };
    const [items, total] = await this.prisma.$transaction([
      this.prisma.product.findMany({
        where,
        select: productSelect,
        orderBy: { createdAt: 'desc' },
        skip: (q.page - 1) * q.limit,
        take: q.limit,
      }),
      this.prisma.product.count({ where }),
    ]);
    return { items: items.map(toProductDto), total, page: q.page, limit: q.limit, mode: 'text' };
  }

  async findOne(id: string) {
    const product = await this.prisma.product.findUnique({ where: { id }, select: productSelect });
    if (!product) throw new NotFoundException('Product not found');
    return toProductDto(product);
  }

  async create(input: ProductInput, file: Express.Multer.File | undefined, userId: string) {
    const image = await this.storage.saveImage(file);
    const product = await this.prisma.product.create({
      data: { ...input, image, createdById: userId },
      select: productSelect,
    });
    await this.afterChange(product.id);
    return toProductDto(product);
  }

  async update(id: string, input: Partial<ProductInput>) {
    const product = await this.prisma.product.update({ where: { id }, data: input, select: productSelect });
    if (input.stock !== undefined) this.realtime.stockUpdated({ productId: id, stock: product.stock });
    await this.afterChange(id, input.name !== undefined || input.description !== undefined || input.company !== undefined);
    return toProductDto(product);
  }

  async updateImage(id: string, file: Express.Multer.File | undefined) {
    const existing = await this.findOne(id);
    const image = await this.storage.saveImage(file);
    const product = await this.prisma.product.update({ where: { id }, data: { image }, select: productSelect });
    await this.storage.remove(existing.image);
    return toProductDto(product);
  }

  async remove(id: string) {
    const product = await this.prisma.product.delete({ where: { id } });
    await this.storage.remove(product.image);
    await this.cache.invalidatePrefix('analytics:');
  }

  private async afterChange(productId: string, reembed = true) {
    await this.cache.invalidatePrefix('analytics:');
    if (reembed) {
      await this.aiQueue.add(Jobs.EmbedProduct, { productId }, { jobId: `embed-${productId}-${Date.now()}`, attempts: 3, backoff: { type: 'exponential', delay: 5000 }, removeOnComplete: 100, removeOnFail: 100 });
    }
  }
}
