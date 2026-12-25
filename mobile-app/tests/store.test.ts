import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { brand } from '../src/config/brand';

const read = <T,>(f: string): T => JSON.parse(readFileSync(new URL(`../${f}`, import.meta.url), 'utf8')) as T;
type Apple = { title: string; subtitle: string; promoText: string; description: string; keywords: string[]; releaseNotes: string; privacyPolicyUrl: string };
type Play = { title: string; short: string; notes: string };
const apple = read<{ apple: { info: Record<string, Apple> } }>('store.config.json').apple.info, play = read<Record<'ar' | 'en-US', Play>>('store/play.json');

describe('store texts fit the limits', () => {
  it.each(Object.entries(apple))('App Store %s', (_, x) => {
    expect(x.title.length).toBeLessThanOrEqual(30);
    expect(x.subtitle.length).toBeLessThanOrEqual(30);
    expect(x.promoText.length).toBeLessThanOrEqual(170);
    expect(x.description.length).toBeLessThanOrEqual(4000);
    expect(x.keywords.join(',').length).toBeLessThanOrEqual(100);
    expect(x.privacyPolicyUrl).toContain(brand.domain);
  });
  it.each([['ar', play.ar], ['en-US', play['en-US']]] as const)('Google Play %s', (_, x) => {
    expect(x.title.length).toBeLessThanOrEqual(30);
    expect(x.short.length).toBeLessThanOrEqual(80);
    expect(x.notes.length).toBeLessThanOrEqual(500);
  });
  it('names the brand from the one brand file', () => { expect(apple['ar-SA']!.title).toContain(brand.name.ar); expect(apple['en-US']!.title).toContain(brand.name.en); });
});
describe('eas.json', () => {
  it('points at the brand domain', () => { for (const url of Object.values(read<{ build: { base: { env: Record<string, string> } } }>('eas.json').build.base.env)) expect(url).toBe(`https://${brand.domain}`); });
});
