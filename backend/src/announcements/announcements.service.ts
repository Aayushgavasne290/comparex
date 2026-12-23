import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Announcement } from './announcement.entity';
import {
  CreateAnnouncementDto,
  UpdateAnnouncementDto,
} from './dto/announcement.dto';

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

function parseOptionalDate(
  value: string | null | undefined,
  fallback: Date | null = null,
): Date | null {
  if (value === undefined) {
    return fallback;
  }
  if (value === null || value === '') {
    return null;
  }
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    throw new BadRequestException('Invalid date format');
  }
  return parsed;
}

function assertValidWindow(startsAt: Date | null, endsAt: Date | null): void {
  if (startsAt && endsAt && endsAt.getTime() <= startsAt.getTime()) {
    throw new BadRequestException('endsAt must be after startsAt');
  }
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

  async findAll(): Promise<Announcement[]> {
    return this.announcementRepo.find({
      order: { createdAt: 'DESC' },
    });
  }

  async create(dto: CreateAnnouncementDto): Promise<Announcement> {
    const startsAt = parseOptionalDate(dto.startsAt, null);
    const endsAt = parseOptionalDate(dto.endsAt, null);
    assertValidWindow(startsAt, endsAt);

    const record = this.announcementRepo.create({
      title: dto.title.trim(),
      message: dto.message.trim(),
      type: dto.type,
      isActive: dto.isActive ?? true,
      startsAt,
      endsAt,
    });

    return this.announcementRepo.save(record);
  }

  async update(id: string, dto: UpdateAnnouncementDto): Promise<Announcement> {
    const existing = await this.announcementRepo.findOne({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Announcement not found');
    }

    const startsAt = parseOptionalDate(dto.startsAt, existing.startsAt);
    const endsAt = parseOptionalDate(dto.endsAt, existing.endsAt);
    assertValidWindow(startsAt, endsAt);

    if (dto.title !== undefined) {
      existing.title = dto.title.trim();
    }
    if (dto.message !== undefined) {
      existing.message = dto.message.trim();
    }
    if (dto.type !== undefined) {
      existing.type = dto.type;
    }
    if (dto.isActive !== undefined) {
      existing.isActive = dto.isActive;
    }
    existing.startsAt = startsAt;
    existing.endsAt = endsAt;

    return this.announcementRepo.save(existing);
  }

  async remove(id: string): Promise<{ message: string }> {
    const existing = await this.announcementRepo.findOne({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Announcement not found');
    }
    await this.announcementRepo.remove(existing);
    return { message: 'Announcement deleted' };
  }
}
