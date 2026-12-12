import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type { CreateSessionInput, PaymentProvider } from './payment-provider';

/**
 * Local demo provider: no external service. The web app shows a clearly
 * labelled "test payment" screen that calls POST /payments/mock/:orderId/confirm.
 */
@Injectable()
export class MockPaymentProvider implements PaymentProvider {
  readonly name = 'mock' as const;

  async createSession(_input: CreateSessionInput) {
    return { sessionId: `mock_${randomUUID()}` };
  }

  async getSessionState() {
    return { state: 'open' as const };
  }
}
