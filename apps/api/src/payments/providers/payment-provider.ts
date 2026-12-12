export interface PaymentLine {
  name: string;
  image: string;
  price: number; // whole dollars
  amount: number;
}

export interface CreateSessionInput {
  orderId: string;
  email: string;
  lines: PaymentLine[];
  tax: number;
  shipping: number;
  expiresAt: Date;
}

export interface PaymentSession {
  sessionId: string;
  clientSecret?: string;
}

export type SessionState = 'complete' | 'open' | 'expired';

export interface PaymentProvider {
  readonly name: 'stripe' | 'mock';
  createSession(input: CreateSessionInput): Promise<PaymentSession>;
  /** Server-side check of a session (never trust the client redirect alone) */
  getSessionState(sessionId: string): Promise<{ state: SessionState; orderId?: string }>;
}

export const PAYMENT_PROVIDER = Symbol('PAYMENT_PROVIDER');
