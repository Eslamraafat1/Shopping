import { getDb } from '@/db/client';
import { failure } from '@/server/api/kit';
import { readLogo } from '@/server/photos';

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }): Promise<Response> {
  try { return new Response(new Uint8Array(await readLogo(await getDb(), (await params).id)), { headers: { 'content-type': 'image/png', 'cache-control': 'public, max-age=300', 'x-content-type-options': 'nosniff' } }); } catch (error) { return failure(error); }
}
