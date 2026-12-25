'use client';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';

export interface NetPoint { id: string; areaId: string; nameAr: string; nameEn: string; kind: string; lat: number; lng: number }
export interface NetArea { id: string; nameAr: string; nameEn: string; live: boolean; lat: number; lng: number }
let kept: Promise<{ points: NetPoint[]; areas: NetArea[] }> | null = null;
/** Points and areas, fetched once for the page. */
export function useNetwork() {
  const [state, set] = useState<{ points: NetPoint[]; areas: NetArea[]; failed: boolean }>({ points: [], areas: [], failed: false });
  useEffect(() => { let dead = false; kept ??= Promise.all([api<{ items: NetPoint[] }>('GET', '/points'), api<{ items: NetArea[] }>('GET', '/areas')]).then(([p, a]) => ({ points: p.items, areas: a.items })); kept.then((n) => { if (!dead) set({ ...n, failed: false }); }).catch(() => { kept = null; if (!dead) set((s) => ({ ...s, failed: true })); }); return () => { dead = true; }; }, []);
  return state;
}
