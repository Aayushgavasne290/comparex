import { calculateCardBenefits } from './card-calculator';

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
