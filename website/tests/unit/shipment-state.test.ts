import { describe, expect, it } from 'vitest';
import { canTransition, isFinal, shipmentStates, transition, TransitionError, type ShipmentState } from '@/engines/shipment-state';

describe('shipment state machine', () => {
  it('walks the happy path', () => {
    const path: ShipmentState[] = ['draft', 'confirmed', 'matching', 'matched', 'sealed', 'picked_up', 'in_transit', 'ready_for_handover', 'delivered', 'settled'];
    for (let i = 1; i < path.length; i++) expect(transition(path[i - 1]!, path[i]!)).toBe(path[i]);
  });
  it('never cancels after pickup', () => {
    for (const s of ['picked_up', 'in_transit', 'ready_for_handover', 'handover_failed', 'returning', 'delivered', 'incident'] as const) {
      expect(canTransition(s, 'cancelled')).toBe(false);
    }
  });
  it('cannot skip the seal', () => {
    expect(() => transition('matched', 'picked_up')).toThrow(TransitionError);
  });
  it('lets every state reach an end', () => {
    for (const start of shipmentStates) {
      const seen = new Set<ShipmentState>([start]);
      for (const s of seen) for (const n of shipmentStates) if (canTransition(s, n)) seen.add(n);
      expect([...seen].some(isFinal)).toBe(true);
    }
  });
});
