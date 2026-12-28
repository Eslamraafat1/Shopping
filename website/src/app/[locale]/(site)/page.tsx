import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { brand, type Locale } from '@/config/brand';
import { BagStation } from '@/components/home/bag';
import { CarriagesStation } from '@/components/home/carriages';
import { CrowdStation } from '@/components/home/crowd';
import { EscalatorStation } from '@/components/home/escalator';
import { FareStation } from '@/components/home/fare';
import { JunctionStation } from '@/components/home/junction';
import { LastStation } from '@/components/home/last';
import { NameStation } from '@/components/home/name';
import { RaceStation } from '@/components/home/race';
import { SealStation } from '@/components/home/seal';
import { SignalStation } from '@/components/home/signal';
import { Strip } from '@/components/home/strip';
import { TicketsStation } from '@/components/home/tickets';
import { TripStation } from '@/components/home/trip';
import { TunnelStation } from '@/components/home/tunnel';
import { WeaveStation } from '@/components/home/weave';
import { Ld } from '@/components/pages/base';
import { tFor } from '@/lib/pair';
import { organization, orgId, pageMeta, siteUrl } from '@/lib/seo';

type Props = { params: Promise<{ locale: Locale }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> { const l = (await params).locale, t = tFor(l); return pageMeta(l, '/', { title: t(`${brand.name.ar}: شحن مع ناس ماشية في نفس السكة`, `${brand.name.en}: deliveries with people already going that way`), description: t(`${brand.name.ar} شبكة توصيل من ناس بتتحرك كل يوم. اكسب من مشوارك العادي، أو ابعت أوردراتك باسم براندك مع حد متحقّق منه رايح نفس الاتجاه.`, `${brand.name.en} is a delivery network made of people who travel every day. Earn on your normal trip, or send your orders under your own brand with a verified person going the same way.`) }, { absolute: true }); }
export default async function Home({ params }: Props) {
  const l = (await params).locale; setRequestLocale(l);
  return (
    <div className="home">
      <Ld data={{ '@context': 'https://schema.org', '@graph': [organization(l), { '@type': 'WebSite', '@id': `${siteUrl()}/#website`, url: siteUrl(), name: brand.name[l], inLanguage: ['ar', 'en'], publisher: { '@id': orgId() } }] }} />
      <CrowdStation l={l} /><SignalStation l={l} /><BagStation l={l} /><TunnelStation l={l} /><TripStation l={l} /><TicketsStation l={l} /><CarriagesStation l={l} /><NameStation l={l} />
      <RaceStation l={l} /><EscalatorStation l={l} /><JunctionStation l={l} /><SealStation l={l} /><WeaveStation l={l} /><FareStation l={l} /><LastStation l={l} />
      <Strip />
    </div>
  );
}
