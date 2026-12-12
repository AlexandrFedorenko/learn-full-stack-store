import { config } from 'dotenv';
import { resolve } from 'node:path';

config({ path: resolve(__dirname, '../.env'), quiet: true });
// Separate database so e2e runs never touch dev data
process.env.DATABASE_URL = process.env.TEST_DATABASE_URL ?? process.env.DATABASE_URL!.replace(/\/store(\?|$)/, '/store_test$1');
process.env.AI_PROVIDER = 'none';
process.env.AI_EMBED_PROVIDER = 'none';
process.env.PAYMENT_PROVIDER = 'mock';
process.env.QUEUE_PREFIX = 'store-test';
process.env.DOTENV_CONFIG_QUIET = 'true';
