import type { ReactNode } from 'react';
import { setRequestLocale } from 'next-intl/server';
import { NextIntlClientProvider } from 'next-intl';
import { baseMetadata, Document, localeOf, viewport, type LocaleParams } from '@/app/document';
import { routing } from '@/i18n/routing';

export { viewport };
export const generateStaticParams = () => routing.locales.map((locale) => ({ locale }));
export const generateMetadata = async ({ params }: LocaleParams) => baseMetadata(await localeOf(params));

export default async function SiteLayout({ children, params }: LocaleParams & { children: ReactNode }) {
  const locale = await localeOf(params);
  setRequestLocale(locale);
  return <Document locale={locale}><NextIntlClientProvider messages={{}}>{children}</NextIntlClientProvider></Document>;
}
