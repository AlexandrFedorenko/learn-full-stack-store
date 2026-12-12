import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().default(4000),
  WEB_URL: z.url().default('http://localhost:3000'),
  API_PUBLIC_URL: z.url().default('http://localhost:4000'),
  DATABASE_URL: z.string().min(1),
  REDIS_URL: z.string().default('redis://localhost:6380'),
  QUEUE_PREFIX: z.string().default('store'),

  JWT_ACCESS_SECRET: z.string().min(32, 'JWT_ACCESS_SECRET must be at least 32 chars'),
  JWT_ACCESS_TTL: z.string().default('15m'),
  REFRESH_TTL_DAYS: z.coerce.number().int().positive().default(7),
  COOKIE_SECURE: z
    .enum(['true', 'false'])
    .default('false')
    .transform((v) => v === 'true'),

  PAYMENT_PROVIDER: z.enum(['mock', 'stripe']).default('mock'),
  STRIPE_SECRET_KEY: z.string().optional(),
  STRIPE_WEBHOOK_SECRET: z.string().optional(),
  ORDER_RESERVATION_MINUTES: z.coerce.number().int().min(1).default(30),

  CART_REMINDER_AFTER_HOURS: z.coerce.number().positive().default(24),

  SMTP_HOST: z.string().default('localhost'),
  SMTP_PORT: z.coerce.number().default(1025),
  SMTP_USER: z.string().optional(),
  SMTP_PASS: z.string().optional(),
  MAIL_FROM: z.string().default('Next Store <no-reply@store.local>'),

  AI_PROVIDER: z.enum(['ollama', 'openrouter', 'none']).default('ollama'),
  AI_CHAT_MODEL: z.string().default('gemma4:e4b-mlx'),
  AI_EMBED_PROVIDER: z.enum(['ollama', 'openrouter', 'none']).default('ollama'),
  AI_EMBED_MODEL: z.string().default('bge-m3'),
  /** cosine-distance ceiling for semantic search; tune per embedding model */
  AI_SEARCH_MAX_DISTANCE: z.coerce.number().min(0).max(2).default(0.56),
  AI_SEARCH_WINDOW: z.coerce.number().min(0).max(1).default(0.05),
  OLLAMA_BASE_URL: z.string().default('http://localhost:11434'),
  OPENROUTER_API_KEY: z.string().optional(),
  OPENROUTER_BASE_URL: z.string().default('https://openrouter.ai/api/v1'),
});

export type Env = z.infer<typeof envSchema>;

export function validateEnv(raw: Record<string, unknown>): Env {
  const parsed = envSchema.safeParse(raw);
  if (!parsed.success) {
    const issues = parsed.error.issues.map((i) => `  ${i.path.join('.')}: ${i.message}`).join('\n');
    throw new Error(`Invalid environment variables:\n${issues}`);
  }
  const env = parsed.data;
  if (env.PAYMENT_PROVIDER === 'stripe' && !env.STRIPE_SECRET_KEY) {
    throw new Error('PAYMENT_PROVIDER=stripe requires STRIPE_SECRET_KEY');
  }
  if ((env.AI_PROVIDER === 'openrouter' || env.AI_EMBED_PROVIDER === 'openrouter') && !env.OPENROUTER_API_KEY) {
    throw new Error('AI provider "openrouter" requires OPENROUTER_API_KEY');
  }
  return env;
}
