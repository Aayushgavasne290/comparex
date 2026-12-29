import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
} from 'typeorm';

export type ActivityEventType =
  | 'LOGIN'
  | 'SIGNUP'
  | 'LOGOUT'
  | 'PASSWORD_RESET'
  | 'ADMIN_LOGIN';

@Entity({ name: 'login_activity' })
@Index(['loginTime'])
@Index(['email', 'loginTime'])
@Index(['userId', 'loginTime'])
export class LoginActivity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'user_id', type: 'uuid', nullable: true })
  userId: string | null;

  @Column({ type: 'varchar', length: 255 })
  email: string;

  @Column({ name: 'event_type', type: 'varchar', length: 32, default: 'LOGIN' })
  eventType: ActivityEventType;

  @CreateDateColumn({ name: 'login_time' })
  loginTime: Date;

  @Column({ name: 'logout_time', type: 'timestamp', nullable: true })
  logoutTime: Date | null;

  @Column({ name: 'ip_address', type: 'varchar', length: 64, nullable: true })
  ipAddress: string | null;

  @Column({
    name: 'browser_device',
    type: 'varchar',
    length: 180,
    nullable: true,
  })
  browserDevice: string | null;

  @Column({ type: 'boolean', default: true })
  success: boolean;

  @Column({
    name: 'failure_reason',
    type: 'varchar',
    length: 255,
    nullable: true,
  })
  failureReason: string | null;
}
