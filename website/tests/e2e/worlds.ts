export const password = 'belmarra-e2e-2026';
type Rider = { name: string; from: 0 | 1 | 2; to: 0 | 1 | 2; at: string };
const through: Rider[] = [{ name: 'nour', from: 0, to: 2, at: '10:00' }];
export const worlds: { id: string; carrier?: boolean; riders: Rider[] }[] = [
  { id: 'ar', riders: through }, { id: 'en', riders: through }, { id: 'fail', riders: through }, { id: 'incident', riders: through },
  { id: 'page', riders: through },
  { id: 'relay', riders: [{ name: 'first', from: 0, to: 1, at: '09:00' }, { name: 'second', from: 1, to: 2, at: '13:00' }] },
  // The carrier's own courier goes the other way, so the parcel has to overflow.
  { id: 'over', carrier: true, riders: [{ name: 'own', from: 2, to: 0, at: '09:00' }, { name: 'open', from: 0, to: 2, at: '10:00' }] },
];
