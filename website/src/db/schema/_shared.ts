import { bigint, text, timestamp } from 'drizzle-orm/pg-core';
import { randomUUID } from 'node:crypto';

export const id = () => text('id').primaryKey().$defaultFn(() => randomUUID());
export const instant = (name: string) => timestamp(name, { withTimezone: true, mode: 'date' });
export const createdAt = () => instant('created_at').notNull().defaultNow();
export const updatedAt = () => instant('updated_at').notNull().defaultNow().$onUpdate(() => new Date());
/** Integer minor units. The currency sits beside it on the row. */
export const minor = (name: string) => bigint(name, { mode: 'number' });
export const currency = () => text('currency').notNull().default('EGP');
