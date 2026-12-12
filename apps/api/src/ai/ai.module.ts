import { Global, Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { Queues } from '../jobs/queues';
import { AiController } from './ai.controller';
import { AiProcessor } from './ai.processor';
import { AiService } from './ai.service';

@Global()
@Module({
  imports: [BullModule.registerQueue({ name: Queues.Ai })],
  controllers: [AiController],
  providers: [AiService, AiProcessor],
  exports: [AiService],
})
export class AiModule {}
