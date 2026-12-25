import { headers } from 'next/headers';
import type { ReactNode } from 'react';
import { baseMetadata, Document, localeOf, viewport, type LocaleParams } from '@/app/document';
import { PortalProviders } from '@/components/portal/providers';

export { viewport };
export const generateMetadata = async ({ params }: LocaleParams) => ({ ...baseMetadata(await localeOf(params)), robots: { index: false, follow: false } });

export default async function PortalLayout({ children, params }: LocaleParams & { children: ReactNode }) {
  const locale = await localeOf(params);
  return <Document locale={locale} nonce={(await headers()).get('x-nonce') ?? undefined}><PortalProviders locale={locale}>{children}</PortalProviders></Document>;
}
