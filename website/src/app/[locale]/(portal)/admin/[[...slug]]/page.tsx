import type { Metadata } from 'next';
import dynamic from 'next/dynamic';
import { notFound } from 'next/navigation';
import { localeOf } from '@/app/document';
import { adminNav, maySee } from '@/components/portal/admin/nav';
import { requirePerson } from '@/server/session';

type Props = { params: Promise<{ locale: string; slug?: string[] }> };
const pages = {
  '': dynamic(() => import('@/components/portal/admin/control').then((m) => m.Room)),
  demand: dynamic(() => import('@/components/portal/admin/room').then((m) => m.Demand)),
  analytics: dynamic(() => import('@/components/portal/admin/room').then((m) => m.Analytics)),
  shipments: dynamic(() => import('@/components/portal/admin/operations').then((m) => m.Shipments)),
  matching: dynamic(() => import('@/components/portal/admin/operations').then((m) => m.Matching)),
  trouble: dynamic(() => import('@/components/portal/admin/operations').then((m) => m.Trouble)),
  support: dynamic(() => import('@/components/portal/admin/operations').then((m) => m.Support)),
  commuters: dynamic(() => import('@/components/portal/admin/people').then((m) => m.Commuters)),
  companies: dynamic(() => import('@/components/portal/admin/people').then((m) => m.Companies)),
  carriers: dynamic(() => import('@/components/portal/admin/people').then((m) => m.Carriers)),
  users: dynamic(() => import('@/components/portal/admin/people').then((m) => m.Users)),
  points: dynamic(() => import('@/components/portal/admin/network').then((m) => m.Points)),
  areas: dynamic(() => import('@/components/portal/admin/network').then((m) => m.Areas)),
  trust: dynamic(() => import('@/components/portal/admin/network').then((m) => m.TrustPolicy)),
  work: dynamic(() => import('@/components/portal/admin/network').then((m) => m.WorkModes)),
  countries: dynamic(() => import('@/components/portal/admin/network').then((m) => m.Countries)),
  pricing: dynamic(() => import('@/components/portal/admin/money').then((m) => m.Pricing)),
  cash: dynamic(() => import('@/components/portal/admin/money').then((m) => m.Cash)),
  payouts: dynamic(() => import('@/components/portal/admin/money').then((m) => m.Payouts)),
  ledger: dynamic(() => import('@/components/portal/admin/money').then((m) => m.Ledger)),
  growth: dynamic(() => import('@/components/portal/admin/money').then((m) => m.Growth)),
  studio: dynamic(() => import('@/components/portal/admin/studio').then((m) => m.Studio)),
  journal: dynamic(() => import('@/components/portal/admin/journal').then((m) => m.Journal)),
  content: dynamic(() => import('@/components/portal/admin/site').then((m) => m.Content)),
  leads: dynamic(() => import('@/components/portal/admin/site').then((m) => m.Leads)),
  testimonials: dynamic(() => import('@/components/portal/admin/site').then((m) => m.Testimonials)),
  audit: dynamic(() => import('@/components/portal/admin/site').then((m) => m.Audit)),
  settings: dynamic(() => import('@/components/portal/admin/site').then((m) => m.Settings)),
} as const;
const at = (slug: string) => adminNav.find((i) => i.href === `/admin${slug ? `/${slug}` : ''}`);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const l = await localeOf(params), { slug = [] } = await params;
  return { title: at(slug[0] ?? '')?.[l] ?? '' };
}
export default async function AdminPage({ params }: Props) {
  const { slug = [] } = await params, a = slug[0] ?? '', item = at(a);
  if (slug.length > 1 || !Object.hasOwn(pages, a) || !item) notFound();
  const me = await requirePerson(await localeOf(params), 'admin');
  if (!me.staff || !maySee(me.staff, item.who)) notFound();
  const Page = pages[a as keyof typeof pages];
  return <Page />;
}
