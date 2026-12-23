const FEATURED_INSTITUTIONS = [
  { name: 'State Bank of India', logo: '/logos/sbi.svg' },
  { name: 'HDFC Bank', logo: '/logos/hdfc.svg' },
  { name: 'ICICI Bank', logo: '/logos/icici.svg' },
  { name: 'Axis Bank', logo: '/logos/axis.svg' },
  { name: 'Bajaj Finance', logo: '/logos/bajaj.svg' },
  { name: 'Kotak Mahindra Bank', logo: '/logos/kotak.svg' },
  { name: 'Bank of Baroda', logo: '/logos/bob.svg' },
  { name: 'IDFC FIRST Bank', logo: '/logos/idfc.svg' },
] as const;

export function SupportedBanksStrip() {
  return (
    <section
      aria-label="Supported financial institutions"
      className="rounded-[20px] border border-slate-200/80 bg-white px-5 py-4 shadow-sm sm:px-6"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
          Comparing across leading banks &amp; NBFCs
        </p>

        <div className="flex flex-wrap items-center gap-2">
          {FEATURED_INSTITUTIONS.map((bank) => (
            <div
              key={bank.name}
              title={bank.name}
              className="flex h-8 w-11 items-center justify-center rounded-lg border border-slate-200/80 bg-slate-50/60 p-1.5"
            >
              <img
                src={bank.logo}
                alt={`${bank.name} logo`}
                loading="lazy"
                className="h-full w-full object-contain"
              />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
