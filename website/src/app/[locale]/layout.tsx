import type { Metadata, Viewport } from 'next';
import { Changa, Rakkas, Vazirmatn } from 'next/font/google';
import { notFound } from 'next/navigation';
import { hasLocale } from 'next-intl';
import { setRequestLocale } from 'next-intl/server';
import type { ReactNode } from 'react';
import { Providers } from '@/components/providers';
import { brand } from '@/config/brand';
import { routing } from '@/i18n/routing';
import '../globals.css';

const changa = Changa({ subsets: ['arabic', 'latin'], variable: '--font-changa', display: 'swap' });
const vazirmatn = Vazirmatn({ subsets: ['arabic', 'latin'], variable: '--font-vazirmatn', display: 'swap' });
const rakkas = Rakkas({ weight: '400', subsets: ['arabic', 'latin'], variable: '--font-rakkas', display: 'swap', preload: false });

export const generateStaticParams = () => routing.locales.map((locale) => ({ locale }));
export const viewport: Viewport = { themeColor: [{ media: '(prefers-color-scheme: light)', color: '#eff3f1' }, { media: '(prefers-color-scheme: dark)', color: '#1a0b17' }] };

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const l = locale === 'en' ? 'en' : 'ar';
  return { metadataBase: new URL(process.env.APP_URL ?? `https://${brand.domain}`), title: { default: `${brand.name[l]} | ${brand.tagline[l]}`, template: `%s | ${brand.name[l]}` } };
}

export default async function LocaleLayout({ children, params }: { children: ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  return (
    <html lang={locale} dir={locale === 'ar' ? 'rtl' : 'ltr'} className={`${changa.variable} ${vazirmatn.variable} ${rakkas.variable}`} suppressHydrationWarning>
      <body><Providers>{children}</Providers></body>
    </html>
  );
}
