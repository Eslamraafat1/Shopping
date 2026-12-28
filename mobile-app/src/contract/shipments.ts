// Copied from website/src/contract/shipments.ts by website/scripts/sync-contract.mjs. Edit it there.
import { z } from 'zod';

export const sizeSchema = z.enum(['S', 'M', 'L']);
export const workModeSchema = z.enum(['route', 'on_demand', 'full_time']);
export const categories = ['fashion', 'shoes_bags', 'beauty', 'accessories', 'books_gifts', 'handmade', 'electronics', 'documents'] as const;
/** Refused at creation, whatever the description says. Public text lives on /prohibited. */
export const prohibited = ['cash_jewellery', 'medicine', 'weapons', 'flammable', 'alcohol_tobacco', 'animals', 'fresh_food', 'identity_papers', 'unknown'] as const;

export const createShipmentSchema = z.object({
  reference: z.string().trim().max(60).optional(),
  category: z.enum([...categories, ...prohibited]),
  description: z.string().trim().min(3).max(200),
  size: sizeSchema,
  weightG: z.int().min(1).max(8000),
  declaredValue: z.int().min(0).max(100_000_000),
  cod: z.int().min(0).max(100_000_000).default(0),
  mode: workModeSchema.default('route'),
  originPointId: z.string().min(1),
  destinationPointId: z.string().min(1),
  /** One of the company's saved addresses, in the same area as the origin point. Only the assigned commuter sees it. */
  pickupAddressId: z.string().min(1).max(100).optional(),
  recipientFirstName: z.string().trim().min(1).max(40),
  recipientPhone: z.string().min(6).max(25),
  /** The language of the message and tracking page the recipient gets. */
  recipientLocale: z.enum(['ar', 'en']).default('ar'),
  /** A group of the company's private network that is asked before the rest. */
  networkGroup: z.string().trim().min(1).max(40).optional(),
  readyAt: z.iso.datetime({ offset: true }).optional(),
  deadline: z.iso.datetime({ offset: true }),
}).refine((s) => s.originPointId !== s.destinationPointId, { path: ['destinationPointId'], message: 'same_point' });
export type CreateShipment = z.input<typeof createShipmentSchema>;

export const sealSchema = z.object({
  sealNumber: z.string().trim().min(4).max(24),
  photoKey: z.string().min(1).max(200),
  contentsMatch: z.literal(true),
});

export const handoverSchema = z.object({
  to: z.enum(['commuter', 'point', 'recipient', 'company']),
  sealNumber: z.string().trim().min(4).max(24),
  sealIntact: z.boolean(),
  /** The person has read the number again and it really is another seal. Without this, a wrong number is only sent back to be corrected. */
  sealDiffers: z.boolean().optional(),
  code: z.string().regex(/^\d{6}$/),
  occurredAt: z.iso.datetime({ offset: true }),
  clientKey: z.string().min(8).max(80),
  cashReceived: z.int().min(0).optional(),
  lat: z.number().min(-90).max(90).optional(),
  lng: z.number().min(-180).max(180).optional(),
  photoKey: z.string().max(200).optional(),
});
export type Handover = z.input<typeof handoverSchema>;
