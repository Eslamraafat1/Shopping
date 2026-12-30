import { brand } from '@/config/brand';
import { say } from '@/lib/pair';
import type { Locale } from './brand';

export type LineColour = 'aubergine' | 'mango' | 'sky' | 'pistachio';
export interface Stop { path: string; ar: string; en: string }
export interface NavLine { colour: LineColour; ar: string; en: string; stops: Stop[] }

/** The site as a transit map: every page is a stop on the line of the side it serves. Menu, footer, palette, breadcrumbs and sitemap all read this. */
export const navLines: NavLine[] = [
  { colour: 'mango', ar: 'ماشي بالمرّة', en: 'Commuters', stops: [
    { path: '/commuters', ar: 'اشتغل على سكتك', en: 'Carry on your way' }, { path: '/earnings', ar: 'احسب مشوارك', en: 'Work out a trip' }, { path: '/trust', ar: 'الأمان والثقة', en: 'Trust and safety' }, { path: '/app', ar: 'التطبيق', en: 'The app' }] },
  { colour: 'sky', ar: 'البراندات', en: 'Brands', stops: [
    { path: '/brands', ar: 'شبكة شحن باسمك', en: 'Your own network' }, { path: '/same-day', ar: 'توصيل نفس اليوم', en: 'Same-day' }, { path: '/pricing', ar: 'الأسعار', en: 'Pricing' }, { path: '/enterprise', ar: 'الشركات الكبيرة', en: 'Enterprise' }, { path: '/developers', ar: 'المطوّرين', en: 'Developers' }] },
  { colour: 'pistachio', ar: 'شركات الشحن', en: 'Shipping companies', stops: [
    { path: '/shipping-companies', ar: 'سعة زيادة وقت الزحمة', en: 'Extra capacity' }, { path: '/lines', ar: 'الخطوط', en: 'Lines' }, { path: '/points', ar: 'النقط والمحلات', en: 'Points and shops' }, { path: '/platform', ar: 'المنصة', en: 'The platform' }] },
  { colour: 'aubergine', ar: brand.name.ar, en: brand.name.en, stops: [
    { path: '/how-it-works', ar: 'بيشتغل إزاي', en: 'How it works' }, { path: '/about', ar: 'الفكرة', en: 'The idea' }, { path: '/blog', ar: 'الجرنال', en: 'Journal' }, { path: '/help', ar: 'المساعدة', en: 'Help' }, { path: '/contact', ar: 'كلّمنا', en: 'Contact' }, { path: '/track', ar: 'تتبّع طرد', en: 'Track a parcel' }] },
];
export const legalStops: Stop[] = [
  { path: '/privacy', ar: 'الخصوصية', en: 'Privacy' }, { path: '/terms', ar: 'الشروط', en: 'Terms' }, { path: '/commuter-terms', ar: 'شروط المشاوير', en: 'Commuter terms' }, { path: '/company-terms', ar: 'شروط الشركات', en: 'Company terms' }, { path: '/prohibited', ar: 'الممنوعات', en: 'Prohibited goods' }, { path: '/claims', ar: 'التعويضات', en: 'Claims' }, { path: '/delete-account', ar: 'حذف الحساب', en: 'Delete your account' },
];
export const industryStops: Stop[] = [
  { path: '/for/fashion', ar: 'الهدوم', en: 'Fashion' }, { path: '/for/shoes-and-bags', ar: 'الجزم والشنط', en: 'Shoes and bags' }, { path: '/for/beauty-and-perfume', ar: 'البرفان والتجميل', en: 'Beauty and perfume' }, { path: '/for/accessories', ar: 'الإكسسوارات', en: 'Accessories' }, { path: '/for/books-and-gifts', ar: 'الكتب والهدايا', en: 'Books and gifts' }, { path: '/for/handmade', ar: 'الهاند ميد', en: 'Handmade' }, { path: '/for/electronics-and-spare-parts', ar: 'الإلكترونيات وقطع الغيار', en: 'Electronics and spare parts' }, { path: '/for/print-and-documents', ar: 'المطبوعات والمستندات', en: 'Print and documents' },
];
export const allStops: Stop[] = [{ path: '/', ar: 'الرئيسية', en: 'Home' }, ...navLines.flatMap((x) => x.stops), ...industryStops, ...legalStops];
export const stopName = (path: string, l: Locale): string | undefined => { const s = allStops.find((x) => x.path === path); return s && say(l, s); };
