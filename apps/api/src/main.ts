import 'reflect-metadata';
import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { cleanupOpenApiDoc } from 'nestjs-zod';
import { AppModule } from './app.module';
import { AppConfig } from './config/app-config.service';
import { RedisIoAdapter } from './realtime/redis-io.adapter';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, { rawBody: true });
  const config = app.get(AppConfig);

  app.set('trust proxy', 1);
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  app.use(cookieParser());
  app.enableCors({ origin: config.get('WEB_URL'), credentials: true });
  app.setGlobalPrefix('api', { exclude: ['uploads/{*path}'] });
  app.enableShutdownHooks();

  const io = new RedisIoAdapter(app, config.get('REDIS_URL'));
  io.connect();
  app.useWebSocketAdapter(io);

  const doc = SwaggerModule.createDocument(
    app,
    new DocumentBuilder()
      .setTitle('Next Store API')
      .setDescription('NestJS backend: auth, catalog, cart, orders with stock reservation, payments, analytics, AI')
      .setVersion('1.0')
      .addCookieAuth('access_token')
      .addBearerAuth()
      .build(),
  );
  SwaggerModule.setup('api/docs', app, cleanupOpenApiDoc(doc));

  await app.listen(config.get('PORT'));
  Logger.log(`API ready on http://localhost:${config.get('PORT')}/api  (docs: /api/docs)`, 'Bootstrap');
}
bootstrap();
