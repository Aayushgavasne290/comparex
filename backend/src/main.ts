import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import * as cookieParser from 'cookie-parser';
import * as express from 'express';
import helmet from 'helmet';
import * as fs from 'fs';
import * as path from 'path';
import { AppModule } from './app.module';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    }),
  );

  // Parse incoming cookies so auth guards can read httpOnly session cookies.
  app.use(cookieParser());

  // Serve admin-uploaded PNG/JPG/WebP bank logos and card images safely.
  const uploadsRoot = path.resolve(process.cwd(), 'uploads');
  fs.mkdirSync(path.join(uploadsRoot, 'media'), { recursive: true });
  app.use(
    '/uploads',
    express.static(uploadsRoot, {
      setHeaders: (res) => {
        res.setHeader('X-Content-Type-Options', 'nosniff');
      },
    }),
  );

  // Allow requests with credentials (cookies) from local Vite dev ports.
  app.enableCors({
    origin: /^http:\/\/(localhost|127\.0\.0\.1):517\d$/,
    credentials: true,
  });

  // Strip unknown fields (whitelist: true) and validate all DTOs globally.
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
    }),
  );

  const port = Number(process.env.PORT ?? 3000);
  await app.listen(port);
  console.log(`CompareX backend running on http://localhost:${port}`);
}

bootstrap();
