/* eslint-disable no-console */
import 'dotenv/config';
import { faker } from '@faker-js/faker';
import * as argon2 from 'argon2';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient, OrderStatus } from '../src/generated/prisma/client';
import { calculateTotals } from '../src/cart/pricing';
import products from './products.json';

/**
 * Demo data. Test credentials (local only):
 *   admin@store.local / Admin12345   (ADMIN)
 *   demo@store.local  / Demo12345    (USER)
 */
const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }) });
faker.seed(42);

type Category = 'lamp' | 'chair' | 'bed' | 'sofa' | 'storage';

const REVIEWS: Record<Category, { good: string[]; mixed: string[]; bad: string[] }> = {
  lamp: {
    good: [
      'Beautiful warm light, makes my reading corner feel so cozy in the evenings.',
      'Looks much more expensive than it is. Assembly took five minutes.',
      'Exactly the minimalist design I wanted, the light is soft and not harsh at all.',
      'Sturdy base and great build quality. Bright enough to read without eye strain.',
    ],
    mixed: [
      'Nice design but the cord is shorter than I expected, needed an extension.',
      'Light is lovely, though the switch feels a little cheap.',
    ],
    bad: ['The shade arrived slightly dented and the light is dimmer than advertised.'],
  },
  chair: {
    good: [
      'Very comfortable even after sitting for hours, and it looks fantastic.',
      'Solid construction, no wobble at all. Guests always compliment it.',
      'Fabric feels premium and was easy to clean after my kid spilled juice on it.',
      'Great value for money, assembly was simple and the instructions were clear.',
    ],
    mixed: [
      'Looks great, but the seat is a bit firm for long dinners.',
      'Good chair overall, although one leg needed tightening after a week.',
    ],
    bad: ['Smaller than it looks in the photos and the seat is quite hard.'],
  },
  bed: {
    good: [
      'Best sleep I have had in years. Zero squeaking, very solid frame.',
      'The headboard is gorgeous and the whole bed feels like a hotel.',
      'Assembly was easy with two people, took about half an hour. Very stable.',
      'Love the fabric and color, it completely transformed my bedroom.',
    ],
    mixed: [
      'Comfortable and pretty, but delivery took longer than promised.',
      'Nice bed, though the slats needed some adjustment to stop shifting.',
    ],
    bad: ['Started creaking after a month and customer support was slow to respond.'],
  },
  sofa: {
    good: [
      'Incredibly comfortable, deep seats are perfect for movie nights.',
      'The color is even richer in person. Feels sturdy and well made.',
      'Cushions keep their shape after months of daily use. Highly recommend.',
      'Fits perfectly in our small living room and still seats the whole family.',
    ],
    mixed: [
      'Looks stunning but the cushions are firmer than I expected.',
      'Great sofa, but the fabric attracts pet hair quite a lot.',
    ],
    bad: ['Delivery was damaged at the corner and the seat sags slightly already.'],
  },
  storage: {
    good: [
      'Lots of storage space and the soft-close drawers are a joy to use.',
      'Gorgeous walnut finish, works perfectly as a TV console.',
      'Very well built and heavy, feels like real furniture not flat pack.',
    ],
    mixed: ['Beautiful piece but assembly took a whole afternoon.'],
    bad: ['One drawer runner was misaligned out of the box.'],
  },
};

function pickReview(cat: Category) {
  const pool = REVIEWS[cat];
  const r = Math.random();
  if (r < 0.65) return { rating: faker.helpers.arrayElement([4, 5, 5]), comment: faker.helpers.arrayElement(pool.good) };
  if (r < 0.9) return { rating: 3, comment: faker.helpers.arrayElement(pool.mixed) };
  return { rating: faker.helpers.arrayElement([1, 2]), comment: faker.helpers.arrayElement(pool.bad) };
}

async function main() {
  console.log('Clearing data…');
  await prisma.$transaction([
    prisma.processedWebhookEvent.deleteMany(),
    prisma.orderItem.deleteMany(),
    prisma.order.deleteMany(),
    prisma.cartItem.deleteMany(),
    prisma.cart.deleteMany(),
    prisma.reviewSummary.deleteMany(),
    prisma.review.deleteMany(),
    prisma.favorite.deleteMany(),
    prisma.product.deleteMany(),
    prisma.session.deleteMany(),
    prisma.user.deleteMany(),
  ]);

  console.log('Users…');
  const avatar = (seed: string) => `https://api.dicebear.com/9.x/initials/svg?seed=${encodeURIComponent(seed)}`;
  const admin = await prisma.user.create({
    data: { email: 'admin@store.local', name: 'Store Admin', role: 'ADMIN', passwordHash: await argon2.hash('Admin12345'), avatarUrl: avatar('Store Admin') },
  });
  const demo = await prisma.user.create({
    data: { email: 'demo@store.local', name: 'Demo User', passwordHash: await argon2.hash('Demo12345'), avatarUrl: avatar('Demo User') },
  });
  const customerHash = await argon2.hash(faker.internet.password({ length: 20 }));
  const customers = [demo];
  for (let i = 0; i < 30; i++) {
    const name = faker.person.fullName();
    customers.push(
      await prisma.user.create({
        data: {
          email: faker.internet.email({ firstName: name.split(' ')[0], provider: 'example.com' }).toLowerCase(),
          name,
          passwordHash: customerHash,
          avatarUrl: avatar(name),
          createdAt: faker.date.recent({ days: 75 }),
        },
      }),
    );
  }

  console.log('Products…');
  const created = [];
  for (const { category, ...p } of products as (typeof products[number] & { category: Category })[]) {
    created.push({ category: category as Category, product: await prisma.product.create({ data: { ...p, createdById: admin.id } }) });
  }

  console.log('Reviews…');
  for (const { category, product } of created) {
    const authors = faker.helpers.arrayElements(customers.slice(1), faker.number.int({ min: 2, max: 7 }));
    for (const author of authors) {
      await prisma.review.create({ data: { ...pickReview(category), productId: product.id, userId: author.id, createdAt: faker.date.recent({ days: 60 }) } });
    }
  }

  console.log('Orders (last 60 days)…');
  const weights = created.map(({ product }) => (product.featured ? 4 : 1));
  for (let i = 0; i < 160; i++) {
    const user = faker.helpers.arrayElement(customers);
    // more recent days get slightly more sales → nice upward trend on the chart
    const daysAgo = Math.floor(Math.pow(Math.random(), 1.4) * 60);
    const paidAt = new Date(Date.now() - daysAgo * 86_400_000 - faker.number.int({ min: 0, max: 80_000_000 }));
    const picks = faker.helpers.uniqueArray(() => faker.helpers.weightedArrayElement(created.map((c, idx) => ({ value: c.product, weight: weights[idx] }))), faker.number.int({ min: 1, max: 3 }));
    const lines = picks.map((p) => ({ product: p, amount: faker.number.int({ min: 1, max: 2 }) }));
    const totals = calculateTotals(lines.map((l) => ({ price: l.product.price, amount: l.amount })));
    const status: OrderStatus = daysAgo > 7 ? faker.helpers.weightedArrayElement([{ value: 'DELIVERED', weight: 8 }, { value: 'CANCELLED', weight: 1 }]) : faker.helpers.arrayElement(['PAID', 'SHIPPED']);
    await prisma.order.create({
      data: {
        userId: user.id,
        email: user.email,
        status,
        products: totals.numItemsInCart,
        cartTotal: totals.cartTotal,
        tax: totals.tax,
        shipping: totals.shipping,
        orderTotal: totals.orderTotal,
        paymentProvider: 'mock',
        paidAt,
        createdAt: paidAt,
        items: { create: lines.map((l) => ({ productId: l.product.id, name: l.product.name, image: l.product.image, price: l.product.price, amount: l.amount })) },
      },
    });
  }
  // a few abandoned checkouts so conversion rate is realistic
  for (let i = 0; i < 25; i++) {
    const user = faker.helpers.arrayElement(customers);
    await prisma.order.create({ data: { userId: user.id, email: user.email, status: 'EXPIRED', createdAt: faker.date.recent({ days: 60 }) } });
  }

  await prisma.favorite.createMany({ data: created.slice(0, 3).map(({ product }) => ({ userId: demo.id, productId: product.id })) });

  console.log('Done ✔  admin@store.local / Admin12345 · demo@store.local / Demo12345');
  console.log('Next: `pnpm ai:reindex` to build embeddings + review summaries (needs Ollama/OpenRouter).');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
