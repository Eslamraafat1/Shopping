import { Changa, Rakkas, Vazirmatn } from 'next/font/google';
import { notFound } from 'next/navigation';
import { hasLocale } from 'next-intl';
import type { Metadata, Viewport } from 'next';
import { ThemeProvider } from 'next-themes';
import type { ReactNode } from 'react';
import { brand, type Locale } from '@/config/brand';
import { routing } from '@/i18n/routing';
import { say } from '@/lib/pair';
import { colourCss, siteLive } from '@/lib/site-live';
import './globals.css';

// Only the Arabic files are fetched ahead: English pages need them too (the language switch), and four files at once held back the first picture.
const changa = Changa({ subsets: ['arabic'], variable: '--font-changa', display: 'swap' });
const vazirmatn = Vazirmatn({ subsets: ['arabic'], variable: '--font-vazirmatn', display: 'swap' });
const rakkas = Rakkas({ weight: '400', subsets: ['arabic', 'latin'], variable: '--font-rakkas', display: 'swap', preload: false });

export type LocaleParams = { params: Promise<{ locale: string }> };
export async function localeOf(params: Promise<{ locale: string }>): Promise<Locale> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  return locale;
}
export const siteUrl = (): string => process.env.APP_URL ?? `https://${brand.domain}`;
export const baseMetadata = (l: Locale): Metadata => ({
  metadataBase: new URL(siteUrl()), applicationName: brand.name[l],
  manifest: `/${l}/manifest.webmanifest`, icons: { icon: [{ url: '/favicon.ico', sizes: '48x48' }, { url: '/icons/icon.svg', type: 'image/svg+xml' }], apple: '/icons/apple-touch-icon.png' }, appleWebApp: { capable: true, title: brand.name[l] }, formatDetection: { telephone: false },
  title: { default: `${brand.name[l]} | ${say(l, brand.tagline)}`, template: `%s | ${brand.name[l]}` },
});
export const viewport: Viewport = { themeColor: [{ media: '(prefers-color-scheme: light)', color: '#eff3f1' }, { media: '(prefers-color-scheme: dark)', color: '#1a0b17' }] };

/** The two root layouts (site and portals) share this shell. */
export function Document({ locale, nonce, children }: { locale: Locale; nonce?: string | undefined; children: ReactNode }) {
  const own = siteLive(), css = own ? colourCss(own.colours) : '';
  return (
    <html lang={locale} dir={locale === 'ar' ? 'rtl' : 'ltr'} className={`${changa.variable} ${vazirmatn.variable} ${rakkas.variable}`} suppressHydrationWarning>
      <body>
        {own ? <script nonce={nonce} suppressHydrationWarning dangerouslySetInnerHTML={{ __html: `self.__bm=${JSON.stringify(own).replaceAll('<', '\\u003c')}` }} /> : null}{css ? <style nonce={nonce} suppressHydrationWarning>{css}</style> : null}
        <ThemeProvider attribute="data-theme" defaultTheme="system" enableSystem disableTransitionOnChange {...(nonce ? { nonce } : {})}>{children}</ThemeProvider>
      </body>
    </html>
  );
}
