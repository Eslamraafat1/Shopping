import AsyncStorage from '@react-native-async-storage/async-storage';
import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister';
import { focusManager, onlineManager, QueryClient, useMutation, useQuery, useQueryClient, type UseMutationResult, type UseQueryResult } from '@tanstack/react-query';
import * as Network from 'expo-network';
import { AppState, Platform } from 'react-native';
import type { Area, Line, Me, Point } from '@/api/types';
import { api, ApiError, errorText } from './api';
import { buzz } from './haptics';
import { useT } from './t';
import { toast } from '@/ui/toast';

const DAY = 86_400_000;
export const queries = new QueryClient({ defaultOptions: { queries: {
  // Shown at once from the phone, then refreshed. Underground the last answer stays on screen.
  gcTime: 7 * DAY, staleTime: 15_000, networkMode: 'offlineFirst',
  retry: (n, e) => n < 2 && !(e instanceof ApiError && e.status >= 400 && e.status < 500 && e.status !== 429),
}, mutations: { networkMode: 'always', retry: false } } });
export const persister = createAsyncStoragePersister({ storage: AsyncStorage, key: 'belmarra.cache', throttleTime: 2000 });
/** Chat, codes shown to other people and identity answers never reach the disk cache. */
export const keep = (key: readonly unknown[]): boolean => typeof key[0] === 'string' && !/^\/(conversations|scan|shared)|\/code$|^live$/.test(key[0]);
export async function forget(): Promise<void> { queries.clear(); await persister.removeClient(); }

if (Platform.OS !== 'web') {
  onlineManager.setEventListener((set) => { const s = Network.addNetworkStateListener((n) => set(n.isConnected !== false && n.isInternetReachable !== false)); return () => s.remove(); });
  focusManager.setEventListener((set) => { const s = AppState.addEventListener('change', (x) => set(x === 'active')); return () => s.remove(); });
}

/** Opening a screen always asks again; what the phone remembers is shown meanwhile. */
export const useApi = <R,>(path: string | null, every?: number): UseQueryResult<R> =>
  useQuery<R>({ queryKey: [path], enabled: path !== null, queryFn: () => api<R>('GET', path!), refetchOnMount: 'always', ...(every ? { refetchInterval: every } : {}) });
export const useMe = (): UseQueryResult<Me> => useQuery<Me>({ queryKey: ['/me'], queryFn: () => api<Me>('GET', '/me'), staleTime: 5 * 60_000, retry: (n, e) => n < 2 && !(e instanceof ApiError && e.status === 401) });

/** Runs a change, says what happened, and refreshes everything on screen. */
export function useAction<V = void, R = unknown>(run: (v: V) => Promise<R>, done?: string | ((r: R) => string | null), after?: (r: R, v: V) => void): UseMutationResult<R, unknown, V> {
  const client = useQueryClient(), { l } = useT();
  return useMutation<R, unknown, V>({
    mutationFn: run,
    onSuccess: (r, v) => { const text = typeof done === 'function' ? done(r) : done; if (text) toast(text); buzz('ok'); after?.(r, v); void client.invalidateQueries(); },
    onError: (e) => { toast(errorText(e, l), true); buzz('bad'); if (e instanceof ApiError && e.status === 409) void client.invalidateQueries(); },
  });
}
export function useNetwork(): { points: Point[]; lines: Line[]; areas: Area[]; name: (id: string | null | undefined) => string; short: (id: string | null | undefined) => string; ready: boolean } {
  const { l } = useT(), slow = { staleTime: 6 * 3_600_000 };
  const p = useQuery({ queryKey: ['/points'], queryFn: () => api<{ items: Point[] }>('GET', '/points'), ...slow });
  const n = useQuery({ queryKey: ['/lines'], queryFn: () => api<{ items: Line[] }>('GET', '/lines'), ...slow });
  const a = useQuery({ queryKey: ['/areas'], queryFn: () => api<{ items: Area[] }>('GET', '/areas'), ...slow });
  const points = p.data?.items ?? [], areas = a.data?.items ?? [];
  const pick = (x: { nameAr: string; nameEn: string } | undefined): string => (x ? (l === 'ar' ? x.nameAr : x.nameEn) : '…');
  return {
    points, lines: n.data?.items ?? [], areas, ready: Boolean(p.data && n.data && a.data),
    name: (id) => pick(points.find((x) => x.id === id)),
    /** The area is enough where there is no room for the whole name of the point. */
    short: (id) => pick(areas.find((x) => x.id === points.find((y) => y.id === id)?.areaId)),
  };
}
