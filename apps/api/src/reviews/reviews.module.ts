import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { ReviewsController } from './reviews.controller';
import { ReviewsService } from './reviews.service';
import { Queues } from '../jobs/queues';

@Module({
  imports: [BullModule.registerQueue({ name: Queues.Ai })],
  controllers: [ReviewsController],
  providers: [ReviewsService],
})
export class ReviewsModule {}
