import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { Bank } from '../banks/bank.entity';

export enum CustomerCategory {
  REGULAR = 'REGULAR',
  SENIOR = 'SENIOR',
}

@Entity('fd_products')
export class FdProduct {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Bank, { eager: true })
  @JoinColumn({ name: 'bank_id' })
  bank: Bank;

  @Column({ type: 'enum', enum: CustomerCategory })
  category: CustomerCategory;

  @Column({ name: 'min_tenure_months', type: 'int' })
  minTenureMonths: number;

  @Column({ name: 'max_tenure_months', type: 'int' })
  maxTenureMonths: number;

  @Column({ name: 'interest_rate', type: 'float' })
  interestRate: number;

  @Column({ name: 'compounding_per_year', type: 'int', default: 4 })
  compoundingPerYear: number;

  @Column({ name: 'is_active', default: true })
  isActive: boolean;

  @UpdateDateColumn({ name: 'last_updated' })
  lastUpdated: Date;

  @Column({ name: 'last_verified', type: 'timestamp', nullable: true })
  lastVerified: Date | null;
}
