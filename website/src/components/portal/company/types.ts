import type { Json } from '@/lib/api';
import type * as C from '@/server/company';
import type * as S from '@/server/shipments';
import type { companyShipmentView } from '@/server/api/views';

export type ShipmentRow = Json<ReturnType<typeof companyShipmentView>>;
export type OverviewData = Json<Awaited<ReturnType<typeof C.overview>>>;
export type JourneyData = Json<Awaited<ReturnType<typeof S.journey>>>;
export type QuoteData = Json<Awaited<ReturnType<typeof S.quote>>>;
export type Profile = Json<Awaited<ReturnType<typeof C.companyProfile>>>;
export type Wallet = Json<Awaited<ReturnType<typeof C.wallet>>>;
export type Network = Json<Awaited<ReturnType<typeof C.listNetwork>>>;
