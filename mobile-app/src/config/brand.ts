// Copied from website/src/config/brand.ts by website/scripts/sync-contract.mjs. Edit it there.
/**
 * The single place that holds the brand. Changing a value here changes it on the
 * site, in emails and in the app (`npm run contract:sync` copies it across).
 * A value of `null` is a fact only the owner can supply; HANDOVER.md lists them.
 */
export const brand = {
  name: { ar: 'بالمرّة', en: 'Belmarra' },
  tagline: { ar: 'إنت رايح رايح. خد دي بالمرّة.', en: "You're going anyway. Take this along." },
  domain: 'belmarra.app',
  appScheme: 'belmarra',
  bundleId: 'app.belmarra.mobile',
  contacts: {
    email: null as string | null,
    phone: null as string | null,
    whatsapp: null as string | null,
    address: null as { ar: string; en: string } | null,
  },
  stores: { ios: null as string | null, android: null as string | null },
  socials: {
    facebook: null as string | null,
    instagram: null as string | null,
    tiktok: null as string | null,
    linkedin: null as string | null,
  },
  legal: {
    entity: null as { ar: string; en: string } | null,
    commercialRegister: null as string | null,
    taxId: null as string | null,
  },
  defaultCountry: 'EG',
  countries: {
    EG: { currency: 'EGP', minorUnits: 2, dialCode: '20', timeZone: 'Africa/Cairo', live: true },
    SA: { currency: 'SAR', minorUnits: 2, dialCode: '966', timeZone: 'Asia/Riyadh', live: false },
    AE: { currency: 'AED', minorUnits: 2, dialCode: '971', timeZone: 'Asia/Dubai', live: false },
  },
} as const;

export type CountryCode = keyof typeof brand.countries;
export type Locale = 'ar' | 'en';
