import { calculateFdMaturity } from './fd-calculator';

describe('calculateFdMaturity', () => {
  it('computes quarterly compounded FD maturity rounded to 2 decimals', () => {
    const result = calculateFdMaturity(100000, 7, 12, 4);

    expect(result.maturityAmount).toBe(107185.9);
    expect(result.interestEarned).toBe(7185.9);
  });

  it('computes fractional tenure in years (18 months = 1.5 years)', () => {
    const result = calculateFdMaturity(50000, 7.5, 18, 4);

    expect(result.maturityAmount).toBe(55895.36);
    expect(result.interestEarned).toBe(5895.36);
  });

  it('handles annual compounding (n = 1)', () => {
    const result = calculateFdMaturity(100000, 8, 24, 1);

    expect(result.maturityAmount).toBe(116640);
    expect(result.interestEarned).toBe(16640);
  });

  it('returns principal when interest rate is 0%', () => {
    const result = calculateFdMaturity(25000, 0, 12, 4);

    expect(result.maturityAmount).toBe(25000);
    expect(result.interestEarned).toBe(0);
  });

  it('throws on invalid principal, rate, tenure, or compounding', () => {
    expect(() => calculateFdMaturity(0, 7, 12, 4)).toThrow();
    expect(() => calculateFdMaturity(10000, -1, 12, 4)).toThrow();
    expect(() => calculateFdMaturity(10000, 7, 0, 4)).toThrow();
    expect(() => calculateFdMaturity(10000, 7, 12, 0)).toThrow();
  });
});
