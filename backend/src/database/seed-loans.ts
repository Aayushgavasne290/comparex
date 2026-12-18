import { NestFactory } from '@nestjs/core';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AppModule } from '../app.module';
import { Bank } from '../banks/bank.entity';
import { LoanProduct, LoanType } from '../loans/loan-product.entity';

// ILLUSTRATIVE SAMPLE DATA ONLY — not verified live bank rates.
const SAMPLE_BANKS = [
  { name: 'SBI (Sample)', officialUrl: 'https://sbi.co.in' },
  { name: 'HDFC Bank (Sample)', officialUrl: 'https://www.hdfcbank.com' },
  { name: 'ICICI Bank (Sample)', officialUrl: 'https://www.icicibank.com' },
  { name: 'Axis Bank (Sample)', officialUrl: 'https://www.axisbank.com' },
  { name: 'Kotak Mahindra Bank (Sample)', officialUrl: 'https://www.kotak.com' },
];

interface SampleLoanRow {
  bankName: string;
  loanType: LoanType;
  minAmount: number;
  maxAmount: number;
  minTenureMonths: number;
  maxTenureMonths: number;
  interestRate: number;
  processingFeePercent: number;
}

// ILLUSTRATIVE SAMPLE DATA ONLY — for development and demo testing.
const SAMPLE_LOANS: SampleLoanRow[] = [
  { bankName: 'SBI (Sample)', loanType: LoanType.HOME, minAmount: 100000, maxAmount: 50000000, minTenureMonths: 12, maxTenureMonths: 360, interestRate: 8.6, processingFeePercent: 0.0 },
  { bankName: 'HDFC Bank (Sample)', loanType: LoanType.HOME, minAmount: 100000, maxAmount: 50000000, minTenureMonths: 12, maxTenureMonths: 360, interestRate: 8.45, processingFeePercent: 1.5 },
  { bankName: 'ICICI Bank (Sample)', loanType: LoanType.HOME, minAmount: 100000, maxAmount: 50000000, minTenureMonths: 12, maxTenureMonths: 360, interestRate: 8.75, processingFeePercent: 0.5 },
  { bankName: 'Axis Bank (Sample)', loanType: LoanType.HOME, minAmount: 100000, maxAmount: 50000000, minTenureMonths: 12, maxTenureMonths: 360, interestRate: 8.85, processingFeePercent: 1.0 },
  { bankName: 'Kotak Mahindra Bank (Sample)', loanType: LoanType.HOME, minAmount: 100000, maxAmount: 50000000, minTenureMonths: 12, maxTenureMonths: 360, interestRate: 8.7, processingFeePercent: 0.25 },

  { bankName: 'SBI (Sample)', loanType: LoanType.PERSONAL, minAmount: 25000, maxAmount: 3000000, minTenureMonths: 6, maxTenureMonths: 72, interestRate: 11.2, processingFeePercent: 0.5 },
  { bankName: 'HDFC Bank (Sample)', loanType: LoanType.PERSONAL, minAmount: 50000, maxAmount: 4000000, minTenureMonths: 12, maxTenureMonths: 60, interestRate: 10.85, processingFeePercent: 2.0 },
  { bankName: 'ICICI Bank (Sample)', loanType: LoanType.PERSONAL, minAmount: 50000, maxAmount: 4000000, minTenureMonths: 12, maxTenureMonths: 60, interestRate: 11.0, processingFeePercent: 1.5 },
  { bankName: 'Axis Bank (Sample)', loanType: LoanType.PERSONAL, minAmount: 50000, maxAmount: 3500000, minTenureMonths: 12, maxTenureMonths: 60, interestRate: 11.4, processingFeePercent: 1.0 },
  { bankName: 'Kotak Mahindra Bank (Sample)', loanType: LoanType.PERSONAL, minAmount: 50000, maxAmount: 3500000, minTenureMonths: 12, maxTenureMonths: 60, interestRate: 11.1, processingFeePercent: 0.0 },

  { bankName: 'SBI (Sample)', loanType: LoanType.CAR, minAmount: 100000, maxAmount: 10000000, minTenureMonths: 12, maxTenureMonths: 84, interestRate: 8.95, processingFeePercent: 0.0 },
  { bankName: 'HDFC Bank (Sample)', loanType: LoanType.CAR, minAmount: 100000, maxAmount: 10000000, minTenureMonths: 12, maxTenureMonths: 84, interestRate: 8.8, processingFeePercent: 1.2 },
  { bankName: 'ICICI Bank (Sample)', loanType: LoanType.CAR, minAmount: 100000, maxAmount: 10000000, minTenureMonths: 12, maxTenureMonths: 84, interestRate: 9.1, processingFeePercent: 0.5 },

  { bankName: 'SBI (Sample)', loanType: LoanType.EDUCATION, minAmount: 50000, maxAmount: 7500000, minTenureMonths: 12, maxTenureMonths: 180, interestRate: 9.15, processingFeePercent: 0.0 },
  { bankName: 'HDFC Bank (Sample)', loanType: LoanType.EDUCATION, minAmount: 50000, maxAmount: 7500000, minTenureMonths: 12, maxTenureMonths: 180, interestRate: 9.55, processingFeePercent: 1.0 },
  { bankName: 'Axis Bank (Sample)', loanType: LoanType.EDUCATION, minAmount: 50000, maxAmount: 7500000, minTenureMonths: 12, maxTenureMonths: 180, interestRate: 9.75, processingFeePercent: 0.5 },
];

async function seedLoanData(): Promise<void> {
  const app = await NestFactory.createApplicationContext(AppModule);

  try {
    const bankRepo = app.get<Repository<Bank>>(getRepositoryToken(Bank));
    const loanRepo = app.get<Repository<LoanProduct>>(
      getRepositoryToken(LoanProduct),
    );

    const banksByName = new Map<string, Bank>();
    for (const sampleBank of SAMPLE_BANKS) {
      let bank = await bankRepo.findOne({ where: { name: sampleBank.name } });
      if (!bank) {
        bank = await bankRepo.save(
          bankRepo.create({
            name: sampleBank.name,
            officialUrl: sampleBank.officialUrl,
            isActive: true,
          }),
        );
      }
      banksByName.set(sampleBank.name, bank);
    }

    let insertedCount = 0;
    const verifiedAt = new Date();

    for (const row of SAMPLE_LOANS) {
      const bank = banksByName.get(row.bankName);
      if (!bank) continue;

      const existing = await loanRepo.findOne({
        where: {
          bank: { id: bank.id },
          loanType: row.loanType,
        },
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
            isActive: true,
            lastVerified: verifiedAt,
          }),
        );
        insertedCount += 1;
      }
    }

    console.log(
      `[ILLUSTRATIVE SAMPLE DATA] Seeded ${insertedCount} new loan products across ${banksByName.size} sample banks.`,
    );
  } finally {
    await app.close();
  }
}

seedLoanData().catch((error) => {
  console.error('Failed to seed illustrative loan data:', error);
  process.exit(1);
});
