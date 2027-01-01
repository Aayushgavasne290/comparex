import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import * as cookieParser from 'cookie-parser';
import * as express from 'express';
import helmet from 'helmet';
import * as fs from 'fs';
import * as path from 'path';
import { AppModule } from './app.module';
import { isAllowedFrontendOrigin } from './auth/allowed-origins';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  // Trust Render / reverse-proxy headers for client IPs and secure cookies.
  app.set('trust proxy', 1);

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

  // Lightweight health endpoint for Render health checks.
  app.getHttpAdapter().getInstance().get('/health', (_req: express.Request, res: express.Response) => {
    res.status(200).json({ status: 'ok' });
  });

  // Allow requests with credentials (cookies) from configured frontend origins (plus local Vite in dev).
  app.enableCors({
    origin: (origin, callback) => {
      if (!origin || isAllowedFrontendOrigin(origin)) {
        callback(null, true);
        return;
      }
      callback(new Error('Origin not allowed by CORS'), false);
    },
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
  await app.listen(port, '0.0.0.0');
  console.log(`CompareX backend running on port ${port}`);
}

bootstrap();
