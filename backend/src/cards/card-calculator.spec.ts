import {
  calculateCardBenefits,
  calculateFeeBreakEvenMonthlySpend,
  findBestTwoCardCombo,
} from './card-calculator';

describe('calculateCardBenefits', () => {
  it('computes annual rewards and net benefit after annual fee', () => {
    const result = calculateCardBenefits(
      {
        food: 12000,
        fuel: 6000,
        shopping: 15000,
        travel: 8000,
        other: 9000,
      },
      {
        foodRate: 1.5,
        fuelRate: 0,
        shoppingRate: 5,
        travelRate: 1,
        otherRate: 0.5,
        annualFee: 1000,
      },
    );

    expect(result.monthlySpend).toBe(50000);
    expect(result.estimatedAnnualRewards).toBe(12660);
    expect(result.netBenefit).toBe(11660);
  });

  it('applies stored monthly category and overall reward caps', () => {
    const result = calculateCardBenefits(
      {
        food: 10000,
        fuel: 0,
        shopping: 20000,
        travel: 0,
        other: 0,
      },
      {
        foodRate: 5,
        fuelRate: 0,
        shoppingRate: 5,
        travelRate: 0,
        otherRate: 0,
        annualFee: 1000,
        shoppingRewardCap: 600,
        monthlyRewardCap: 900,
      },
    );

    // food uncapped 500/mo, shopping capped at 600/mo -> raw 1100/mo capped at 900/mo = 10800/yr
    expect(result.estimatedAnnualRewards).toBe(10800);
    expect(result.netBenefit).toBe(9800);
  });

  it('throws when any spend category is negative', () => {
    expect(() =>
      calculateCardBenefits(
        { food: -100, fuel: 0, shopping: 0, travel: 0, other: 0 },
        {
          foodRate: 1,
          fuelRate: 1,
          shoppingRate: 1,
          travelRate: 1,
          otherRate: 1,
          annualFee: 0,
        },
      ),
    ).toThrow('Monthly spend values cannot be negative');
  });
});

describe('calculateFeeBreakEvenMonthlySpend', () => {
  const mixedSpend = {
    food: 12000,
    fuel: 6000,
    shopping: 15000,
    travel: 8000,
    other: 9000,
  };

  it('computes monthly spend needed to recover annual fee for current mix', () => {
    const breakEven = calculateFeeBreakEvenMonthlySpend(mixedSpend, {
      foodRate: 1.5,
      fuelRate: 0,
      shoppingRate: 5,
      travelRate: 1,
      otherRate: 0.5,
      annualFee: 1000,
    });

    // Annual rewards at ₹50,000/mo = ₹12,660 -> blended rate 2.11% -> 1000 / (12 * 0.0211) = 3949.44 -> ₹3,950/mo
    expect(breakEven).toBe(3950);
  });

  it('returns 0 when annual fee is zero', () => {
    expect(
      calculateFeeBreakEvenMonthlySpend(mixedSpend, {
        foodRate: 1,
        fuelRate: 1,
        shoppingRate: 1,
        travelRate: 1,
        otherRate: 1,
        annualFee: 0,
      }),
    ).toBe(0);
  });

  it('returns null when mix produces zero rewards or total spend is zero', () => {
    expect(
      calculateFeeBreakEvenMonthlySpend(
        { food: 0, fuel: 5000, shopping: 0, travel: 0, other: 0 },
        {
          foodRate: 2,
          fuelRate: 0,
          shoppingRate: 5,
          travelRate: 1,
          otherRate: 1,
          annualFee: 1000,
        },
      ),
    ).toBeNull();

    expect(
      calculateFeeBreakEvenMonthlySpend(
        { food: 0, fuel: 0, shopping: 0, travel: 0, other: 0 },
        {
          foodRate: 5,
          fuelRate: 5,
          shoppingRate: 5,
          travelRate: 5,
          otherRate: 5,
          annualFee: 1000,
        },
      ),
    ).toBeNull();
  });

  it('returns null when stored reward caps prevent recovering annual fee', () => {
    expect(
      calculateFeeBreakEvenMonthlySpend(
        { food: 10000, fuel: 0, shopping: 0, travel: 0, other: 0 },
        {
          foodRate: 5,
          fuelRate: 0,
          shoppingRate: 0,
          travelRate: 0,
          otherRate: 0,
          annualFee: 3000,
          foodRewardCap: 200,
        },
      ),
    ).toBeNull();
  });
});

describe('findBestTwoCardCombo', () => {
  it('picks category winners, applies caps and both fees, and returns combo when it beats best single card', () => {
    const spend = {
      food: 10000,
      fuel: 8000,
      shopping: 15000,
      travel: 0,
      other: 0,
    };

    const cards = [
      {
        id: 'card-shop',
        bankId: 'b1',
        bankName: 'HDFC Bank',
        cardName: 'Shopping Plus',
        minCibilScore: 720,
        cibilEligible: true,
        rates: {
          foodRate: 2,
          fuelRate: 0,
          shoppingRate: 5,
          travelRate: 1,
          otherRate: 1,
          annualFee: 1000,
        },
      },
      {
        id: 'card-fuel',
        bankId: 'b2',
        bankName: 'Axis Bank',
        cardName: 'Fuel Max',
        minCibilScore: 700,
        cibilEligible: true,
        rates: {
          foodRate: 1,
          fuelRate: 5,
          shoppingRate: 1,
          travelRate: 0,
          otherRate: 0.5,
          annualFee: 500,
          fuelRewardCap: 300,
        },
      },
    ];

    // Single best (Shopping Plus): food 2400 + shopping 9000 - 1000 = 10400
    // Combo: food (2400, Shopping Plus) + shopping (9000, Shopping Plus) + fuel (capped 300/mo = 3600/yr, Fuel Max)
    // Total rewards = 15000, combined fees = 1500, net = 13500 (> 10400)
    const combo = findBestTwoCardCombo(spend, cards, 10400);

    expect(combo).not.toBeNull();
    expect(combo?.estimatedAnnualRewards).toBe(15000);
    expect(combo?.combinedAnnualFee).toBe(1500);
    expect(combo?.netBenefit).toBe(13500);
    expect(combo?.extraBenefitOverBestSingle).toBe(3100);
    expect(
      combo?.categoryAssignments.find((a) => a.category === 'fuel')?.assignedCardId,
    ).toBe('card-fuel');
    expect(
      combo?.categoryAssignments.find((a) => a.category === 'shopping')?.assignedCardId,
    ).toBe('card-shop');
  });

  it('returns null when no two-card combo beats the best single card', () => {
    const spend = {
      food: 0,
      fuel: 0,
      shopping: 20000,
      travel: 0,
      other: 0,
    };

    const cards = [
      {
        id: 'card-a',
        bankId: 'b1',
        bankName: 'HDFC Bank',
        cardName: 'Card A',
        minCibilScore: 720,
        cibilEligible: true,
        rates: {
          foodRate: 2,
          fuelRate: 0,
          shoppingRate: 5,
          travelRate: 1,
          otherRate: 1,
          annualFee: 500,
        },
      },
      {
        id: 'card-b',
        bankId: 'b2',
        bankName: 'SBI',
        cardName: 'Card B',
        minCibilScore: 720,
        cibilEligible: true,
        rates: {
          foodRate: 1,
          fuelRate: 4,
          shoppingRate: 3,
          travelRate: 1,
          otherRate: 1,
          annualFee: 500,
        },
      },
    ];

    // Card A already wins shopping (12000 - 500 = 11500); adding Card B lowers net benefit to 11000
    expect(findBestTwoCardCombo(spend, cards, 11500)).toBeNull();
  });
});
