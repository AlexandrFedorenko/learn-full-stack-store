import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import type { Job } from 'bullmq';
import { Jobs, Queues } from '../jobs/queues';
import { OrdersService } from './orders.service';

@Processor(Queues.Orders)
export class OrdersProcessor extends WorkerHost {
  private readonly logger = new Logger(OrdersProcessor.name);
  constructor(private readonly orders: OrdersService) {
    super();
  }

  async process(job: Job<{ orderId: string }>) {
    if (job.name === Jobs.ExpireOrder) return this.orders.expire(job.data.orderId);
    this.logger.warn(`Unknown job ${job.name}`);
  }
}
