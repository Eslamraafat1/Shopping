import type { NavItem } from '../shell';
export const carrierNav: NavItem[] = [
  { href: '/carrier', ar: 'المناطق والعجز', en: 'Areas and gaps', icon: 'map' },
  { href: '/carrier/capacity', ar: 'اطلب طاقة', en: 'Request capacity', icon: 'add' },
  { href: '/carrier/people', ar: 'اللي بيوصّلولك', en: 'Assigned commuters', icon: 'team' },
  { href: '/carrier/shipments', ar: 'شحناتك', en: 'Your shipments', icon: 'parcel', group: { ar: 'الشحن', en: 'Shipping' } },
  { href: '/carrier/new', ar: 'شحنة جديدة', en: 'New shipment', icon: 'add' },
  { href: '/carrier/import', ar: 'رفع ملف', en: 'Import', icon: 'upload' },
  { href: '/carrier/returns', ar: 'مرتجعات وتعويضات', en: 'Returns and claims', icon: 'refund' },
  { href: '/carrier/overflow', ar: 'مين يشيل الأول', en: 'Overflow rules', icon: 'filter' },
  { href: '/carrier/network', ar: 'مناديبك وشبكتك', en: 'Couriers and network', icon: 'network' },
  { href: '/carrier/branding', ar: 'اسمك على كل طرد', en: 'White label', icon: 'brush' },
  { href: '/carrier/wallet', ar: 'كشف الحساب', en: 'Statement', icon: 'wallet', group: { ar: 'الحساب', en: 'Account' } },
  { href: '/carrier/plan', ar: 'الباقة والفواتير', en: 'Plan and invoices', icon: 'ticket' },
  { href: '/carrier/analytics', ar: 'الأرقام', en: 'Analytics', icon: 'chart' },
  { href: '/carrier/team', ar: 'الفريق', en: 'Team', icon: 'team' },
  { href: '/carrier/developers', ar: 'الربط والـ API', en: 'API and webhooks', icon: 'code' },
  { href: '/carrier/settings', ar: 'الإعدادات', en: 'Settings', icon: 'settings' },
];
