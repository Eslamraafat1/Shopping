import { brand, type Locale } from '@/config/brand';
import { tFor } from '@/lib/pair';

export const dynamic = 'force-static';
export const generateStaticParams = () => [{ locale: 'ar' }, { locale: 'en' }];
/** One per language, so the installed app opens in the language it was installed from. */
export async function GET(_: Request, { params }: { params: Promise<{ locale: string }> }) {
  const l: Locale = (await params).locale === 'en' ? 'en' : 'ar', t = tFor(l), icon = (n: string, size: number, purpose: string) => ({ src: `/icons/${n}-${size}.png`, sizes: `${size}x${size}`, type: 'image/png', purpose });
  return Response.json({
    id: `/${l}`, name: brand.name[l], short_name: brand.name[l], description: brand.tagline[l], lang: l, dir: l === 'ar' ? 'rtl' : 'ltr', start_url: `/${l}?from=app`, scope: '/', display: 'standalone', background_color: '#ffa91f', theme_color: '#eff3f1',
    icons: [icon('icon', 192, 'any'), icon('icon', 512, 'any'), icon('maskable', 192, 'maskable'), icon('maskable', 512, 'maskable')],
    shortcuts: [{ name: t('تتبّع طرد', 'Track a parcel'), url: `/${l}/track` }, { name: t('احسب مشوار', 'Work out a trip'), url: `/${l}/earnings` }],
  }, { headers: { 'content-type': 'application/manifest+json' } });
}
