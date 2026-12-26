import { NestFactory } from '@nestjs/core';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AppModule } from '../app.module';
import { Bank, BankInstitutionType } from '../banks/bank.entity';
import { CustomerCategory, FdProduct } from '../fd/fd-product.entity';

interface SeedFdBank {
  name: string;
  shortName: string;
  type: BankInstitutionType;
  ratingLabel: string;
  logoPath: string;
  officialUrl: string;
  slabs: Array<{
    minMonths: number;
    maxMonths: number;
    label: string;
    regularRate: number;
    seniorRate: number;
  }>;
}

const FD_SEED_BANKS: SeedFdBank[] = [
  {
    name: 'Shriram Finance',
    shortName: 'Shriram Finance',
    type: BankInstitutionType.NBFC,
    ratingLabel: 'ICRA AA+',
    logoPath: '/logos/shriram.svg',
    officialUrl: 'https://www.shriramfinance.in/fixed-deposit',
    slabs: [
      { minMonths: 12, maxMonths: 23, label: '12–23 months', regularRate: 7.25, seniorRate: 7.75 },
      { minMonths: 24, maxMonths: 35, label: '24–35 months', regularRate: 7.75, seniorRate: 8.25 },
      { minMonths: 36, maxMonths: 60, label: '36–60 months', regularRate: 8.25, seniorRate: 8.75 },
    ],
  },
  {
    name: 'Bajaj Finance',
    shortName: 'Bajaj Finance',
    type: BankInstitutionType.NBFC,
    ratingLabel: 'CRISIL AAA',
    logoPath: '/logos/bajaj.svg',
    officialUrl: 'https://www.bajajfinserv.in/fixed-deposit',
    slabs: [
      { minMonths: 12, maxMonths: 14, label: '12–14 months', regularRate: 6.8, seniorRate: 7.2 },
      { minMonths: 15, maxMonths: 23, label: '15–23 months', regularRate: 7.0, seniorRate: 7.4 },
      { minMonths: 24, maxMonths: 60, label: '24–60 months', regularRate: 7.75, seniorRate: 8.15 },
    ],
  },
  {
    name: 'IDFC FIRST Bank',
    shortName: 'IDFC FIRST',
    type: BankInstitutionType.PRIVATE_BANK,
    ratingLabel: 'DICGC Insured',
    logoPath: '/logos/idfc.svg',
    officialUrl: 'https://www.idfcfirstbank.com/personal-banking/deposits/fixed-deposit',
    slabs: [
      { minMonths: 1, maxMonths: 5, label: '1–5 months', regularRate: 4.5, seniorRate: 5.0 },
      { minMonths: 6, maxMonths: 11, label: '6–11 months', regularRate: 6.5, seniorRate: 7.0 },
      { minMonths: 12, maxMonths: 16, label: '12–16 months', regularRate: 6.75, seniorRate: 7.25 },
      { minMonths: 17, maxMonths: 24, label: '17–24 months', regularRate: 7.5, seniorRate: 8.0 },
      { minMonths: 25, maxMonths: 59, label: '25–59 months', regularRate: 7.25, seniorRate: 7.75 },
      { minMonths: 60, maxMonths: 120, label: '5–10 years', regularRate: 7.0, seniorRate: 7.5 },
    ],
  },
  {
    name: 'Bandhan Bank',
    shortName: 'Bandhan Bank',
    type: BankInstitutionType.PRIVATE_BANK,
    ratingLabel: 'DICGC Insured',
    logoPath: '/logos/bandhan.svg',
    officialUrl: 'https://bandhanbank.com/personal/deposits/fixed-deposits',
    slabs: [
      { minMonths: 1, maxMonths: 5, label: '1–5 months', regularRate: 4.5, seniorRate: 5.0 },
      { minMonths: 6, maxMonths: 11, label: '6–11 months', regularRate: 5.5, seniorRate: 6.0 },
      { minMonths: 12, maxMonths: 23, label: '12–23 months', regularRate: 7.0, seniorRate: 7.5 },
      { minMonths: 24, maxMonths: 35, label: '2–3 years', regularRate: 7.45, seniorRate: 7.95 },
      { minMonths: 36, maxMonths: 59, label: '3–5 years', regularRate: 7.25, seniorRate: 7.75 },
      { minMonths: 60, maxMonths: 120, label: '5–10 years', regularRate: 5.85, seniorRate: 6.6 },
    ],
  },
  {
    name: 'YES Bank',
    shortName: 'YES Bank',
    type: BankInstitutionType.PRIVATE_BANK,
    ratingLabel: 'DICGC Insured',
    logoPath: '/logos/yes.svg',
    officialUrl: 'https://www.yesbank.in/personal-banking/yes-individual/deposits/fixed-deposit',
    slabs: [
      { minMonths: 1, maxMonths: 5, label: '1–5 months', regularRate: 4.75, seniorRate: 5.25 },
      { minMonths: 6, maxMonths: 11, label: '6–11 months', regularRate: 6.0, seniorRate: 6.5 },
      { minMonths: 12, maxMonths: 17, label: '12–17 months', regularRate: 7.0, seniorRate: 7.5 },
      { minMonths: 18, maxMonths: 35, label: '18–35 months', regularRate: 7.5, seniorRate: 8.0 },
      { minMonths: 36, maxMonths: 59, label: '36–59 months', regularRate: 7.25, seniorRate: 7.75 },
      { minMonths: 60, maxMonths: 120, label: '5–10 years', regularRate: 6.75, seniorRate: 7.5 },
    ],
  },
  {
    name: 'IndusInd Bank',
    shortName: 'IndusInd Bank',
    type: BankInstitutionType.PRIVATE_BANK,
    ratingLabel: 'DICGC Insured',
    logoPath: '/logos/indusind.svg',
    officialUrl: 'https://www.indusind.com/in/en/personal/deposits/fixed-deposit.html',
    slabs: [
      { minMonths: 1, maxMonths: 5, label: '1–5 months', regularRate: 4.75, seniorRate: 5.25 },
      { minMonths: 6, maxMonths: 11, label: '6–11 months', regularRate: 6.25, seniorRate: 6.75 },
      { minMonths: 12, maxMonths: 17, label: '12–17 months', regularRate: 6.75, seniorRate: 7.25 },
      { minMonths: 18, maxMonths: 35, label: '18–35 months', regularRate: 7.25, seniorRate: 7.85 },
      { minMonths: 36, maxMonths: 59, label: '36–59 months', regularRate: 7.0, seniorRate: 7.5 },
      { minMonths: 60, maxMonths: 120, label: '5–10 years', regularRate: 7.0, seniorRate: 7.5 },
    ],
  },
  {
    name: 'RBL Bank',
    shortName: 'RBL Bank',
    type: BankInstitutionType.PRIVATE_BANK,
    ratingLabel: 'DICGC Insured',
    logoPath: '/logos/rbl.svg',
    officialUrl: 'https://www.rblbank.com/personal-banking/deposits/fixed-deposits',
    slabs: [
      { minMonths: 1, maxMonths: 5, label: '1–5 months', regularRate: 4.75, seniorRate: 5.25 },
      { minMonths: 6, maxMonths: 11, label: '6–11 months', regularRate: 6.25, seniorRate: 6.75 },
      { minMonths: 12, maxMonths: 17, label: '12–17 months', regularRate: 6.9, seniorRate: 7.4 },
      { minMonths: 18, maxMonths: 59, label: '18–59 months', regularRate: 7.0, seniorRate: 7.5 },
      { minMonths: 60, maxMonths: 120, label: '5–10 years', regularRate: 6.75, seniorRate: 7.25 },
    ],
  },
  {
    name: 'Kotak Mahindra Bank',
    shortName: 'Kotak Mahindra',
    type: BankInstitutionType.PRIVATE_BANK,
    ratingLabel: 'DICGC Insured',
    logoPath: '/logos/kotak.svg',
    officialUrl: 'https://www.kotak.com/en/personal-banking/deposits/fixed-deposit.html',
    slabs: [
      { minMonths: 1, maxMonths: 5, label: '1–5 months', regularRate: 4.25, seniorRate: 4.75 },
      { minMonths: 6, maxMonths: 11, label: '6–11 months', regularRate: 5.65, seniorRate: 6.15 },
      { minMonths: 12, maxMonths: 23, label: '12–23 months', regularRate: 6.6, seniorRate: 7.35 },
      { minMonths: 24, maxMonths: 35, label: '2–3 years', regularRate: 7.0, seniorRate: 7.75 },
      { minMonths: 36, maxMonths: 59, label: '3–5 years', regularRate: 6.8, seniorRate: 7.35 },
      { minMonths: 60, maxMonths: 120, label: '5–10 years', regularRate: 6.75, seniorRate: 7.25 },
    ],
  },
  {
    name: 'HDFC Bank',
    shortName: 'HDFC Bank',
    type: BankInstitutionType.PRIVATE_BANK,
    ratingLabel: 'DICGC Insured',
    logoPath: '/logos/hdfc.svg',
    officialUrl: 'https://www.hdfcbank.com/personal/save/deposits/fixed-deposit',
    slabs: [
      { minMonths: 1, maxMonths: 5, label: '1–5 months', regularRate: 4.5, seniorRate: 5.0 },
      { minMonths: 6, maxMonths: 11, label: '6–11 months', regularRate: 5.75, seniorRate: 6.25 },
      { minMonths: 12, maxMonths: 20, label: '12–20 months', regularRate: 6.6, seniorRate: 7.1 },
      { minMonths: 21, maxMonths: 24, label: '21–24 months', regularRate: 6.75, seniorRate: 7.25 },
      { minMonths: 25, maxMonths: 59, label: '2–5 years', regularRate: 6.9, seniorRate: 7.5 },
      { minMonths: 60, maxMonths: 120, label: '5–10 years', regularRate: 6.75, seniorRate: 7.25 },
    ],
  },
  {
    name: 'ICICI Bank',
    shortName: 'ICICI Bank',
    type: BankInstitutionType.PRIVATE_BANK,
    ratingLabel: 'DICGC Insured',
    logoPath: '/logos/icici.svg',
    officialUrl: 'https://www.icicibank.com/personal-banking/deposits/fixed-deposit',
    slabs: [
      { minMonths: 1, maxMonths: 5, label: '1–5 months', regularRate: 4.25, seniorRate: 4.75 },
      { minMonths: 6, maxMonths: 11, label: '6–11 months', regularRate: 5.85, seniorRate: 6.35 },
      { minMonths: 12, maxMonths: 17, label: '12–17 months', regularRate: 6.6, seniorRate: 7.1 },
      { minMonths: 18, maxMonths: 24, label: '18–24 months', regularRate: 6.65, seniorRate: 7.2 },
      { minMonths: 25, maxMonths: 36, label: '2–3 years', regularRate: 6.9, seniorRate: 7.5 },
      { minMonths: 37, maxMonths: 120, label: '3–10 years', regularRate: 6.75, seniorRate: 7.25 },
    ],
  },
  {
    name: 'Axis Bank',
    shortName: 'Axis Bank',
    type: BankInstitutionType.PRIVATE_BANK,
    ratingLabel: 'DICGC Insured',
    logoPath: '/logos/axis.svg',
    officialUrl: 'https://www.axisbank.com/retail/deposits/fixed-deposits',
    slabs: [
      { minMonths: 1, maxMonths: 5, label: '1–5 months', regularRate: 4.5, seniorRate: 5.0 },
      { minMonths: 6, maxMonths: 11, label: '6–11 months', regularRate: 5.75, seniorRate: 6.25 },
      { minMonths: 12, maxMonths: 17, label: '12–17 months', regularRate: 6.65, seniorRate: 7.15 },
      { minMonths: 18, maxMonths: 23, label: '18–23 months', regularRate: 6.75, seniorRate: 7.5 },
      { minMonths: 24, maxMonths: 120, label: '2–10 years', regularRate: 6.9, seniorRate: 7.65 },
    ],
  },
  {
    name: 'Federal Bank',
    shortName: 'Federal Bank',
    type: BankInstitutionType.PRIVATE_BANK,
    ratingLabel: 'DICGC Insured',
    logoPath: '/logos/federal.svg',
    officialUrl: 'https://www.federalbank.co.in/deposit-rate',
    slabs: [
      { minMonths: 1, maxMonths: 5, label: '1–5 months', regularRate: 4.25, seniorRate: 4.85 },
      { minMonths: 6, maxMonths: 11, label: '6–11 months', regularRate: 5.75, seniorRate: 6.35 },
      { minMonths: 12, maxMonths: 17, label: '12–17 months', regularRate: 6.8, seniorRate: 7.4 },
      { minMonths: 18, maxMonths: 24, label: '18–24 months', regularRate: 7.05, seniorRate: 7.65 },
      { minMonths: 25, maxMonths: 120, label: '2–10 years', regularRate: 6.5, seniorRate: 7.1 },
    ],
  },
  {
    name: 'Bank of Baroda',
    shortName: 'Bank of Baroda',
    type: BankInstitutionType.PUBLIC_BANK,
    ratingLabel: 'DICGC Insured',
    logoPath: '/logos/bob.svg',
    officialUrl: 'https://www.bankofbaroda.in/interest-rate-and-service-charges/deposits-interest-rates',
    slabs: [
      { minMonths: 1, maxMonths: 5, label: '1–5 months', regularRate: 4.25, seniorRate: 4.75 },
      { minMonths: 6, maxMonths: 11, label: '6–11 months', regularRate: 5.75, seniorRate: 6.25 },
      { minMonths: 12, maxMonths: 23, label: '12–23 months', regularRate: 6.85, seniorRate: 7.35 },
      { minMonths: 24, maxMonths: 35, label: '2–3 years', regularRate: 6.95, seniorRate: 7.45 },
      { minMonths: 36, maxMonths: 120, label: '3–10 years', regularRate: 6.5, seniorRate: 7.0 },
    ],
  },
  {
    name: 'Punjab National Bank',
    shortName: 'PNB',
    type: BankInstitutionType.PUBLIC_BANK,
    ratingLabel: 'DICGC Insured',
    logoPath: '/logos/pnb.svg',
    officialUrl: 'https://www.pnbindia.in/Interest-Rates-Deposit.html',
    slabs: [
      { minMonths: 1, maxMonths: 5, label: '1–5 months', regularRate: 4.5, seniorRate: 5.0 },
      { minMonths: 6, maxMonths: 11, label: '6–11 months', regularRate: 6.0, seniorRate: 6.5 },
      { minMonths: 12, maxMonths: 35, label: '1–3 years', regularRate: 6.8, seniorRate: 7.3 },
      { minMonths: 36, maxMonths: 59, label: '3–5 years', regularRate: 6.5, seniorRate: 7.0 },
      { minMonths: 60, maxMonths: 120, label: '5–10 years', regularRate: 6.5, seniorRate: 7.3 },
    ],
  },
  {
    name: 'Canara Bank',
    shortName: 'Canara Bank',
    type: BankInstitutionType.PUBLIC_BANK,
    ratingLabel: 'DICGC Insured',
    logoPath: '/logos/canara.svg',
    officialUrl: 'https://canarabank.com/User_page.aspx?othlink=9',
    slabs: [
      { minMonths: 1, maxMonths: 5, label: '1–5 months', regularRate: 4.25, seniorRate: 4.75 },
      { minMonths: 6, maxMonths: 11, label: '6–11 months', regularRate: 5.75, seniorRate: 6.25 },
      { minMonths: 12, maxMonths: 23, label: '12–23 months', regularRate: 6.85, seniorRate: 7.35 },
      { minMonths: 24, maxMonths: 59, label: '2–5 years', regularRate: 6.75, seniorRate: 7.25 },
      { minMonths: 60, maxMonths: 120, label: '5–10 years', regularRate: 6.5, seniorRate: 7.0 },
    ],
  },
  {
    name: 'Union Bank of India',
    shortName: 'Union Bank',
    type: BankInstitutionType.PUBLIC_BANK,
    ratingLabel: 'DICGC Insured',
    logoPath: '/logos/union.svg',
    officialUrl: 'https://www.unionbankofindia.co.in/english/interest-rate.aspx',
    slabs: [
      { minMonths: 1, maxMonths: 5, label: '1–5 months', regularRate: 4.35, seniorRate: 4.85 },
      { minMonths: 6, maxMonths: 11, label: '6–11 months', regularRate: 5.5, seniorRate: 6.0 },
      { minMonths: 12, maxMonths: 35, label: '1–3 years', regularRate: 6.4, seniorRate: 6.9 },
      { minMonths: 36, maxMonths: 59, label: '3–5 years', regularRate: 6.3, seniorRate: 6.8 },
      { minMonths: 60, maxMonths: 120, label: '5–10 years', regularRate: 6.15, seniorRate: 6.65 },
    ],
  },
  {
    name: 'State Bank of India',
    shortName: 'State Bank of India',
    type: BankInstitutionType.PUBLIC_BANK,
    ratingLabel: 'DICGC Insured',
    logoPath: '/logos/sbi.svg',
    officialUrl: 'https://sbi.co.in/web/interest-rates/deposit-rates/retail-domestic-term-deposits',
    slabs: [
      { minMonths: 1, maxMonths: 5, label: '1–5 months', regularRate: 4.5, seniorRate: 5.0 },
      { minMonths: 6, maxMonths: 11, label: '6–11 months', regularRate: 5.75, seniorRate: 6.25 },
      { minMonths: 12, maxMonths: 23, label: '12–23 months', regularRate: 6.25, seniorRate: 6.75 },
      { minMonths: 24, maxMonths: 35, label: '2–3 years', regularRate: 6.4, seniorRate: 6.9 },
      { minMonths: 36, maxMonths: 59, label: '3–5 years', regularRate: 6.3, seniorRate: 6.8 },
      { minMonths: 60, maxMonths: 120, label: '5–10 years', regularRate: 6.05, seniorRate: 7.05 },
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

    let inserted = 0;
    for (const item of FD_SEED_BANKS) {
      let bank = await bankRepo.findOne({ where: { name: item.name } });
      if (!bank) {
        bank = await bankRepo.save(
          bankRepo.create({
            name: item.name,
            shortName: item.shortName,
            institutionType: item.type,
            ratingLabel: item.ratingLabel,
            logoPath: item.logoPath,
            officialUrl: item.officialUrl,
            isActive: true,
          }),
        );
      } else {
        bank.shortName = bank.shortName || item.shortName;
        bank.institutionType = item.type;
        bank.ratingLabel = bank.ratingLabel || item.ratingLabel;
        bank.logoPath = bank.logoPath || item.logoPath;
        bank.officialUrl = bank.officialUrl || item.officialUrl;
        await bankRepo.save(bank);
      }

      const existingCountForBank = await fdRepo.count({
        where: { bank: { id: bank.id } },
      });
      if (existingCountForBank > 0) {
        continue;
      }

      for (const slab of item.slabs) {
        await fdRepo.save([
          fdRepo.create({
            bank,
            category: CustomerCategory.REGULAR,
            minTenureMonths: slab.minMonths,
            maxTenureMonths: slab.maxMonths,
            slabLabel: slab.label,
            interestRate: slab.regularRate,
            compoundingPerYear: 4,
            isActive: true,
            lastVerified: null,
          }),
          fdRepo.create({
            bank,
            category: CustomerCategory.SENIOR,
            minTenureMonths: slab.minMonths,
            maxTenureMonths: slab.maxMonths,
            slabLabel: slab.label,
            interestRate: slab.seniorRate,
            compoundingPerYear: 4,
            isActive: true,
            lastVerified: null,
          }),
        ]);
        inserted += 2;
      }
    }

    console.log(
      `Seeded ${inserted} new FD product rows across ${FD_SEED_BANKS.length} institutions.`,
    );
  } finally {
    await app.close();
  }
}

seedFdProducts().catch((error) => {
  console.error('Failed to seed FD products:', error);
  process.exit(1);
});
