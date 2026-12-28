import type { Metadata } from 'next';
import dynamic from 'next/dynamic';
import { notFound } from 'next/navigation';
import { localeOf } from '@/app/document';
import { meNav } from '@/components/portal/me/nav';

type Props = { params: Promise<{ locale: string; slug?: string[] }> };
const pages = {
  inbox: dynamic(() => import('@/components/portal/inbox').then((m) => m.Inbox)),
  '': dynamic(() => import('@/components/portal/me/today').then((m) => m.Today)),
  trips: dynamic(() => import('@/components/portal/me/trips').then((m) => m.Trips)),
  work: dynamic(() => import('@/components/portal/me/work').then((m) => m.Work)),
  money: dynamic(() => import('@/components/portal/me/money').then((m) => m.Money)),
  trust: dynamic(() => import('@/components/portal/me/trust').then((m) => m.Trust)),
  safety: dynamic(() => import('@/components/portal/me/safety').then((m) => m.Safety)),
  account: dynamic(() => import('@/components/portal/me/account').then((m) => m.Account)),
} as const;
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const l = await localeOf(params), { slug = [] } = await params;
  return { title: meNav.find((i) => i.href === `/me${slug[0] ? `/${slug[0]}` : ''}`)?.[l] ?? '' };
}
export default async function MePage({ params }: Props) {
  const { slug = [] } = await params, a = slug[0] ?? '';
  if (slug.length > 1 || !Object.hasOwn(pages, a)) notFound();
  const Page = pages[a as keyof typeof pages];
  return <Page />;
}
