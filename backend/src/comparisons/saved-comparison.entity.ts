import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
} from 'typeorm';

export type ComparisonToolType = 'FD' | 'LOANS' | 'CARDS';

@Entity({ name: 'saved_comparisons' })
export class SavedComparison {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column({ name: 'user_id', type: 'varchar', length: 64 })
  userId: string;

  @Column({ type: 'varchar', length: 16 })
  tool: ComparisonToolType;

  @Column({ type: 'varchar', length: 120 })
  title: string;

  @Column({
    name: 'author_display_name',
    type: 'varchar',
    length: 40,
    nullable: true,
  })
  authorDisplayName: string | null;

  @Index({ unique: true })
  @Column({ name: 'share_token', type: 'varchar', length: 36, unique: true })
  shareToken: string;

  @Column({ name: 'input_summary', type: 'jsonb' })
  inputSummary: Record<string, string | number | boolean | null>;

  @Column({ name: 'result_summary', type: 'jsonb' })
  resultSummary: Array<Record<string, string | number | boolean | null>>;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
