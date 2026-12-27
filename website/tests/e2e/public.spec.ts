import { expect, test, type Page } from '@playwright/test';
import { person, say, seal, ship, step, take, type L } from './people';

const calm = async (page: Page): Promise<void> => { await page.addInitScript(() => localStorage.setItem('consent', '{"measure":false}')); };

test('the buyer opens a page that belongs to the shop', async ({ browser }) => {
  const l = 'ar', phone = '01012345677', description = 'سماعة بلوتوث';
  const company = await person(browser, l, 'page-sender'), rider = await person(browser, l, 'page-nour', true);
  const s = await ship(company, l, 'company', 'page', { description, value: '300', phone });
  await take(rider, l, description);
  const sealed = await seal(company, l, 'company', s.id);
  await rider.goto(`/${l}/me`);
  await step(rider, l, { seal: sealed.number, code: sealed.code }, ['الختم سليم، استلمت', 'Seal intact, I have it']);
  const buyer = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage();
  await buyer.goto(`/${l}/track/${s.code}`);
  await expect(buyer.getByText('Shop page')).toBeVisible();
  await expect(buyer.locator('[data-branded]')).toHaveCSS('--brand', /1FA9D6/i);
  await expect(buyer.getByRole('banner')).toHaveCount(0);
  await expect(buyer.locator('meta[name=robots]')).toHaveAttribute('content', /noindex/);
  const text = await buyer.locator('body').innerText();
  for (const secret of [phone, sealed.code, 'page-nour']) expect(text).not.toContain(secret);
  await buyer.getByRole('button', { name: 'وريني كود الاستلام' }).click();
  const box = buyer.getByRole('dialog');
  await box.getByLabel('آخر ٤ أرقام من موبايلك').fill('0000');
  await box.locator('button[type=submit]').click();
  await expect(box.getByText('الأرقام دي مش مطابقة')).toBeVisible();
  await box.getByLabel('آخر ٤ أرقام من موبايلك').fill(phone.slice(-4));
  await box.locator('button[type=submit]').click();
  await expect(buyer.getByRole('heading', { name: 'كود الاستلام بتاعك' })).toBeVisible();
});

test('a trip drawn on the home page is waiting after sign-up', async ({ page }) => {
  await calm(page);
  await page.goto('/ar#trip');
  const save = page.getByRole('button', { name: 'احفظ المشوار' });
  await save.scrollIntoViewIfNeeded();
  await page.getByLabel('بتنزل الساعة').fill('07:25');
  await expect(page.getByText('تقدير، مش وعد بدخل').first()).toBeVisible();
  await save.click();
  await page.waitForURL(/\/ar\/sign-in\?draft=/);
  await expect(page.getByText('مشوارك محفوظ')).toBeVisible();
  await page.getByLabel('اسمك').fill('سلمى');
  await page.getByLabel('الإيميل').fill(`draft-${Date.now()}@e2e.belmarra.test`);
  await page.getByLabel('كلمة سر جديدة').fill('a-long-password');
  await page.getByRole('button', { name: 'اعمل حساب', exact: true }).click();
  await page.getByLabel('اسمك الأول').fill('سلمى');
  await page.getByLabel('تاريخ ميلادك').fill('1995-04-12');
  await page.getByRole('button', { name: 'يلا بينا' }).click();
  await page.waitForURL(/\/ar\/me/);
  const trips = (await (await page.request.get('/api/v1/trips')).json()) as { items: unknown[] };
  expect(trips.items).toHaveLength(1);
  expect(JSON.stringify(trips)).toContain('07:25');
});

for (const l of ['ar', 'en'] as L[]) test(`contact form, ${l}`, async ({ page }) => {
  const t = say(l); await calm(page);
  await page.goto(`/${l}/contact`);
  const send = page.getByRole('main').getByRole('button', { name: t('ابعت من الشباك', 'Pass it through') });
  await send.click();
  await expect(page.getByRole('main').getByRole('alert')).toBeVisible();
  await page.getByLabel(t('إيميل أو موبايل', 'Email or phone')).fill('someone@example.test');
  await send.click();
  await expect(page.getByText(t('وصلنا كلامك', 'We have it'))).toBeVisible();
});

test('the theme is right before the first paint and is remembered', async ({ page }) => {
  await calm(page);
  await page.addInitScript(() => { new MutationObserver((_, o) => { if (document.documentElement?.dataset.theme) { (window as never as { set: number }).set = performance.now(); o.disconnect(); } }).observe(document, { attributes: true, childList: true, subtree: true }); });
  await page.goto('/ar/pricing');
  await page.getByRole('button', { name: 'انزل تحت الأرض: الوضع الليلي' }).first().click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  const early = await page.evaluate(() => new Promise<number>((done) => { new PerformanceObserver((l) => done(l.getEntries()[0]!.startTime - (window as never as { set: number }).set)).observe({ type: 'paint', buffered: true }); }));
  expect(early, 'milliseconds between choosing the theme and the first paint').toBeGreaterThan(0);
  await expect(page.getByRole('button', { name: 'اطلع لنور النهار' }).first()).toBeVisible();
});

test('the language switch keeps the page, its query and its anchor', async ({ page }) => {
  await calm(page);
  await page.goto('/ar/contact?topic=carrier#main');
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await page.getByRole('link', { name: 'English' }).first().click();
  await page.waitForURL('**/en/contact?topic=carrier#main');
  await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
});

test('the site works from the keyboard', async ({ page }) => {
  await calm(page);
  await page.goto('/en/brands');
  await page.keyboard.press('Tab');
  await expect(page.locator('a[href="#main"]')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('#main')).toBeFocused();
  const map = page.getByRole('banner').getByRole('button', { name: /map/i });
  await map.focus();
  await page.keyboard.press('Enter');
  const menu = page.getByRole('dialog', { name: 'Site map' });
  await expect(menu).toBeVisible();
  expect(await menu.evaluate((d) => d.contains(document.activeElement))).toBe(true);
  await page.keyboard.press('Escape');
  await expect(menu).toBeHidden();
  await expect(map).toBeFocused();
  await page.keyboard.press('Control+k');
  await page.getByRole('combobox').fill('pric');
  await page.keyboard.press('Enter');
  await page.waitForURL(/\/en\/pricing/);
});

test('no signal shows our own page and not a browser error', async ({ page, context }) => {
  await page.goto('/ar');
  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  await page.reload();
  await context.setOffline(true);
  await page.goto('/ar/platform').catch(() => undefined);
  await expect(page.locator('main h1')).toBeVisible();
});
