import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { localeOf } from '@/app/document';
import { PointAccount } from '@/components/portal/account-parts';
import { Inbox } from '@/components/portal/inbox';
import { pointNav } from '@/components/portal/point/nav';
import { Cash, Counter, Shelf } from '@/components/portal/point/screens';

type Props = { params: Promise<{ locale: string; slug?: string[] }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const l = await localeOf(params), { slug = [] } = await params;
  return { title: pointNav.find((i) => i.href === `/point${slug[0] ? `/${slug[0]}` : ''}`)?.[l] ?? '' };
}
export default async function PointPage({ params }: Props) {
  const { slug = [] } = await params;
  if (slug.length > 1) notFound();
  switch (slug[0]) { case undefined: return <Counter />; case 'inbox': return <Inbox />; case 'shelf': return <Shelf />; case 'cash': return <Cash />; case 'account': return <PointAccount />; default: notFound(); }
}
