import { expect, test } from '@playwright/test';
import { base } from '../../playwright.config';

/** Nothing is published here: other tests read the public pages at the same time. Publishing and restoring are covered in tests/integration/site.test.ts. */
test('the owner clicks the headline, retypes it, and sees it in place', async ({ page }) => {
  const r = await page.request.post('/api/auth/sign-in/email', { data: { email: 'admin@demo.belmarra.test', password: 'belmarra-demo-2026' }, headers: { origin: base } });
  expect(r.ok()).toBe(true);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/ar/admin/studio');
  const headline = page.frameLocator('iframe').locator('h1').first(), words = page.getByRole('textbox', { name: 'بالعربي' });
  await headline.waitFor();
  await page.getByText('بنفتح الصفحة').waitFor({ state: 'detached' });
  await headline.click({ force: true });
  // The headline is two texts on two lines. Only the one that was clicked changes.
  const was = await words.inputValue(), whole = (await headline.innerText()).replace(/\s+/g, ' ');
  expect(whole).toContain(was);
  expect(whole.length).toBeGreaterThan(was.length);
  await words.fill('جملة جديدة');
  await expect.poll(async () => (await headline.innerText()).replace(/\s+/g, ' ')).toBe(whole.replace(was, 'جملة جديدة'));
  await expect(page.getByRole('button', { name: /^انشر/ })).toBeEnabled();
});
