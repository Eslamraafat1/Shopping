import type { Metadata } from 'next';
import dynamic from 'next/dynamic';
import { notFound } from 'next/navigation';
import { localeOf } from '@/app/document';
import { carrierNav } from '@/components/portal/carrier/nav';

type Props = { params: Promise<{ locale: string; slug?: string[] }> };
const pages = {
  inbox: dynamic(() => import('@/components/portal/inbox').then((m) => m.Inbox)),
  '': dynamic(() => import('@/components/portal/carrier/screens').then((m) => m.Gaps)),
  capacity: dynamic(() => import('@/components/portal/carrier/screens').then((m) => m.Capacity)),
  people: dynamic(() => import('@/components/portal/carrier/screens').then((m) => m.People)),
  new: dynamic(() => import('@/components/portal/company/new-shipment').then((m) => m.NewShipment)),
  shipments: dynamic(() => import('@/components/portal/company/shipments').then((m) => m.Shipments)),
  import: dynamic(() => import('@/components/portal/company/import').then((m) => m.Import)),
  returns: dynamic(() => import('@/components/portal/company/returns').then((m) => m.Returns)),
  network: dynamic(() => import('@/components/portal/company/network').then((m) => m.Network)),
  overflow: dynamic(() => import('@/components/portal/company/network').then((m) => m.Overflow)),
  branding: dynamic(() => import('@/components/portal/company/branding').then((m) => m.Branding)),
  wallet: dynamic(() => import('@/components/portal/company/money').then((m) => m.Wallet)),
  plan: dynamic(() => import('@/components/portal/company/money').then((m) => m.Plan)),
  analytics: dynamic(() => import('@/components/portal/company/analytics').then((m) => m.Analytics)),
  team: dynamic(() => import('@/components/portal/company/account').then((m) => m.Team)),
  developers: dynamic(() => import('@/components/portal/company/account').then((m) => m.Developers)),
  settings: dynamic(() => import('@/components/portal/company/account').then((m) => m.Settings)),
} as const;
const Detail = dynamic(() => import('@/components/portal/company/detail').then((m) => m.Detail));
const Label = dynamic(() => import('@/components/portal/company/label').then((m) => m.Label));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const l = await localeOf(params), { slug = [] } = await params;
  return { title: carrierNav.find((i) => i.href === `/carrier${slug[0] ? `/${slug[0]}` : ''}`)?.[l] ?? '' };
}
export default async function CarrierPage({ params }: Props) {
  const { slug = [] } = await params;
  const [a = '', b, c] = slug;
  if (a === 'shipments' && b && !c) return <Detail id={b} />;
  if (a === 'shipments' && b && c === 'label') return <Label id={b} />;
  if (b || !Object.hasOwn(pages, a)) notFound();
  const Page = pages[a as keyof typeof pages];
  return <Page />;
}
