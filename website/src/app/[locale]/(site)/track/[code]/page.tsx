import { here } from '@/server/site';
import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { ShopOnly } from '@/components/pages/base';
import { LiveTrack } from '@/components/pages/track/live';
import type { Locale } from '@/config/brand';
import { tFor } from '@/lib/pair';

type Props = { params: Promise<{ locale: Locale; code: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> { const t = tFor((await here(params)).locale); return { title: { absolute: t('طردك', 'Your parcel') }, robots: { index: false, follow: false }, referrer: 'no-referrer' }; }
export default async function Page({ params }: Props) { const { locale, code } = await here(params); setRequestLocale(locale); return <><ShopOnly /><LiveTrack code={code.toUpperCase()} /></>; }
