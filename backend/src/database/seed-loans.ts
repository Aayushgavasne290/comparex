import { NestFactory } from '@nestjs/core';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AppModule } from '../app.module';
import { Bank } from '../banks/bank.entity';
import { LoanProduct, LoanType } from '../loans/loan-product.entity';

interface SeedBank {
  name: string;
  officialUrl: string;
}

interface SeedLoanRow {
  bankName: string;
  loanType: LoanType;
  minAmount: number;
  maxAmount: number;
  minTenureMonths: number;
  maxTenureMonths: number;
  interestRate: number;
  processingFeePercent: number;
  processingFeeFixed: number;
  minCibilScore: number;
}

const SEED_BANKS: SeedBank[] = [
  { name: 'Bajaj Finance', officialUrl: 'https://www.bajajfinserv.in/home-loan' },
  { name: 'State Bank of India', officialUrl: 'https://homeloans.sbi' },
  { name: 'Bank of Baroda', officialUrl: 'https://www.bankofbaroda.in/personal-banking/loans/home-loan' },
  { name: 'HDFC Bank', officialUrl: 'https://www.hdfcbank.com/personal/borrow/popular-loans/home-loan' },
  { name: 'ICICI Bank', officialUrl: 'https://www.icicibank.com/personal-banking/loans/home-loan' },
  { name: 'Axis Bank', officialUrl: 'https://www.axisbank.com/retail/loans/home-loan' },
];

const SEED_LOANS: SeedLoanRow[] = [
  { bankName: 'Bajaj Finance', loanType: LoanType.HOME, minAmount: 100000, maxAmount: 50000000, minTenureMonths: 12, maxTenureMonths: 360, interestRate: 8.15, processingFeePercent: 0, processingFeeFixed: 12000, minCibilScore: 720 },
  { bankName: 'State Bank of India', loanType: LoanType.HOME, minAmount: 100000, maxAmount: 50000000, minTenureMonths: 12, maxTenureMonths: 360, interestRate: 8.35, processingFeePercent: 0, processingFeeFixed: 10500, minCibilScore: 700 },
  { bankName: 'Bank of Baroda', loanType: LoanType.HOME, minAmount: 100000, maxAmount: 50000000, minTenureMonths: 12, maxTenureMonths: 360, interestRate: 8.4, processingFeePercent: 0, processingFeeFixed: 12000, minCibilScore: 700 },
  { bankName: 'HDFC Bank', loanType: LoanType.HOME, minAmount: 100000, maxAmount: 50000000, minTenureMonths: 12, maxTenureMonths: 360, interestRate: 8.5, processingFeePercent: 0, processingFeeFixed: 15000, minCibilScore: 730 },
  { bankName: 'ICICI Bank', loanType: LoanType.HOME, minAmount: 100000, maxAmount: 50000000, minTenureMonths: 12, maxTenureMonths: 360, interestRate: 8.65, processingFeePercent: 0, processingFeeFixed: 15000, minCibilScore: 720 },

  { bankName: 'State Bank of India', loanType: LoanType.CAR, minAmount: 100000, maxAmount: 15000000, minTenureMonths: 12, maxTenureMonths: 84, interestRate: 8.75, processingFeePercent: 0, processingFeeFixed: 3500, minCibilScore: 680 },
  { bankName: 'Bank of Baroda', loanType: LoanType.CAR, minAmount: 100000, maxAmount: 15000000, minTenureMonths: 12, maxTenureMonths: 84, interestRate: 8.85, processingFeePercent: 0, processingFeeFixed: 4000, minCibilScore: 690 },
  { bankName: 'HDFC Bank', loanType: LoanType.CAR, minAmount: 100000, maxAmount: 15000000, minTenureMonths: 12, maxTenureMonths: 84, interestRate: 8.95, processingFeePercent: 0.5, processingFeeFixed: 0, minCibilScore: 710 },
  { bankName: 'ICICI Bank', loanType: LoanType.CAR, minAmount: 100000, maxAmount: 15000000, minTenureMonths: 12, maxTenureMonths: 84, interestRate: 9.1, processingFeePercent: 0.5, processingFeeFixed: 0, minCibilScore: 700 },
  { bankName: 'Axis Bank', loanType: LoanType.CAR, minAmount: 100000, maxAmount: 15000000, minTenureMonths: 12, maxTenureMonths: 84, interestRate: 9.25, processingFeePercent: 0.6, processingFeeFixed: 0, minCibilScore: 700 },

  { bankName: 'HDFC Bank', loanType: LoanType.PERSONAL, minAmount: 50000, maxAmount: 5000000, minTenureMonths: 12, maxTenureMonths: 72, interestRate: 10.65, processingFeePercent: 1.25, processingFeeFixed: 0, minCibilScore: 730 },
  { bankName: 'ICICI Bank', loanType: LoanType.PERSONAL, minAmount: 50000, maxAmount: 5000000, minTenureMonths: 12, maxTenureMonths: 72, interestRate: 10.85, processingFeePercent: 1.25, processingFeeFixed: 0, minCibilScore: 720 },
  { bankName: 'State Bank of India', loanType: LoanType.PERSONAL, minAmount: 25000, maxAmount: 3500000, minTenureMonths: 6, maxTenureMonths: 72, interestRate: 11.1, processingFeePercent: 0.75, processingFeeFixed: 0, minCibilScore: 690 },
  { bankName: 'Bajaj Finance', loanType: LoanType.PERSONAL, minAmount: 50000, maxAmount: 4500000, minTenureMonths: 12, maxTenureMonths: 72, interestRate: 11.25, processingFeePercent: 1.5, processingFeeFixed: 0, minCibilScore: 710 },
  { bankName: 'Axis Bank', loanType: LoanType.PERSONAL, minAmount: 50000, maxAmount: 4000000, minTenureMonths: 12, maxTenureMonths: 60, interestRate: 11.4, processingFeePercent: 1.5, processingFeeFixed: 0, minCibilScore: 700 },
];

async function seedLoans(): Promise<void> {
  const app = await NestFactory.createApplicationContext(AppModule);

  try {
    const bankRepo = app.get<Repository<Bank>>(getRepositoryToken(Bank));
    const loanRepo = app.get<Repository<LoanProduct>>(
      getRepositoryToken(LoanProduct),
    );

    const bankMap = new Map<string, Bank>();
    for (const item of SEED_BANKS) {
      let bank = await bankRepo.findOne({ where: { name: item.name } });
      if (!bank) {
        bank = await bankRepo.save(
          bankRepo.create({
            name: item.name,
            officialUrl: item.officialUrl,
            isActive: true,
          }),
        );
      }
      bankMap.set(item.name, bank);
    }

    let inserted = 0;
    const now = new Date();
    for (const row of SEED_LOANS) {
      const bank = bankMap.get(row.bankName);
      if (!bank) continue;

      const existing = await loanRepo.findOne({
        where: { bank: { id: bank.id }, loanType: row.loanType },
      });
      if (!existing) {
        await loanRepo.save(
          loanRepo.create({
            bank,
            loanType: row.loanType,
            minAmount: row.minAmount,
            maxAmount: row.maxAmount,
            minTenureMonths: row.minTenureMonths,
            maxTenureMonths: row.maxTenureMonths,
            interestRate: row.interestRate,
            processingFeePercent: row.processingFeePercent,
            processingFeeFixed: row.processingFeeFixed,
            minCibilScore: row.minCibilScore,
            isActive: true,
            lastVerified: now,
          }),
        );
        inserted += 1;
      }
    }

    console.log(`Seeded ${inserted} loan product rows across ${SEED_BANKS.length} lenders.`);
  } finally {
    await app.close();
  }
}

seedLoans().catch((error) => {
  console.error('Failed to seed loan products:', error);
  process.exit(1);
});
