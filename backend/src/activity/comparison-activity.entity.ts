import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
} from 'typeorm';

export type ComparisonToolType = 'FD' | 'LOAN' | 'CARD';

@Entity({ name: 'comparison_activity' })
@Index(['createdAt'])
@Index(['userId', 'createdAt'])
@Index(['toolType', 'createdAt'])
export class ComparisonActivity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'user_id', type: 'uuid', nullable: true })
  userId: string | null;

  @Column({ name: 'tool_type', type: 'varchar', length: 16 })
  toolType: ComparisonToolType;

  @Column({ type: 'varchar', length: 255 })
  summary: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
