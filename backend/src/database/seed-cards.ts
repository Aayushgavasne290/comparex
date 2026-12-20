import { NestFactory } from '@nestjs/core';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AppModule } from '../app.module';
import { Bank } from '../banks/bank.entity';
import { CreditCard } from '../cards/credit-card.entity';

interface SeedCardItem {
  bankName: string;
  bankUrl: string;
  cardName: string;
  tierLabel: string;
  cardTheme: string;
  bestRewardLabel: string;
  rewardRateDisplay: string;
  maxCashbackRate: number;
  annualFee: number;
  foodRate: number;
  fuelRate: number;
  shoppingRate: number;
  travelRate: number;
  otherRate: number;
  minCibilScore: number;
  officialUrl: string;
}

const SEED_CARDS: SeedCardItem[] = [
  {
    bankName: 'HDFC Bank',
    bankUrl: 'https://www.hdfcbank.com',
    cardName: 'HDFC Millennia',
    tierLabel: 'SIGNATURE',
    cardTheme: 'navy',
    bestRewardLabel: 'Shopping',
    rewardRateDisplay: 'Up to 5.0%',
    maxCashbackRate: 5.0,
    annualFee: 1000,
    foodRate: 1.5,
    fuelRate: 0,
    shoppingRate: 5.0,
    travelRate: 1.0,
    otherRate: 0.5,
    minCibilScore: 720,
    officialUrl: 'https://www.hdfcbank.com/personal/pay/cards/credit-cards/millennia-credit-card',
  },
  {
    bankName: 'Bajaj Finance',
    bankUrl: 'https://www.bajajfinserv.in',
    cardName: 'Bajaj Finserv RBL Bank SuperCard',
    tierLabel: 'SIGNATURE',
    cardTheme: 'blue',
    bestRewardLabel: 'Fuel & Shopping',
    rewardRateDisplay: '5.0% / 3.0%',
    maxCashbackRate: 5.0,
    annualFee: 999,
    foodRate: 1.5,
    fuelRate: 5.0,
    shoppingRate: 3.0,
    travelRate: 0.5,
    otherRate: 0.25,
    minCibilScore: 700,
    officialUrl: 'https://www.bajajfinserv.in/credit-card',
  },
  {
    bankName: 'State Bank of India',
    bankUrl: 'https://www.sbicard.com',
    cardName: 'SBI Cashback Card',
    tierLabel: 'SIGNATURE',
    cardTheme: 'slate',
    bestRewardLabel: 'Food & Shopping',
    rewardRateDisplay: 'Up to 5.0%',
    maxCashbackRate: 5.0,
    annualFee: 999,
    foodRate: 1.5,
    fuelRate: 0,
    shoppingRate: 4.5,
    travelRate: 0.5,
    otherRate: 0.5,
    minCibilScore: 730,
    officialUrl: 'https://www.sbicard.com/en/personal/credit-cards/rewards/cashback-sbi-card.page',
  },
  {
    bankName: 'Axis Bank',
    bankUrl: 'https://www.axisbank.com',
    cardName: 'IndianOil Axis Card',
    tierLabel: 'REWARDS',
    cardTheme: 'gold',
    bestRewardLabel: 'Fuel',
    rewardRateDisplay: 'Up to 4.0%',
    maxCashbackRate: 4.0,
    annualFee: 500,
    foodRate: 1.0,
    fuelRate: 4.0,
    shoppingRate: 1.5,
    travelRate: 0.5,
    otherRate: 0.5,
    minCibilScore: 690,
    officialUrl: 'https://www.axisbank.com/retail/cards/credit-card/indianoil-axis-bank-credit-card',
  },
  {
    bankName: 'Axis Bank',
    bankUrl: 'https://www.axisbank.com',
    cardName: 'Axis Atlas',
    tierLabel: 'SIGNATURE',
    cardTheme: 'royal',
    bestRewardLabel: 'Travel',
    rewardRateDisplay: 'Up to 5.0%',
    maxCashbackRate: 5.0,
    annualFee: 5000,
    foodRate: 1.5,
    fuelRate: 0,
    shoppingRate: 1.5,
    travelRate: 5.0,
    otherRate: 0.5,
    minCibilScore: 750,
    officialUrl: 'https://www.axisbank.com/retail/cards/credit-card/axis-bank-atlas-credit-card',
  },
];

async function seedCards(): Promise<void> {
  const app = await NestFactory.createApplicationContext(AppModule);

  try {
    const bankRepo = app.get<Repository<Bank>>(getRepositoryToken(Bank));
    const cardRepo = app.get<Repository<CreditCard>>(
      getRepositoryToken(CreditCard),
    );

    let inserted = 0;
    const now = new Date();

    for (const item of SEED_CARDS) {
      let bank = await bankRepo.findOne({ where: { name: item.bankName } });
      if (!bank) {
        bank = await bankRepo.save(
          bankRepo.create({
            name: item.bankName,
            officialUrl: item.bankUrl,
            isActive: true,
          }),
        );
      }

      const existing = await cardRepo.findOne({
        where: { cardName: item.cardName },
      });
      if (!existing) {
        await cardRepo.save(
          cardRepo.create({
            bank,
            cardName: item.cardName,
            tierLabel: item.tierLabel,
            cardTheme: item.cardTheme,
            bestRewardLabel: item.bestRewardLabel,
            rewardRateDisplay: item.rewardRateDisplay,
            maxCashbackRate: item.maxCashbackRate,
            annualFee: item.annualFee,
            foodRate: item.foodRate,
            fuelRate: item.fuelRate,
            shoppingRate: item.shoppingRate,
            travelRate: item.travelRate,
            otherRate: item.otherRate,
            minCibilScore: item.minCibilScore,
            officialUrl: item.officialUrl,
            isActive: true,
            lastVerified: now,
          }),
        );
        inserted += 1;
      }
    }

    console.log(`Seeded ${inserted} credit card rows.`);
  } finally {
    await app.close();
  }
}

seedCards().catch((error) => {
  console.error('Failed to seed credit cards:', error);
  process.exit(1);
});
