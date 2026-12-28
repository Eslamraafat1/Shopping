import { readText } from '@/server/caller';
import { getDb } from '@/db/client';
import { failure, json } from '@/server/api/kit';
import { receiveOrder } from '@/server/stores';

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }): Promise<Response> {
  try { return json(await receiveOrder(await getDb(), (await params).id, request.headers, await readText(request, 2 * 1024 * 1024))); } catch (error) { return failure(error); }
}
