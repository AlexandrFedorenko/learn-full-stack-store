import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { AppConfig } from '../config/app-config.service';
import { Queues } from '../jobs/queues';
import { PAYMENT_PROVIDER } from '../payments/providers/payment-provider';
import { MockPaymentProvider } from '../payments/providers/mock.provider';
import { StripePaymentProvider } from '../payments/providers/stripe.provider';
import { PaymentsController } from '../payments/payments.controller';
import { AdminOrdersController, OrdersController } from './orders.controller';
import { OrdersProcessor } from './orders.processor';
import { OrdersService } from './orders.service';

@Module({
  imports: [BullModule.registerQueue({ name: Queues.Orders }, { name: Queues.Mail })],
  controllers: [OrdersController, AdminOrdersController, PaymentsController],
  providers: [
    OrdersService,
    OrdersProcessor,
    {
      provide: PAYMENT_PROVIDER,
      inject: [AppConfig],
      useFactory: (config: AppConfig) =>
        config.get('PAYMENT_PROVIDER') === 'stripe' ? new StripePaymentProvider(config) : new MockPaymentProvider(),
    },
  ],
  exports: [OrdersService],
})
export class OrdersModule {}
