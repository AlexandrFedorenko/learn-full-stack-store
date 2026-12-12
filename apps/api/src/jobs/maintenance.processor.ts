import { InjectQueue, Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger, Module, OnApplicationBootstrap } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import type { Job, Queue } from 'bullmq';
import { AppConfig } from '../config/app-config.service';
import { PrismaService } from '../prisma/prisma.service';
import { Jobs, Queues } from './queues';

/**
 * Repeating job (BullMQ job scheduler – survives restarts, runs once across
 * many API instances): finds abandoned carts and queues reminder emails.
 */
@Processor(Queues.Maintenance)
export class MaintenanceProcessor extends WorkerHost implements OnApplicationBootstrap {
  private readonly logger = new Logger(MaintenanceProcessor.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: AppConfig,
    @InjectQueue(Queues.Maintenance) private readonly maintenance: Queue,
    @InjectQueue(Queues.Mail) private readonly mail: Queue,
  ) {
    super();
  }

  async onApplicationBootstrap() {
    await this.maintenance.upsertJobScheduler('abandoned-carts', { every: 15 * 60_000 }, { name: Jobs.FindAbandonedCarts });
  }

  async process(job: Job) {
    if (job.name !== Jobs.FindAbandonedCarts) return;
    const cutoff = new Date(Date.now() - this.config.get('CART_REMINDER_AFTER_HOURS') * 3_600_000);
    const carts = await this.prisma.cart.findMany({
      where: { updatedAt: { lt: cutoff }, reminderSentAt: null, items: { some: {} } },
      select: { id: true },
      take: 200,
    });
    for (const c of carts) {
      await this.mail.add(Jobs.CartReminder, { cartId: c.id }, { jobId: `cart-reminder-${c.id}-${cutoff.getTime()}`, removeOnComplete: 100 });
    }
    if (carts.length) {
      await this.prisma.cart.updateMany({ where: { id: { in: carts.map((c) => c.id) } }, data: { reminderSentAt: new Date() } });
      this.logger.log(`Queued ${carts.length} abandoned-cart reminders`);
    }
    return { reminders: carts.length };
  }
}

@Module({
  imports: [BullModule.registerQueue({ name: Queues.Maintenance }, { name: Queues.Mail })],
  providers: [MaintenanceProcessor],
})
export class MaintenanceModule {}
