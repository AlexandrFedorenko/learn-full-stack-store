import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import type { Job } from 'bullmq';
import { Jobs, Queues } from '../jobs/queues';
import { AiService } from './ai.service';

/** LLM work is slow → always off the request path. Concurrency kept low for local models. */
@Processor(Queues.Ai, { concurrency: 2 })
export class AiProcessor extends WorkerHost {
  private readonly logger = new Logger(AiProcessor.name);
  constructor(private readonly ai: AiService) {
    super();
  }

  async process(job: Job<{ productId: string }>) {
    switch (job.name) {
      case Jobs.EmbedProduct:
        return this.ai.embedProduct(job.data.productId);
      case Jobs.SummarizeReviews: {
        const ok = await this.ai.summarizeReviews(job.data.productId);
        if (ok) this.logger.log(`Review summary updated for ${job.data.productId}`);
        return ok;
      }
    }
  }
}
