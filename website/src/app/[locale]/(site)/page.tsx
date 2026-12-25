import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Logo } from '@/components/brand/logo';
import type { Locale } from '@/config/brand';

export default async function Home({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('Home');
  return (
    <main className="tiles relative isolate flex min-h-dvh flex-col overflow-hidden px-5 py-6 md:px-12">
      <Logo locale={locale} />
      <div className="my-auto max-w-5xl py-16">
        <h1 className="text-[clamp(2.75rem,9vw,8rem)] font-extrabold">{t('title')}</h1>
        <p className="mt-10 max-w-2xl bg-bg py-2 text-lg text-ink-muted md:mt-14 md:text-xl">{t('lead')}</p>
      </div>
    </main>
  );
}
