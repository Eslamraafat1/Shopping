// Copied from website/src/contract/trips.ts by website/scripts/sync-contract.mjs. Edit it there.
import { z } from 'zod';

export const tripSchema = z.object({
  label: z.string().trim().max(40).optional(),
  lineId: z.string().max(100).optional(),
  fromPointId: z.string().min(1).max(100),
  toPointId: z.string().min(1).max(100),
  transportMode: z.enum(['metro', 'train', 'bus', 'microbus', 'monorail', 'tram', 'mixed']),
  /** 0 is Sunday. */
  days: z.array(z.int().min(0).max(6)).min(1).max(7),
  departsAt: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
  /** A return time adds a second trip the other way. */
  returnsAt: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).optional(),
  detourLimitMin: z.int().min(4).max(45).default(10),
  freeUnits: z.int().min(1).max(12).default(3),
  maxWeightG: z.int().min(100).max(8000).default(3000),
}).refine((t) => t.fromPointId !== t.toPointId, { path: ['toPointId'], message: 'same_point' });
export type TripInput = z.input<typeof tripSchema>;

export const estimateSchema = z.object({
  fromPointId: z.string().min(1).max(100), toPointId: z.string().min(1).max(100),
  days: z.array(z.int().min(0).max(6)).min(1).max(7),
  departsAt: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
  detourLimitMin: z.int().min(4).max(45).default(10),
  parcelsPerTrip: z.int().min(1).max(4).default(1),
});
