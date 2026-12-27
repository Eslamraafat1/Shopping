import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { Tunnel } from '@/components/pages/offline';
import { tFor } from '@/lib/pair';
import type { PageProps } from '../page-props';

export async function generateMetadata({ params }: PageProps): Promise<Metadata> { const t = tFor((await params).locale); return { title: t('مفيش نت', 'No connection'), robots: { index: false } }; }
export default async function Page({ params }: PageProps) { const l = (await params).locale; setRequestLocale(l); return <Tunnel />; }
