export interface MonthlySpendInput {
  food: number;
  fuel: number;
  shopping: number;
  travel: number;
  other: number;
}

export interface CardRewardRates {
  foodRate: number;
  fuelRate: number;
  shoppingRate: number;
  travelRate: number;
  otherRate: number;
  annualFee: number;
}

export interface CardBenefitResult {
  monthlySpend: number;
  annualSpend: number;
  estimatedAnnualRewards: number;
  annualFee: number;
  netBenefit: number;
  categoryBreakdown: {
    food: number;
    fuel: number;
    shopping: number;
    travel: number;
    other: number;
  };
}

export function calculateCardBenefits(
  spend: MonthlySpendInput,
  rates: CardRewardRates,
): CardBenefitResult {
  const categories = [
    spend.food,
    spend.fuel,
    spend.shopping,
    spend.travel,
    spend.other,
  ];
  if (categories.some((value) => value < 0 || !Number.isFinite(value))) {
    throw new Error('Monthly spend values cannot be negative');
  }

  const food = Math.round((spend.food * 12 * rates.foodRate) / 100);
  const fuel = Math.round((spend.fuel * 12 * rates.fuelRate) / 100);
  const shopping = Math.round((spend.shopping * 12 * rates.shoppingRate) / 100);
  const travel = Math.round((spend.travel * 12 * rates.travelRate) / 100);
  const other = Math.round((spend.other * 12 * rates.otherRate) / 100);

  const monthlySpend =
    spend.food + spend.fuel + spend.shopping + spend.travel + spend.other;
  const annualSpend = monthlySpend * 12;
  const estimatedAnnualRewards = food + fuel + shopping + travel + other;
  const netBenefit = estimatedAnnualRewards - Math.round(rates.annualFee);

  return {
    monthlySpend,
    annualSpend,
    estimatedAnnualRewards,
    annualFee: Math.round(rates.annualFee),
    netBenefit,
    categoryBreakdown: {
      food,
      fuel,
      shopping,
      travel,
      other,
    },
  };
}
