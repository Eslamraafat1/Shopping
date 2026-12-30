import { company } from '@/config/company-facts';
import { brand, type Locale } from '@/config/brand';
import { industryStops, legalStops, navLines, type Stop } from '@/config/nav';
import { tFor, say } from '@/lib/pair';
import { LogoMark } from '@/components/brand/logo';
import { FooterControls, Newsletter, Phrase } from './footer-parts';
import { To } from './go';

const List = ({ title, stops, l, colour }: { title: string; stops: Stop[]; l: Locale; colour: string }) => (
  <div>
    <h2 className="mb-2 flex items-center gap-3 font-display text-lg font-extrabold"><span aria-hidden className="h-2 w-8 rounded-full" style={{ background: `var(--${colour})` }} />{title}</h2>
    <ul>{stops.map((s) => <li key={s.path}><To href={s.path} l={l} className="inline-flex min-h-9 items-center hover:underline hover:decoration-mango hover:decoration-4 hover:underline-offset-4">{say(l, s)}</To></li>)}</ul>
  </div>
);
/** The back of the microbus in front of you: painted phrase on the glass, everything else lettered on the body. */
export function Footer({ l }: { l: Locale }) {
  const t = tFor(l), contacts = company(), { socials, legal } = contacts, social = Object.entries(socials).filter((x): x is [string, string] => !!x[1]);
  return (
    <footer className="relative overflow-hidden bg-[#8d8296] pt-14 text-[#2b0f25] dark:bg-[#0f060d] md:pt-24">
      <div aria-hidden className="absolute inset-x-0 bottom-0 h-40 bg-[#5d5264] dark:bg-[#080307]" />
      <div className="bus-back relative mx-auto w-[min(76rem,calc(100%-1.25rem))] md:w-[min(76rem,calc(100%-5rem))]">
        <div aria-hidden className="mx-auto h-5 w-[70%] rounded-t-md border-x-[10px] border-t-[6px] border-[#6f7378] md:h-8" />
        <div className="rounded-t-[2.5rem] bg-[#f6f3ec] px-4 pt-4 md:rounded-t-[5rem] md:px-12 md:pt-10">
          <div className="relative grid min-h-52 place-items-center overflow-hidden rounded-[1.5rem] border-[10px] border-[#3a3440] bg-[#23303a] px-4 py-10 text-center md:min-h-80 md:rounded-[3rem]"><Phrase /></div>
          <div className="mt-6 h-4 bg-[#ffa91f] md:mt-10 md:h-6" aria-hidden />
          <div className="grid gap-x-8 gap-y-9 grid-cols-2 py-9 lg:grid-cols-4">
            {navLines.map((x) => <List key={x.colour} title={say(l, x)} stops={x.stops} l={l} colour={x.colour === 'aubergine' ? 'paint-aubergine' : x.colour} />)}
          </div>
          <div className="grid gap-x-8 gap-y-9 border-t-4 border-dotted border-[#cfc6cd] py-9 lg:grid-cols-[1.1fr_1fr_1.2fr]">
            <nav aria-label={t('حسب شغلك', 'By trade')}><ul className="columns-2 gap-6">{industryStops.map((s) => <li key={s.path} className="break-inside-avoid"><To href={s.path} l={l} className="inline-flex min-h-9 items-center py-1 leading-snug hover:underline">{say(l, s)}</To></li>)}</ul></nav>
            <nav aria-label={t('القانوني', 'Legal')}><ul className="columns-2 gap-6">{legalStops.map((s) => <li key={s.path} className="break-inside-avoid"><To href={s.path} l={l} className="inline-flex min-h-9 items-center py-1 leading-snug hover:underline">{say(l, s)}</To></li>)}</ul></nav>
            <Newsletter />
          </div>
        </div>
        <div className="grid grid-cols-[4rem_1fr_4rem] items-center gap-3 bg-[#e6e1d6] px-3 py-4 md:grid-cols-[9rem_1fr_9rem] md:px-8">
          <span aria-hidden className="h-14 rounded-md border-4 border-[#3a3440] bg-[linear-gradient(#ffa91f_33%,#c93a3a_33%_72%,#f6f3ec_72%)] md:h-20" />
          <div className="mx-auto grid justify-items-center gap-1 rounded-md border-4 border-[#3a3440] bg-white px-5 py-2 text-center md:px-10">
            <LogoMark className="size-8 [--aubergine:#6a1b52] [--mango:#ffa91f]" />
            <p className="font-display font-bold"><bdi>© {brand.name[l]}</bdi></p>
            {legal.entity ? <p className="text-sm">{legal.entity[l]}{legal.commercialRegister ? `، ${legal.commercialRegister}` : ''}</p> : null}
          </div>
          <span aria-hidden className="h-14 rounded-md border-4 border-[#3a3440] bg-[linear-gradient(#ffa91f_33%,#c93a3a_33%_72%,#f6f3ec_72%)] md:h-20" />
        </div>
        <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-1 rounded-b-2xl bg-[#3a3440] px-4 py-3 text-[#fbf1f7] md:px-10">
          <FooterControls />
          <a href="https://new-portfolio-ashy-xi.vercel.app" rel="author" target="_blank" className="inline-flex min-h-11 items-center hover:underline"><bdi dir="ltr">Built by Eslam Raafat</bdi></a>
          {contacts.email ? <a href={`mailto:${contacts.email}`} className="inline-flex min-h-11 items-center"><bdi dir="ltr">{contacts.email}</bdi></a> : null}
          {contacts.phone ? <a href={`tel:${contacts.phone}`} className="inline-flex min-h-11 items-center"><bdi dir="ltr">{contacts.phone}</bdi></a> : null}
          {social.map(([name, url]) => <a key={name} href={url} rel="noopener" className="inline-flex min-h-11 items-center capitalize">{name}</a>)}
        </div>
        <div aria-hidden className="flex justify-between px-8 md:px-28"><span className="h-14 w-20 rounded-b-xl bg-[#1d1720] md:h-20 md:w-36" /><span className="h-14 w-20 rounded-b-xl bg-[#1d1720] md:h-20 md:w-36" /></div>
      </div>
    </footer>
  );
}
