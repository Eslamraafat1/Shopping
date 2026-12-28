/** What the API answers, as JSON. The names follow the website's own functions. */
export type Pair = { ar: string; en: string };
export type Size = 'S' | 'M' | 'L';
export type Mode = 'route' | 'on_demand' | 'full_time';
export type Me = { userId: string; staff: string | null; commuter: boolean; companies: { id: string; role: 'owner' | 'staff' | 'carrier_manager'; kind: 'brand' | 'carrier' }[]; pointIds: string[] };
export type Point = { id: string; areaId: string; kind: 'meeting' | 'partner_shop'; nameAr: string; nameEn: string; directionsAr: string | null; directionsEn: string | null; lat: number; lng: number; opensMin: number; closesMin: number };
export type Area = { id: string; slug: string; nameAr: string; nameEn: string; live: boolean };
export type LineColor = 'aubergine' | 'mango' | 'sky' | 'pistachio';
export type Line = { id: string; slug: string; nameAr: string; nameEn: string; mode: string; color: LineColor; stops: { pointId: string; minutesFromStart: number }[] };

export type Trip = { id: string; label: string | null; lineId: string | null; fromPointId: string; toPointId: string; transportMode: string; detourLimitMin: number; freeUnits: number; maxWeightG: number; status: 'active' | 'paused'; schedule: { weekday: number; departsAt: string }[] };
export type Reason = { code: 'pickup_on_route' | 'dropoff_on_route' } | { code: 'pickup_walk' | 'dropoff_walk' | 'arrives_early'; minutes: number };
export type Offer = { id: string; shipmentId: string; companyId: string; company: string; fromPointId: string; toPointId: string; from: Pair; to: Pair; category: string; description: string; size: Size; weightG: number; declaredValue: number; cod: number; currency: string; payout: number; addedMinutes: number; reasons: Reason[]; pickupAt: string; dropoffAt: string; expiresAt: string; atAddress?: boolean };
export type TrustLevel = { level: number; minScore: number; maxParcelValue: number; maxParcels: number; maxCashHeld: number };
export type Carry = {
  /** The accepted offer, which can be answered again until pickup. */
  offerId: string | null; fromKind: Point['kind']; toKind: Point['kind'];
  shipmentId: string; legId: string; status: 'accepted' | 'carrying'; state: string; category: string; description: string; size: Size; weightG: number; declaredValue: number; cod: number;
  recipientFirstName: string; deadline: string; company: string; companyId: string; code: string; relay: boolean; early: boolean; last: boolean; payout: number; fromPointId: string; toPointId: string; pickupAt: string | null; dropoffAt: string | null; atAddress?: boolean; pickupAddress?: string | null;
};
export type Rule = { mode: Mode; days: number[]; startMin: number; endMin: number; maxParcels: number };
export type DocKind = 'national_id_front' | 'national_id_back' | 'passport' | 'selfie' | 'student_card';
export type CommuterHome = {
  firstName: string; status: 'applied' | 'in_review' | 'verified' | 'rejected' | 'suspended'; documents: { kind: DocKind; status: 'pending' | 'accepted' | 'rejected' }[]; publicPointsOnly: boolean; hasPhoto: boolean;
  trust: { score: number; level: TrustLevel; next: { level: TrustLevel; pointsNeeded: number } | null; history: { id: string; reason: string; points: number; at: string; reversed: boolean; appealStatus: string | null }[] };
  preferences: { paused: boolean; daysOff: string[]; quietStartMin: number; quietEndMin: number; dailyNotificationLimit: number; onDemandUntil: string | null; onDemandPointId: string | null } | null;
  rules: Rule[]; carrying: Carry[]; cashHeld: number; earned: number; statement: Entry[];
};
export type Entry = { id: string; kind: string; amount: number; createdAt: string; shipmentId?: string | null };

export type Shipment = {
  id: string; code: string; reference: string | null; state: string; mode: Mode; category: string; description: string; size: Size; weightG: number; declaredValue: number; cod: number; currency: string;
  originPointId: string; destinationPointId: string; recipientFirstName: string; readyAt: string; deadline: string; promise: string; promisedAt: string | null; createdAt: string; deliveredAt: string | null; settledAt: string | null; price?: number; networkPrice?: number | null;
};
type Party = { kind: string; name: string | null };
export type Journey = {
  holder: Party; seal: { number: string; status: string; photo: boolean } | null; from: Pair | null; to: Pair | null; events: { state: string; at: string; by: string; reason: string | null }[];
  custody: { from: Party; to: Party; at: string; place: Pair | null; sealNumber: string }[];
  legs: { position: number; from: Pair | null; to: Pair | null; status: string; name: string | null; photo: boolean; plannedPickupAt: string | null; plannedDropoffAt: string | null }[];
  incidents: { id: string; kind: string; status: string; createdAt: string }[]; price?: Price; overflowedAt?: string | null;
};
export type StepCode = { step: { code: string; for: 'commuter' | 'point' | 'recipient' | 'company' } | null };
export type Price = { companyPrice: number; commuterPayout: number; pointFee: number; platformFee: number };
export type Quote = { price: Price; networkPrice: number | null; promise: { kind: 'none' } | { kind: 'same_day' | 'later'; arrivesBy: string } };
export type Overview = { states: Record<string, number>; last30Days: { created: number; delivered: number; onTime: number; sameDay: number }; days: { day: string; n: number }[] };
export type Company = { id: string; kind: 'brand' | 'carrier'; name: string; slug: string; status: 'pending' | 'verified' | 'suspended'; settings: { networkMode: 'open' | 'private' | 'private_then_open'; ownCouriersFirst: boolean; overflowAfterMin: number }; branding: { displayName: string; color: string } | null; plan: { id: string | null; nameAr: string; nameEn: string; endsAt: string | null; can: { network: boolean; branding: boolean; capacity: boolean; forecast: boolean; api: boolean } } };
export type Block = { kind: 'user' | 'company'; id: string; name: string | null; at: string };
export type Quiet = { quietStartMin: number; quietEndMin: number; dailyNotificationLimit: number };
export type Member = { id: string; firstName: string; status: 'requested' | 'approved' | 'removed' | 'invited'; group: string | null; priority: number; isOwnCourier: boolean; reliabilityBp: number; carried: number };
export type Network = { networks: { id: string; name: string; payoutOverride: number | null }[]; members: Member[] };
export type Wallet = { owed: number; withCarriers: number; reserved: number; available: number; entries: Entry[]; payouts: { id: string; amount: number; status: string; createdAt: string; paidAt: string | null }[] };
export type PointHome = { capacity: number; nameAr: string; nameEn: string; shelf: { id: string; code: string; state: string; size: Size; cod: number; since: string }[]; arriving: { id: string; size: Size; expectedAt: string | null }[]; cashHeld: number; earned: number };
export type Scan = { id: string; state: string; next: 'receive' | 'give_recipient' | 'show_code' | 'pick_up' | 'view'; cod: number };

export type Track = { code: string; state: string; windowEnd: string; point: Pair; history: { state: string; at: string }[]; brand: { name: string; color: string | null; messageAr: string | null; messageEn: string | null; logoUrl: string | null } | null };
export type TrackPoints = { current: string; canChange: boolean; items: { id: string; ar: string; en: string; kind: 'meeting' | 'partner_shop'; opensMin: number; closesMin: number }[] };
export type Notice = { id: string; kind: string; data: Record<string, string | number>; readAt: string | null; createdAt: string };
export type Conversation = { id: string; kind: 'support' | 'shipment'; subject: string | null; shipmentId: string | null; status: string; createdAt: string };
export type Message = { id: string; mine: boolean; body: string; at: string };
export type Estimate = Record<string, unknown>;
