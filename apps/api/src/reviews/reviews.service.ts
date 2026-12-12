import { ConflictException, Injectable } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import type { Queue } from 'bullmq';
import type { RatingDto, ReviewInput, ReviewSummaryDto } from '@store/shared';
import { PrismaService } from '../prisma/prisma.service';
import { reviewInclude, toReviewDto } from '../common/mappers';
import { Jobs, Queues } from '../jobs/queues';

@Injectable()
export class ReviewsService {
  constructor(
    private readonly prisma: PrismaService,
    @InjectQueue(Queues.Ai) private readonly aiQueue: Queue,
  ) {}

  async forProduct(productId: string) {
    const reviews = await this.prisma.review.findMany({
      where: { productId },
      include: reviewInclude,
      orderBy: { createdAt: 'desc' },
    });
    return reviews.map(toReviewDto);
  }

  async rating(productId: string): Promise<RatingDto> {
    const agg = await this.prisma.review.aggregate({
      where: { productId },
      _avg: { rating: true },
      _count: { rating: true },
    });
    return { rating: Number((agg._avg.rating ?? 0).toFixed(1)), count: agg._count.rating };
  }

  async summary(productId: string): Promise<ReviewSummaryDto> {
    const s = await this.prisma.reviewSummary.findUnique({ where: { productId } });
    return {
      summary: s?.summary ?? null,
      pros: s?.pros ?? [],
      cons: s?.cons ?? [],
      reviewCount: s?.reviewCount ?? 0,
      updatedAt: s?.updatedAt.toISOString() ?? null,
    };
  }

  async mine(userId: string) {
    const reviews = await this.prisma.review.findMany({
      where: { userId },
      include: { ...reviewInclude, product: { select: { name: true, image: true } } },
      orderBy: { createdAt: 'desc' },
    });
    return reviews.map(toReviewDto);
  }

  async mineForProduct(userId: string, productId: string) {
    const r = await this.prisma.review.findUnique({
      where: { userId_productId: { userId, productId } },
      include: reviewInclude,
    });
    return r ? toReviewDto(r) : null;
  }

  async create(userId: string, input: ReviewInput) {
    const exists = await this.prisma.review.findUnique({
      where: { userId_productId: { userId, productId: input.productId } },
    });
    if (exists) throw new ConflictException('You already reviewed this product');
    const review = await this.prisma.review.create({ data: { ...input, userId }, include: reviewInclude });
    await this.scheduleSummary(input.productId);
    return toReviewDto(review);
  }

  async remove(userId: string, id: string) {
    const review = await this.prisma.review.delete({ where: { id, userId } });
    await this.scheduleSummary(review.productId);
  }

  /** Debounced: many reviews in a short window → one LLM call */
  private scheduleSummary(productId: string) {
    return this.aiQueue.add(
      Jobs.SummarizeReviews,
      { productId },
      {
        delay: 10_000,
        deduplication: { id: `summary-${productId}`, ttl: 10_000 },
        attempts: 2,
        backoff: { type: 'exponential', delay: 10_000 },
        removeOnComplete: 100,
        removeOnFail: 100,
      },
    );
  }
}
