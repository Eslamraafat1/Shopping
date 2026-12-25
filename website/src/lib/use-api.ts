'use client';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { errorText, toast } from '@/components/ui/kit';
import { api } from './api';
import { useT } from './t';

export const useApi = <R,>(path: string | null, every?: number) => useQuery<R>({ queryKey: [path], enabled: path !== null, queryFn: () => api<R>('GET', path!), ...(every ? { refetchInterval: every } : {}) });

/** Runs a change, says what happened, and refreshes everything on screen. */
export function useAction<V = void, R = unknown>(run: (v: V) => Promise<R>, done?: string | ((r: R) => string | null), after?: (r: R, v: V) => void) {
  const client = useQueryClient(), { l } = useT();
  return useMutation<R, unknown, V>({
    mutationFn: run,
    onSuccess: async (r, v) => { const text = typeof done === 'function' ? done(r) : done; if (text) toast(text); after?.(r, v); await client.invalidateQueries(); },
    onError: (e) => toast(errorText(e, l), true),
  });
}
type PointRow = { id: string; areaId: string; kind: 'meeting' | 'partner_shop'; nameAr: string; nameEn: string; lat: number; lng: number; opensMin: number; closesMin: number };
export function usePoints() {
  const { l } = useT(), q = useApi<{ items: PointRow[] }>('/points');
  const items = q.data?.items ?? [];
  const name = (id: string | null | undefined): string => { const p = items.find((x) => x.id === id); return p ? (l === 'ar' ? p.nameAr : p.nameEn) : '…'; };
  return { items, name, loading: q.isPending };
}
