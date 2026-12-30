import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { Repository } from 'typeorm';
import { ComparisonsService } from './comparisons.service';
import { SavedComparison } from './saved-comparison.entity';

describe('ComparisonsService', () => {
  let repo: {
    create: jest.Mock;
    save: jest.Mock;
    find: jest.Mock;
    findOne: jest.Mock;
    delete: jest.Mock;
  };
  let service: ComparisonsService;

  beforeEach(() => {
    repo = {
      create: jest.fn((data: Partial<SavedComparison>) => ({
        id: 'cmp-1',
        createdAt: new Date(),
        ...data,
      })),
      save: jest.fn(async (entity: SavedComparison) => entity),
      find: jest.fn(async () => []),
      findOne: jest.fn(async () => null),
      delete: jest.fn(async () => ({ affected: 1, raw: {} })),
    };
    service = new ComparisonsService(
      repo as unknown as Repository<SavedComparison>,
    );
  });

  it('creates a sanitized snapshot with a cryptographic hex shareToken', async () => {
    const saved = await service.create(
      { id: 'u1', name: 'Aarav', displayName: 'Smart Saver Aarav' },
      {
        tool: 'FD',
        title: 'My FD Plan',
        inputSummary: { Principal: '500000', NestedEvil: { bad: true } },
        resultSummary: [{ Bank: 'HDFC Bank', Rate: '7.15%' }],
      },
    );

    expect(saved.userId).toBe('u1');
    expect(saved.authorDisplayName).toBe('Smart Saver Aarav');
    expect(saved.shareToken).toMatch(/^[a-f0-9]{16}$/);
    expect(saved.inputSummary).toEqual({ Principal: '500000' });
  });

  it('strips userId when returning a public shared snapshot', async () => {
    repo.findOne.mockResolvedValue({
      id: 'cmp-1',
      userId: 'private-user-id',
      tool: 'LOANS',
      title: 'Home Loan Snapshot',
      authorDisplayName: 'EMI Ninja',
      shareToken: 'a1b2c3d4e5f60708',
      inputSummary: { Amount: '3000000' },
      resultSummary: [{ Bank: 'SBI', EMI: '28930' }],
      createdAt: new Date('2026-12-30T00:00:00Z'),
    } as SavedComparison);

    const shared = await service.getByShareToken('a1b2c3d4e5f60708');
    expect(shared.title).toBe('Home Loan Snapshot');
    expect(
      (shared as unknown as Record<string, unknown>).userId,
    ).toBeUndefined();
  });

  it('rejects malformed or missing share tokens with NotFoundException', async () => {
    await expect(service.getByShareToken('bad!token')).rejects.toThrow(
      NotFoundException,
    );
  });

  it('blocks deleting another user saved comparison', async () => {
    repo.findOne.mockResolvedValue({
      id: 'cmp-1',
      userId: 'other-user',
    } as SavedComparison);

    await expect(service.deleteForUser('u1', 'cmp-1')).rejects.toThrow(
      ForbiddenException,
    );
  });
});
