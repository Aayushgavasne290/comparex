import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
} from 'typeorm';

export enum OtpPurpose {
  SIGNUP = 'SIGNUP',
  RESET_PASSWORD = 'RESET_PASSWORD',
  VERIFY_ACCOUNT = 'VERIFY_ACCOUNT',
  ADMIN_LOGIN = 'ADMIN_LOGIN',
}

export enum OtpChannel {
  EMAIL = 'EMAIL',
  PHONE = 'PHONE',
}

@Entity({ name: 'otp_codes' })
@Index(['target', 'purpose'])
@Index(['requestIp', 'createdAt'])
export class OtpCode {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'user_id', type: 'uuid', nullable: true })
  userId: string | null;

  @Column({ type: 'varchar', length: 32 })
  purpose: OtpPurpose;

  @Column({ type: 'varchar', length: 16 })
  channel: OtpChannel;

  @Column({ type: 'varchar', length: 255 })
  target: string;

  @Column({ name: 'code_hash', type: 'varchar', length: 255 })
  codeHash: string;

  @Column({ type: 'int', default: 0 })
  attempts: number;

  @Column({ name: 'expires_at', type: 'timestamp' })
  expiresAt: Date;

  @Column({ type: 'boolean', default: false })
  used: boolean;

  @Column({ name: 'used_at', type: 'timestamp', nullable: true })
  usedAt: Date | null;

  @Column({ name: 'request_ip', type: 'varchar', length: 64, nullable: true })
  requestIp: string | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
