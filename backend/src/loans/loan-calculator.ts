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

export interface AmortizationYearPoint {
  year: number;
  principalPaid: number;
  interestPaid: number;
  endingBalanceBase: number;
  endingBalancePrepay: number;
}

export interface LoanPrepaymentSimulation {
  baseMonths: number;
  newMonths: number;
  monthsSaved: number;
  baseTotalInterest: number;
  newTotalInterest: number;
  interestSaved: number;
  baseEmi: number;
  yearlySchedule: AmortizationYearPoint[];
}

export function simulateLoanPrepayment(
  principal: number,
  annualRatePercent: number,
  tenureMonths: number,
  extraMonthlyPayment = 0,
): LoanPrepaymentSimulation {
  if (principal <= 0) {
    throw new Error('Principal must be greater than 0');
  }
  if (annualRatePercent < 0) {
    throw new Error('Interest rate cannot be negative');
  }
  if (tenureMonths <= 0 || !Number.isInteger(tenureMonths)) {
    throw new Error('Tenure months must be a positive whole number');
  }
  if (extraMonthlyPayment < 0) {
    throw new Error('Extra monthly payment cannot be negative');
  }

  const monthlyRate = annualRatePercent / 12 / 100;
  let baseEmi: number;
  if (annualRatePercent === 0) {
    baseEmi = principal / tenureMonths;
  } else {
    const factor = Math.pow(1 + monthlyRate, tenureMonths);
    baseEmi = (principal * monthlyRate * factor) / (factor - 1);
  }

  let baseBalance = principal;
  let prepayBalance = principal;
  let baseTotalInterest = 0;
  let newTotalInterest = 0;
  let prepayMonths = 0;

  const totalYears = Math.ceil(tenureMonths / 12);
  const yearlySchedule: AmortizationYearPoint[] = [];

  for (let year = 1; year <= totalYears; year++) {
    let yearPrincipal = 0;
    let yearInterest = 0;

    for (let m = 1; m <= 12; m++) {
      const monthIdx = (year - 1) * 12 + m;
      if (monthIdx > tenureMonths) break;

      if (baseBalance > 0.01) {
        const interestB = baseBalance * monthlyRate;
        const principalB = Math.min(baseBalance, baseEmi - interestB);
        baseBalance = Math.max(0, baseBalance - principalB);
        baseTotalInterest += interestB;
        if (extraMonthlyPayment === 0) {
          yearPrincipal += principalB;
          yearInterest += interestB;
        }
      }

      if (prepayBalance > 0.01) {
        prepayMonths += 1;
        const interestP = prepayBalance * monthlyRate;
        const desiredPayment = baseEmi + extraMonthlyPayment;
        const principalP = Math.min(
          prepayBalance,
          Math.max(0, desiredPayment - interestP),
        );
        prepayBalance = Math.max(0, prepayBalance - principalP);
        newTotalInterest += interestP;
        if (extraMonthlyPayment > 0) {
          yearPrincipal += principalP;
          yearInterest += interestP;
        }
      }
    }

    yearlySchedule.push({
      year,
      principalPaid: Number(yearPrincipal.toFixed(0)),
      interestPaid: Number(yearInterest.toFixed(0)),
      endingBalanceBase: Number(baseBalance.toFixed(0)),
      endingBalancePrepay: Number(prepayBalance.toFixed(0)),
    });
  }

  const roundedBaseInterest = Number(baseTotalInterest.toFixed(0));
  const roundedNewInterest = Number(newTotalInterest.toFixed(0));
  const effectiveNewMonths = extraMonthlyPayment > 0 ? prepayMonths : tenureMonths;

  return {
    baseMonths: tenureMonths,
    newMonths: effectiveNewMonths,
    monthsSaved: Math.max(0, tenureMonths - effectiveNewMonths),
    baseTotalInterest: roundedBaseInterest,
    newTotalInterest: roundedNewInterest,
    interestSaved: Math.max(0, roundedBaseInterest - roundedNewInterest),
    baseEmi: Number(baseEmi.toFixed(2)),
    yearlySchedule,
  };
}
