import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';

/**
 * Full HTTP flow against a real Postgres + Redis:
 * register → add to cart → checkout (reservation) → pay, plus the race for the last item.
 */
describe('Checkout (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let productId: string;

  const register = async (email: string) => {
    const agent = request.agent(app.getHttpServer());
    await agent.post('/api/auth/register').send({ name: 'Test User', email, password: 'Passw0rd!' }).expect(201);
    return agent;
  };

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    app.use(cookieParser());
    app.setGlobalPrefix('api');
    await app.init();
    prisma = app.get(PrismaService);
  });

  beforeEach(async () => {
    await prisma.order.deleteMany();
    await prisma.cart.deleteMany();
    await prisma.product.deleteMany();
    await prisma.session.deleteMany();
    await prisma.user.deleteMany();
    const p = await prisma.product.create({
      data: { name: 'last chair', company: 'Test', description: 'd', image: 'https://example.com/x.jpg', price: 100, stock: 1 },
    });
    productId = p.id;
  });

  afterAll(async () => {
    await app.close();
  });

  it('rejects protected routes without a session', async () => {
    await request(app.getHttpServer()).get('/api/cart').expect(401);
  });

  it('validates input with the shared zod schemas', async () => {
    const res = await request(app.getHttpServer()).post('/api/auth/register').send({ email: 'bad' }).expect(400);
    expect(res.body.errors.length).toBeGreaterThan(0);
  });

  it('reserves stock on checkout and marks the order paid', async () => {
    const user = await register('buyer@test.local');
    await user.post('/api/cart/items').send({ productId, amount: 1 }).expect(201);
    const { body: session } = await user.post('/api/orders/checkout').expect(201);
    expect(session.provider).toBe('mock');

    expect((await prisma.product.findUniqueOrThrow({ where: { id: productId } })).stock).toBe(0);

    await user.post(`/api/payments/mock/${session.orderId}/confirm`).expect(200);
    const { body: orders } = await user.get('/api/orders').expect(200);
    expect(orders[0]).toMatchObject({ id: session.orderId, status: 'PAID', orderTotal: 115 });
    expect((await user.get('/api/cart/count')).body.count).toBe(0);
  });

  it('never oversells: two concurrent checkouts for the last item → exactly one wins', async () => {
    const [a, b] = await Promise.all([register('a@test.local'), register('b@test.local')]);
    await a.post('/api/cart/items').send({ productId, amount: 1 }).expect(201);
    await b.post('/api/cart/items').send({ productId, amount: 1 }).expect(201);

    const results = await Promise.all([a.post('/api/orders/checkout'), b.post('/api/orders/checkout')]);
    expect(results.map((r) => r.status).sort()).toEqual([201, 409]);
    expect((await prisma.product.findUniqueOrThrow({ where: { id: productId } })).stock).toBe(0);
  });

  it('expiring a reservation returns the stock', async () => {
    const user = await register('slow@test.local');
    await user.post('/api/cart/items').send({ productId, amount: 1 }).expect(201);
    const { body } = await user.post('/api/orders/checkout').expect(201);
    const { OrdersService } = await import('../src/orders/orders.service');
    await app.get(OrdersService).expire(body.orderId);
    expect((await prisma.product.findUniqueOrThrow({ where: { id: productId } })).stock).toBe(1);
    expect((await prisma.order.findUniqueOrThrow({ where: { id: body.orderId } })).status).toBe('EXPIRED');
  });
});
