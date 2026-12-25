import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { loadConfig } from './config';

async function bootstrap() {
  const config = loadConfig();
  // Never log request bodies: they can contain personal data.
  const app = await NestFactory.create(AppModule, { logger: ['error', 'warn', 'log'] });
  app.enableCors({
    origin: config.WEB_ORIGIN.split(',').map((o) => o.trim()),
    allowedHeaders: ['Authorization', 'Content-Type', 'X-Org-Id', 'Idempotency-Key', 'X-Request-Id'],
  });
  app.enableShutdownHooks();
  await app.listen(config.PORT);
}

bootstrap();
