import { BadRequestException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { Announcement, AnnouncementType } from './announcement.entity';
import {
  AnnouncementsService,
  isAnnouncementInWindow,
} from './announcements.service';
import { CreateAnnouncementDto } from './dto/announcement.dto';

describe('AnnouncementsService & validation', () => {
  const mockGetMany = jest.fn();
  const mockQueryBuilder = {
    where: jest.fn().mockReturnThis(),
    andWhere: jest.fn().mockReturnThis(),
    orderBy: jest.fn().mockReturnThis(),
    take: jest.fn().mockReturnThis(),
    getMany: mockGetMany,
  };

  const mockRepo = {
    createQueryBuilder: jest.fn(() => mockQueryBuilder),
    find: jest.fn(),
    findOne: jest.fn(),
    create: jest.fn((data) => data),
    save: jest.fn(async (data) => data),
    remove: jest.fn(),
  };

  let service: AnnouncementsService;

  beforeEach(async () => {
    jest.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        AnnouncementsService,
        { provide: getRepositoryToken(Announcement), useValue: mockRepo },
      ],
    }).compile();

    service = moduleRef.get(AnnouncementsService);
  });

  describe('active-window filter', () => {
    const now = new Date('2026-12-23T12:00:00.000Z');

    it('accepts active announcements inside their start/end window or with open dates', () => {
      expect(
        isAnnouncementInWindow(
          {
            isActive: true,
            startsAt: new Date('2026-12-22T00:00:00.000Z'),
            endsAt: new Date('2026-12-25T00:00:00.000Z'),
          },
          now,
        ),
      ).toBe(true);

      expect(
        isAnnouncementInWindow(
          { isActive: true, startsAt: null, endsAt: null },
          now,
        ),
      ).toBe(true);
    });

    it('rejects announcements before start, after end, or inactive', () => {
      expect(
        isAnnouncementInWindow(
          {
            isActive: true,
            startsAt: new Date('2026-12-24T00:00:00.000Z'),
            endsAt: null,
          },
          now,
        ),
      ).toBe(false);

      expect(
        isAnnouncementInWindow(
          {
            isActive: true,
            startsAt: null,
            endsAt: new Date('2026-12-23T11:59:59.000Z'),
          },
          now,
        ),
      ).toBe(false);

      expect(
        isAnnouncementInWindow(
          { isActive: false, startsAt: null, endsAt: null },
          now,
        ),
      ).toBe(false);
    });

    it('findActive filters out out-of-window rows and caps results at 10', async () => {
      const validRows = Array.from({ length: 12 }, (_, idx) => ({
        id: `a-${idx}`,
        title: `Valid ${idx}`,
        message: 'Sample announcement message',
        type: AnnouncementType.INFO,
        isActive: true,
        startsAt: null as Date | null,
        endsAt: null as Date | null,
        createdAt: now,
      }));
      validRows.unshift({
        id: 'future',
        title: 'Future',
        message: 'Not started yet',
        type: AnnouncementType.INFO,
        isActive: true,
        startsAt: new Date('2026-12-25T00:00:00.000Z'),
        endsAt: null,
        createdAt: now,
      });

      mockGetMany.mockResolvedValue(validRows);
      const result = await service.findActive(now);

      expect(result).toHaveLength(10);
      expect(result.some((item) => item.id === 'future')).toBe(false);
    });
  });

  describe('DTO & window validation', () => {
    it('rejects endsAt before or equal to startsAt in service.create', async () => {
      await expect(
        service.create({
          title: 'Rate notice',
          message: 'Sample notice body for test',
          type: AnnouncementType.WARNING,
          startsAt: '2026-12-24T10:00:00.000Z',
          endsAt: '2026-12-23T10:00:00.000Z',
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('validates title length, message length, type enum, and date order via class-validator', async () => {
      const validDto = plainToInstance(CreateAnnouncementDto, {
        title: '  FD rates updated  ',
        message: '  Sample: leading bank FD rates reviewed this week.  ',
        type: AnnouncementType.NEW,
        startsAt: '2026-12-23T00:00:00.000Z',
        endsAt: '2026-12-30T00:00:00.000Z',
      });
      expect(await validate(validDto)).toHaveLength(0);

      const invalidDto = plainToInstance(CreateAnnouncementDto, {
        title: 'Hi',
        message: 'Test',
        type: 'INVALID_TYPE',
        startsAt: '2026-12-25T00:00:00.000Z',
        endsAt: '2026-12-24T00:00:00.000Z',
      });
      const errors = await validate(invalidDto);
      expect(errors.length).toBeGreaterThanOrEqual(4);
    });
  });
});
