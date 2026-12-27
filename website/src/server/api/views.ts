import { networkPrice } from '@/engines/pricing';
import type { Shipment } from '../shipments';

/** What a company or carrier sees. Ciphers, hashes and internal snapshots stay on the server. */
export const shipmentView = (s: Shipment) => ({
  id: s.id, code: s.code, reference: s.reference, state: s.state, mode: s.mode, category: s.category, description: s.description, size: s.size, weightG: s.weightG,
  declaredValue: s.declaredValue, cod: s.cod, currency: s.currency, originPointId: s.originPointId, destinationPointId: s.destinationPointId, recipientFirstName: s.recipientFirstName,
  readyAt: s.readyAt, deadline: s.deadline, promise: s.promise, promisedAt: s.promisedAt, testMode: s.testMode, isDemo: s.isDemo, createdAt: s.createdAt, deliveredAt: s.deliveredAt, settledAt: s.settledAt,
});
export const companyShipmentView = (s: Shipment) => ({ ...shipmentView(s), recipientLocale: s.recipientLocale, networkGroup: s.networkGroup,
  /** What it really cost once it was settled; until then, the price that was agreed. */
  price: s.charged ?? s.priceSnapshot.companyPrice, networkPrice: s.charged === null ? networkPrice(s.priceSnapshot) : null });
