import { and, eq } from 'drizzle-orm';
import { getDb } from '@/db/client';
import { payments } from '@/db/schema';
import { signLocal } from '@/server/adapters/payments';
import { failure } from '@/server/api/kit';
import { AppError } from '@/server/errors';
import { receivePayment } from '@/server/payments';

const page = (body: string): Response => new Response(`<!doctype html><meta name="viewport" content="width=device-width"><meta name="robots" content="noindex"><title>Simulation</title><body style="font:18px system-ui;max-width:28rem;margin:15vh auto;padding:1rem">${body}`, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } });
async function find(request: Request) {
  if (process.env.NODE_ENV === 'production') throw new AppError('not_found');
  const db = await getDb();
  const [p] = await db.select().from(payments).where(and(eq(payments.id, new URL(request.url).searchParams.get('payment') ?? ''), eq(payments.provider, 'local')));
  if (!p) throw new AppError('not_found');
  return { db, p };
}
/** Development only: stands in for a payment provider's own page. */
export async function GET(request: Request): Promise<Response> {
  try {
    const { p } = await find(request);
    return page(`<h1>محاكاة دفع / Payment simulation</h1><p>${(p.amount / 100).toFixed(2)} ${p.currency}</p><form method="post"><button name="status" value="paid" style="font:inherit;padding:.8rem 1.2rem">ادفع / Pay</button> <button name="status" value="failed" style="font:inherit;padding:.8rem 1.2rem">ارفض / Decline</button></form>`);
  } catch (error) { return failure(error); }
}
export async function POST(request: Request): Promise<Response> {
  try {
    const { db, p } = await find(request);
    const status = (await request.formData()).get('status') === 'paid' ? 'paid' : 'failed';
    const body = JSON.stringify({ paymentId: p.id, providerRef: `local-${p.id}`, amount: p.amount, currency: p.currency, status });
    await receivePayment(db, 'local', { url: new URL(request.url), headers: new Headers({ 'x-local-signature': signLocal(body) }), body });
    return Response.redirect(new URL('/ar/company/wallet', request.url), 303);
  } catch (error) { return failure(error); }
}
