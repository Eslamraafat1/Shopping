import { brand } from './brand';

const { legal, contacts } = brand;
/** What the legal pages say about the company. Filling a fact in brand.ts fills it here; until then the page says plainly that it is missing. */
export const facts = {
  ar: {
    name: brand.name.ar as string,
    entity: legal.entity?.ar ?? '[يُستكمل: الكيان القانوني]',
    register: legal.commercialRegister ?? '[يُستكمل: رقم السجل التجاري]',
    tax: legal.taxId ?? '[يُستكمل: الرقم الضريبي]',
    address: contacts.address?.ar ?? '[يُستكمل: العنوان المسجل]',
    email: contacts.email ?? '[يُستكمل: البريد الإلكتروني للتواصل]',
  },
  en: {
    name: brand.name.en as string,
    entity: legal.entity?.en ?? '[To complete: legal entity]',
    register: legal.commercialRegister ?? '[To complete: commercial register number]',
    tax: legal.taxId ?? '[To complete: tax number]',
    address: contacts.address?.en ?? '[To complete: registered address]',
    email: contacts.email ?? '[To complete: contact e-mail]',
  },
};
/** A legal page as plain text, with the same facts filled in. */
export const fillFacts = (text: string) => text.replace(/^import .*\n+/gm, '').replace(/\{facts\.(ar|en)\.(\w+)\}/g, (_, l: 'ar' | 'en', k: string) => facts[l][k as keyof typeof facts.ar]);
