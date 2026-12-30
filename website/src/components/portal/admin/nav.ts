import type { NavItem } from '../shell';
export type Staff = 'admin' | 'finance' | 'support';
/** `who` lists the roles besides administrators. */
export const adminNav: (NavItem & { who: Staff[] })[] = [
  { href: '/admin', ar: 'غرفة التحكم', en: 'Control room', icon: 'home', who: ['support', 'finance'] },
  { href: '/admin/shipments', ar: 'الشحنات', en: 'Shipments', icon: 'parcel', who: ['support', 'finance'], group: { ar: 'التشغيل', en: 'Operations' } },
  { href: '/admin/matching', ar: 'ليه المشوار ده؟', en: 'Matching inspector', icon: 'search', who: ['support'] },
  { href: '/admin/trouble', ar: 'بلاغات ونزاعات', en: 'Incidents and claims', icon: 'alert', who: ['support', 'finance'] },
  { href: '/admin/support', ar: 'رسايل الدعم', en: 'Support inbox', icon: 'message', who: ['support'] },
  { href: '/admin/commuters', ar: 'الماشيين والتوثيق', en: 'Commuters', icon: 'user', who: ['support'], group: { ar: 'الأطراف', en: 'People' } },
  { href: '/admin/companies', ar: 'الشركات', en: 'Companies', icon: 'shop', who: ['support', 'finance'] },
  { href: '/admin/carriers', ar: 'شركات الشحن', en: 'Shipping companies', icon: 'network', who: ['support'] },
  { href: '/admin/points', ar: 'النقط والمحلات', en: 'Points', icon: 'pin', who: ['support'] },
  { href: '/admin/users', ar: 'الحسابات والأدوار', en: 'Users and roles', icon: 'team', who: [] },
  { href: '/admin/areas', ar: 'المناطق والخطوط', en: 'Areas and lines', icon: 'line', who: ['support'], group: { ar: 'الشبكة', en: 'Network' } },
  { href: '/admin/demand', ar: 'نكبر فين؟', en: 'Demand and supply', icon: 'map', who: ['support', 'finance'] },
  { href: '/admin/trust', ar: 'سياسة الثقة', en: 'Trust policy', icon: 'shield', who: [] },
  { href: '/admin/work', ar: 'أنظمة الشغل', en: 'Work modes', icon: 'clock', who: [] },
  { href: '/admin/countries', ar: 'البلاد', en: 'Countries', icon: 'globe', who: [] },
  { href: '/admin/pricing', ar: 'الأسعار والعمولة', en: 'Pricing', icon: 'ticket', who: ['finance'], group: { ar: 'الفلوس', en: 'Money' } },
  { href: '/admin/cash', ar: 'الكاش', en: 'Cash', icon: 'wallet', who: ['finance'] },
  { href: '/admin/payouts', ar: 'التحويلات', en: 'Payouts', icon: 'out', who: ['finance'] },
  { href: '/admin/ledger', ar: 'دفتر الحسابات', en: 'Ledger', icon: 'list', who: ['finance'] },
  { href: '/admin/growth', ar: 'محاكي النمو', en: 'Growth simulator', icon: 'play', who: ['finance'] },
  { href: '/admin/analytics', ar: 'الأرقام', en: 'Analytics', icon: 'chart', who: ['support', 'finance'] },
  { href: '/admin/studio', ar: 'استوديو الموقع', en: 'Website studio', icon: 'brush', who: [], group: { ar: 'الموقع', en: 'Website' } },
  { href: '/admin/journal', ar: 'الجرنال', en: 'Journal', icon: 'list', who: [] },
  { href: '/admin/content', ar: 'الإعلان وصفحات الخطوط', en: 'Notice and line pages', icon: 'line', who: [] },
  { href: '/admin/leads', ar: 'الاستفسارات', en: 'Enquiries', icon: 'phone', who: ['support'] },
  { href: '/admin/testimonials', ar: 'آراء الناس', en: 'Testimonials', icon: 'star', who: ['support'] },
  { href: '/admin/audit', ar: 'سجل العمليات', en: 'Audit log', icon: 'lock', who: [], group: { ar: 'النظام', en: 'System' } },
  { href: '/admin/settings', ar: 'الإعدادات', en: 'Settings', icon: 'settings', who: [] },
];
export const maySee = (role: Staff, who: Staff[]): boolean => role === 'admin' || who.includes(role);
