import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@/config/brand', async (original) => {
  const { brand } = await original<typeof import('@/config/brand')>();
  return { brand: { ...brand, name: { ar: 'اسم جديد', en: 'Newname' }, contacts: { ...brand.contacts, email: 'hello@newname.test', address: { ar: 'عنوان جديد', en: 'New address' } }, legal: { entity: { ar: 'شركة جديدة', en: 'New Company LLC' }, commercialRegister: '12345', taxId: '67890' } } };
});
const { markdownOf, markdownPaths } = await import('@/lib/markdown');
const { legalPages } = await import('@/content/legal');

const files = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(join(dir, e.name)) : [join(dir, e.name)]));
describe('changing the name in brand.ts', () => {
  it('changes it in every page that has a Markdown copy', async () => {
    for (const path of markdownPaths()) for (const l of ['ar', 'en'] as const) {
      const text = (await markdownOf(path, l))!;
      expect(text, `${path} ${l}`).toContain(l === 'ar' ? 'اسم جديد' : 'Newname');
      expect(text.replace(/belmarra\.app|X-Belmarra-\w+/g, ''), `${path} ${l}`).not.toMatch(/Belmarra|\{facts|^import /m);
    }
  });
  it('fills the company facts in the legal pages', async () => {
    const all = (await Promise.all(legalPages.flatMap((p) => (['ar', 'en'] as const).map((l) => markdownOf(`/${p.slug}`, l))))).join('\n');
    for (const fact of ['New Company LLC', 'شركة جديدة', '12345', '67890', 'New address', 'hello@newname.test']) expect(all).toContain(fact);
    expect(all).not.toMatch(/To complete: (legal entity|commercial|tax number|registered|contact)|يُستكمل: (الكيان|رقم السجل|الرقم الضريبي|العنوان|البريد)/);
  });
  it('is not written by hand anywhere else', () => {
    // Allowed: comments, the page that explains where the word comes from, technical names in lower case or headers.
    const wrong = files('src').filter((f) => /\.(tsx?|mdx)$/.test(f) && !/config.brand\.ts$/.test(f)).flatMap((f) => readFileSync(f, 'utf8').split('\n').filter((x) => /(?<![-\w])Belmarra(?![-\w])/.test(x) && !/^\s*(\/\/|\/?\*|\{\/\*)/.test(x)).map((x) => `${f}: ${x.trim().slice(0, 120)}`));
    expect(wrong).toEqual([]);
  });
});
