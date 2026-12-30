import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import * as crypto from 'crypto';
import { Repository } from 'typeorm';
import { SafeUser } from '../users/user.entity';
import { SaveComparisonDto } from './dto/save-comparison.dto';
import { SavedComparison } from './saved-comparison.entity';

export interface PublicSharedComparison {
  shareToken: string;
  tool: SavedComparison['tool'];
  title: string;
  authorDisplayName: string | null;
  inputSummary: SavedComparison['inputSummary'];
  resultSummary: SavedComparison['resultSummary'];
  createdAt: Date;
}

function sanitizeFlatRecord(
  obj: Record<string, unknown>,
): Record<string, string | number | boolean | null> {
  const clean: Record<string, string | number | boolean | null> = {};
  const entries = Object.entries(obj).slice(0, 20);
  for (const [rawKey, val] of entries) {
    const key = rawKey.trim().slice(0, 48);
    if (!key) continue;
    if (
      typeof val === 'string' ||
      typeof val === 'number' ||
      typeof val === 'boolean' ||
      val === null
    ) {
      if (typeof val === 'number' && !Number.isFinite(val)) {
        clean[key] = null;
      } else if (typeof val === 'string') {
        clean[key] = val.trim().slice(0, 140);
      } else {
        clean[key] = val;
      }
    }
  }
  return clean;
}

@Injectable()
export class ComparisonsService {
  constructor(
    @InjectRepository(SavedComparison)
    private readonly savedRepo: Repository<SavedComparison>,
  ) {}

  async create(
    user: Pick<SafeUser, 'id' | 'name' | 'displayName'>,
    dto: SaveComparisonDto,
  ): Promise<SavedComparison> {
    const sanitizedInputs = sanitizeFlatRecord(dto.inputSummary);
    const sanitizedResults = dto.resultSummary
      .map((item) => sanitizeFlatRecord(item))
      .filter((item) => Object.keys(item).length > 0);

    if (sanitizedResults.length === 0) {
      throw new BadRequestException(
        'Include at least one comparison result item.',
      );
    }

    const shareToken = crypto.randomBytes(8).toString('hex');
    const authorDisplayName = (user.displayName?.trim() || user.name).slice(
      0,
      40,
    );

    const entity = this.savedRepo.create({
      userId: user.id,
      tool: dto.tool,
      title: dto.title.trim().slice(0, 120),
      authorDisplayName,
      shareToken,
      inputSummary: sanitizedInputs,
      resultSummary: sanitizedResults,
    });

    return this.savedRepo.save(entity);
  }

  async listForUser(userId: string): Promise<SavedComparison[]> {
    return this.savedRepo.find({
      where: { userId },
      order: { createdAt: 'DESC' },
      take: 30,
    });
  }

  async deleteForUser(
    userId: string,
    id: string,
  ): Promise<{ deleted: boolean }> {
    const existing = await this.savedRepo.findOne({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Saved comparison not found.');
    }
    if (existing.userId !== userId) {
      throw new ForbiddenException(
        'You can only delete your own saved comparisons.',
      );
    }
    await this.savedRepo.delete({ id });
    return { deleted: true };
  }

  async getByShareToken(shareToken: string): Promise<PublicSharedComparison> {
    const cleaned = shareToken.trim();
    if (!/^[a-f0-9]{12,32}$/i.test(cleaned)) {
      throw new NotFoundException('Shared comparison not found.');
    }

    const item = await this.savedRepo.findOne({
      where: { shareToken: cleaned },
    });
    if (!item) {
      throw new NotFoundException('Shared comparison not found.');
    }

    return {
      shareToken: item.shareToken,
      tool: item.tool,
      title: item.title,
      authorDisplayName: item.authorDisplayName,
      inputSummary: item.inputSummary,
      resultSummary: item.resultSummary,
      createdAt: item.createdAt,
    };
  }
}
