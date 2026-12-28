import type { NavItem } from '../shell';
export const companyNav: NavItem[] = [
  { href: '/company', ar: 'النهارده', en: 'Today', icon: 'home' },
  { href: '/company/inbox', ar: 'الرسايل والإشعارات', en: 'Messages and notices', icon: 'bell' },
  { href: '/company/new', ar: 'شحنة جديدة', en: 'New shipment', icon: 'add' },
  { href: '/company/shipments', ar: 'الشحنات', en: 'Shipments', icon: 'parcel' },
  { href: '/company/import', ar: 'رفع ملف', en: 'Import', icon: 'upload' },
  { href: '/company/returns', ar: 'مرتجعات وتعويضات', en: 'Returns and claims', icon: 'refund' },
  { href: '/company/network', ar: 'شبكتي', en: 'My network', icon: 'network', group: { ar: 'الشبكة', en: 'Network' } },
  { href: '/company/overflow', ar: 'قواعد التوزيع', en: 'Overflow rules', icon: 'filter' },
  { href: '/company/branding', ar: 'اسمي عليها', en: 'Branding', icon: 'brush' },
  { href: '/company/widget', ar: 'يوصل النهارده', en: 'Same-day widget', icon: 'clock' },
  { href: '/company/wallet', ar: 'المحفظة', en: 'Wallet', icon: 'wallet', group: { ar: 'الفلوس', en: 'Money' } },
  { href: '/company/plan', ar: 'الباقة والفواتير', en: 'Plan and invoices', icon: 'ticket' },
  { href: '/company/analytics', ar: 'الأرقام', en: 'Analytics', icon: 'chart' },
  { href: '/company/team', ar: 'الفريق', en: 'Team', icon: 'team', group: { ar: 'الحساب', en: 'Account' } },
  { href: '/company/developers', ar: 'الربط والـ API', en: 'API and webhooks', icon: 'code' },
  { href: '/company/settings', ar: 'الإعدادات', en: 'Settings', icon: 'settings' },
];
