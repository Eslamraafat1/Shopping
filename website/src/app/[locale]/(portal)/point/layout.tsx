import type { ReactNode } from 'react';
import { localeOf, type LocaleParams } from '@/app/document';
import { PointProvider } from '@/components/portal/point/context';
import { pointNav } from '@/components/portal/point/nav';
import { PortalShell } from '@/components/portal/shell';
import { currentPoint, requirePerson } from '@/server/session';

export default async function PointLayout({ children, params }: LocaleParams & { children: ReactNode }) {
  const locale = await localeOf(params), me = await requirePerson(locale, 'point'), p = await currentPoint(me, locale);
  return <PointProvider id={p.id}><PortalShell items={pointNav} line="aubergine" who={{ title: p[locale], sub: me.name }}>{children}</PortalShell></PointProvider>;
}
