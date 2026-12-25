import { useEffect, useState } from 'react';
import type { StepCode } from '@/api/types';
import { ApiError } from '@/lib/api';
import { useApi } from '@/lib/query';
import { secure } from '@/lib/storage';

const slot = (id: string): string => `belmarra.code.${id.replace(/[^\w.-]/g, '')}`;
/**
 * The code this person shows. It is kept in the phone's secure store, so it also opens underground.
 * "done" turns true when the other phone has recorded the handover: the server then stops giving this code.
 */
export function useStepCode(id: string, watch: boolean, on = true): { code: string | null; done: boolean; error: unknown } {
  const q = useApi<StepCode>(on ? `/shipments/${id}/code` : null, watch ? 3000 : undefined), [first, setFirst] = useState<string | null>(null), [seen, setSeen] = useState(false), fresh = q.data?.step?.code ?? null;
  useEffect(() => { if (on) void Promise.resolve(secure.getItemAsync(slot(id))).then((v) => { if (v) setFirst((f) => f ?? v); }).catch(() => undefined); }, [id, on]);
  if (fresh && !seen) { setSeen(true); setFirst(fresh); }
  useEffect(() => { if (!fresh) return; void Promise.resolve(secure.setItemAsync(slot(id), fresh)).catch(() => undefined); }, [fresh, id]);
  const gone = q.error instanceof ApiError && (q.error.status === 403 || q.error.status === 404), done = Boolean(first) && q.isFetchedAfterMount && ((q.isSuccess && (fresh === null || (seen && fresh !== first))) || gone);
  useEffect(() => { if (done) void Promise.resolve(secure.deleteItemAsync(slot(id))).catch(() => undefined); }, [done, id]);
  return { code: first ?? fresh, done, error: q.error };
}
