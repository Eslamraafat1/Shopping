/** Shipment state machine. The server is the only caller allowed to apply a transition. */
export const shipmentStates = [
  'draft', 'confirmed', 'matching', 'matched', 'sealed', 'picked_up', 'in_transit',
  'ready_for_handover', 'delivered', 'settled', 'handover_failed', 'rescheduled',
  'returning', 'returned', 'incident', 'cancelled',
] as const;
export type ShipmentState = (typeof shipmentStates)[number];

const next: Record<ShipmentState, readonly ShipmentState[]> = {
  draft: ['confirmed', 'cancelled'],
  confirmed: ['matching', 'cancelled'],
  matching: ['matched', 'cancelled'],
  // A commuter may refuse without penalty, which sends the parcel back to matching.
  matched: ['sealed', 'matching', 'incident', 'cancelled'],
  sealed: ['picked_up', 'matching', 'incident', 'cancelled'],
  picked_up: ['in_transit', 'incident'],
  in_transit: ['ready_for_handover', 'incident'],
  // Back to in_transit when the next relay leg picks the parcel up from a point.
  ready_for_handover: ['delivered', 'in_transit', 'handover_failed', 'incident'],
  handover_failed: ['rescheduled', 'returning', 'incident'],
  rescheduled: ['in_transit', 'ready_for_handover', 'returning', 'incident'],
  returning: ['returned', 'incident'],
  delivered: ['settled', 'incident'],
  incident: ['in_transit', 'ready_for_handover', 'delivered', 'returning', 'returned', 'settled'],
  settled: [],
  returned: [],
  cancelled: [],
};

export class TransitionError extends Error {
  constructor(readonly from: ShipmentState, readonly to: ShipmentState) {
    super(`A shipment cannot move from ${from} to ${to}`);
    this.name = 'TransitionError';
  }
}

export const canTransition = (from: ShipmentState, to: ShipmentState): boolean => next[from].includes(to);
export const nextStates = (from: ShipmentState): readonly ShipmentState[] => next[from];

export function transition(from: ShipmentState, to: ShipmentState): ShipmentState {
  if (!canTransition(from, to)) throw new TransitionError(from, to);
  return to;
}

export const isFinal = (state: ShipmentState): boolean => next[state].length === 0;
/** Money never moves while an incident is open. */
export const holdsMoney = (state: ShipmentState): boolean => state === 'incident';
