import { headers } from 'next/headers';
import type { ReactNode } from 'react';
import { baseMetadata, Document, localeOf, viewport, type LocaleParams } from '@/app/document';
import { bootMotion } from '@/lib/motion-boot';
import { loadSite } from '@/server/site';
import { PortalProviders } from '@/components/portal/providers';

export { viewport };
export const generateMetadata = async ({ params }: LocaleParams) => ({ ...baseMetadata(await localeOf(params)), robots: { index: false, follow: false } });

export default async function PortalLayout({ children, params }: LocaleParams & { children: ReactNode }) {
  await loadSite(); const locale = await localeOf(params), nonce = (await headers()).get('x-nonce') ?? undefined;
  return <Document locale={locale} nonce={nonce}><script nonce={nonce} suppressHydrationWarning dangerouslySetInnerHTML={{ __html: bootMotion }} /><PortalProviders locale={locale}>{children}</PortalProviders></Document>;
}
