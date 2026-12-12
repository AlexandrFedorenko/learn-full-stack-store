/* eslint-disable no-console */
import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/prisma/client';
import { validateEnv } from '../config/env';
import { AiService } from '../ai/ai.service';

/** Builds embeddings for all products and AI review summaries, without starting the API */
async function main() {
  const env = validateEnv(process.env);
  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: env.DATABASE_URL }) });
  const ai = new AiService(prisma as any, { get: (k: keyof typeof env) => env[k] } as any);
  const skipSummaries = process.argv.includes('--embeddings-only');

  const products = await prisma.product.findMany({ select: { id: true, name: true } });
  console.log(`Embedding ${products.length} products with ${ai.embedder?.name}/${ai.embedder?.model}…`);
  const t = Date.now();
  for (const p of products) await ai.embedProduct(p.id);
  console.log(`  done in ${((Date.now() - t) / 1000).toFixed(1)}s`);

  if (!skipSummaries && ai.chatProvider) {
    console.log(`Summarizing reviews with ${ai.chatProvider.name}/${ai.chatProvider.model}…`);
    for (const p of products) {
      const s = Date.now();
      try {
        const ok = await ai.summarizeReviews(p.id);
        console.log(`  ${ok ? '✔' : '–'} ${p.name} (${((Date.now() - s) / 1000).toFixed(1)}s)`);
      } catch (e) {
        console.log(`  ✖ ${p.name}: ${(e as Error).message.slice(0, 120)}`);
      }
    }
  }
  await prisma.$disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
