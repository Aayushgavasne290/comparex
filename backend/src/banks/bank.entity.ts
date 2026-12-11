import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('banks')
export class Bank {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  name: string;

  @Column({ name: 'official_url', type: 'varchar', nullable: true })
  officialUrl: string | null;

  @Column({ name: 'is_active', default: true })
  isActive: boolean;
}
