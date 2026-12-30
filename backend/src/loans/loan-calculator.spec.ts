import { calculateLoanEmi, simulateLoanPrepayment } from './loan-calculator';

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

describe('simulateLoanPrepayment', () => {
  it('reduces total interest and loan tenure when extra monthly payment is added', () => {
    const sim = simulateLoanPrepayment(3000000, 8.5, 180, 5000);

    expect(sim.baseMonths).toBe(180);
    expect(sim.newMonths).toBeLessThan(sim.baseMonths);
    expect(sim.monthsSaved).toBeGreaterThan(20);
    expect(sim.interestSaved).toBeGreaterThan(300000);
    expect(sim.yearlySchedule.length).toBe(15);
    const lastYear = sim.yearlySchedule[sim.yearlySchedule.length - 1];
    expect(lastYear.endingBalancePrepay).toBe(0);
  });

  it('matches base schedule when extra monthly payment is 0', () => {
    const sim = simulateLoanPrepayment(1000000, 9.0, 60, 0);

    expect(sim.monthsSaved).toBe(0);
    expect(sim.interestSaved).toBe(0);
    expect(sim.newTotalInterest).toBe(sim.baseTotalInterest);
  });
});
