import { NestFactory } from '@nestjs/core';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AppModule } from '../app.module';
import { Bank } from '../banks/bank.entity';
import { CustomerCategory, FdProduct } from '../fd/fd-product.entity';

// ILLUSTRATIVE SAMPLE DATA ONLY — not verified live bank rates.
const SAMPLE_BANKS = [
  { name: 'SBI (Sample)', officialUrl: 'https://sbi.co.in' },
  { name: 'HDFC Bank (Sample)', officialUrl: 'https://www.hdfcbank.com' },
  { name: 'ICICI Bank (Sample)', officialUrl: 'https://www.icicibank.com' },
  { name: 'Axis Bank (Sample)', officialUrl: 'https://www.axisbank.com' },
  { name: 'Kotak Mahindra Bank (Sample)', officialUrl: 'https://www.kotak.com' },
];

interface SampleFdRow {
  bankName: string;
  category: CustomerCategory;
  minTenureMonths: number;
  maxTenureMonths: number;
  interestRate: number;
  compoundingPerYear: number;
}

// ILLUSTRATIVE SAMPLE DATA ONLY — for development and demo testing.
const SAMPLE_FDS: SampleFdRow[] = [
  { bankName: 'SBI (Sample)', category: CustomerCategory.REGULAR, minTenureMonths: 6, maxTenureMonths: 11, interestRate: 6.25, compoundingPerYear: 4 },
  { bankName: 'SBI (Sample)', category: CustomerCategory.REGULAR, minTenureMonths: 12, maxTenureMonths: 36, interestRate: 6.8, compoundingPerYear: 4 },
  { bankName: 'SBI (Sample)', category: CustomerCategory.REGULAR, minTenureMonths: 37, maxTenureMonths: 120, interestRate: 6.5, compoundingPerYear: 4 },
  { bankName: 'SBI (Sample)', category: CustomerCategory.SENIOR, minTenureMonths: 6, maxTenureMonths: 11, interestRate: 6.75, compoundingPerYear: 4 },
  { bankName: 'SBI (Sample)', category: CustomerCategory.SENIOR, minTenureMonths: 12, maxTenureMonths: 36, interestRate: 7.3, compoundingPerYear: 4 },
  { bankName: 'SBI (Sample)', category: CustomerCategory.SENIOR, minTenureMonths: 37, maxTenureMonths: 120, interestRate: 7.0, compoundingPerYear: 4 },

  { bankName: 'HDFC Bank (Sample)', category: CustomerCategory.REGULAR, minTenureMonths: 6, maxTenureMonths: 11, interestRate: 6.0, compoundingPerYear: 4 },
  { bankName: 'HDFC Bank (Sample)', category: CustomerCategory.REGULAR, minTenureMonths: 12, maxTenureMonths: 36, interestRate: 7.0, compoundingPerYear: 4 },
  { bankName: 'HDFC Bank (Sample)', category: CustomerCategory.REGULAR, minTenureMonths: 37, maxTenureMonths: 120, interestRate: 6.9, compoundingPerYear: 4 },
  { bankName: 'HDFC Bank (Sample)', category: CustomerCategory.SENIOR, minTenureMonths: 6, maxTenureMonths: 11, interestRate: 6.5, compoundingPerYear: 4 },
  { bankName: 'HDFC Bank (Sample)', category: CustomerCategory.SENIOR, minTenureMonths: 12, maxTenureMonths: 36, interestRate: 7.5, compoundingPerYear: 4 },
  { bankName: 'HDFC Bank (Sample)', category: CustomerCategory.SENIOR, minTenureMonths: 37, maxTenureMonths: 120, interestRate: 7.4, compoundingPerYear: 4 },

  { bankName: 'ICICI Bank (Sample)', category: CustomerCategory.REGULAR, minTenureMonths: 6, maxTenureMonths: 11, interestRate: 6.1, compoundingPerYear: 4 },
  { bankName: 'ICICI Bank (Sample)', category: CustomerCategory.REGULAR, minTenureMonths: 12, maxTenureMonths: 36, interestRate: 6.95, compoundingPerYear: 4 },
  { bankName: 'ICICI Bank (Sample)', category: CustomerCategory.REGULAR, minTenureMonths: 37, maxTenureMonths: 120, interestRate: 6.85, compoundingPerYear: 4 },
  { bankName: 'ICICI Bank (Sample)', category: CustomerCategory.SENIOR, minTenureMonths: 6, maxTenureMonths: 11, interestRate: 6.6, compoundingPerYear: 4 },
  { bankName: 'ICICI Bank (Sample)', category: CustomerCategory.SENIOR, minTenureMonths: 12, maxTenureMonths: 36, interestRate: 7.45, compoundingPerYear: 4 },
  { bankName: 'ICICI Bank (Sample)', category: CustomerCategory.SENIOR, minTenureMonths: 37, maxTenureMonths: 120, interestRate: 7.35, compoundingPerYear: 4 },

  { bankName: 'Axis Bank (Sample)', category: CustomerCategory.REGULAR, minTenureMonths: 6, maxTenureMonths: 11, interestRate: 6.2, compoundingPerYear: 4 },
  { bankName: 'Axis Bank (Sample)', category: CustomerCategory.REGULAR, minTenureMonths: 12, maxTenureMonths: 36, interestRate: 7.1, compoundingPerYear: 4 },
  { bankName: 'Axis Bank (Sample)', category: CustomerCategory.REGULAR, minTenureMonths: 37, maxTenureMonths: 120, interestRate: 7.0, compoundingPerYear: 4 },
  { bankName: 'Axis Bank (Sample)', category: CustomerCategory.SENIOR, minTenureMonths: 6, maxTenureMonths: 11, interestRate: 6.7, compoundingPerYear: 4 },
  { bankName: 'Axis Bank (Sample)', category: CustomerCategory.SENIOR, minTenureMonths: 12, maxTenureMonths: 36, interestRate: 7.6, compoundingPerYear: 4 },
  { bankName: 'Axis Bank (Sample)', category: CustomerCategory.SENIOR, minTenureMonths: 37, maxTenureMonths: 120, interestRate: 7.5, compoundingPerYear: 4 },

  { bankName: 'Kotak Mahindra Bank (Sample)', category: CustomerCategory.REGULAR, minTenureMonths: 6, maxTenureMonths: 11, interestRate: 6.3, compoundingPerYear: 4 },
  { bankName: 'Kotak Mahindra Bank (Sample)', category: CustomerCategory.REGULAR, minTenureMonths: 12, maxTenureMonths: 36, interestRate: 7.15, compoundingPerYear: 4 },
  { bankName: 'Kotak Mahindra Bank (Sample)', category: CustomerCategory.REGULAR, minTenureMonths: 37, maxTenureMonths: 120, interestRate: 6.6, compoundingPerYear: 4 },
  { bankName: 'Kotak Mahindra Bank (Sample)', category: CustomerCategory.SENIOR, minTenureMonths: 6, maxTenureMonths: 11, interestRate: 6.8, compoundingPerYear: 4 },
  { bankName: 'Kotak Mahindra Bank (Sample)', category: CustomerCategory.SENIOR, minTenureMonths: 12, maxTenureMonths: 36, interestRate: 7.65, compoundingPerYear: 4 },
  { bankName: 'Kotak Mahindra Bank (Sample)', category: CustomerCategory.SENIOR, minTenureMonths: 37, maxTenureMonths: 120, interestRate: 7.1, compoundingPerYear: 4 },
];

async function seedFdData(): Promise<void> {
  const app = await NestFactory.createApplicationContext(AppModule);

  try {
    const bankRepo = app.get<Repository<Bank>>(getRepositoryToken(Bank));
    const fdRepo = app.get<Repository<FdProduct>>(getRepositoryToken(FdProduct));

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

    for (const row of SAMPLE_FDS) {
      const bank = banksByName.get(row.bankName);
      if (!bank) continue;

      const existing = await fdRepo.findOne({
        where: {
          bank: { id: bank.id },
          category: row.category,
          minTenureMonths: row.minTenureMonths,
          maxTenureMonths: row.maxTenureMonths,
        },
      });

      if (!existing) {
        await fdRepo.save(
          fdRepo.create({
            bank,
            category: row.category,
            minTenureMonths: row.minTenureMonths,
            maxTenureMonths: row.maxTenureMonths,
            interestRate: row.interestRate,
            compoundingPerYear: row.compoundingPerYear,
            isActive: true,
            lastVerified: verifiedAt,
          }),
        );
        insertedCount += 1;
      }
    }

    console.log(
      `[ILLUSTRATIVE SAMPLE DATA] Seeded ${banksByName.size} sample banks and ${insertedCount} new FD products.`,
    );
  } finally {
    await app.close();
  }
}

seedFdData().catch((error) => {
  console.error('Failed to seed illustrative FD data:', error);
  process.exit(1);
});
