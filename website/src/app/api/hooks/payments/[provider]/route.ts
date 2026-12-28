import { readText } from '@/server/caller';
import { getDb } from '@/db/client';
import { failure, json } from '@/server/api/kit';
import { AppError } from '@/server/errors';
import { receivePayment } from '@/server/payments';

export async function POST(request: Request, { params }: { params: Promise<{ provider: string }> }): Promise<Response> {
  try {
    const { provider } = await params;
    if (!['local', 'paymob', 'tap'].includes(provider)) throw new AppError('not_found');
    return json(await receivePayment(await getDb(), provider, { url: new URL(request.url), headers: request.headers, body: await readText(request, 512 * 1024) }));
  } catch (error) { return failure(error); }
}
