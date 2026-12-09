import { NestFactory } from '@nestjs/core';
import * as bcrypt from 'bcrypt';
import { AppModule } from '../app.module';
import { UserRole } from '../users/user.entity';
import { UsersService } from '../users/users.service';

const ADMIN_NAME = 'CompareX Admin';
const ADMIN_EMAIL = 'admin@comparex.com';
const ADMIN_PASSWORD = 'Admin@123';
const BCRYPT_SALT_ROUNDS = 10;

async function seedAdmin(): Promise<void> {
  const app = await NestFactory.createApplicationContext(AppModule);

  try {
    const usersService = app.get(UsersService);
    const existingAdmin = await usersService.findByEmail(ADMIN_EMAIL);

    if (existingAdmin) {
      console.log(`Admin user already exists: ${existingAdmin.email}`);
      return;
    }

    const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, BCRYPT_SALT_ROUNDS);
    const createdAdmin = await usersService.create({
      name: ADMIN_NAME,
      email: ADMIN_EMAIL,
      passwordHash,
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
  console.error('Failed to seed admin user:', error);
  process.exit(1);
});
