export const sizes = ['S', 'M', 'L'] as const;
export type Size = (typeof sizes)[number];
/** Space units a parcel takes: an envelope or phone box, a shoe box, a full backpack. */
export const sizeUnits: Record<Size, number> = { S: 1, M: 3, L: 6 };

export const workModes = ['route', 'on_demand', 'full_time'] as const;
export type WorkMode = (typeof workModes)[number];
