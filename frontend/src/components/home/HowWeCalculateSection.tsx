const FORMULA_CARDS = [
  {
    title: 'Fixed Deposits & Real Return',
    formula: 'A = P × (1 + r / 4)^(4 × t)',
    summary:
      'Compounded quarterly (n = 4) across each institution’s active tenure slab, matching standard Indian retail FDs.',
    assumptions: [
      'Tax deducted on gross interest at your selected income slab before inflation adjustment.',
      'Real return applies the Fisher relation: ((1 + postTaxCAGR) / (1 + inflation)) − 1.',
      'DICGC covers up to ₹5,00,000 per depositor per scheduled bank (principal + interest); NBFC FDs are flagged separately.',
    ],
    badge: 'FD Math',
    badgeClass: 'bg-emerald-50 text-emerald-700',
  },
  {
    title: 'Loan EMI & Prepayment',
    formula: 'EMI = P × r × (1+r)^n / [(1+r)^n − 1]',
    summary:
      'Ranks lenders by total borrowing cost (principal + lifetime interest + processing fee) rather than headline rate alone.',
    assumptions: [
      'Monthly rate r = annualRate / 12 / 100 over n monthly installments.',
      'Prepayment simulation applies every extra rupee directly toward outstanding principal each month.',
      'Offers outside your CIBIL range remain visible with transparent threshold notices.',
    ],
    badge: 'Loan Math',
    badgeClass: 'bg-blue-50 text-[#155eef]',
  },
  {
    title: 'Credit Cards & Fee Break-Even',
    formula: 'Net = Σ min(Spend × Rate × 12, Cap) − Fee',
    summary:
      'Weights category reward rates against your Food, Fuel, Shopping, Travel, and Other spend while respecting monthly or category caps.',
    assumptions: [
      'Two-card combo assigns each spend category to whichever card yields more, deducting both annual fees.',
      'Fee break-even estimates the monthly spend on your current category mix needed for rewards to recover the annual fee.',
      'Excludes one-off milestone vouchers unless explicitly stored in the catalog.',
    ],
    badge: 'Card Math',
    badgeClass: 'bg-violet-50 text-violet-700',
  },
] as const;

export function HowWeCalculateSection() {
  return (
    <section
      aria-labelledby="how-we-calc-heading"
      className="rounded-[20px] border border-slate-200/90 bg-white p-6 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="max-w-2xl">
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#155eef]">
          Transparent Methodology
        </p>
        <h2
          id="how-we-calc-heading"
          className="mt-1 text-xl font-bold tracking-tight text-slate-900 dark:text-white"
        >
          How we calculate every number
        </h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Every rank, safety alert, and fee break-even uses open formulas without paid lender placement.
        </p>
      </div>

      <div className="mt-6 grid gap-5 lg:grid-cols-3">
        {FORMULA_CARDS.map((card) => (
          <article
            key={card.title}
            className="flex flex-col rounded-2xl border border-slate-200/80 bg-slate-50/50 p-5 transition duration-200 hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-sm dark:border-slate-800 dark:bg-slate-800/50"
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {card.title}
              </h3>
              <span
                className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${card.badgeClass}`}
              >
                {card.badge}
              </span>
            </div>

            <div className="mt-3 rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-xs font-semibold text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-blue-300">
              {card.formula}
            </div>

            <p className="mt-3 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              {card.summary}
            </p>

            <ul className="mt-3 space-y-1.5 border-t border-slate-200/70 pt-3 text-[11px] leading-relaxed text-slate-500 dark:border-slate-700 dark:text-slate-400">
              {card.assumptions.map((point) => (
                <li key={point} className="flex items-start gap-2">
                  <span
                    aria-hidden="true"
                    className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#155eef]"
                  />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </article>
        ))}
      </div>
    </section>
  );
}
