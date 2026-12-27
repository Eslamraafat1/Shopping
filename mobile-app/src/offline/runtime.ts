import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Crypto from 'expo-crypto';
import * as Network from 'expo-network';
import { useEffect, useSyncExternalStore } from 'react';
import { AppState } from 'react-native';
import { api, ApiError } from '@/lib/api';
import { discardPhoto, photoBase64 } from '@/lib/photo';
import { queries } from '@/lib/query';
import { StepQueue, type Step } from './queue';

const KEY = 'belmarra.steps';
const paths = { handover: 'handover', fail: 'failed-handover', report: 'incidents', seal: 'seal' } as const;

async function send(step: Step, save: (c: Pick<Step, 'body' | 'photo'>) => Promise<void>): Promise<void> {
  let body = step.body;
  if (step.photo) {
    const { key } = await api<{ key: string }>('POST', '/photos', { image: await photoBase64(step.photo) }, `${step.id}-photo`);
    body = { ...body, photoKey: key };
    await save({ body, photo: undefined });
    discardPhoto(step.photo);
  }
  try { await api('POST', `/shipments/${step.shipmentId}/${paths[step.kind]}`, body, step.id); } catch (e) {
    // The person said the seal was broken, or that its number really is another one. The server opened a report, which is what was asked.
    if (!(e instanceof ApiError && ((e.code === 'seal_broken' && body.sealIntact === false) || (e.code === 'seal_mismatch' && body.sealDiffers === true)))) throw e;
  }
  void queries.invalidateQueries();
}
export const steps = new StepQueue({ read: () => AsyncStorage.getItem(KEY), write: (t) => AsyncStorage.setItem(KEY, t), send });
export const newId = (): string => Crypto.randomUUID();
export const useSteps = (): readonly Step[] => useSyncExternalStore(steps.subscribe, steps.snapshot, steps.snapshot);

/** Sends what is waiting when the network returns, when the app opens, and after growing pauses. */
export function useSync(userId: string | null): void {
  useEffect(() => { steps.setUser(userId); void steps.flush(); }, [userId]);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const plan = (): void => { clearTimeout(timer); const ms = steps.wait(); if (ms !== null) timer = setTimeout(() => void steps.flush(), ms + 250); };
    const off = steps.subscribe(plan);
    const net = Network.addNetworkStateListener((n) => { if (n.isConnected) void steps.wake(); });
    const app = AppState.addEventListener('change', (s) => { if (s === 'active') void steps.wake(); });
    plan();
    return () => { clearTimeout(timer); off(); net.remove(); app.remove(); };
  }, []);
}
export function useOnline(): boolean {
  const n = Network.useNetworkState();
  return n.isConnected !== false && n.isInternetReachable !== false;
}
