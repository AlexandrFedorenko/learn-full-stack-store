import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { ProductsController } from './products.controller';
import { ProductsService } from './products.service';
import { Queues } from '../jobs/queues';

@Module({
  imports: [BullModule.registerQueue({ name: Queues.Ai })],
  controllers: [ProductsController],
  providers: [ProductsService],
})
export class ProductsModule {}
