import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Announcement } from './announcement.entity';

export function isAnnouncementInWindow(
  announcement: Pick<Announcement, 'isActive' | 'startsAt' | 'endsAt'>,
  now: Date = new Date(),
): boolean {
  if (!announcement.isActive) {
    return false;
  }
  if (announcement.startsAt && announcement.startsAt.getTime() > now.getTime()) {
    return false;
  }
  if (announcement.endsAt && announcement.endsAt.getTime() < now.getTime()) {
    return false;
  }
  return true;
}

@Injectable()
export class AnnouncementsService {
  constructor(
    @InjectRepository(Announcement)
    private readonly announcementRepo: Repository<Announcement>,
  ) {}

  async findActive(now: Date = new Date()): Promise<Announcement[]> {
    const rows = await this.announcementRepo
      .createQueryBuilder('announcement')
      .where('announcement.isActive = :active', { active: true })
      .andWhere(
        '(announcement.startsAt IS NULL OR announcement.startsAt <= :now)',
        { now },
      )
      .andWhere(
        '(announcement.endsAt IS NULL OR announcement.endsAt >= :now)',
        { now },
      )
      .orderBy('announcement.createdAt', 'DESC')
      .take(10)
      .getMany();

    return rows.filter((item) => isAnnouncementInWindow(item, now)).slice(0, 10);
  }
}
