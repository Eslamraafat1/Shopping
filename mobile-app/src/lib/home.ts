import type { Me } from '@/api/types';
import { prefs, type Prefs, type Role } from './prefs';

/** The lines a person may ride, in the order they are offered. */
export const rolesOf = (m: Me): Role[] => [...(m.commuter ? ['commuter' as const] : []), ...(m.companies.length ? ['company' as const] : []), ...(m.pointIds.length ? ['point' as const] : [])];
const path: Record<Role, string> = { commuter: '/today', company: '/home', point: '/counter', recipient: '/track' };
export function homePath(m: Me | undefined, p: Prefs = prefs()): string {
  if (!p.onboarded) return '/onboarding';
  if (!m) return '/welcome';
  const mine = rolesOf(m);
  return mine.length === 0 ? '/sign-in?step=role' : path[mine.includes(p.role) ? p.role : mine[0]!];
}
