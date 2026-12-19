import { NestFactory } from '@nestjs/core';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AppModule } from '../app.module';
import { Bank } from '../banks/bank.entity';
import { CustomerCategory, FdProduct } from '../fd/fd-product.entity';

interface SeedFdBank {
  name: string;
  officialUrl: string;
  slabs: Array<{
    minMonths: number;
    maxMonths: number;
    regularRate: number;
    seniorRate: number;
  }>;
}

const FD_SEED_BANKS: SeedFdBank[] = [
  {
    name: 'Shriram Finance',
    officialUrl: 'https://www.shriramfinance.in/fixed-deposit',
    slabs: [
      { minMonths: 12, maxMonths: 23, regularRate: 7.25, seniorRate: 7.75 },
      { minMonths: 24, maxMonths: 35, regularRate: 7.75, seniorRate: 8.25 },
      { minMonths: 36, maxMonths: 60, regularRate: 8.25, seniorRate: 8.75 },
    ],
  },
  {
    name: 'Bajaj Finance',
    officialUrl: 'https://www.bajajfinserv.in/fixed-deposit',
    slabs: [
      { minMonths: 12, maxMonths: 14, regularRate: 6.8, seniorRate: 7.2 },
      { minMonths: 15, maxMonths: 23, regularRate: 7.0, seniorRate: 7.4 },
      { minMonths: 24, maxMonths: 60, regularRate: 7.75, seniorRate: 8.15 },
    ],
  },
  {
    name: 'IDFC FIRST Bank',
    officialUrl: 'https://www.idfcfirstbank.com/personal-banking/deposits/fixed-deposit',
    slabs: [
      { minMonths: 12, maxMonths: 16, regularRate: 6.75, seniorRate: 7.25 },
      { minMonths: 17, maxMonths: 24, regularRate: 7.5, seniorRate: 8.0 },
      { minMonths: 25, maxMonths: 59, regularRate: 7.25, seniorRate: 7.75 },
    ],
  },
  {
    name: 'HDFC Bank',
    officialUrl: 'https://www.hdfcbank.com/personal/save/deposits/fixed-deposit',
    slabs: [
      { minMonths: 12, maxMonths: 20, regularRate: 6.6, seniorRate: 7.1 },
      { minMonths: 21, maxMonths: 24, regularRate: 6.75, seniorRate: 7.25 },
      { minMonths: 25, maxMonths: 59, regularRate: 6.9, seniorRate: 7.5 },
    ],
  },
  {
    name: 'ICICI Bank',
    officialUrl: 'https://www.icicibank.com/personal-banking/deposits/fixed-deposit',
    slabs: [
      { minMonths: 12, maxMonths: 17, regularRate: 6.6, seniorRate: 7.1 },
      { minMonths: 18, maxMonths: 24, regularRate: 6.65, seniorRate: 7.2 },
      { minMonths: 25, maxMonths: 36, regularRate: 6.9, seniorRate: 7.5 },
    ],
  },
  {
    name: 'State Bank of India',
    officialUrl: 'https://sbi.co.in/web/interest-rates/deposit-rates/retail-domestic-term-deposits',
    slabs: [
      { minMonths: 12, maxMonths: 23, regularRate: 6.25, seniorRate: 6.75 },
      { minMonths: 24, maxMonths: 35, regularRate: 6.4, seniorRate: 6.9 },
      { minMonths: 36, maxMonths: 59, regularRate: 6.3, seniorRate: 6.8 },
    ],
  },
  {
    name: 'Axis Bank',
    officialUrl: 'https://www.axisbank.com/retail/deposits/fixed-deposits',
    slabs: [
      { minMonths: 12, maxMonths: 17, regularRate: 6.65, seniorRate: 7.15 },
      { minMonths: 18, maxMonths: 23, regularRate: 6.75, seniorRate: 7.5 },
      { minMonths: 24, maxMonths: 120, regularRate: 6.9, seniorRate: 7.65 },
    ],
  },
];

async function seedFdProducts(): Promise<void> {
  const app = await NestFactory.createApplicationContext(AppModule);

  try {
    const bankRepo = app.get<Repository<Bank>>(getRepositoryToken(Bank));
    const fdRepo = app.get<Repository<FdProduct>>(
      getRepositoryToken(FdProduct),
    );

    const existingCount = await fdRepo.count();
    if (existingCount > 0) {
      console.log(`FD products already seeded (${existingCount} rows).`);
      return;
    }

    let inserted = 0;
    for (const item of FD_SEED_BANKS) {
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

      for (const slab of item.slabs) {
        await fdRepo.save([
          fdRepo.create({
            bank,
            category: CustomerCategory.REGULAR,
            minTenureMonths: slab.minMonths,
            maxTenureMonths: slab.maxMonths,
            interestRate: slab.regularRate,
            compoundingPerYear: 4,
            isActive: true,
            lastVerified: new Date(),
          }),
          fdRepo.create({
            bank,
            category: CustomerCategory.SENIOR,
            minTenureMonths: slab.minMonths,
            maxTenureMonths: slab.maxMonths,
            interestRate: slab.seniorRate,
            compoundingPerYear: 4,
            isActive: true,
            lastVerified: new Date(),
          }),
        ]);
        inserted += 2;
      }
    }

    console.log(`Seeded ${inserted} FD product rows across ${FD_SEED_BANKS.length} institutions.`);
  } finally {
    await app.close();
  }
}

seedFdProducts().catch((error) => {
  console.error('Failed to seed FD products:', error);
  process.exit(1);
});
