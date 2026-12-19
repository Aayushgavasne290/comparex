const BANK_LOGO_MAP: Array<[string, string]> = [
  ['shriram', '/logos/shriram.svg'],
  ['bajaj', '/logos/bajaj.svg'],
  ['hdfc', '/logos/hdfc.svg'],
  ['icici', '/logos/icici.svg'],
  ['state bank', '/logos/sbi.svg'],
  ['sbi', '/logos/sbi.svg'],
  ['axis', '/logos/axis.svg'],
  ['idfc', '/logos/idfc.svg'],
  ['kotak', '/logos/kotak.svg'],
  ['baroda', '/logos/bob.svg'],
  ['pnb', '/logos/pnb.svg'],
  ['punjab national', '/logos/pnb.svg'],
  ['canara', '/logos/canara.svg'],
  ['union bank', '/logos/union.svg'],
  ['federal', '/logos/federal.svg'],
  ['bandhan', '/logos/bandhan.svg'],
  ['yes bank', '/logos/yes.svg'],
  ['indusind', '/logos/indusind.svg'],
  ['rbl', '/logos/rbl.svg'],
];

export function getBankLogoPath(bankName: string): string | null {
  const lower = bankName.toLowerCase();
  const match = BANK_LOGO_MAP.find(([keyword]) => lower.includes(keyword));
  return match ? match[1] : null;
}

export function getBankInitials(bankName: string): string {
  const parts = bankName.trim().split(/\s+/);
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return `${parts[0][0] ?? ''}${parts[1][0] ?? ''}`.toUpperCase();
}
