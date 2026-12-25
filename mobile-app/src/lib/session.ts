import { router } from 'expo-router';
import type { Me } from '@/api/types';
import { steps } from '@/offline/runtime';
import { api } from './api';
import { auth } from './auth';
import { homePath, rolesOf } from './home';
import { prefs, setPrefs } from './prefs';
import { forget, queries } from './query';

/** Reads who this is and goes to their first page. */
export async function arrive(): Promise<void> {
  const m = await api<Me>('GET', '/me'), mine = rolesOf(m);
  queries.setQueryData(['/me'], m);
  await setPrefs({ onboarded: true, ...(mine[0] && !mine.includes(prefs().role) ? { role: mine[0] } : {}) });
  if (router.canDismiss()) router.dismissAll();
  router.replace(homePath(m));
}
/** Everything about the person leaves the phone. Steps that were never sent are kept for them only if they ask. */
export async function leave(userId: string | undefined, dropSteps: boolean): Promise<void> {
  await auth.signOut();
  if (dropSteps && userId) await steps.clear(userId);
  steps.setUser(null);
  await forget();
  await setPrefs({ role: 'recipient', companyId: null, pointId: null, blocked: [] });
  if (router.canDismiss()) router.dismissAll();
  router.replace('/welcome');
}
