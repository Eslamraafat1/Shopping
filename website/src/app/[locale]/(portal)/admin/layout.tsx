import { brand } from '@/config/brand';
import { redirect } from 'next/navigation';
import type { ReactNode } from 'react';
import { localeOf, type LocaleParams } from '@/app/document';
import { adminNav, maySee } from '@/components/portal/admin/nav';
import { PortalShell } from '@/components/portal/shell';
import { roleLabel } from '@/lib/labels';
import { requirePerson } from '@/server/session';

export default async function AdminLayout({ children, params }: LocaleParams & { children: ReactNode }) {
  const locale = await localeOf(params), me = await requirePerson(locale, 'admin');
  if (!me.staff) redirect(`/${locale}`);
  const role = me.staff;
  return <PortalShell items={adminNav.filter((i) => maySee(role, i.who)).map(({ href, ar, en, icon, group }) => ({ href, ar, en, icon, ...(group ? { group } : {}) }))} line="aubergine" who={{ title: locale === 'ar' ? `إدارة ${brand.name.ar}` : `${brand.name.en} control`, sub: `${me.name} · ${roleLabel(role, locale)}` }}>{children}</PortalShell>;
}
