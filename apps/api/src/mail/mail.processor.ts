import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import type { Job } from 'bullmq';
import { AppConfig } from '../config/app-config.service';
import { PrismaService } from '../prisma/prisma.service';
import { Jobs, Queues } from '../jobs/queues';
import { MailService } from './mail.service';
import { templates } from './templates';

@Processor(Queues.Mail)
export class MailProcessor extends WorkerHost {
  private readonly logger = new Logger(MailProcessor.name);

  constructor(
    private readonly mail: MailService,
    private readonly prisma: PrismaService,
    private readonly config: AppConfig,
  ) {
    super();
  }

  async process(job: Job) {
    const web = this.config.get('WEB_URL');
    switch (job.name) {
      case Jobs.Welcome: {
        const user = await this.prisma.user.findUnique({ where: { id: job.data.userId } });
        if (user) await this.mail.send(user.email, templates.welcome(user.name, web));
        return;
      }
      case Jobs.OrderConfirmation: {
        const order = await this.prisma.order.findUnique({ where: { id: job.data.orderId }, include: { items: true } });
        if (order) await this.mail.send(order.email, templates.orderConfirmation(order, web));
        return;
      }
      case Jobs.OrderShipped: {
        const order = await this.prisma.order.findUnique({ where: { id: job.data.orderId } });
        if (order) await this.mail.send(order.email, templates.orderShipped(order, web));
        return;
      }
      case Jobs.CartReminder: {
        const cart = await this.prisma.cart.findUnique({
          where: { id: job.data.cartId },
          include: { user: true, items: { include: { product: true } } },
        });
        if (!cart?.items.length) return;
        const lines = cart.items.map((i) => ({ name: i.product.name, price: i.product.price, amount: i.amount }));
        await this.mail.send(cart.user.email, templates.cartReminder(cart.user.name, lines, web));
        return;
      }
      default:
        this.logger.warn(`Unknown mail job ${job.name}`);
    }
  }
}
