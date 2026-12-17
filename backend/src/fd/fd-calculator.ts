export interface FdMaturityResult {
  maturityAmount: number;
  interestEarned: number;
}

export function calculateFdMaturity(
  principal: number,
  annualRatePercent: number,
  tenureMonths: number,
  compoundingPerYear = 4,
): FdMaturityResult {
  if (principal <= 0) {
    throw new Error('Principal must be greater than 0');
  }
  if (annualRatePercent < 0) {
    throw new Error('Interest rate cannot be negative');
  }
  if (tenureMonths <= 0) {
    throw new Error('Tenure months must be greater than 0');
  }
  if (compoundingPerYear <= 0) {
    throw new Error('Compounding frequency must be greater than 0');
  }

  const years = tenureMonths / 12;
  const ratePerPeriod = annualRatePercent / (100 * compoundingPerYear);
  const rawMaturity =
    principal * Math.pow(1 + ratePerPeriod, compoundingPerYear * years);

  const maturityAmount = Number(rawMaturity.toFixed(2));
  const interestEarned = Number((maturityAmount - principal).toFixed(2));

  return { maturityAmount, interestEarned };
}
