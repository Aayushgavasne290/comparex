import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CompareLoansDto } from './dto/compare-loans.dto';
import { calculateLoanEmi } from './loan-calculator';
import { LoanProduct, LoanType } from './loan-product.entity';

export interface LoanCompareItem {
  rank: number;
  productId: string;
  bankName: string;
  officialUrl: string | null;
  loanType: LoanType;
  interestRate: number;
  processingFeePercent: number;
  principal: number;
  tenureMonths: number;
  emi: number;
  totalInterest: number;
  processingFee: number;
  totalPayment: number;
  totalCost: number;
  explanation: string;
  lastUpdated: Date;
  lastVerified: Date | null;
}

export interface LoanCompareResponse {
  optimizationMetric: string;
  lowestEmiNote: string | null;
  isSampleData: boolean;
  disclaimer: string;
  query: {
    amount: number;
    tenureMonths: number;
    loanType: LoanType;
  };
  results: LoanCompareItem[];
}

@Injectable()
export class LoansService {
  constructor(
    @InjectRepository(LoanProduct)
    private readonly loanRepository: Repository<LoanProduct>,
  ) {}

  async compare(dto: CompareLoansDto): Promise<LoanCompareResponse> {
    const products = await this.loanRepository
      .createQueryBuilder('loan')
      .leftJoinAndSelect('loan.bank', 'bank')
      .where('loan.isActive = :active', { active: true })
      .andWhere('bank.isActive = :bankActive', { bankActive: true })
      .andWhere('loan.loanType = :loanType', { loanType: dto.loanType })
      .andWhere('loan.minAmount <= :amount', { amount: dto.amount })
      .andWhere('loan.maxAmount >= :amount', { amount: dto.amount })
      .andWhere('loan.minTenureMonths <= :tenure', { tenure: dto.tenureMonths })
      .andWhere('loan.maxTenureMonths >= :tenure', { tenure: dto.tenureMonths })
      .getMany();

    const calculated = products.map((product) => ({
      product,
      ...calculateLoanEmi(
        dto.amount,
        product.interestRate,
        dto.tenureMonths,
        product.processingFeePercent,
      ),
    }));

    calculated.sort((a, b) => {
      if (a.totalCost !== b.totalCost) {
        return a.totalCost - b.totalCost;
      }
      if (a.emi !== b.emi) {
        return a.emi - b.emi;
      }
      return a.product.bank.name.localeCompare(b.product.bank.name);
    });

    const bestCost = calculated[0]?.totalCost ?? 0;
    const secondCost = calculated[1]?.totalCost ?? bestCost;

    let lowestEmiNote: string | null = null;
    if (calculated.length > 1) {
      const lowestEmiEntry = [...calculated].sort((a, b) => a.emi - b.emi)[0];
      const topEntry = calculated[0];
      if (
        lowestEmiEntry.product.id !== topEntry.product.id &&
        lowestEmiEntry.emi < topEntry.emi
      ) {
        const savings = Number(
          (lowestEmiEntry.totalCost - topEntry.totalCost).toFixed(2),
        );
        lowestEmiNote = `${lowestEmiEntry.product.bank.name} offers a lower monthly EMI (₹${lowestEmiEntry.emi.toLocaleString('en-IN')}), but ${topEntry.product.bank.name} has the lowest total cost, saving ₹${savings.toLocaleString('en-IN')} overall after fees.`;
      }
    }

    const results: LoanCompareItem[] = calculated.map((entry, index) => {
      const rank = index + 1;
      const explanation = this.buildExplanation(
        rank,
        calculated.length,
        entry.totalCost,
        entry.emi,
        entry.processingFee,
        bestCost,
        secondCost,
      );

      return {
        rank,
        productId: entry.product.id,
        bankName: entry.product.bank.name,
        officialUrl: entry.product.bank.officialUrl,
        loanType: entry.product.loanType,
        interestRate: entry.product.interestRate,
        processingFeePercent: entry.product.processingFeePercent,
        principal: dto.amount,
        tenureMonths: dto.tenureMonths,
        emi: entry.emi,
        totalInterest: entry.totalInterest,
        processingFee: entry.processingFee,
        totalPayment: entry.totalPayment,
        totalCost: entry.totalCost,
        explanation,
        lastUpdated: entry.product.lastUpdated,
        lastVerified: entry.product.lastVerified,
      };
    });

    return {
      optimizationMetric: 'Lowest Total Cost (Principal + Interest + Processing Fee)',
      lowestEmiNote,
      isSampleData: true,
      disclaimer:
        'Illustrative sample data only — estimates are not guaranteed loan offers.',
      query: {
        amount: dto.amount,
        tenureMonths: dto.tenureMonths,
        loanType: dto.loanType,
      },
      results,
    };
  }

  private buildExplanation(
    rank: number,
    totalResults: number,
    totalCost: number,
    emi: number,
    processingFee: number,
    bestCost: number,
    secondCost: number,
  ): string {
    if (rank === 1) {
      if (totalResults === 1) {
        return `Only matching offer: ₹${totalCost.toLocaleString('en-IN')} total cost (EMI ₹${emi.toLocaleString('en-IN')}, fee ₹${processingFee.toLocaleString('en-IN')}).`;
      }
      const savings = Number((secondCost - bestCost).toFixed(2));
      return `Lowest total cost of ₹${totalCost.toLocaleString('en-IN')} (saves ₹${savings.toLocaleString('en-IN')} vs #2).`;
    }

    const extra = Number((totalCost - bestCost).toFixed(2));
    return `Ranks #${rank} — costs ₹${extra.toLocaleString('en-IN')} more overall than #1.`;
  }
}
