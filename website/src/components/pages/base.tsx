import type { CSSProperties, ReactNode } from 'react';
import type { Locale } from '@/config/brand';
import { stopName } from '@/config/nav';
import { Drive } from '@/components/pages/drive';
import { Askers, Lit, RideIn, type Ride } from '@/components/scenes/shared';
import { Go, Plain, To } from '@/components/site/go';
import { answers } from '@/content/answers';
import { crumbs } from '@/lib/seo';
import { tFor } from '@/lib/pair';

export const Ld = ({ data }: { data: object }) => <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }} />;
/** Where this page sits on the network. */
export function Crumbs({ l, trail, className = '' }: { l: Locale; trail: { name: string; path: string }[]; className?: string }) {
  return (
    <nav aria-label={tFor(l)('مكانك على الخط', 'You are here')} className={`font-semibold ${className}`}><ol className="flex flex-wrap items-center gap-x-3">{[{ name: stopName('/', l)!, path: '/' }, ...trail].map((x, i, all) => <li key={x.path} className={`flex items-center gap-3 ${i > 1 ? 'max-sm:w-full' : ''}`}>{i ? <span aria-hidden className="h-1 w-6 rounded-full bg-current" /> : null}{i === all.length - 1 ? <span aria-current="page">{x.name}</span> : <To href={x.path} l={l} className="inline-flex min-h-11 items-center underline-offset-4 hover:underline">{x.name}</To>}</li>)}</ol><Ld data={crumbs(l, trail)} /></nav>
  );
}
export const pad = 'px-4 md:px-10 xl:px-16';
export function Sec({ id, className = '', children, pin, style, label }: { id?: string; className?: string; children: ReactNode; pin?: number; style?: CSSProperties; label?: string }) {
  return <section id={id} aria-label={label} className={`relative ${pin ? 'pinned' : ''} ${className}`} style={{ ...style, ...(pin ? { '--pin': pin } : {}) } as CSSProperties}>{children}</section>;
}
export const H2 = ({ children, className = '', id }: { children: ReactNode; className?: string; id?: string }) => <h2 id={id} className={`text-[clamp(2.1rem,4.8vw,4.8rem)] font-extrabold leading-[1.2] ${className}`}>{children}</h2>;
export interface Qa { q: string; a: ReactNode; text?: string }
/** Questions in plain sight: opened by the reader, always in the HTML. */
export function Questions({ l, items, title, className = '' }: { l: Locale; items: Qa[]; title: string; className?: string }) {
  return (
    <section className={`${pad} py-16 md:py-24 ${className}`}>
      <H2 className="mb-14 max-w-5xl md:mb-24">{title}</H2><Askers l={l} items={items} from={title.length} />
      <Ld data={{ '@context': 'https://schema.org', '@type': 'FAQPage', inLanguage: l, mainEntity: items.map((x) => ({ '@type': 'Question', name: x.q, acceptedAnswer: { '@type': 'Answer', text: x.text ?? String(x.a) } })) }} />
    </section>
  );
}
const fields = { mango: 'bg-mango text-on-line', sky: 'bg-sky text-on-line', pistachio: 'bg-pistachio text-on-line', aubergine: 'bg-[#6a1b52] text-white', ink: 'bg-[#2b0f25] text-white' } as const;
/** Every page ends at an interchange: something pulls in, with one thing to do here and one line to change to. */
export function NextStop({ l, title, href, action, next, tone = 'mango', ride = 'bus', children }: { l: Locale; title: string; href: string; action: string; next: string; tone?: keyof typeof fields; ride?: Ride; children?: ReactNode }) {
  const t = tFor(l), dark = tone === 'aubergine' || tone === 'ink';
  return (
    <section className={`${fields[tone]} flex min-h-[calc(100svh-var(--head))] flex-col overflow-hidden`}>
      <div className={`${pad} relative z-10 grid gap-7 pt-14 md:pt-20`}>
        <H2 className="max-w-6xl text-[clamp(2.6rem,min(7.4vw,13svh),8rem)]">{title}</H2>{children ? <p className="max-w-2xl text-xl">{children}</p> : null}
        <div className="flex flex-wrap items-center gap-x-10 gap-y-4"><Go href={href} l={l} big tone={dark ? 'mango' : 'ink'} {...(dark ? { className: 'text-[#2b0f25]!' } : { className: 'bg-[#2b0f25]! text-white!' })}>{action}</Go><Plain href={next} l={l} className={dark ? '' : 'decoration-white'}>{t('المحطة الجاية:', 'Next stop:')} {stopName(next, l)}</Plain></div>
      </div>
      <RideIn l={l} ride={ride} dark={dark} />
    </section>
  );
}
/** The page's main question, answered at once in 40 to 60 words. */
export function Direct({ l, path }: { l: Locale; path: string }) {
  const x = answers.find((a) => a.path === path)!, i = l === 'ar' ? 0 : 1;
  return <section className="border-y-[8px] border-ink bg-surface"><Drive /><div className={`${pad} py-14 md:py-24`}><h2 className="inline-block rounded-full bg-mango px-6 py-1.5 font-display text-xl font-extrabold text-on-line md:px-9 md:text-3xl md:leading-relaxed">{x.q[i]}</h2><p className="mt-6 max-w-[88rem] font-display text-[clamp(1.45rem,3vw,3.1rem)] font-bold leading-[1.75]"><Lit>{x.a[i]!}</Lit></p></div></section>;
}
/** For pages that belong to someone else: our header and footer step aside. A `body:has()` rule would do it too, but it makes the browser restyle every page whenever anything is added to the body. */
export const ShopOnly = () => <style>{'body > :is(header, footer), .site-header { display: none; }'}</style>;
