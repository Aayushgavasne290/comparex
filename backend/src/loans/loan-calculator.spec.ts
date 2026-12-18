import { calculateLoanEmi } from './loan-calculator';

describe('calculateLoanEmi', () => {
  it('computes EMI, total interest, processing fee, and total cost accurately', () => {
    const result = calculateLoanEmi(100000, 12, 12, 1);

    expect(result.emi).toBe(8884.88);
    expect(result.totalPayment).toBe(106618.55);
    expect(result.totalInterest).toBe(6618.55);
    expect(result.processingFee).toBe(1000);
    expect(result.totalCost).toBe(107618.55);
  });

  it('handles 0% interest rate without division by zero', () => {
    const result = calculateLoanEmi(120000, 0, 12, 0.5);

    expect(result.emi).toBe(10000);
    expect(result.totalPayment).toBe(120000);
    expect(result.totalInterest).toBe(0);
    expect(result.processingFee).toBe(600);
    expect(result.totalCost).toBe(120600);
  });

  it('handles 1-month boundary tenure', () => {
    const result = calculateLoanEmi(50000, 12, 1, 0);

    expect(result.emi).toBe(50500);
    expect(result.totalPayment).toBe(50500);
    expect(result.totalInterest).toBe(500);
    expect(result.totalCost).toBe(50500);
  });

  it('throws on invalid principal, negative rate, non-integer tenure, or negative fee', () => {
    expect(() => calculateLoanEmi(0, 10, 12, 0)).toThrow();
    expect(() => calculateLoanEmi(10000, -2, 12, 0)).toThrow();
    expect(() => calculateLoanEmi(10000, 10, 0, 0)).toThrow();
    expect(() => calculateLoanEmi(10000, 10, 12.5, 0)).toThrow();
    expect(() => calculateLoanEmi(10000, 10, 12, -1)).toThrow();
  });
});
