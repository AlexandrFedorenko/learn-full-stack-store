import { Injectable } from '@nestjs/common';
import Stripe from 'stripe';
import { AppConfig } from '../../config/app-config.service';
import type { CreateSessionInput, PaymentProvider, PaymentSession } from './payment-provider';

@Injectable()
export class StripePaymentProvider implements PaymentProvider {
  readonly name = 'stripe' as const;
  readonly stripe: Stripe;

  constructor(private readonly config: AppConfig) {
    this.stripe = new Stripe(config.get('STRIPE_SECRET_KEY') ?? '');
  }

  async createSession(input: CreateSessionInput): Promise<PaymentSession> {
    const line = (name: string, cents: number, quantity = 1, images?: string[]) => ({
      quantity,
      price_data: { currency: 'usd', unit_amount: cents, product_data: { name, ...(images && { images }) } },
    });
    const session = await this.stripe.checkout.sessions.create({
      ui_mode: 'embedded',
      mode: 'payment',
      customer_email: input.email,
      metadata: { orderId: input.orderId },
      client_reference_id: input.orderId,
      // Stripe requires >= 30 min; matches our stock reservation window
      expires_at: Math.floor(Math.max(input.expiresAt.getTime(), Date.now() + 31 * 60_000) / 1000),
      line_items: [
        ...input.lines.map((l) => line(l.name, l.price * 100, l.amount, l.image.startsWith('https://') ? [l.image] : undefined)),
        ...(input.tax ? [line('Tax', input.tax * 100)] : []),
        ...(input.shipping ? [line('Shipping', input.shipping * 100)] : []),
      ],
      return_url: `${this.config.get('WEB_URL')}/checkout/return?session_id={CHECKOUT_SESSION_ID}`,
    });
    return { sessionId: session.id, clientSecret: session.client_secret ?? undefined };
  }

  async getSessionState(sessionId: string) {
    const s = await this.stripe.checkout.sessions.retrieve(sessionId);
    const state = s.status === 'complete' && s.payment_status === 'paid' ? 'complete' : s.status === 'expired' ? 'expired' : 'open';
    return { state, orderId: s.metadata?.orderId } as const;
  }

  constructEvent(rawBody: Buffer, signature: string) {
    return this.stripe.webhooks.constructEvent(rawBody, signature, this.config.get('STRIPE_WEBHOOK_SECRET') ?? '');
  }
}
