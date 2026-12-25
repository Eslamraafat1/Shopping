import type { Json } from '@/lib/api';
import type * as P from '@/server/people';
import type * as S from '@/server/shipments';
export type Home = Json<Awaited<ReturnType<typeof P.commuterHome>>>;
export type Offer = Json<Awaited<ReturnType<typeof S.myOffers>>>[number];
export type Carry = Home['carrying'][number];
