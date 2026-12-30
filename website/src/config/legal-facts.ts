import { brand } from './brand';
import { company } from './company-facts';

/** What the legal pages say about the company. Filling a fact in the studio (or in brand.ts) fills it here; until then the page says plainly that it is missing. */
export const facts = {
  ar: {
    name: brand.name.ar as string,
    get entity() { return company().legal.entity?.ar ?? '[يُستكمل: الكيان القانوني]'; },
    get register() { return company().legal.commercialRegister ?? '[يُستكمل: رقم السجل التجاري]'; },
    get tax() { return company().legal.taxId ?? '[يُستكمل: الرقم الضريبي]'; },
    get address() { return company().address?.ar ?? '[يُستكمل: العنوان المسجل]'; },
    get email() { return company().email ?? '[يُستكمل: البريد الإلكتروني للتواصل]'; },
  },
  en: {
    name: brand.name.en as string,
    get entity() { return company().legal.entity?.en ?? '[To complete: legal entity]'; },
    get register() { return company().legal.commercialRegister ?? '[To complete: commercial register number]'; },
    get tax() { return company().legal.taxId ?? '[To complete: tax number]'; },
    get address() { return company().address?.en ?? '[To complete: registered address]'; },
    get email() { return company().email ?? '[To complete: contact e-mail]'; },
  },
};
/** A legal page as plain text, with the same facts filled in. */
export const fillFacts = (text: string) => text.replace(/^import .*\n+/gm, '').replace(/\{facts\.(ar|en)\.(\w+)\}/g, (_, l: 'ar' | 'en', k: string) => facts[l][k as keyof typeof facts.ar]);
