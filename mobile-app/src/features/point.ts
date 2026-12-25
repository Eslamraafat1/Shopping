import type { UseQueryResult } from '@tanstack/react-query';
import type { PointHome } from '@/api/types';
import { usePrefs } from '@/lib/prefs';
import { useApi, useMe } from '@/lib/query';

export function usePoint(every?: number): UseQueryResult<PointHome> { const me = useMe(), { pointId } = usePrefs(), id = me.data?.pointIds.find((p) => p === pointId) ?? me.data?.pointIds[0]; return useApi<PointHome>(id ? `/points/${id}/home` : null, every); }
