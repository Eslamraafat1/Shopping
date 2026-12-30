import { siteLive } from '@/lib/site-live';
import { brand } from './brand';

/** Contact details and legal facts: what the owner filled in the studio, otherwise what brand.ts holds. Read while drawing, never kept in a constant. */
export function company() {
  const f = siteLive()?.facts ?? {}, b = brand.contacts, two = (ar: string | undefined, en: string | undefined, or: { ar: string; en: string } | null) => (ar || en ? { ar: ar || en!, en: en || ar! } : or);
  return {
    email: f.email || b.email, phone: f.phone || b.phone, whatsapp: f.whatsapp || b.whatsapp, address: two(f.addressAr, f.addressEn, b.address),
    socials: { facebook: f.facebook || brand.socials.facebook, instagram: f.instagram || brand.socials.instagram, tiktok: f.tiktok || brand.socials.tiktok, linkedin: f.linkedin || brand.socials.linkedin },
    stores: { ios: f.ios || brand.stores.ios, android: f.android || brand.stores.android },
    legal: { entity: two(f.entityAr, f.entityEn, brand.legal.entity), commercialRegister: f.register || brand.legal.commercialRegister, taxId: f.tax || brand.legal.taxId },
  };
}
