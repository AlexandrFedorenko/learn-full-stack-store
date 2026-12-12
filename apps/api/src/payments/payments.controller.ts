import {
  BadRequestException,
  Controller,
  ForbiddenException,
  Get,
  Headers,
  HttpCode,
  Inject,
  Logger,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  RawBodyRequest,
  Req,
} from '@nestjs/common';
import { ApiExcludeEndpoint, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import type Stripe from 'stripe';
import { AuthUser, CurrentUser, Public } from '../common/decorators/auth.decorators';
import { PrismaService } from '../prisma/prisma.service';
import { OrdersService } from '../orders/orders.service';
import { PAYMENT_PROVIDER, PaymentProvider } from './providers/payment-provider';
import { StripePaymentProvider } from './providers/stripe.provider';
import { Prisma } from '../generated/prisma/client';

@ApiTags('payments')
@Controller('payments')
export class PaymentsController {
  private readonly logger = new Logger(PaymentsController.name);

  constructor(
    @Inject(PAYMENT_PROVIDER) private readonly provider: PaymentProvider,
    private readonly orders: OrdersService,
    private readonly prisma: PrismaService,
  ) {}

  @Public()
  @Get('config')
  config() {
    return { provider: this.provider.name };
  }

  /**
   * Stripe → us. Signature-verified, and idempotent through ProcessedWebhookEvent
   * (Stripe retries deliveries, so the same event may arrive several times).
   */
  @Public()
  @ApiExcludeEndpoint()
  @HttpCode(200)
  @Post('stripe/webhook')
  async stripeWebhook(@Req() req: RawBodyRequest<Request>, @Headers('stripe-signature') signature: string) {
    if (!(this.provider instanceof StripePaymentProvider)) throw new NotFoundException();
    let event: Stripe.Event;
    try {
      event = this.provider.constructEvent(req.rawBody!, signature);
    } catch (e) {
      throw new BadRequestException(`Webhook signature verification failed`);
    }

    try {
      await this.prisma.processedWebhookEvent.create({ data: { id: event.id, provider: 'stripe', type: event.type } });
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') return { received: true, duplicate: true };
      throw e;
    }

    const session = event.data.object as Stripe.Checkout.Session;
    const orderId = session.metadata?.orderId;
    if (orderId && event.type === 'checkout.session.completed' && session.payment_status === 'paid') {
      await this.orders.markPaid(orderId);
    } else if (orderId && event.type === 'checkout.session.expired') {
      await this.orders.expire(orderId);
    }
    return { received: true };
  }

  /** Return-page fallback (useful locally without `stripe listen`): verifies the session server-side */
  @Get('stripe/session-status')
  async stripeSessionStatus(@CurrentUser() user: AuthUser, @Query('session_id') sessionId: string) {
    if (!sessionId) throw new BadRequestException('session_id is required');
    const order = await this.prisma.order.findUnique({ where: { paymentSessionId: sessionId } });
    if (!order || order.userId !== user.id) throw new NotFoundException('Order not found');
    const { state } = await this.provider.getSessionState(sessionId);
    if (state === 'complete') await this.orders.markPaid(order.id);
    return { orderId: order.id, state };
  }

  /** Demo-only payment confirmation (PAYMENT_PROVIDER=mock) */
  @HttpCode(200)
  @Post('mock/:orderId/confirm')
  async mockConfirm(@CurrentUser() user: AuthUser, @Param('orderId', ParseUUIDPipe) orderId: string) {
    if (this.provider.name !== 'mock') throw new ForbiddenException('Mock payments are disabled');
    const order = await this.prisma.order.findFirst({ where: { id: orderId, userId: user.id } });
    if (!order) throw new NotFoundException('Order not found');
    if (order.status !== 'PENDING') throw new BadRequestException(`Order is ${order.status.toLowerCase()}`);
    await new Promise((r) => setTimeout(r, 800)); // feels like a real payment round-trip
    await this.orders.markPaid(orderId);
    this.logger.log(`Mock payment confirmed for order ${orderId}`);
    return { orderId, state: 'complete' };
  }
}
