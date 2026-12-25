import { redirect } from 'next/navigation';
import type { ReactNode } from 'react';
import { localeOf, type LocaleParams } from '@/app/document';
import { meNav } from '@/components/portal/me/nav';
import { PortalShell } from '@/components/portal/shell';
import { requirePerson } from '@/server/session';

export default async function MeLayout({ children, params }: LocaleParams & { children: ReactNode }) {
  const locale = await localeOf(params), me = await requirePerson(locale, 'me');
  if (!me.commuterId) redirect(`/${locale}/sign-in?join=commuter`);
  return <PortalShell items={meNav} line="mango" who={{ title: locale === 'ar' ? 'ماشي بالمرّة' : 'Commuter', sub: me.name }}>{children}</PortalShell>;
}
