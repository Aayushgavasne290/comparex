import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BankInstitutionType } from '../banks/bank.entity';
import { CustomerCategory, FdProduct } from './fd-product.entity';

export interface FdSlabItem {
  minMonths: number;
  maxMonths: number;
  label: string;
  regularRate: number;
  seniorRate: number;
}

export interface FdInstitutionItem {
  id: string;
  name: string;
  shortName: string;
  type: BankInstitutionType;
  logoPath: string;
  officialUrl: string;
  ratingLabel: string;
  compoundingPerYear: number;
  lastUpdated: string;
  slabs: FdSlabItem[];
}

export interface FdInstitutionsResponse {
  totalStoredProducts: number;
  institutions: FdInstitutionItem[];
}

function formatMonthYear(date: Date): string {
  return date.toLocaleDateString('en-IN', {
    month: 'short',
    year: 'numeric',
  });
}

function formatDefaultSlabLabel(minMonths: number, maxMonths: number): string {
  if (minMonths >= 24 && minMonths % 12 === 0 && maxMonths % 12 === 0) {
    return `${minMonths / 12}–${maxMonths / 12} years`;
  }
  return `${minMonths}–${maxMonths} months`;
}

function inferLogoPath(bankName: string): string {
  const lower = bankName.toLowerCase();
  if (lower.includes('shriram')) return '/logos/shriram.svg';
  if (lower.includes('bajaj')) return '/logos/bajaj.svg';
  if (lower.includes('idfc')) return '/logos/idfc.svg';
  if (lower.includes('bandhan')) return '/logos/bandhan.svg';
  if (lower.includes('yes')) return '/logos/yes.svg';
  if (lower.includes('indusind')) return '/logos/indusind.svg';
  if (lower.includes('rbl')) return '/logos/rbl.svg';
  if (lower.includes('kotak')) return '/logos/kotak.svg';
  if (lower.includes('hdfc')) return '/logos/hdfc.svg';
  if (lower.includes('icici')) return '/logos/icici.svg';
  if (lower.includes('axis')) return '/logos/axis.svg';
  if (lower.includes('federal')) return '/logos/federal.svg';
  if (lower.includes('baroda') || lower === 'bob') return '/logos/bob.svg';
  if (lower.includes('punjab') || lower === 'pnb') return '/logos/pnb.svg';
  if (lower.includes('canara')) return '/logos/canara.svg';
  if (lower.includes('union')) return '/logos/union.svg';
  if (lower.includes('state bank') || lower === 'sbi') return '/logos/sbi.svg';
  return '';
}

@Injectable()
export class FdService {
  constructor(
    @InjectRepository(FdProduct)
    private readonly fdRepo: Repository<FdProduct>,
  ) {}

  async getActiveInstitutions(now: Date = new Date()): Promise<FdInstitutionsResponse> {
    const totalStoredProducts = await this.fdRepo.count();

    const rows = await this.fdRepo
      .createQueryBuilder('fd')
      .innerJoinAndSelect('fd.bank', 'bank')
      .where('fd.isActive = :active', { active: true })
      .andWhere('bank.isActive = :bankActive', { bankActive: true })
      .andWhere('(fd.expiresAt IS NULL OR fd.expiresAt > :now)', { now })
      .orderBy('bank.name', 'ASC')
      .addOrderBy('fd.minTenureMonths', 'ASC')
      .addOrderBy('fd.maxTenureMonths', 'ASC')
      .getMany();

    const byBank = new Map<
      string,
      {
        institution: Omit<FdInstitutionItem, 'slabs'> & { latestDate: Date };
        slabs: Map<string, FdSlabItem>;
      }
    >();

    for (const row of rows) {
      const bank = row.bank;
      let entry = byBank.get(bank.id);
      if (!entry) {
        const instType = bank.institutionType ?? BankInstitutionType.PRIVATE_BANK;
        entry = {
          institution: {
            id: bank.id,
            name: bank.name,
            shortName: bank.shortName || bank.name,
            type: instType,
            logoPath: bank.logoPath ?? inferLogoPath(bank.name),
            officialUrl: bank.officialUrl ?? '#',
            ratingLabel:
              bank.ratingLabel ||
              (instType === BankInstitutionType.NBFC ? 'NBFC FD' : 'DICGC Insured'),
            compoundingPerYear: row.compoundingPerYear || 4,
            lastUpdated: formatMonthYear(row.lastUpdated),
            latestDate: row.lastUpdated,
          },
          slabs: new Map<string, FdSlabItem>(),
        };
        byBank.set(bank.id, entry);
      }

      if (row.lastUpdated > entry.institution.latestDate) {
        entry.institution.latestDate = row.lastUpdated;
        entry.institution.lastUpdated = formatMonthYear(row.lastUpdated);
      }

      const slabKey = `${row.minTenureMonths}-${row.maxTenureMonths}`;
      const existingSlab = entry.slabs.get(slabKey) ?? {
        minMonths: row.minTenureMonths,
        maxMonths: row.maxTenureMonths,
        label:
          row.slabLabel ||
          formatDefaultSlabLabel(row.minTenureMonths, row.maxTenureMonths),
        regularRate: row.interestRate,
        seniorRate: row.interestRate,
      };

      if (row.slabLabel) {
        existingSlab.label = row.slabLabel;
      }
      if (row.category === CustomerCategory.REGULAR) {
        existingSlab.regularRate = row.interestRate;
      } else if (row.category === CustomerCategory.SENIOR) {
        existingSlab.seniorRate = row.interestRate;
      }
      entry.slabs.set(slabKey, existingSlab);
    }

    const institutions: FdInstitutionItem[] = Array.from(byBank.values()).map(
      ({ institution, slabs }) => ({
        id: institution.id,
        name: institution.name,
        shortName: institution.shortName,
        type: institution.type,
        logoPath: institution.logoPath,
        officialUrl: institution.officialUrl,
        ratingLabel: institution.ratingLabel,
        compoundingPerYear: institution.compoundingPerYear,
        lastUpdated: institution.lastUpdated,
        slabs: Array.from(slabs.values()).sort(
          (a, b) => a.minMonths - b.minMonths,
        ),
      }),
    );

    return {
      totalStoredProducts,
      institutions,
    };
  }
}
