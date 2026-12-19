import { calculateLoanEmi } from './loan-calculator';

describe('calculateLoanEmi', () => {
  it('computes EMI, interest, fixed fee, and total cost accurately', () => {
    const result = calculateLoanEmi(3000000, 8.15, 180, 0, 12000);

    expect(Math.round(result.emi)).toBe(28930);
    expect(result.processingFee).toBe(12000);
    expect(result.totalCost).toBeCloseTo(
      result.totalPayment + result.processingFee,
      2,
    );
  });

  it('computes percentage-based processing fee when fixed fee is zero', () => {
    const result = calculateLoanEmi(1000000, 9.0, 60, 1.5, 0);

    expect(result.processingFee).toBe(15000);
    expect(result.totalInterest).toBeGreaterThan(0);
  });

  it('handles zero percent interest without dividing by zero', () => {
    const result = calculateLoanEmi(120000, 0, 12, 0, 0);

    expect(result.emi).toBe(10000);
    expect(result.totalInterest).toBe(0);
    expect(result.totalCost).toBe(120000);
  });
});
