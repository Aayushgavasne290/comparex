import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CompareLoansDto } from './dto/compare-loans.dto';
import { calculateLoanEmi } from './loan-calculator';
import { LoanProduct, LoanType } from './loan-product.entity';

export interface LoanOfferItem {
  id: string;
  bankId: string;
  bankName: string;
  bankLogoPath: string | null;
  officialUrl: string | null;
  loanType: LoanType;
  interestRate: number;
  processingFee: number;
  processingFeePercent: number;
  minCibilScore: number;
  cibilEligible: boolean;
  emi: number;
  totalInterest: number;
  totalPayment: number;
  totalCost: number;
  lastUpdated: string;
}

export interface CompareLoansResponse {
  loanType: LoanType;
  amount: number;
  tenureMonths: number;
  cibilScore: number | null;
  count: number;
  offers: LoanOfferItem[];
}

@Injectable()
export class LoansService {
  constructor(
    @InjectRepository(LoanProduct)
    private readonly loanRepo: Repository<LoanProduct>,
  ) {}

  async compareLoans(query: CompareLoansDto): Promise<CompareLoansResponse> {
    const now = new Date();
    const rows = await this.loanRepo
      .createQueryBuilder('loan')
      .innerJoinAndSelect('loan.bank', 'bank')
      .where('loan.isActive = :active', { active: true })
      .andWhere('bank.isActive = :bankActive', { bankActive: true })
      .andWhere('(loan.expiresAt IS NULL OR loan.expiresAt > :now)', { now })
      .andWhere('loan.loanType = :loanType', { loanType: query.loanType })
      .andWhere('loan.minAmount <= :amount', { amount: query.amount })
      .andWhere('loan.maxAmount >= :amount', { amount: query.amount })
      .andWhere('loan.minTenureMonths <= :tenure', {
        tenure: query.tenureMonths,
      })
      .andWhere('loan.maxTenureMonths >= :tenure', {
        tenure: query.tenureMonths,
      })
      .getMany();

    const offers: LoanOfferItem[] = rows.map((row) => {
      const calc = calculateLoanEmi(
        query.amount,
        row.interestRate,
        query.tenureMonths,
        row.processingFeePercent,
        row.processingFeeFixed,
      );

      const cibilEligible =
        query.cibilScore !== undefined
          ? query.cibilScore >= row.minCibilScore
          : true;

      return {
        id: row.id,
        bankId: row.bank.id,
        bankName: row.bank.name,
        bankLogoPath: row.bank.logoPath ?? null,
        officialUrl: row.bank.officialUrl,
        loanType: row.loanType,
        interestRate: row.interestRate,
        processingFee: calc.processingFee,
        processingFeePercent: row.processingFeePercent,
        minCibilScore: row.minCibilScore,
        cibilEligible,
        emi: calc.emi,
        totalInterest: calc.totalInterest,
        totalPayment: calc.totalPayment,
        totalCost: calc.totalCost,
        lastUpdated: row.lastUpdated.toISOString(),
      };
    });

    offers.sort((a, b) => {
      if (a.totalCost !== b.totalCost) {
        return a.totalCost - b.totalCost;
      }
      return a.interestRate - b.interestRate;
    });

    return {
      loanType: query.loanType,
      amount: query.amount,
      tenureMonths: query.tenureMonths,
      cibilScore: query.cibilScore ?? null,
      count: offers.length,
      offers,
    };
  }
}
