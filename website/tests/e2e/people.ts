import { expect, type Browser, type Page } from '@playwright/test';
import { cronSecret } from '../../playwright.config';
import { password } from './worlds';

export type L = 'ar' | 'en';
export const say = (l: L) => (ar: string, en: string): string => (l === 'ar' ? ar : en);
let address = 1;
/** Each person has their own browser and their own network address, as they would in life. */
export async function person(browser: Browser, l: L, name: string, mobile = false): Promise<Page> {
  const email = name.includes('@') ? name : `${name}@e2e.belmarra.test`;
  const context = await browser.newContext({ ...(mobile ? { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true } : { viewport: { width: 1280, height: 800 } }), extraHTTPHeaders: { 'x-forwarded-for': `10.${process.pid % 250}.0.${address++}` } });
  const page = await context.newPage();
  const problems: string[] = [];
  page.on('pageerror', (e) => problems.push(e.message));
  page.on('close', () => { if (problems.length) console.log(`[${name}] page errors: ${problems.join(' | ')}`); });
  const r = await context.request.post('/api/auth/sign-in/email', { data: { email, password: name.includes('@demo.') ? 'belmarra-demo-2026' : password }, headers: { origin: 'http://localhost:4311' } });
  expect(r.ok(), `sign in ${email}: ${r.status()}`).toBe(true);
  await page.goto(`/${l}`);
  return page;
}
export async function job(page: Page, name: string): Promise<void> {
  const r = await page.request.post(`/api/jobs/${name}`, { headers: { authorization: `Bearer ${cronSecret}` } });
  expect(r.ok()).toBe(true);
}
export const tomorrowOrLater = 'within';
/** The company fills the form as a person would. */
export async function ship(page: Page, l: L, base: 'company' | 'carrier', world: string, p: { description: string; value: string; cod?: string; phone: string }): Promise<{ id: string; code: string }> {
  const t = say(l);
  await page.goto(`/${l}/${base}/new`);
  await page.getByLabel(t('هتسلّمها فين', 'You hand it over at')).selectOption(`${world}-0`);
  await page.getByLabel(t('المستلم ياخدها منين', 'The buyer collects it at')).selectOption(`${world}-2`);
  await page.getByText(t('خلال ٣ أيام', 'Within 3 days')).click();
  await page.getByLabel(t('الوصف', 'Description')).fill(p.description);
  await page.getByLabel(t('قيمتها بالجنيه', 'Value in EGP')).fill(p.value);
  if (p.cod) await page.getByLabel(t('هيدفع كاش كام؟', 'Cash to collect')).fill(p.cod);
  await page.getByLabel(t('الاسم الأول', 'First name')).fill(t('منى', 'Mona'));
  await page.getByLabel(t('الموبايل', 'Mobile')).fill(p.phone);
  await expect(page.getByText(t('الإجمالي', 'Total'))).toBeVisible();
  await page.getByRole('button', { name: t('أكّد ودوّر على مشوار', 'Confirm and find a trip') }).click();
  await page.waitForURL(/\/shipments\/[\w-]+$/);
  const id = page.url().split('/').pop()!;
  const s = await page.request.get(`/api/v1/shipments/${id}`);
  return { id, code: ((await s.json()) as { code: string }).code };
}
export async function take(page: Page, l: L, description: string): Promise<void> {
  const t = say(l);
  await expect(async () => {
    await page.goto(`/${l}/me`);
    await expect(page.getByRole('listitem').filter({ hasText: description }).first()).toBeVisible({ timeout: 6000 });
  }).toPass({ timeout: 100_000 });
  await page.getByRole('listitem').filter({ hasText: description }).getByRole('button', { name: t('آخده بالمرّة', 'Take it along') }).click();
  await expect(page.getByRole('heading', { name: t('معاك دلوقتي', 'With you now') })).toBeVisible();
}
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
export async function seal(page: Page, l: L, base: string, id: string): Promise<{ number: string; code: string }> {
  const t = say(l);
  await page.goto(`/${l}/${base}/shipments/${id}`);
  await page.getByRole('button', { name: t('صوّر واختم', 'Photograph and seal') }).click();
  const box = page.getByRole('dialog');
  await box.locator('input[type=file]').setInputFiles({ name: 'parcel.png', mimeType: 'image/png', buffer: png });
  await expect(box.getByLabel(t('رقم الختم', 'Seal number'))).not.toHaveValue('');
  const number = await box.getByLabel(t('رقم الختم', 'Seal number')).inputValue();
  await box.getByRole('checkbox').check();
  await box.getByRole('button', { name: t('ختمتها', 'It is sealed') }).click();
  const code = page.locator('output').filter({ hasText: /^\d{6}$/ });
  await expect(code).toBeVisible();
  return { number, code: (await code.textContent())! };
}
/** Types the seal and the code on whichever screen asks for them. */
export async function step(page: Page, l: L, s: { seal: string; code: string }, button: [string, string], cash = false): Promise<void> {
  const t = say(l);
  await page.getByLabel(t('رقم الختم', 'Seal number'), { exact: true }).fill(s.seal);
  await page.getByLabel(t('الكود (٦ أرقام)', 'Code (6 digits)')).fill(s.code);
  if (cash) await page.getByRole('checkbox').check();
  await page.getByRole('button', { name: t(...button), exact: true }).click();
  await expect(page.getByText(t('تمام، اتسجّلت', 'Recorded'))).toBeVisible();
}
export async function buyerCode(page: Page, code: string, phone: string): Promise<string> {
  const r = await page.request.post(`/api/v1/track/${code}/code`, { data: { last4: phone.slice(-4) } });
  expect(r.ok(), await r.text()).toBe(true);
  return ((await r.json()) as { code: string }).code;
}
export const state = async (page: Page, id: string): Promise<string> => ((await (await page.request.get(`/api/v1/shipments/${id}`)).json()) as { state: string }).state;
/** Finance ticks the parcel and confirms the cash arrived. */
export async function bankCash(browser: Browser, l: L, code: string): Promise<Page> {
  const t = say(l), page = await person(browser, l, 'finance@demo.belmarra.test');
  await page.goto(`/${l}/admin/cash`);
  await page.getByRole('checkbox', { name: new RegExp(code) }).check();
  await page.getByRole('button', { name: new RegExp(t('أكّد وصول', 'Confirm .* arrived')) }).click();
  await expect(page.getByText(t('الكاش اتورّد والشحنات اتحاسبت', 'Cash recorded and parcels settled'))).toBeVisible();
  return page;
}
