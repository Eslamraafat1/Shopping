'use client';
import { useCallback, useEffect, useState } from 'react';
import { api } from './api';

export interface Got<T> { data: T | undefined; error: unknown; again: () => void }
/** One read for a marketing page, without the query library the portals carry. */
export function useGet<T>(path: string | null, every = 0): Got<T> {
  const [state, set] = useState<{ path: string | null; data?: T; error?: unknown }>({ path: null }), [n, bump] = useState(0), again = useCallback(() => bump((x) => x + 1), [bump]);
  useEffect(() => { if (!path) return; let dead = false; api<T>('GET', path).then((data) => { if (!dead) set({ path, data }); }, (error: unknown) => { if (!dead) set((s) => (s.path === path && s.data ? s : { path, error })); }); const id = every ? setTimeout(again, every) : undefined; return () => { dead = true; clearTimeout(id); }; }, [path, n, every, again]);
  return { data: state.path === path ? state.data : undefined, error: state.path === path ? state.error : undefined, again };
}
