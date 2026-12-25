// Copied from website/src/engines/phone.ts by website/scripts/sync-contract.mjs. Edit it there.
const plans: Record<string, { dial: string; mobile: RegExp }> = {
  EG: { dial: '20', mobile: /^1[0125]\d{8}$/ },
  SA: { dial: '966', mobile: /^5\d{8}$/ },
  AE: { dial: '971', mobile: /^5[024568]\d{7}$/ },
};

/** Normalises a mobile number, including Arabic-Indic digits, to E.164. Returns null if invalid. */
export function toE164(input: string, country: string): string | null {
  const plan = plans[country];
  if (!plan) return null;
  const western = input
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[\s().\-\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '');
  if (!/^\+?\d+$/.test(western)) return null;
  let digits = western.replace(/^\+/, '').replace(/^00/, '');
  if (digits.startsWith(plan.dial)) digits = digits.slice(plan.dial.length);
  else if (western.startsWith('+') || western.startsWith('00')) return null;
  digits = digits.replace(/^0/, '');
  return plan.mobile.test(digits) ? `+${plan.dial}${digits}` : null;
}
