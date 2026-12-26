import {
  Column,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

export enum BankInstitutionType {
  PUBLIC_BANK = 'PUBLIC_BANK',
  PRIVATE_BANK = 'PRIVATE_BANK',
  NBFC = 'NBFC',
}

@Entity('banks')
export class Bank {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  name: string;

  @Column({ name: 'short_name', type: 'varchar', length: 80, nullable: true })
  shortName: string | null;

  @Column({
    name: 'institution_type',
    type: 'enum',
    enum: BankInstitutionType,
    default: BankInstitutionType.PRIVATE_BANK,
  })
  institutionType: BankInstitutionType;

  @Column({ name: 'rating_label', type: 'varchar', length: 80, nullable: true })
  ratingLabel: string | null;

  @Column({ name: 'logo_path', type: 'varchar', length: 255, nullable: true })
  logoPath: string | null;

  @Column({ name: 'official_url', type: 'varchar', nullable: true })
  officialUrl: string | null;

  @Column({ name: 'source_url', type: 'varchar', nullable: true })
  sourceUrl: string | null;

  @Column({ name: 'is_active', default: true })
  isActive: boolean;

  @UpdateDateColumn({ name: 'last_updated' })
  lastUpdated: Date;

  @Column({ name: 'last_verified', type: 'timestamp', nullable: true })
  lastVerified: Date | null;
}
