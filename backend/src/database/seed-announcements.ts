import { NestFactory } from '@nestjs/core';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  Announcement,
  AnnouncementType,
} from '../announcements/announcement.entity';
import { AppModule } from '../app.module';

interface SampleAnnouncementSeed {
  title: string;
  message: string;
  type: AnnouncementType;
  isActive: boolean;
  daysOffsetStart: number;
  daysOffsetEnd: number;
}

const SAMPLE_ANNOUNCEMENTS: SampleAnnouncementSeed[] = [
  {
    title: 'Sample: FD rates reviewed',
    message:
      'Sample announcement: Quarterly FD slabs for leading banks and NBFCs have been refreshed.',
    type: AnnouncementType.INFO,
    isActive: true,
    daysOffsetStart: -1,
    daysOffsetEnd: 30,
  },
  {
    title: 'Sample: Credit Card Benefit Matcher live',
    message:
      'Sample announcement: Compare annual rewards, two-card combos, and fee break-even on the Cards page.',
    type: AnnouncementType.NEW,
    isActive: true,
    daysOffsetStart: -2,
    daysOffsetEnd: 30,
  },
  {
    title: 'Sample: Scheduled maintenance window',
    message:
      'Sample announcement: Rate sync jobs run every Sunday at 02:00 IST with minimal downtime.',
    type: AnnouncementType.WARNING,
    isActive: true,
    daysOffsetStart: -3,
    daysOffsetEnd: 14,
  },
];

async function seedAnnouncements(): Promise<void> {
  const app = await NestFactory.createApplicationContext(AppModule);

  try {
    const repo = app.get<Repository<Announcement>>(
      getRepositoryToken(Announcement),
    );

    const now = Date.now();
    let inserted = 0;

    for (const item of SAMPLE_ANNOUNCEMENTS) {
      const existing = await repo.findOne({ where: { title: item.title } });
      if (!existing) {
        await repo.save(
          repo.create({
            title: item.title,
            message: item.message,
            type: item.type,
            isActive: item.isActive,
            startsAt: new Date(now + item.daysOffsetStart * 86400000),
            endsAt: new Date(now + item.daysOffsetEnd * 86400000),
          }),
        );
        inserted += 1;
      }
    }

    console.log(`Seeded ${inserted} sample announcements.`);
  } finally {
    await app.close();
  }
}

seedAnnouncements().catch((error) => {
  console.error('Failed to seed sample announcements:', error);
  process.exit(1);
});
