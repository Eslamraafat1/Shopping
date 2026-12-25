import type { ReactNode } from 'react';
import { localeOf, type LocaleParams } from '@/app/document';
import { companyNav } from '@/components/portal/company/nav';
import { CompanySwitch } from '@/components/portal/company-switch';
import { CompanyProvider } from '@/components/portal/context';
import { PortalShell } from '@/components/portal/shell';
import { currentCompany, requirePerson } from '@/server/session';

export default async function CompanyLayout({ children, params }: LocaleParams & { children: ReactNode }) {
  const locale = await localeOf(params), me = await requirePerson(locale, 'company'), c = await currentCompany(me, 'brand', locale);
  return <CompanyProvider value={{ id: c.id, name: c.name, status: c.status, role: c.role, base: 'company' }}><PortalShell items={companyNav} line="sky" who={{ title: c.name, sub: me.name }} extra={<CompanySwitch all={c.all} id={c.id} />}>{children}</PortalShell></CompanyProvider>;
}
