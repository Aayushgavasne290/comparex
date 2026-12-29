import { Column, Entity, PrimaryColumn, UpdateDateColumn } from 'typeorm';
import { HOME_VERIFIED_TEXT_SETTING_KEY } from './site-config.types';

export { HOME_VERIFIED_TEXT_SETTING_KEY };

@Entity({ name: 'site_settings' })
export class SiteSetting {
  @PrimaryColumn({ type: 'varchar', length: 64 })
  key: string;

  @Column({ type: 'text', nullable: true })
  value: string | null;

  @Column({ name: 'updated_by', type: 'varchar', length: 255, nullable: true })
  updatedBy: string | null;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
