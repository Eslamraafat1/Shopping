import '@/app/scenes.css';
import type { ReactNode } from 'react';
import { setRequestLocale } from 'next-intl/server';
import { NextIntlClientProvider } from 'next-intl';
import { baseMetadata, Document, localeOf, viewport, type LocaleParams } from '@/app/document';
import { Extras } from '@/components/site/extras';
import { Footer } from '@/components/site/footer';
import { Header } from '@/components/site/header';
import { routing } from '@/i18n/routing';
import { bootMotion } from '@/lib/motion-boot';
import { tFor } from '@/lib/pair';

export { viewport };
export const generateStaticParams = () => routing.locales.map((locale) => ({ locale }));
export const generateMetadata = async ({ params }: LocaleParams) => baseMetadata(await localeOf(params));

export default async function SiteLayout({ children, params }: LocaleParams & { children: ReactNode }) {
  const locale = await localeOf(params);
  setRequestLocale(locale);
  return (
    <Document locale={locale}>
      <script dangerouslySetInnerHTML={{ __html: bootMotion }} />
      <NextIntlClientProvider messages={{}}>
        <a href="#main" className="fixed start-4 top-2 z-[60] -translate-y-24 rounded-md bg-ink px-5 py-3 font-bold text-bg focus:translate-y-0">{tFor(locale)('عدّي على المحتوى', 'Skip to content')}</a>
        <Header />
        {children}
        <Footer l={locale} />
        <Extras />
      </NextIntlClientProvider>
    </Document>
  );
}
