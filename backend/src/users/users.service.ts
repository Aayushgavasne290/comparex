import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { SafeUser, User, UserRole } from './user.entity';

export interface CreateUserParams {
  name: string;
  email: string;
  phoneNumber?: string | null;
  emailVerified?: boolean;
  phoneVerified?: boolean;
  passwordHash: string;
  role?: UserRole;
}

export function normalizePhoneNumber(phone: string): string {
  return phone.replace(/[\s()-]/g, '').trim();
}

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly usersRepository: Repository<User>,
  ) {}

  /**
   * Finds a user by normalized lowercase email.
   * Pass includePassword = true only during login verification.
   */
  async findByEmail(email: string, includePassword = false): Promise<User | null> {
    const normalizedEmail = email.trim().toLowerCase();

    if (includePassword) {
      return this.usersRepository
        .createQueryBuilder('user')
        .addSelect('user.passwordHash')
        .where('user.email = :email', { email: normalizedEmail })
        .getOne();
    }

    return this.usersRepository.findOne({ where: { email: normalizedEmail } });
  }

  /**
   * Finds a user by normalized phone number.
   */
  async findByPhoneNumber(phoneNumber: string): Promise<User | null> {
    const normalizedPhone = normalizePhoneNumber(phoneNumber);
    if (!normalizedPhone) {
      return null;
    }
    return this.usersRepository.findOne({
      where: { phoneNumber: normalizedPhone },
    });
  }

  /**
   * Resolves a user using either an email address or a mobile number.
   */
  async findByEmailOrPhone(
    identifier: string,
  ): Promise<{ user: User | null; channel: 'EMAIL' | 'PHONE'; target: string }> {
    const trimmed = identifier.trim();
    if (trimmed.includes('@')) {
      const target = trimmed.toLowerCase();
      const user = await this.findByEmail(target);
      return { user, channel: 'EMAIL', target };
    }

    const target = normalizePhoneNumber(trimmed);
    const user = await this.findByPhoneNumber(target);
    return { user, channel: 'PHONE', target };
  }

  /**
   * Finds a user by UUID (used by JwtAuthGuard to load the authenticated user).
   */
  async findById(id: string): Promise<User | null> {
    return this.usersRepository.findOne({ where: { id } });
  }

  /**
   * Creates and persists a new user record.
   */
  async create(params: CreateUserParams): Promise<User> {
    const normalizedPhone = params.phoneNumber
      ? normalizePhoneNumber(params.phoneNumber)
      : null;

    const user = this.usersRepository.create({
      name: params.name.trim(),
      email: params.email.trim().toLowerCase(),
      phoneNumber: normalizedPhone || null,
      emailVerified: Boolean(params.emailVerified),
      phoneVerified: Boolean(params.phoneVerified),
      passwordHash: params.passwordHash,
      role: params.role ?? UserRole.USER,
    });

    return this.usersRepository.save(user);
  }

  /**
   * Marks email and/or phone verification flags on an existing user.
   */
  async markVerified(
    userId: string,
    updates: {
      emailVerified?: boolean;
      phoneVerified?: boolean;
      phoneNumber?: string | null;
    },
  ): Promise<User | null> {
    const patch: Partial<User> = {};
    if (updates.emailVerified !== undefined) {
      patch.emailVerified = updates.emailVerified;
    }
    if (updates.phoneVerified !== undefined) {
      patch.phoneVerified = updates.phoneVerified;
    }
    if (updates.phoneNumber !== undefined) {
      patch.phoneNumber = updates.phoneNumber
        ? normalizePhoneNumber(updates.phoneNumber)
        : null;
    }

    await this.usersRepository.update({ id: userId }, patch);
    return this.findById(userId);
  }

  /**
   * Updates a user's hashed password after OTP verification.
   */
  async updatePassword(userId: string, passwordHash: string): Promise<void> {
    await this.usersRepository.update({ id: userId }, { passwordHash });
  }

  /**
   * Updates admin account state via trusted CLI seed or admin action.
   */
  async updateAdminAccount(
    userId: string,
    updates: {
      passwordHash?: string;
      role?: UserRole;
      emailVerified?: boolean;
      isBlocked?: boolean;
    },
  ): Promise<void> {
    const patch: Partial<User> = {};
    if (updates.passwordHash !== undefined) patch.passwordHash = updates.passwordHash;
    if (updates.role !== undefined) patch.role = updates.role;
    if (updates.emailVerified !== undefined) patch.emailVerified = updates.emailVerified;
    if (updates.isBlocked !== undefined) {
      patch.isBlocked = updates.isBlocked;
      patch.blockedAt = updates.isBlocked ? new Date() : null;
    }
    await this.usersRepository.update({ id: userId }, patch);
  }

  /**
   * Strips sensitive fields before sending user data in API responses.
   */
  toSafeUser(user: User): SafeUser {
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      phoneNumber: user.phoneNumber ?? null,
      emailVerified: Boolean(user.emailVerified),
      phoneVerified: Boolean(user.phoneVerified),
      role: user.role,
      createdAt: user.createdAt,
    };
  }
}
