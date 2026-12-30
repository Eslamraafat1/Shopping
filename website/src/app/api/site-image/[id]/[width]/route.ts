import { getDb } from '@/db/client';
import { failure } from '@/server/api/kit';
import { readSiteImage } from '@/server/site';

/** A picture never changes under the same address, so it may be kept for good. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string; width: string }> }): Promise<Response> {
  try { const { id, width } = await params; return new Response(new Uint8Array(await readSiteImage(await getDb(), id, Number(width))), { headers: { 'content-type': 'image/webp', 'cache-control': 'public, max-age=31536000, immutable', 'x-content-type-options': 'nosniff' } }); } catch (error) { return failure(error); }
}
