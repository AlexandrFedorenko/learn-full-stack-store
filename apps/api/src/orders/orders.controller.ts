import { Body, Controller, Get, Param, ParseEnumPipe, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiCookieAuth, ApiQuery, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { OrderStatus } from '@store/shared';
import { AuthUser, CurrentUser, Roles } from '../common/decorators/auth.decorators';
import { UpdateOrderStatusDto } from '../common/zod';
import { OrdersService } from './orders.service';

const STATUSES = ['PENDING', 'PAID', 'SHIPPED', 'DELIVERED', 'CANCELLED', 'EXPIRED'] as const;

@ApiTags('orders')
@ApiCookieAuth()
@Controller('orders')
export class OrdersController {
  constructor(private readonly orders: OrdersService) {}

  /** Reserve stock + open a payment session */
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('checkout')
  checkout(@CurrentUser() user: AuthUser) {
    return this.orders.checkout(user.id, user.email);
  }

  @Get()
  mine(@CurrentUser() user: AuthUser) {
    return this.orders.listMine(user.id);
  }

  @Get(':id')
  one(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.orders.getMine(user.id, id);
  }
}

@ApiTags('admin')
@ApiCookieAuth()
@Roles('ADMIN')
@Controller('admin/orders')
export class AdminOrdersController {
  constructor(private readonly orders: OrdersService) {}

  @ApiQuery({ name: 'status', required: false, enum: STATUSES })
  @Get()
  list(@Query('status', new ParseEnumPipe(STATUSES, { optional: true })) status?: OrderStatus) {
    return this.orders.listAll(status);
  }

  @Patch(':id/status')
  setStatus(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateOrderStatusDto) {
    return this.orders.setStatus(id, dto.status);
  }
}
