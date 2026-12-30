import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import {
  AvatarConfig,
  DEFAULT_AVATAR_CONFIG,
  normalizeDisplayName,
  PersonaId,
  sanitizeAvatarConfig,
} from './identity.types';
import { SafeUser, User, UserRole } from './user.entity';

export interface CreateUserParams {
  name: string;
  displayName?: string | null;
  persona?: PersonaId | null;
  avatarConfig?: AvatarConfig | null;
  email: string;
  phoneNumber?: string | null;
  emailVerified?: boolean;
  phoneVerified?: boolean;
  passwordHash: string;
  passwordChangedAt?: Date | null;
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
   * Finds a user by normalized phone number (including legacy 10-digit Indian records).
   */
  async findByPhoneNumber(phoneNumber: string): Promise<User | null> {
    const normalizedPhone = normalizePhoneNumber(phoneNumber);
    if (!normalizedPhone) {
      return null;
    }

    const candidates = [normalizedPhone];
    if (/^\+91[6-9]\d{9}$/.test(normalizedPhone)) {
      const localDigits = normalizedPhone.slice(3);
      candidates.push(localDigits, `91${localDigits}`);
    } else if (/^[6-9]\d{9}$/.test(normalizedPhone)) {
      candidates.push(`+91${normalizedPhone}`, `91${normalizedPhone}`);
    }

    return this.usersRepository.findOne({
      where:
        candidates.length === 1
          ? { phoneNumber: normalizedPhone }
          : { phoneNumber: In(candidates) },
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
      displayName: params.displayName
        ? normalizeDisplayName(params.displayName)
        : null,
      persona: params.persona ?? null,
      avatarConfig: params.avatarConfig
        ? sanitizeAvatarConfig(params.avatarConfig)
        : { ...DEFAULT_AVATAR_CONFIG },
      email: params.email.trim().toLowerCase(),
      phoneNumber: normalizedPhone || null,
      emailVerified: Boolean(params.emailVerified),
      phoneVerified: Boolean(params.phoneVerified),
      passwordHash: params.passwordHash,
      passwordChangedAt: params.passwordChangedAt ?? new Date(),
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
   * Updates last_login and last_seen timestamps and increments total_logins count.
   */
  async recordLoginSuccess(userId: string): Promise<void> {
    const now = new Date();
    await this.usersRepository.update(
      { id: userId },
      { lastLogin: now, lastSeen: now },
    );
    await this.usersRepository.increment({ id: userId }, 'totalLogins', 1);
  }

  /**
   * Invalidates all active JWT cookies issued before this timestamp (Force Logout).
   */
  async revokeSessions(userId: string): Promise<void> {
    await this.usersRepository.increment({ id: userId }, 'sessionVersion', 1);
    await this.usersRepository.update({ id: userId }, { lastSeen: null });
  }

  /**
   * Throttled update of last_seen (at most once per minute) for "Online now" presence.
   */
  touchLastSeen(userId: string, currentLastSeen?: Date | null): void {
    const now = Date.now();
    if (currentLastSeen && now - currentLastSeen.getTime() < 60_000) {
      return;
    }
    void this.usersRepository
      .update({ id: userId }, { lastSeen: new Date(now) })
      .catch(() => {
        // Presence updates must never disrupt active requests.
      });
  }

  /**
   * Updates a user's hashed password after OTP verification.
   */
  async updatePassword(userId: string, passwordHash: string): Promise<void> {
    await this.usersRepository.update(
      { id: userId },
      { passwordHash, passwordChangedAt: new Date() },
    );
  }

  /**
   * Ensures only the configured two team admins hold ADMIN role.
   */
  async demoteAdminsOutsideSet(allowedEmails: string[]): Promise<number> {
    const normalized = new Set(allowedEmails.map((e) => e.trim().toLowerCase()));
    const admins = await this.usersRepository.find({
      where: { role: UserRole.ADMIN },
    });

    let demoted = 0;
    for (const admin of admins) {
      if (!normalized.has(admin.email.toLowerCase())) {
        await this.usersRepository.update(
          { id: admin.id },
          { role: UserRole.USER },
        );
        demoted += 1;
      }
    }
    return demoted;
  }

  /**
   * Updates admin account state via trusted CLI seed or admin action.
   */
  async updateAdminAccount(
    userId: string,
    updates: {
      name?: string;
      passwordHash?: string;
      passwordChangedAt?: Date;
      role?: UserRole;
      emailVerified?: boolean;
      isBlocked?: boolean;
    },
  ): Promise<void> {
    const patch: Partial<User> = {};
    if (updates.name !== undefined) patch.name = updates.name.trim();
    if (updates.passwordHash !== undefined) {
      patch.passwordHash = updates.passwordHash;
      patch.passwordChangedAt = updates.passwordChangedAt ?? new Date();
    }
    if (updates.role !== undefined) patch.role = updates.role;
    if (updates.emailVerified !== undefined) patch.emailVerified = updates.emailVerified;
    if (updates.isBlocked !== undefined) {
      patch.isBlocked = updates.isBlocked;
      patch.blockedAt = updates.isBlocked ? new Date() : null;
    }
    await this.usersRepository.update({ id: userId }, patch);
  }

  async isDisplayNameTaken(
    displayName: string,
    excludeUserId?: string,
  ): Promise<boolean> {
    const normalized = normalizeDisplayName(displayName).toLowerCase();
    if (!normalized) return false;

    const qb = this.usersRepository
      .createQueryBuilder('user')
      .where('LOWER(user.displayName) = :normalized', { normalized });
    if (excludeUserId) {
      qb.andWhere('user.id != :excludeUserId', { excludeUserId });
    }
    const existing = await qb.getOne();
    return Boolean(existing);
  }

  async updateProfile(
    userId: string,
    updates: {
      displayName?: string | null;
      persona?: PersonaId | null;
      avatarConfig?: AvatarConfig | null;
    },
  ): Promise<User | null> {
    const patch: Partial<User> = {};
    if (updates.displayName !== undefined) {
      patch.displayName = updates.displayName
        ? normalizeDisplayName(updates.displayName)
        : null;
    }
    if (updates.persona !== undefined) {
      patch.persona = updates.persona;
    }
    if (updates.avatarConfig !== undefined) {
      patch.avatarConfig = updates.avatarConfig
        ? sanitizeAvatarConfig(updates.avatarConfig)
        : { ...DEFAULT_AVATAR_CONFIG };
    }

    if (Object.keys(patch).length > 0) {
      await this.usersRepository.update({ id: userId }, patch);
    }
    return this.findById(userId);
  }

  /**
   * Strips sensitive fields before sending user data in API responses.
   */
  toSafeUser(user: User): SafeUser {
    return {
      id: user.id,
      name: user.name,
      displayName: user.displayName ?? null,
      persona: user.persona ?? null,
      avatarConfig: user.avatarConfig
        ? sanitizeAvatarConfig(user.avatarConfig)
        : null,
      email: user.email,
      phoneNumber: user.phoneNumber ?? null,
      emailVerified: Boolean(user.emailVerified),
      phoneVerified: Boolean(user.phoneVerified),
      role: user.role,
      createdAt: user.createdAt,
    };
  }
}
