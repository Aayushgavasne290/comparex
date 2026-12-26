import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Bank } from '../banks/bank.entity';

export enum LoanType {
  HOME = 'HOME',
  CAR = 'CAR',
  PERSONAL = 'PERSONAL',
  EDUCATION = 'EDUCATION',
}

@Entity('loan_products')
export class LoanProduct {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Bank, { eager: true })
  @JoinColumn({ name: 'bank_id' })
  bank: Bank;

  @Column({ name: 'loan_type', type: 'enum', enum: LoanType })
  loanType: LoanType;

  @Column({ name: 'min_amount', type: 'float' })
  minAmount: number;

  @Column({ name: 'max_amount', type: 'float' })
  maxAmount: number;

  @Column({ name: 'min_tenure_months', type: 'int' })
  minTenureMonths: number;

  @Column({ name: 'max_tenure_months', type: 'int' })
  maxTenureMonths: number;

  @Column({ name: 'interest_rate', type: 'float' })
  interestRate: number;

  @Column({ name: 'processing_fee_percent', type: 'float', default: 0 })
  processingFeePercent: number;

  @Column({ name: 'processing_fee_fixed', type: 'float', default: 0 })
  processingFeeFixed: number;

  @Column({ name: 'min_cibil_score', type: 'int', default: 650 })
  minCibilScore: number;

  @Column({ name: 'is_active', default: true })
  isActive: boolean;

  @UpdateDateColumn({ name: 'last_updated' })
  lastUpdated: Date;

  @Column({ name: 'last_verified', type: 'timestamp', nullable: true })
  lastVerified: Date | null;

  @Column({ name: 'source_url', type: 'varchar', nullable: true })
  sourceUrl: string | null;

  @Column({ name: 'expires_at', type: 'timestamp', nullable: true })
  expiresAt: Date | null;
}
