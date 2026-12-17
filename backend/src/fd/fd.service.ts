import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CompareFdDto } from './dto/compare-fd.dto';
import { calculateFdMaturity } from './fd-calculator';
import { CustomerCategory, FdProduct } from './fd-product.entity';

export interface FdCompareItem {
  rank: number;
  productId: string;
  bankName: string;
  officialUrl: string | null;
  category: CustomerCategory;
  interestRate: number;
  compoundingPerYear: number;
  minTenureMonths: number;
  maxTenureMonths: number;
  principal: number;
  tenureMonths: number;
  maturityAmount: number;
  interestEarned: number;
  explanation: string;
  lastUpdated: Date;
  lastVerified: Date | null;
}

export interface FdCompareResponse {
  optimizationMetric: string;
  isSampleData: boolean;
  disclaimer: string;
  query: {
    amount: number;
    tenureMonths: number;
    category: CustomerCategory;
  };
  results: FdCompareItem[];
}

@Injectable()
export class FdService {
  constructor(
    @InjectRepository(FdProduct)
    private readonly fdRepository: Repository<FdProduct>,
  ) {}

  async compare(dto: CompareFdDto): Promise<FdCompareResponse> {
    const products = await this.fdRepository
      .createQueryBuilder('fd')
      .leftJoinAndSelect('fd.bank', 'bank')
      .where('fd.isActive = :active', { active: true })
      .andWhere('bank.isActive = :bankActive', { bankActive: true })
      .andWhere('fd.category = :category', { category: dto.category })
      .andWhere('fd.minTenureMonths <= :tenure', { tenure: dto.tenureMonths })
      .andWhere('fd.maxTenureMonths >= :tenure', { tenure: dto.tenureMonths })
      .getMany();

    const calculated = products.map((product) => {
      const { maturityAmount, interestEarned } = calculateFdMaturity(
        dto.amount,
        product.interestRate,
        dto.tenureMonths,
        product.compoundingPerYear,
      );

      return { product, maturityAmount, interestEarned };
    });

    calculated.sort((a, b) => {
      if (b.maturityAmount !== a.maturityAmount) {
        return b.maturityAmount - a.maturityAmount;
      }
      if (b.product.interestRate !== a.product.interestRate) {
        return b.product.interestRate - a.product.interestRate;
      }
      return a.product.bank.name.localeCompare(b.product.bank.name);
    });

    const topMaturity = calculated[0]?.maturityAmount ?? 0;
    const secondMaturity = calculated[1]?.maturityAmount ?? topMaturity;

    const results: FdCompareItem[] = calculated.map((entry, index) => {
      const rank = index + 1;
      const explanation = this.buildExplanation(
        rank,
        calculated.length,
        entry.maturityAmount,
        entry.product.interestRate,
        entry.product.compoundingPerYear,
        topMaturity,
        secondMaturity,
      );

      return {
        rank,
        productId: entry.product.id,
        bankName: entry.product.bank.name,
        officialUrl: entry.product.bank.officialUrl,
        category: entry.product.category,
        interestRate: entry.product.interestRate,
        compoundingPerYear: entry.product.compoundingPerYear,
        minTenureMonths: entry.product.minTenureMonths,
        maxTenureMonths: entry.product.maxTenureMonths,
        principal: dto.amount,
        tenureMonths: dto.tenureMonths,
        maturityAmount: entry.maturityAmount,
        interestEarned: entry.interestEarned,
        explanation,
        lastUpdated: entry.product.lastUpdated,
        lastVerified: entry.product.lastVerified,
      };
    });

    return {
      optimizationMetric: 'Highest Maturity Amount (INR)',
      isSampleData: true,
      disclaimer:
        'Illustrative sample data only — estimates are not guaranteed bank offers.',
      query: {
        amount: dto.amount,
        tenureMonths: dto.tenureMonths,
        category: dto.category,
      },
      results,
    };
  }

  private buildExplanation(
    rank: number,
    totalResults: number,
    maturityAmount: number,
    interestRate: number,
    compoundingPerYear: number,
    topMaturity: number,
    secondMaturity: number,
  ): string {
    if (rank === 1) {
      if (totalResults === 1) {
        return `Top match at ${interestRate}% p.a. (${compoundingPerYear}x/yr compounding) yielding ₹${maturityAmount.toLocaleString('en-IN')}.`;
      }
      const lead = Number((topMaturity - secondMaturity).toFixed(2));
      return `Highest maturity of ₹${maturityAmount.toLocaleString('en-IN')} at ${interestRate}% p.a. (${compoundingPerYear}x/yr) — ₹${lead.toLocaleString('en-IN')} ahead of #2.`;
    }

    const gap = Number((topMaturity - maturityAmount).toFixed(2));
    return `Ranks #${rank} at ${interestRate}% p.a. (${compoundingPerYear}x/yr) — ₹${gap.toLocaleString('en-IN')} lower maturity than #1.`;
  }
}
