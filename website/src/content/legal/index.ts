import { brand } from '@/config/brand';
import type { LegalPage } from '../types';

const updated = '2026-12-25';

export const legalPages: LegalPage[] = [
  {
    slug: 'privacy',
    updated,
    ar: { title: 'سياسة الخصوصية', description: 'ما نجمعه من بيانات، ولماذا، ومن يطلع عليه، ومدة الاحتفاظ به، وحقوقك.' },
    en: { title: 'Privacy policy', description: 'What we collect, why, who sees it, how long we keep it, and your rights.' },
    load: { ar: () => import('./privacy.ar.mdx'), en: () => import('./privacy.en.mdx') },
  },
  {
    slug: 'terms',
    updated,
    ar: { title: 'الشروط العامة', description: `القواعد التي تسري على كل من يستخدم موقع ${brand.name.ar} وتطبيقها.` },
    en: { title: 'General terms', description: `The rules for everyone who uses the ${brand.name.en} website and app.` },
    load: { ar: () => import('./terms.ar.mdx'), en: () => import('./terms.en.mdx') },
  },
  {
    slug: 'commuter-terms',
    updated,
    ar: { title: 'شروط المتنقلين', description: 'ما يلتزم به من ينقل الطرود، وما نلتزم به تجاهه: الأجر والنقد والسلامة.' },
    en: { title: 'Commuter terms', description: 'What people who carry parcels agree to, and what we owe them: pay, cash and safety.' },
    load: { ar: () => import('./commuter-terms.ar.mdx'), en: () => import('./commuter-terms.en.mdx') },
  },
  {
    slug: 'company-terms',
    updated,
    ar: { title: 'شروط الشركات', description: `الأسعار والتحصيل والمرتجعات والتزامات من يرسل طرودًا عبر ${brand.name.ar}.` },
    en: { title: 'Company terms', description: 'Prices, cash collection, returns and duties for companies that send parcels.' },
    load: { ar: () => import('./company-terms.ar.mdx'), en: () => import('./company-terms.en.mdx') },
  },
  {
    slug: 'prohibited',
    updated,
    ar: { title: 'الأصناف الممنوعة', description: `ما لا يُنقل عبر ${brand.name.ar}، وما تفعله إذا شككت في طرد.` },
    en: { title: 'Prohibited items', description: `What cannot travel through ${brand.name.en}, and what to do if you suspect a parcel.` },
    load: { ar: () => import('./prohibited.ar.mdx'), en: () => import('./prohibited.en.mdx') },
  },
  {
    slug: 'claims',
    updated,
    ar: { title: 'سياسة المطالبات', description: 'خطوات طلب التعويض عن فقد أو تلف، والأدلة المطلوبة، وكيف يُتخذ القرار.' },
    en: { title: 'Claims policy', description: 'How to claim for loss or damage, what evidence helps, and how a decision is made.' },
    load: { ar: () => import('./claims.ar.mdx'), en: () => import('./claims.en.mdx') },
  },
  {
    slug: 'delete-account',
    updated,
    ar: { title: 'حذف الحساب', description: 'أين تحذف حسابك، وما يُحذف فورًا، وما يبقى دون اسمك ولماذا.' },
    en: { title: 'Deleting your account', description: 'Where to delete your account, what goes at once, and what is kept without your name and why.' },
    load: { ar: () => import('./delete-account.ar.mdx'), en: () => import('./delete-account.en.mdx') },
  },
];
