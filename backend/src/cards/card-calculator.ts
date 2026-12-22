export type SpendCategoryKey =
  | 'food'
  | 'fuel'
  | 'shopping'
  | 'travel'
  | 'other';

export const SPEND_CATEGORIES: readonly SpendCategoryKey[] = [
  'food',
  'fuel',
  'shopping',
  'travel',
  'other',
];

export const SPEND_CATEGORY_LABELS: Record<SpendCategoryKey, string> = {
  food: 'Food & Dining',
  fuel: 'Fuel',
  shopping: 'Shopping',
  travel: 'Travel',
  other: 'Other',
};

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
  monthlyRewardCap?: number | null;
  foodRewardCap?: number | null;
  fuelRewardCap?: number | null;
  shoppingRewardCap?: number | null;
  travelRewardCap?: number | null;
  otherRewardCap?: number | null;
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

export interface ComboCardSummaryInput {
  id: string;
  bankId: string;
  bankName: string;
  cardName: string;
  minCibilScore: number;
  cibilEligible: boolean;
  rates: CardRewardRates;
}

export interface ComboCardMember {
  id: string;
  bankId: string;
  bankName: string;
  cardName: string;
  annualFee: number;
  minCibilScore: number;
  cibilEligible: boolean;
  monthlyRewardCap: number | null;
}

export interface ComboCategoryAssignment {
  category: SpendCategoryKey;
  label: string;
  monthlySpend: number;
  assignedCardId: string;
  assignedCardName: string;
  assignedBankName: string;
  rewardRate: number;
  annualReward: number;
}

export interface BestTwoCardComboResult {
  cardA: ComboCardMember;
  cardB: ComboCardMember;
  estimatedAnnualRewards: number;
  combinedAnnualFee: number;
  netBenefit: number;
  extraBenefitOverBestSingle: number;
  cibilEligible: boolean;
  categoryAssignments: ComboCategoryAssignment[];
}

function getCategoryRate(
  rates: CardRewardRates,
  category: SpendCategoryKey,
): number {
  switch (category) {
    case 'food':
      return rates.foodRate;
    case 'fuel':
      return rates.fuelRate;
    case 'shopping':
      return rates.shoppingRate;
    case 'travel':
      return rates.travelRate;
    case 'other':
      return rates.otherRate;
  }
}

function getCategoryCap(
  rates: CardRewardRates,
  category: SpendCategoryKey,
): number | null {
  let raw: number | null | undefined;
  switch (category) {
    case 'food':
      raw = rates.foodRewardCap;
      break;
    case 'fuel':
      raw = rates.fuelRewardCap;
      break;
    case 'shopping':
      raw = rates.shoppingRewardCap;
      break;
    case 'travel':
      raw = rates.travelRewardCap;
      break;
    case 'other':
      raw = rates.otherRewardCap;
      break;
  }
  return raw !== null && raw !== undefined && Number.isFinite(raw) && raw >= 0
    ? raw
    : null;
}

function getOverallCap(rates: CardRewardRates): number | null {
  const raw = rates.monthlyRewardCap;
  return raw !== null && raw !== undefined && Number.isFinite(raw) && raw >= 0
    ? raw
    : null;
}

function computeMonthlyCategoryReward(
  monthlySpendAmount: number,
  ratePercent: number,
  categoryCap: number | null,
): number {
  const uncapped = (monthlySpendAmount * ratePercent) / 100;
  return categoryCap !== null ? Math.min(uncapped, categoryCap) : uncapped;
}

function validateMonthlySpend(spend: MonthlySpendInput): void {
  const invalid = SPEND_CATEGORIES.some(
    (category) => spend[category] < 0 || !Number.isFinite(spend[category]),
  );
  if (invalid) {
    throw new Error('Monthly spend values cannot be negative');
  }
}

function computeCardSubsetRewards(
  spend: MonthlySpendInput,
  rates: CardRewardRates,
  categories: readonly SpendCategoryKey[],
): {
  annualTotal: number;
  byCategory: Record<SpendCategoryKey, number>;
} {
  const monthlyByCat: Record<SpendCategoryKey, number> = {
    food: 0,
    fuel: 0,
    shopping: 0,
    travel: 0,
    other: 0,
  };

  let rawMonthlySum = 0;
  for (const category of categories) {
    const reward = computeMonthlyCategoryReward(
      spend[category],
      getCategoryRate(rates, category),
      getCategoryCap(rates, category),
    );
    monthlyByCat[category] = reward;
    rawMonthlySum += reward;
  }

  const overallCap = getOverallCap(rates);
  const cappedMonthlySum =
    overallCap !== null ? Math.min(rawMonthlySum, overallCap) : rawMonthlySum;

  const scale =
    rawMonthlySum > 0 && cappedMonthlySum < rawMonthlySum
      ? cappedMonthlySum / rawMonthlySum
      : 1;

  const byCategory: Record<SpendCategoryKey, number> = {
    food: Math.round(monthlyByCat.food * 12 * scale),
    fuel: Math.round(monthlyByCat.fuel * 12 * scale),
    shopping: Math.round(monthlyByCat.shopping * 12 * scale),
    travel: Math.round(monthlyByCat.travel * 12 * scale),
    other: Math.round(monthlyByCat.other * 12 * scale),
  };

  const annualTotal =
    scale === 1
      ? categories.reduce((sum, category) => sum + byCategory[category], 0)
      : Math.round(cappedMonthlySum * 12);

  return { annualTotal, byCategory };
}

export function calculateCardBenefits(
  spend: MonthlySpendInput,
  rates: CardRewardRates,
): CardBenefitResult {
  validateMonthlySpend(spend);

  const monthlySpend = SPEND_CATEGORIES.reduce(
    (sum, category) => sum + spend[category],
    0,
  );
  const annualSpend = monthlySpend * 12;
  const { annualTotal: estimatedAnnualRewards, byCategory } =
    computeCardSubsetRewards(spend, rates, SPEND_CATEGORIES);
  const annualFee = Math.round(rates.annualFee);
  const netBenefit = estimatedAnnualRewards - annualFee;

  return {
    monthlySpend,
    annualSpend,
    estimatedAnnualRewards,
    annualFee,
    netBenefit,
    categoryBreakdown: byCategory,
  };
}

/**
 * Computes the monthly spend required to recover the card's annual fee over 12 months
 * using the user's current category spend mix weights (returns null if unreachable).
 */
export function calculateFeeBreakEvenMonthlySpend(
  spend: MonthlySpendInput,
  rates: CardRewardRates,
): number | null {
  validateMonthlySpend(spend);

  const annualFee = Math.round(rates.annualFee);
  if (annualFee <= 0) {
    return 0;
  }

  const totalMonthlySpend = SPEND_CATEGORIES.reduce(
    (sum, category) => sum + spend[category],
    0,
  );
  if (totalMonthlySpend <= 0) {
    return null;
  }

  const weights: Record<SpendCategoryKey, number> = {
    food: spend.food / totalMonthlySpend,
    fuel: spend.fuel / totalMonthlySpend,
    shopping: spend.shopping / totalMonthlySpend,
    travel: spend.travel / totalMonthlySpend,
    other: spend.other / totalMonthlySpend,
  };

  const overallCap = getOverallCap(rates);
  const hasAnyCap =
    overallCap !== null ||
    SPEND_CATEGORIES.some((cat) => getCategoryCap(rates, cat) !== null);

  if (!hasAnyCap) {
    const blendedMonthlyRate = SPEND_CATEGORIES.reduce(
      (sum, cat) => sum + (weights[cat] * getCategoryRate(rates, cat)) / 100,
      0,
    );
    if (blendedMonthlyRate <= 0) {
      return null;
    }
    return Math.ceil(annualFee / (12 * blendedMonthlyRate));
  }

  // With stored caps, check the maximum achievable annual rewards first.
  let maxMonthlySum = 0;
  for (const cat of SPEND_CATEGORIES) {
    if (weights[cat] <= 0 || getCategoryRate(rates, cat) <= 0) continue;
    const catCap = getCategoryCap(rates, cat);
    if (catCap === null) {
      maxMonthlySum = Number.POSITIVE_INFINITY;
      break;
    }
    maxMonthlySum += catCap;
  }
  const cappedMaxMonthly =
    overallCap !== null ? Math.min(maxMonthlySum, overallCap) : maxMonthlySum;
  if (cappedMaxMonthly * 12 < annualFee) {
    return null;
  }

  const annualRewardAtSpend = (monthlyAmount: number): number => {
    let rawMonthly = 0;
    for (const cat of SPEND_CATEGORIES) {
      rawMonthly += computeMonthlyCategoryReward(
        monthlyAmount * weights[cat],
        getCategoryRate(rates, cat),
        getCategoryCap(rates, cat),
      );
    }
    const cappedMonthly =
      overallCap !== null ? Math.min(rawMonthly, overallCap) : rawMonthly;
    return cappedMonthly * 12;
  };

  let lo = 0;
  let hi = Math.max(totalMonthlySpend, 1000);
  let doublings = 0;
  while (annualRewardAtSpend(hi) < annualFee && doublings < 60) {
    hi *= 2;
    doublings += 1;
  }

  if (annualRewardAtSpend(hi) < annualFee) {
    return null;
  }

  for (let iter = 0; iter < 60; iter += 1) {
    const mid = (lo + hi) / 2;
    if (annualRewardAtSpend(mid) >= annualFee) {
      hi = mid;
    } else {
      lo = mid;
    }
  }

  return Math.ceil(hi);
}

/**
 * Evaluates all pairs of cards by assigning each spending category to whichever card yields
 * the higher reward (respecting stored reward caps) and subtracting both annual fees.
 * Returns the winning pair only when its net benefit strictly beats the best single card.
 */
export function findBestTwoCardCombo(
  spend: MonthlySpendInput,
  cards: readonly ComboCardSummaryInput[],
  bestSingleCardNetBenefit: number,
): BestTwoCardComboResult | null {
  validateMonthlySpend(spend);

  if (cards.length < 2) {
    return null;
  }

  let bestCombo: BestTwoCardComboResult | null = null;

  for (let i = 0; i < cards.length; i += 1) {
    for (let j = i + 1; j < cards.length; j += 1) {
      const cardA = cards[i];
      const cardB = cards[j];

      const categoriesForA: SpendCategoryKey[] = [];
      const categoriesForB: SpendCategoryKey[] = [];

      for (const category of SPEND_CATEGORIES) {
        const rewardA = computeMonthlyCategoryReward(
          spend[category],
          getCategoryRate(cardA.rates, category),
          getCategoryCap(cardA.rates, category),
        );
        const rewardB = computeMonthlyCategoryReward(
          spend[category],
          getCategoryRate(cardB.rates, category),
          getCategoryCap(cardB.rates, category),
        );

        if (rewardA > rewardB) {
          categoriesForA.push(category);
        } else if (rewardB > rewardA) {
          categoriesForB.push(category);
        } else {
          // On exact reward ties (or ₹0 spend), prefer higher rate, then uncapped card.
          const rateA = getCategoryRate(cardA.rates, category);
          const rateB = getCategoryRate(cardB.rates, category);
          if (rateA !== rateB) {
            (rateA >= rateB ? categoriesForA : categoriesForB).push(category);
          } else {
            const capA = getOverallCap(cardA.rates);
            const capB = getOverallCap(cardB.rates);
            if (capA !== null && capB === null) {
              categoriesForB.push(category);
            } else {
              categoriesForA.push(category);
            }
          }
        }
      }

      const rewardsA = computeCardSubsetRewards(
        spend,
        cardA.rates,
        categoriesForA,
      );
      const rewardsB = computeCardSubsetRewards(
        spend,
        cardB.rates,
        categoriesForB,
      );

      const estimatedAnnualRewards =
        rewardsA.annualTotal + rewardsB.annualTotal;
      const feeA = Math.round(cardA.rates.annualFee);
      const feeB = Math.round(cardB.rates.annualFee);
      const combinedAnnualFee = feeA + feeB;
      const netBenefit = estimatedAnnualRewards - combinedAnnualFee;

      if (netBenefit <= bestSingleCardNetBenefit) {
        continue;
      }

      const isBetterPair =
        !bestCombo ||
        netBenefit > bestCombo.netBenefit ||
        (netBenefit === bestCombo.netBenefit &&
          (estimatedAnnualRewards > bestCombo.estimatedAnnualRewards ||
            (estimatedAnnualRewards === bestCombo.estimatedAnnualRewards &&
              combinedAnnualFee < bestCombo.combinedAnnualFee)));

      if (!isBetterPair) {
        continue;
      }

      const categoryAssignments: ComboCategoryAssignment[] =
        SPEND_CATEGORIES.map((category) => {
          const onA = categoriesForA.includes(category);
          const owner = onA ? cardA : cardB;
          const annualReward = onA
            ? rewardsA.byCategory[category]
            : rewardsB.byCategory[category];

          return {
            category,
            label: SPEND_CATEGORY_LABELS[category],
            monthlySpend: spend[category],
            assignedCardId: owner.id,
            assignedCardName: owner.cardName,
            assignedBankName: owner.bankName,
            rewardRate: getCategoryRate(owner.rates, category),
            annualReward,
          };
        });

      bestCombo = {
        cardA: {
          id: cardA.id,
          bankId: cardA.bankId,
          bankName: cardA.bankName,
          cardName: cardA.cardName,
          annualFee: feeA,
          minCibilScore: cardA.minCibilScore,
          cibilEligible: cardA.cibilEligible,
          monthlyRewardCap: getOverallCap(cardA.rates),
        },
        cardB: {
          id: cardB.id,
          bankId: cardB.bankId,
          bankName: cardB.bankName,
          cardName: cardB.cardName,
          annualFee: feeB,
          minCibilScore: cardB.minCibilScore,
          cibilEligible: cardB.cibilEligible,
          monthlyRewardCap: getOverallCap(cardB.rates),
        },
        estimatedAnnualRewards,
        combinedAnnualFee,
        netBenefit,
        extraBenefitOverBestSingle: netBenefit - bestSingleCardNetBenefit,
        cibilEligible: cardA.cibilEligible && cardB.cibilEligible,
        categoryAssignments,
      };
    }
  }

  return bestCombo;
}
