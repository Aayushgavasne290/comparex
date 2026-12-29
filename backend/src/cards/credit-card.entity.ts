import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Bank } from '../banks/bank.entity';

@Entity('credit_cards')
export class CreditCard {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Bank, { eager: true })
  @JoinColumn({ name: 'bank_id' })
  bank: Bank;

  @Column({ name: 'card_name' })
  cardName: string;

  @Column({ name: 'tier_label', default: 'SIGNATURE' })
  tierLabel: string;

  @Column({ name: 'card_theme', default: 'navy' })
  cardTheme: string;

  @Column({ name: 'best_reward_label' })
  bestRewardLabel: string;

  @Column({ name: 'reward_rate_display' })
  rewardRateDisplay: string;

  @Column({ name: 'max_cashback_rate', type: 'float' })
  maxCashbackRate: number;

  @Column({ name: 'annual_fee', type: 'float', default: 0 })
  annualFee: number;

  @Column({ name: 'food_rate', type: 'float', default: 0 })
  foodRate: number;

  @Column({ name: 'fuel_rate', type: 'float', default: 0 })
  fuelRate: number;

  @Column({ name: 'shopping_rate', type: 'float', default: 0 })
  shoppingRate: number;

  @Column({ name: 'travel_rate', type: 'float', default: 0 })
  travelRate: number;

  @Column({ name: 'other_rate', type: 'float', default: 0 })
  otherRate: number;

  @Column({ name: 'monthly_reward_cap', type: 'float', nullable: true })
  monthlyRewardCap: number | null;

  @Column({ name: 'food_reward_cap', type: 'float', nullable: true })
  foodRewardCap: number | null;

  @Column({ name: 'fuel_reward_cap', type: 'float', nullable: true })
  fuelRewardCap: number | null;

  @Column({ name: 'shopping_reward_cap', type: 'float', nullable: true })
  shoppingRewardCap: number | null;

  @Column({ name: 'travel_reward_cap', type: 'float', nullable: true })
  travelRewardCap: number | null;

  @Column({ name: 'other_reward_cap', type: 'float', nullable: true })
  otherRewardCap: number | null;

  @Column({ name: 'min_cibil_score', type: 'int', default: 700 })
  minCibilScore: number;

  @Column({ name: 'official_url', type: 'varchar', nullable: true })
  officialUrl: string | null;

  @Column({ name: 'card_image_url', type: 'varchar', length: 255, nullable: true })
  cardImageUrl: string | null;

  @Column({ type: 'text', nullable: true })
  conditions: string | null;

  @Column({ name: 'source_url', type: 'varchar', nullable: true })
  sourceUrl: string | null;

  @Column({ name: 'is_active', default: true })
  isActive: boolean;

  @UpdateDateColumn({ name: 'last_updated' })
  lastUpdated: Date;

  @Column({ name: 'last_verified', type: 'timestamp', nullable: true })
  lastVerified: Date | null;

  @Column({ name: 'expires_at', type: 'timestamp', nullable: true })
  expiresAt: Date | null;
}
