import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import * as bcrypt from 'bcrypt';
import { AppModule } from '../app.module';
import { UserRole } from '../users/user.entity';
import { UsersService } from '../users/users.service';

const BCRYPT_SALT_ROUNDS = 10;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ADMIN_NAME = 'CompareX Admin';

async function seedAdmin(): Promise<void> {
  const app = await NestFactory.createApplicationContext(AppModule);

  try {
    const configService = app.get(ConfigService);
    const adminEmail = configService
      .get<string>('ADMIN_EMAIL')
      ?.trim()
      .toLowerCase();
    const adminPassword = configService.get<string>('ADMIN_PASSWORD');

    if (!adminEmail || !EMAIL_REGEX.test(adminEmail)) {
      throw new Error(
        'ADMIN_EMAIL is missing or invalid in backend/.env. Set a valid email before running npm run seed:admin.',
      );
    }

    if (
      !adminPassword ||
      adminPassword.length < 8 ||
      !/^(?=.*[A-Za-z])(?=.*\d).+$/.test(adminPassword)
    ) {
      throw new Error(
        'ADMIN_PASSWORD is missing or too weak in backend/.env (minimum 8 chars with letters and numbers).',
      );
    }

    const usersService = app.get(UsersService);
    const existingAdmin = await usersService.findByEmail(adminEmail);
    const passwordHash = await bcrypt.hash(adminPassword, BCRYPT_SALT_ROUNDS);

    if (existingAdmin) {
      await usersService.updateAdminAccount(existingAdmin.id, {
        passwordHash,
        role: UserRole.ADMIN,
        emailVerified: true,
        isBlocked: false,
      });
      console.log(`Updated admin account from .env: ${adminEmail}`);
      return;
    }

    const createdAdmin = await usersService.create({
      name: ADMIN_NAME,
      email: adminEmail,
      passwordHash,
      emailVerified: true,
      role: UserRole.ADMIN,
    });

    console.log(
      `Seeded admin user: ${createdAdmin.email} (role: ${createdAdmin.role})`,
    );
  } finally {
    await app.close();
  }
}

seedAdmin().catch((error) => {
  console.error(
    'Failed to seed admin user:',
    error instanceof Error ? error.message : error,
  );
  process.exit(1);
});
