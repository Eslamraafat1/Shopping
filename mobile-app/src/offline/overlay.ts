import type { Carry } from '@/api/types';
import type { Step } from './queue';

export type LocalCarry = Carry & { /** The last step is on this phone and not yet on the server. */ unsent: boolean; stuck: string | null; stuckDetails?: unknown; finished: boolean };

/** What the person did underground shows at once, marked as unsent, until the server answers. */
export function withSteps(carry: Carry, steps: readonly Step[]): LocalCarry {
  const mine = steps.filter((s) => s.shipmentId === carry.shipmentId);
  const refused = mine.find((s) => s.status === 'refused');
  let c: LocalCarry = { ...carry, unsent: false, stuck: refused?.error ?? null, stuckDetails: refused?.details, finished: false };
  for (const s of mine) {
    if (s.status === 'refused') break;
    c = { ...c, unsent: true };
    if (s.kind === 'report') c = { ...c, state: 'incident' };
    else if (s.kind === 'fail') c = { ...c, state: 'handover_failed' };
    else if (s.kind === 'handover') {
      if (s.body.sealIntact === false || s.body.sealDiffers === true) c = { ...c, state: 'incident' };
      else if (s.body.to === 'commuter') c = { ...c, status: 'carrying', state: 'in_transit' };
      else c = { ...c, state: s.body.to === 'recipient' ? 'delivered' : c.state, finished: true };
    }
  }
  return c;
}
