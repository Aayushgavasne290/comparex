import {
  BeforeInsert,
  BeforeUpdate,
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { AvatarConfig, PersonaId } from './identity.types';

/**
 * Roles supported in CompareX.
 * USER  -> Standard customer comparing FD, loan, and credit card offers.
 * ADMIN -> Platform administrator who can manage banking products & users.
 */
export enum UserRole {
  USER = 'USER',
  ADMIN = 'ADMIN',
}

/**
 * Public-safe user shape returned to clients (never contains passwordHash).
 */
export interface SafeUser {
  id: string;
  name: string;
  displayName?: string | null;
  persona?: PersonaId | null;
  avatarConfig?: AvatarConfig | null;
  email: string;
  phoneNumber: string | null;
  emailVerified: boolean;
  phoneVerified: boolean;
  role: UserRole;
  createdAt: Date;
}

@Entity({ name: 'users' })
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 60 })
  name: string;

  @Column({ name: 'display_name', type: 'varchar', length: 24, nullable: true })
  displayName: string | null;

  @Column({ type: 'varchar', length: 24, nullable: true })
  persona: PersonaId | null;

  @Column({ name: 'avatar_config', type: 'jsonb', nullable: true })
  avatarConfig: AvatarConfig | null;

  @Column({ type: 'varchar', length: 255, unique: true })
  email: string;

  @Column({
    name: 'phone_number',
    type: 'varchar',
    length: 20,
    unique: true,
    nullable: true,
  })
  phoneNumber: string | null;

  @Column({ name: 'email_verified', type: 'boolean', default: false })
  emailVerified: boolean;

  @Column({ name: 'phone_verified', type: 'boolean', default: false })
  phoneVerified: boolean;

  // select: false prevents accidental exposure in standard TypeORM queries.
  @Column({ name: 'password_hash', type: 'varchar', length: 255, select: false })
  passwordHash: string;

  @Column({
    type: 'enum',
    enum: UserRole,
    default: UserRole.USER,
  })
  role: UserRole;

  @Column({ name: 'is_blocked', type: 'boolean', default: false })
  isBlocked: boolean;

  @Column({ name: 'blocked_at', type: 'timestamp', nullable: true })
  blockedAt: Date | null;

  @Column({ name: 'last_login', type: 'timestamp', nullable: true })
  lastLogin: Date | null;

  @Column({ name: 'last_seen', type: 'timestamp', nullable: true })
  lastSeen: Date | null;

  @Column({ name: 'total_logins', type: 'int', default: 0 })
  totalLogins: number;

  @Column({ name: 'password_changed_at', type: 'timestamp', nullable: true })
  passwordChangedAt: Date | null;

  @Column({ name: 'session_version', type: 'int', default: 1 })
  sessionVersion: number;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  // Ensure emails and phone numbers are always normalized before saving.
  @BeforeInsert()
  @BeforeUpdate()
  normalizeEmail(): void {
    if (this.email) {
      this.email = this.email.trim().toLowerCase();
    }
    if (this.phoneNumber !== undefined && this.phoneNumber !== null) {
      const cleaned = this.phoneNumber.replace(/[\s()-]/g, '').trim();
      this.phoneNumber = cleaned.length > 0 ? cleaned : null;
    }
  }
}
