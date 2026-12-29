import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import * as bcrypt from 'bcrypt';
import { AppModule } from '../app.module';
import { UserRole } from '../users/user.entity';
import { UsersService } from '../users/users.service';

const BCRYPT_SALT_ROUNDS = 12;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface SeedAdminConfig {
  label: string;
  emailKey: 'ADMIN1_EMAIL' | 'ADMIN2_EMAIL';
  passwordKey: 'ADMIN1_PASSWORD' | 'ADMIN2_PASSWORD';
  nameKey: 'ADMIN1_NAME' | 'ADMIN2_NAME';
  defaultName: string;
}

const ADMIN_SLOTS: SeedAdminConfig[] = [
  {
    label: 'Admin 1',
    emailKey: 'ADMIN1_EMAIL',
    passwordKey: 'ADMIN1_PASSWORD',
    nameKey: 'ADMIN1_NAME',
    defaultName: 'CompareX Admin 1',
  },
  {
    label: 'Admin 2',
    emailKey: 'ADMIN2_EMAIL',
    passwordKey: 'ADMIN2_PASSWORD',
    nameKey: 'ADMIN2_NAME',
    defaultName: 'CompareX Admin 2',
  },
];

function validatePassword(key: string, password: string | undefined): string {
  if (
    !password ||
    password.length < 8 ||
    !/^(?=.*[A-Za-z])(?=.*\d).+$/.test(password)
  ) {
    throw new Error(
      `${key} is missing or too weak in backend/.env (minimum 8 chars with letters and numbers).`,
    );
  }
  return password;
}

async function seedAdmins(): Promise<void> {
  const app = await NestFactory.createApplicationContext(AppModule);

  try {
    const configService = app.get(ConfigService);
    const resolvedAdmins = ADMIN_SLOTS.map((slot) => {
      const email = configService
        .get<string>(slot.emailKey)
        ?.trim()
        .toLowerCase();

      if (!email || !EMAIL_REGEX.test(email)) {
        throw new Error(
          `${slot.emailKey} is missing or invalid in backend/.env. Set both ADMIN1_EMAIL/ADMIN1_PASSWORD and ADMIN2_EMAIL/ADMIN2_PASSWORD before running npm run seed:admin.`,
        );
      }

      const password = validatePassword(
        slot.passwordKey,
        configService.get<string>(slot.passwordKey),
      );
      const configuredName = configService.get<string>(slot.nameKey)?.trim();
      const name = configuredName || slot.defaultName;

      return { ...slot, email, password, name };
    });

    if (resolvedAdmins[0].email === resolvedAdmins[1].email) {
      throw new Error(
        'ADMIN1_EMAIL and ADMIN2_EMAIL must be two distinct email addresses.',
      );
    }

    const usersService = app.get(UsersService);
    const allowedEmails = resolvedAdmins.map((a) => a.email);
    await usersService.demoteAdminsOutsideSet(allowedEmails);

    for (const admin of resolvedAdmins) {
      const existing = await usersService.findByEmail(admin.email);
      const passwordHash = await bcrypt.hash(admin.password, BCRYPT_SALT_ROUNDS);

      if (existing) {
        await usersService.updateAdminAccount(existing.id, {
          name: admin.name,
          passwordHash,
          role: UserRole.ADMIN,
          emailVerified: true,
          isBlocked: false,
        });
        console.log(`Updated ${admin.label} from .env: ${admin.email}`);
      } else {
        const created = await usersService.create({
          name: admin.name,
          email: admin.email,
          passwordHash,
          emailVerified: true,
          role: UserRole.ADMIN,
        });
        console.log(
          `Seeded ${admin.label}: ${created.email} (role: ${created.role})`,
        );
      }
    }
  } finally {
    await app.close();
  }
}

seedAdmins().catch((error) => {
  console.error(
    'Failed to seed admin accounts:',
    error instanceof Error ? error.message : error,
  );
  process.exit(1);
});
