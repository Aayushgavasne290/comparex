import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import * as cookieParser from 'cookie-parser';
import { AppModule } from './app.module';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);

  // Parse incoming cookies so JwtAuthGuard can read "access_token".
  app.use(cookieParser());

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
