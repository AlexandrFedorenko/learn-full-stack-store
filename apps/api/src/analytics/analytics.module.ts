import { Controller, Get, Module, Query } from '@nestjs/common';
import { ApiCookieAuth, ApiTags } from '@nestjs/swagger';
import { Roles } from '../common/decorators/auth.decorators';
import { AnalyticsQueryDto } from '../common/zod';
import { AnalyticsService } from './analytics.service';

@ApiTags('admin')
@ApiCookieAuth()
@Roles('ADMIN')
@Controller('admin/analytics')
export class AnalyticsController {
  constructor(private readonly analytics: AnalyticsService) {}

  @Get()
  overview(@Query() q: AnalyticsQueryDto) {
    return this.analytics.overview(q.days);
  }
}

@Module({ controllers: [AnalyticsController], providers: [AnalyticsService] })
export class AnalyticsModule {}
