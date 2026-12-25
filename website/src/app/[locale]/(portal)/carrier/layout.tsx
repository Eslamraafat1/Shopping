import type { ReactNode } from 'react';
import { localeOf, type LocaleParams } from '@/app/document';
import { carrierNav } from '@/components/portal/carrier/nav';
import { CompanySwitch } from '@/components/portal/company-switch';
import { CompanyProvider } from '@/components/portal/context';
import { PortalShell } from '@/components/portal/shell';
import { currentCompany, requirePerson } from '@/server/session';

export default async function CarrierLayout({ children, params }: LocaleParams & { children: ReactNode }) {
  const locale = await localeOf(params), me = await requirePerson(locale, 'carrier'), c = await currentCompany(me, 'carrier', locale);
  return <CompanyProvider value={{ id: c.id, name: c.name, status: c.status, role: c.role, base: 'carrier' }}><PortalShell items={carrierNav} line="pistachio" who={{ title: c.name, sub: me.name }} extra={<CompanySwitch all={c.all} id={c.id} />}>{children}</PortalShell></CompanyProvider>;
}
