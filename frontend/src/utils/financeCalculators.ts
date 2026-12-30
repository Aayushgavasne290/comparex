import {
  BankFdInstitution,
  CalculatedFdOffer,
  CustomerCategory,
  formatInr,
} from '../data/fdRates';

export interface FdRealReturnResult {
  grossInterest: number;
  taxAmount: number;
  postTaxInterest: number;
  postTaxMaturity: number;
  postTaxCagrPercent: number;
  realMaturityValue: number;
  realGain: number;
  realReturnRatePercent: number;
  beatsInflation: boolean;
}

export function calculateFdRealReturn(params: {
  principal: number;
  maturityAmount: number;
  durationMonths: number;
  taxSlabPercent: number;
  inflationPercent: number;
}): FdRealReturnResult {
  const {
    principal,
    maturityAmount,
    durationMonths,
    taxSlabPercent,
    inflationPercent,
  } = params;

  const grossInterest = Math.max(0, maturityAmount - principal);
  const taxRate = Math.min(Math.max(taxSlabPercent, 0), 50) / 100;
  const taxAmount = Math.round(grossInterest * taxRate);
  const postTaxInterest = grossInterest - taxAmount;
  const postTaxMaturity = principal + postTaxInterest;

  const years = Math.max(durationMonths / 12, 1 / 12);
  const postTaxCagrPercent =
    principal > 0
      ? (Math.pow(postTaxMaturity / principal, 1 / years) - 1) * 100
      : 0;

  const inflationFactor = Math.pow(
    1 + Math.max(inflationPercent, 0) / 100,
    years,
  );
  const realMaturityValue = Math.round(postTaxMaturity / inflationFactor);
  const realGain = realMaturityValue - principal;
  const realReturnRatePercent =
    ((1 + postTaxCagrPercent / 100) / (1 + Math.max(inflationPercent, 0) / 100) -
      1) *
    100;

  return {
    grossInterest,
    taxAmount,
    postTaxInterest,
    postTaxMaturity,
    postTaxCagrPercent: Number(postTaxCagrPercent.toFixed(2)),
    realMaturityValue,
    realGain,
    realReturnRatePercent: Number(realReturnRatePercent.toFixed(2)),
    beatsInflation: realReturnRatePercent >= 0,
  };
}

export function explainFdRanking(
  offer: CalculatedFdOffer,
  allOffers: CalculatedFdOffer[],
): string {
  if (allOffers.length === 0) return '';
  const top = allOffers[0];
  const nextDifferent = allOffers.find(
    (item) => item.maturityAmount < top.maturityAmount,
  );

  if (offer.rank === 1) {
    const coverText = offer.isDicgcCovered
      ? 'with DICGC bank insurance up to ₹5 lakh'
      : 'as an NBFC fixed deposit (higher yield, no DICGC cover)';
    if (nextDifferent) {
      const lead = offer.maturityAmount - nextDifferent.maturityAmount;
      return `Ranked #1 with ${offer.rate.toFixed(2)}% p.a. (${offer.slabLabel}), earning ${formatInr(lead)} more than ${nextDifferent.institution.name} ${coverText}.`;
    }
    return `Ranked #1 at ${offer.rate.toFixed(2)}% p.a. (${offer.slabLabel}) ${coverText}.`;
  }

  const gap = top.maturityAmount - offer.maturityAmount;
  return `Earns ${formatInr(gap)} less maturity than #1 ${top.institution.name} (${offer.rate.toFixed(2)}% p.a. · ${offer.slabLabel}).`;
}

export interface FdLadderRung {
  rungNumber: number;
  tenureMonths: number;
  tenureLabel: string;
  allocatedPrincipal: number;
  institutionName: string;
  logoPath: string;
  rate: number;
  maturityAmount: number;
  interestEarned: number;
  isDicgcCovered: boolean;
}

export interface FdLadderPlan {
  rungs: FdLadderRung[];
  totalPrincipal: number;
  totalMaturity: number;
  totalInterest: number;
  blendedYieldPercent: number;
}

export function calculateQuickFdMaturity(
  principal: number,
  annualRatePercent: number,
  durationMonths: number,
  compoundingPerYear = 4,
): number {
  if (principal <= 0 || durationMonths <= 0) return 0;
  const years = durationMonths / 12;
  const r = annualRatePercent / 100;
  const n = Math.max(1, compoundingPerYear);
  return Math.round(principal * Math.pow(1 + r / n, n * years));
}

export function calculateFdLadderPlan(params: {
  totalPrincipal: number;
  rungCount: 3 | 4 | 5;
  institutions: BankFdInstitution[];
  category: CustomerCategory;
}): FdLadderPlan {
  const { totalPrincipal, rungCount, institutions, category } = params;
  const rungTenures: Record<3 | 4 | 5, number[]> = {
    3: [12, 24, 36],
    4: [12, 24, 36, 48],
    5: [12, 24, 36, 48, 60],
  };

  const tenures = rungTenures[rungCount];
  const baseSlice = Math.floor(totalPrincipal / rungCount);
  let remainder = totalPrincipal - baseSlice * rungCount;

  const rungs: FdLadderRung[] = tenures.map((months, idx) => {
    const allocatedPrincipal = baseSlice + (remainder > 0 ? 1 : 0);
    if (remainder > 0) remainder -= 1;

    let bestInst: BankFdInstitution | null = null;
    let bestRate = -1;

    for (const inst of institutions) {
      const slab = inst.slabs.find(
        (s) => months >= s.minMonths && months <= s.maxMonths,
      );
      if (!slab) continue;
      const rate = category === 'SENIOR' ? slab.seniorRate : slab.regularRate;
      if (rate > bestRate) {
        bestRate = rate;
        bestInst = inst;
      }
    }

    const effectiveRate = bestRate > 0 ? bestRate : 6.75;
    const maturityAmount = calculateQuickFdMaturity(
      allocatedPrincipal,
      effectiveRate,
      months,
      bestInst?.compoundingPerYear ?? 4,
    );

    return {
      rungNumber: idx + 1,
      tenureMonths: months,
      tenureLabel: `${months / 12} ${months === 12 ? 'year' : 'years'}`,
      allocatedPrincipal,
      institutionName: bestInst?.shortName ?? 'Top Eligible Bank',
      logoPath: bestInst?.logoPath ?? '',
      rate: effectiveRate,
      maturityAmount,
      interestEarned: Math.max(0, maturityAmount - allocatedPrincipal),
      isDicgcCovered: bestInst ? bestInst.type !== 'NBFC' : true,
    };
  });

  const totalMaturity = rungs.reduce((acc, r) => acc + r.maturityAmount, 0);
  const totalInterest = Math.max(0, totalMaturity - totalPrincipal);
  const weightedRate =
    totalPrincipal > 0
      ? rungs.reduce((acc, r) => acc + r.rate * r.allocatedPrincipal, 0) /
        totalPrincipal
      : 0;

  return {
    rungs,
    totalPrincipal,
    totalMaturity,
    totalInterest,
    blendedYieldPercent: Number(weightedRate.toFixed(2)),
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

export function simulateLoanPrepaymentClient(
  principal: number,
  annualRatePercent: number,
  tenureMonths: number,
  extraMonthlyPayment = 0,
): LoanPrepaymentSimulation {
  if (principal <= 0 || tenureMonths <= 0) {
    return {
      baseMonths: 0,
      newMonths: 0,
      monthsSaved: 0,
      baseTotalInterest: 0,
      newTotalInterest: 0,
      interestSaved: 0,
      baseEmi: 0,
      yearlySchedule: [],
    };
  }

  const monthlyRate = Math.max(0, annualRatePercent) / 12 / 100;
  let baseEmi: number;
  if (annualRatePercent <= 0) {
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
        if (extraMonthlyPayment <= 0) {
          yearPrincipal += principalB;
          yearInterest += interestB;
        }
      }

      if (prepayBalance > 0.01) {
        prepayMonths += 1;
        const interestP = prepayBalance * monthlyRate;
        const desired = baseEmi + Math.max(0, extraMonthlyPayment);
        const principalP = Math.min(
          prepayBalance,
          Math.max(0, desired - interestP),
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
      principalPaid: Math.round(yearPrincipal),
      interestPaid: Math.round(yearInterest),
      endingBalanceBase: Math.round(baseBalance),
      endingBalancePrepay: Math.round(prepayBalance),
    });
  }

  const roundedBase = Math.round(baseTotalInterest);
  const roundedNew = Math.round(newTotalInterest);
  const effectiveNewMonths =
    extraMonthlyPayment > 0 ? prepayMonths : tenureMonths;

  return {
    baseMonths: tenureMonths,
    newMonths: effectiveNewMonths,
    monthsSaved: Math.max(0, tenureMonths - effectiveNewMonths),
    baseTotalInterest: roundedBase,
    newTotalInterest: roundedNew,
    interestSaved: Math.max(0, roundedBase - roundedNew),
    baseEmi: Math.round(baseEmi),
    yearlySchedule,
  };
}

export function calculateQuickLoanEmi(
  principal: number,
  annualRatePercent: number,
  tenureYears: number,
): { emi: number; totalInterest: number; totalPayment: number } {
  const months = Math.max(1, Math.round(tenureYears * 12));
  if (principal <= 0) {
    return { emi: 0, totalInterest: 0, totalPayment: 0 };
  }
  if (annualRatePercent <= 0) {
    return {
      emi: Math.round(principal / months),
      totalInterest: 0,
      totalPayment: Math.round(principal),
    };
  }
  const r = annualRatePercent / 12 / 100;
  const f = Math.pow(1 + r, months);
  const rawEmi = (principal * r * f) / (f - 1);
  const totalPayment = Math.round(rawEmi * months);
  return {
    emi: Math.round(rawEmi),
    totalPayment,
    totalInterest: Math.max(0, totalPayment - principal),
  };
}
