import { BestTwoCardCombo, CardMatchItem } from '../api/cards';
import { LoanOfferItem } from '../api/loans';
import { formatInr } from '../data/fdRates';
import {
  calculateMaxEligibleGoldLoan,
  GOLD_LOAN_OFFERS,
  GOLD_RATE_PER_GRAM_INR,
  RBI_MAX_GOLD_LTV_PERCENT,
} from '../data/goldLoans';

export interface FaqAssistantAnswer {
  answered: boolean;
  message: string;
}

export interface CardSpendBreakdownInput {
  food: number;
  fuel: number;
  shopping: number;
  travel: number;
  other: number;
}

export interface CardAssistantContext {
  cards: readonly CardMatchItem[];
  bestCombo: BestTwoCardCombo | null;
  spend: CardSpendBreakdownInput;
  monthlySpend: number;
  cibilScore: number;
}

export interface LoanAssistantContext {
  offers: readonly LoanOfferItem[];
  loanLabel: string;
  principal: number;
  tenureYears: number;
  cibilScore: number;
}

export const CARD_QUICK_PROMPTS = [
  'Why is this card ranked first?',
  'Which card is best for fuel?',
  'How do annual fees compare?',
  'How are rewards calculated?',
] as const;

export const LOAN_QUICK_PROMPTS = [
  'Why is this loan ranked first?',
  'How do processing fees compare?',
  'What is the lowest monthly EMI?',
  'How does 75% gold loan LTV work?',
  'Can gold loans help a low CIBIL score?',
] as const;

function formatBreakEvenLabel(card: CardMatchItem): string {
  if (card.annualFee <= 0) {
    return 'No annual fee (instant break-even)';
  }
  if (card.feeBreakEvenMonthlySpend === null) {
    return 'not recoverable on your current mix';
  }
  return `${formatInr(card.feeBreakEvenMonthlySpend)}/mo`;
}

function summarizeTopCategories(card: CardMatchItem): string {
  const entries = [
    { label: 'Shopping', value: card.categoryBreakdown.shopping },
    { label: 'Food', value: card.categoryBreakdown.food },
    { label: 'Travel', value: card.categoryBreakdown.travel },
    { label: 'Fuel', value: card.categoryBreakdown.fuel },
    { label: 'Other', value: card.categoryBreakdown.other },
  ]
    .filter((item) => item.value > 0)
    .sort((a, b) => b.value - a.value);

  if (entries.length === 0) {
    return 'no positive category rewards on your current spend';
  }
  return entries
    .slice(0, 3)
    .map((item) => `${item.label} (${formatInr(item.value)}/yr)`)
    .join(', ');
}

function answerRankedFirstCard(ctx: CardAssistantContext): FaqAssistantAnswer {
  const top = ctx.cards[0];
  const second = ctx.cards[1];

  const parts: string[] = [
    `${top.cardName} (${top.bankName}) is ranked #1 because CompareX orders cards by highest estimated net annual benefit (estimated annual rewards minus annual fee). On your ${formatInr(ctx.monthlySpend)}/mo spend, it earns ${formatInr(top.estimatedAnnualRewards)}/yr in rewards minus its ${formatInr(top.annualFee)} annual fee, giving ${formatInr(top.netBenefit)}/yr net value.`,
  ];

  parts.push(`Its largest reward drivers here are ${summarizeTopCategories(top)}.`);

  if (second) {
    const gap = top.netBenefit - second.netBenefit;
    parts.push(
      `It leads #2 ${second.cardName} (${formatInr(second.netBenefit)}/yr net benefit) by ${formatInr(gap)}/yr.`,
    );
  }

  parts.push(
    top.cibilEligible
      ? `Your CIBIL score (${ctx.cibilScore}) meets its ${top.minCibilScore}+ requirement.`
      : `Note: it prefers a ${top.minCibilScore}+ CIBIL score compared with your current ${ctx.cibilScore}.`,
  );

  if (ctx.bestCombo) {
    parts.push(
      `Tip: pairing ${ctx.bestCombo.cardA.cardName} + ${ctx.bestCombo.cardB.cardName} improves net benefit to ${formatInr(ctx.bestCombo.netBenefit)}/yr (+${formatInr(ctx.bestCombo.extraBenefitOverBestSingle)}/yr over this single card).`,
    );
  }

  return { answered: true, message: parts.join(' ') };
}

function answerFuelQuestion(ctx: CardAssistantContext): FaqAssistantAnswer {
  const { spend, cards, bestCombo } = ctx;

  if (spend.fuel <= 0) {
    const fuelCards = cards.filter((card) =>
      card.bestRewardLabel.toLowerCase().includes('fuel'),
    );
    const names =
      fuelCards.length > 0
        ? fuelCards.map((c) => `${c.cardName} (${c.rewardRateDisplay})`).join(' and ')
        : cards[0].cardName;
    return {
      answered: true,
      message: `Your Fuel spend is currently ₹0/mo, so every card shows ₹0/yr in fuel rewards right now. Increase the Fuel slider above ₹0 to compute exact cashback—cards tailored for fuel in this list include ${names}.`,
    };
  }

  const annualFuelSpend = spend.fuel * 12;
  const byFuel = [...cards].sort((a, b) => {
    if (b.categoryBreakdown.fuel !== a.categoryBreakdown.fuel) {
      return b.categoryBreakdown.fuel - a.categoryBreakdown.fuel;
    }
    return b.netBenefit - a.netBenefit;
  });

  const bestFuel = byFuel[0];
  if (bestFuel.categoryBreakdown.fuel <= 0) {
    return {
      answered: true,
      message: `On ${formatInr(spend.fuel)}/mo (${formatInr(annualFuelSpend)}/yr) in fuel spend, none of the compared cards currently earn positive fuel rewards.`,
    };
  }

  const ratePercent = (
    (bestFuel.categoryBreakdown.fuel / annualFuelSpend) *
    100
  ).toFixed(2);

  const runnerUp = byFuel[1];
  const parts: string[] = [
    `For your ${formatInr(spend.fuel)}/mo fuel spend (${formatInr(annualFuelSpend)}/yr), ${bestFuel.cardName} (${bestFuel.bankName}) gives the highest fuel reward at ${formatInr(bestFuel.categoryBreakdown.fuel)}/yr (~${ratePercent}% effective rate).`,
  ];

  if (runnerUp && runnerUp.categoryBreakdown.fuel > 0) {
    const runnerRate = (
      (runnerUp.categoryBreakdown.fuel / annualFuelSpend) *
      100
    ).toFixed(2);
    parts.push(
      `Next best for fuel is ${runnerUp.cardName} at ${formatInr(runnerUp.categoryBreakdown.fuel)}/yr (~${runnerRate}%).`,
    );
  }

  if (cards[0].id !== bestFuel.id && cards[0].categoryBreakdown.fuel === 0) {
    parts.push(
      `Overall #1 card ${cards[0].cardName} earns ₹0 on fuel.`,
    );
  }

  if (bestCombo) {
    const fuelAssignment = bestCombo.categoryAssignments.find(
      (a) => a.category === 'fuel',
    );
    if (fuelAssignment) {
      parts.push(
        `In the Best Two-Card Combo, Fuel is assigned to ${fuelAssignment.assignedCardName} (${formatInr(fuelAssignment.annualReward)}/yr).`,
      );
    }
  }

  return { answered: true, message: parts.join(' ') };
}

function answerFeesQuestion(ctx: CardAssistantContext): FaqAssistantAnswer {
  const { cards, bestCombo } = ctx;
  const top = cards[0];
  const sortedByFee = [...cards].sort((a, b) => {
    if (a.annualFee !== b.annualFee) {
      return a.annualFee - b.annualFee;
    }
    return b.netBenefit - a.netBenefit;
  });
  const lowestFeeCard = sortedByFee[0];
  const highestFeeCard = sortedByFee[sortedByFee.length - 1];

  const parts: string[] = [
    `#1 ranked ${top.cardName} has a ${formatInr(top.annualFee)} annual fee and breaks even at ${formatBreakEvenLabel(top)} with your current category mix.`,
  ];

  if (lowestFeeCard.id !== top.id) {
    parts.push(
      `Lowest annual fee is ${lowestFeeCard.cardName} at ${formatInr(lowestFeeCard.annualFee)}/yr (break-even: ${formatBreakEvenLabel(lowestFeeCard)}).`,
    );
  }

  if (
    highestFeeCard.id !== top.id &&
    highestFeeCard.id !== lowestFeeCard.id
  ) {
    parts.push(
      `Highest annual fee is ${highestFeeCard.cardName} at ${formatInr(highestFeeCard.annualFee)}/yr (break-even: ${formatBreakEvenLabel(highestFeeCard)}).`,
    );
  }

  const breakEvenSummary = cards
    .slice(0, 3)
    .map(
      (c) =>
        `${c.cardName}: ${formatInr(c.annualFee)} fee (${formatBreakEvenLabel(c)})`,
    )
    .join('; ');
  parts.push(`Top cards fee & break-even summary: ${breakEvenSummary}.`);

  if (bestCombo) {
    parts.push(
      `The Best Two-Card Combo subtracts both annual fees (${formatInr(bestCombo.combinedAnnualFee)}/yr combined) and still beats any single card by ${formatInr(bestCombo.extraBenefitOverBestSingle)}/yr.`,
    );
  }

  return { answered: true, message: parts.join(' ') };
}

function answerRewardsQuestion(
  q: string,
  ctx: CardAssistantContext,
): FaqAssistantAnswer {
  const { cards, bestCombo, spend, monthlySpend } = ctx;

  // Handle two-card combo questions directly when asked.
  if (/\b(combo|two[\s-]?card|2[\s-]?card|pair)\b/.test(q)) {
    if (bestCombo) {
      const assigned = bestCombo.categoryAssignments
        .filter((item) => item.monthlySpend > 0)
        .map((item) => `${item.label} → ${item.assignedCardName} (${formatInr(item.annualReward)}/yr)`)
        .join(', ');
      return {
        answered: true,
        message: `The best two-card combo is ${bestCombo.cardA.cardName} + ${bestCombo.cardB.cardName}, yielding ${formatInr(bestCombo.estimatedAnnualRewards)}/yr rewards minus ${formatInr(bestCombo.combinedAnnualFee)}/yr combined fees = ${formatInr(bestCombo.netBenefit)}/yr net benefit (+${formatInr(bestCombo.extraBenefitOverBestSingle)}/yr vs best single card). Category split: ${assigned}.`,
      };
    }
    return {
      answered: true,
      message: `No two-card combo currently beats the best single card (${cards[0].cardName} at ${formatInr(cards[0].netBenefit)}/yr net benefit) after subtracting both annual fees on your current spend mix.`,
    };
  }

  // Handle single specific spending category queries (food, shopping, travel).
  const categoryChecks: Array<{
    regex: RegExp;
    key: keyof CardSpendBreakdownInput;
    label: string;
  }> = [
    { regex: /\b(food|dining|restaurant)\b/, key: 'food', label: 'Food & Dining' },
    { regex: /\bshopping\b/, key: 'shopping', label: 'Shopping' },
    { regex: /\b(travel|flight|hotel)\b/, key: 'travel', label: 'Travel' },
  ];

  const matchedCats = categoryChecks.filter((c) => c.regex.test(q));
  if (matchedCats.length === 1) {
    const target = matchedCats[0];
    const catSpend = spend[target.key];
    if (catSpend <= 0) {
      return {
        answered: true,
        message: `Your monthly ${target.label} spend is currently ₹0/mo, so all cards show ₹0/yr for ${target.label} rewards. Adjust the ${target.label} slider to compare earnings.`,
      };
    }
    const sorted = [...cards].sort(
      (a, b) => b.categoryBreakdown[target.key] - a.categoryBreakdown[target.key],
    );
    const winner = sorted[0];
    const annualCatSpend = catSpend * 12;
    const ratePct = (
      (winner.categoryBreakdown[target.key] / annualCatSpend) *
      100
    ).toFixed(2);
    return {
      answered: true,
      message: `For ${target.label} (${formatInr(catSpend)}/mo), ${winner.cardName} earns the most at ${formatInr(winner.categoryBreakdown[target.key])}/yr (~${ratePct}% effective rate), with ${formatInr(winner.netBenefit)}/yr overall net benefit.`,
    };
  }

  const byGrossRewards = [...cards].sort(
    (a, b) => b.estimatedAnnualRewards - a.estimatedAnnualRewards,
  );
  const highestGross = byGrossRewards[0];
  const topNet = cards[0];

  const parts: string[] = [
    `Rewards are estimated by multiplying your monthly spend in each category by 12 and that card's category reward rate (applying any stored monthly caps).`,
    `On ${formatInr(monthlySpend)}/mo total spend, ${highestGross.cardName} generates the highest gross rewards (${formatInr(highestGross.estimatedAnnualRewards)}/yr).`,
  ];

  if (topNet.id === highestGross.id) {
    parts.push(
      `After subtracting its ${formatInr(topNet.annualFee)} fee, it also leads in net benefit at ${formatInr(topNet.netBenefit)}/yr.`,
    );
  } else {
    parts.push(
      `After fees, #1 ranked ${topNet.cardName} wins on net benefit (${formatInr(topNet.netBenefit)}/yr = ${formatInr(topNet.estimatedAnnualRewards)}/yr rewards − ${formatInr(topNet.annualFee)} fee).`,
    );
  }

  parts.push(`Top card breakdown: ${summarizeTopCategories(topNet)}.`);

  if (topNet.monthlyRewardCap !== null && topNet.monthlyRewardCap !== undefined) {
    parts.push(
      `Note: ${topNet.cardName} has a stored monthly reward cap of ${formatInr(topNet.monthlyRewardCap)}/mo.`,
    );
  }

  return { answered: true, message: parts.join(' ') };
}

/**
 * Deterministic rule-based assistant for Credit Card comparison questions.
 */
export function answerCardComparisonQuestion(
  question: string,
  context: CardAssistantContext,
): FaqAssistantAnswer {
  const q = question.trim().toLowerCase();
  if (!q) {
    return {
      answered: false,
      message:
        'Please type a question about rewards, fuel, fees, or why the top card is ranked first — or check the FAQs below.',
    };
  }

  if (context.cards.length === 0) {
    return {
      answered: false,
      message:
        'I cannot answer right now because there are no card comparison results loaded. Please review the FAQs below.',
    };
  }

  const isFuelQuestion = /\b(fuel|petrol|diesel|gas)\b/.test(q);
  const isRankFirstQuestion =
    !isFuelQuestion &&
    (/\bwhy\b.*\b(first|1st|#?1|top|best|ranked?|win)\b/.test(q) ||
      /\b(ranked?|rank)\b.*\b(first|1st|#?1|top)\b/.test(q) ||
      /\b(first\s*rank|top\s*ranked)\b/.test(q));

  if (isRankFirstQuestion) {
    return answerRankedFirstCard(context);
  }

  if (isFuelQuestion) {
    return answerFuelQuestion(context);
  }

  if (/\b(fee|fees|annual|charge|charges|break[\s-]?even|recover)\b/.test(q)) {
    return answerFeesQuestion(context);
  }

  if (
    /\b(reward|rewards|cashback|points?|benefit|net\s*benefit|earn|earnings|combo|two[\s-]?card|2[\s-]?card|pair|food|dining|shopping|travel)\b/.test(
      q,
    )
  ) {
    return answerRewardsQuestion(q, context);
  }

  return {
    answered: false,
    message:
      'I cannot answer that question from the current card comparison rules and results. Please review the FAQs below:',
  };
}

/**
 * Deterministic rule-based assistant for Loan & EMI comparison questions.
 */
export function answerLoanComparisonQuestion(
  question: string,
  context: LoanAssistantContext,
): FaqAssistantAnswer {
  const q = question.trim().toLowerCase();
  if (!q) {
    return {
      answered: false,
      message:
        'Please ask about why a loan is ranked first, EMIs, processing fees, CIBIL fit, or 75% Gold Loan LTV — or review the FAQs below.',
    };
  }

  if (
    /\b(gold|ltv|22k|24k|gram|grams|jewelry|jewellery|collateral|bullet|overdraft)\b/.test(
      q,
    )
  ) {
    const lowestGold = [...GOLD_LOAN_OFFERS].sort(
      (a, b) => a.interestRate - b.interestRate,
    )[0];
    const sample50g = calculateMaxEligibleGoldLoan(50, '22K');
    return {
      answered: true,
      message: `Under RBI's ${RBI_MAX_GOLD_LTV_PERCENT}% Loan-to-Value (LTV) cap, gold loan eligibility is calculated at 75% of pledged gold value (currently ${formatInr(GOLD_RATE_PER_GRAM_INR['22K'])}/g for 22K and ${formatInr(GOLD_RATE_PER_GRAM_INR['24K'])}/g for 24K — so 50g of 22K gold worth ${formatInr(sample50g.marketValue)} qualifies for up to ${formatInr(sample50g.maxLoan)}). CompareX lists EMI, Bullet, and Overdraft schemes starting from ${lowestGold.interestRate.toFixed(2)}% p.a. (${lowestGold.bankName}), and timely EMIs also help strengthen a ${context.cibilScore} CIBIL score.`,
    };
  }

  if (/\b(cibil|score|low|eligibility|eligible|qualify|minimum|improve|build)\b/.test(q)) {
    const eligibleOffers = context.offers.filter((offer) => offer.cibilEligible);
    const minScore =
      context.offers.length > 0
        ? Math.min(...context.offers.map((offer) => offer.minCibilScore))
        : null;
    const offerSummary =
      context.offers.length > 0
        ? `At your saved CIBIL score of ${context.cibilScore}, ${eligibleOffers.length} of ${context.offers.length} ${context.loanLabel} lenders match your eligibility threshold (minimum score starts at ${minScore}+). `
        : `Your saved CIBIL score is ${context.cibilScore}. `;
    return {
      answered: true,
      message: `${offerSummary}If your score is below 720, secured Gold Loans (up to ${RBI_MAX_GOLD_LTV_PERCENT}% RBI LTV) rely primarily on pledged gold collateral, making them easier to qualify for—paying monthly EMIs on time helps build positive CIBIL history.`,
    };
  }

  if (context.offers.length === 0) {
    return {
      answered: false,
      message:
        'No loan offers are currently loaded to answer from. Please review the FAQs below:',
    };
  }

  const top = context.offers[0];
  const second = context.offers[1];

  if (
    /\bwhy\b.*\b(first|1st|#?1|top|best|ranked?|win)\b/.test(q) ||
    /\b(ranked?|rank)\b.*\b(first|1st|#?1|top)\b/.test(q)
  ) {
    const gapText = second
      ? ` It beats #2 ${second.bankName} (${formatInr(second.totalCost)}) by ${formatInr(second.totalCost - top.totalCost)} over ${context.tenureYears} years.`
      : '';
    return {
      answered: true,
      message: `${top.bankName} is ranked #1 for your ${formatInr(context.principal)} ${context.loanLabel} because offers are ranked by lowest total borrowing cost (principal + total interest + processing fee). Its total cost is ${formatInr(top.totalCost)} at ${top.interestRate.toFixed(2)}% p.a. with ${formatInr(top.emi)}/mo EMI and ${formatInr(top.processingFee)} fee.${gapText}`,
    };
  }

  if (/\b(fee|fees|processing|charges)\b/.test(q)) {
    const lowestFee = [...context.offers].sort(
      (a, b) => a.processingFee - b.processingFee,
    )[0];
    return {
      answered: true,
      message: `#1 ${top.bankName} charges a processing fee of ${formatInr(top.processingFee)} (${top.processingFeePercent}%). The lowest processing fee in this comparison is ${lowestFee.bankName} at ${formatInr(lowestFee.processingFee)} (${lowestFee.processingFeePercent}%).`,
    };
  }

  if (/\b(emi|monthly|interest|rate|tenure)\b/.test(q)) {
    const lowestEmi = [...context.offers].sort((a, b) => a.emi - b.emi)[0];
    return {
      answered: true,
      message: `For ${formatInr(context.principal)} over ${context.tenureYears} years, the lowest monthly EMI is ${lowestEmi.bankName} at ${formatInr(lowestEmi.emi)}/mo (${lowestEmi.interestRate.toFixed(2)}% p.a., total interest ${formatInr(lowestEmi.totalInterest)}).`,
    };
  }

  return {
    answered: false,
    message:
      'I cannot answer that question from the current loan comparison rules and results. Please review the FAQs below:',
  };
}
