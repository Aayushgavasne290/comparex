export interface LoanEmiResult {
  emi: number;
  totalPayment: number;
  totalInterest: number;
  processingFee: number;
  totalCost: number;
}

export function calculateLoanEmi(
  principal: number,
  annualRatePercent: number,
  tenureMonths: number,
  processingFeePercent = 0,
  processingFeeFixed = 0,
): LoanEmiResult {
  if (principal <= 0) {
    throw new Error('Principal must be greater than 0');
  }
  if (annualRatePercent < 0) {
    throw new Error('Interest rate cannot be negative');
  }
  if (tenureMonths <= 0 || !Number.isInteger(tenureMonths)) {
    throw new Error('Tenure months must be a positive whole number');
  }
  if (processingFeePercent < 0 || processingFeeFixed < 0) {
    throw new Error('Processing fee cannot be negative');
  }

  const processingFee =
    processingFeeFixed > 0
      ? Number(processingFeeFixed.toFixed(2))
      : Number(((principal * processingFeePercent) / 100).toFixed(2));

  let emi: number;
  let totalPayment: number;
  let totalInterest: number;

  if (annualRatePercent === 0) {
    emi = Number((principal / tenureMonths).toFixed(2));
    totalPayment = Number(principal.toFixed(2));
    totalInterest = 0;
  } else {
    const monthlyRate = annualRatePercent / 12 / 100;
    const factor = Math.pow(1 + monthlyRate, tenureMonths);
    const rawEmi = (principal * monthlyRate * factor) / (factor - 1);

    emi = Number(rawEmi.toFixed(2));
    totalPayment = Number((rawEmi * tenureMonths).toFixed(2));
    totalInterest = Number((totalPayment - principal).toFixed(2));
  }

  const totalCost = Number((totalPayment + processingFee).toFixed(2));

  return {
    emi,
    totalPayment,
    totalInterest,
    processingFee,
    totalCost,
  };
}
