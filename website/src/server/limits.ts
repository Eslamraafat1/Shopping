/** Time limits the owner may change through the environment. Anything missing or unreadable falls back to the safe default. */
const amount = (name: string, fallback: number): number => { const n = Number(process.env[name]); return process.env[name] && Number.isFinite(n) && n > 0 ? n : fallback; };
export const limits = {
  /** ID photos, from upload. */
  identityDays: () => amount('IDENTITY_RETENTION_DAYS', 90),
  /** Recipient names, phones, codes and parcel photos, from the end of the parcel's journey. */
  recipientDays: () => amount('RECIPIENT_RETENTION_DAYS', 180),
  /** How long after the agreed pickup an accepted parcel that was ready counts as a no-show. */
  noShowMinutes: () => amount('NO_SHOW_AFTER_MINUTES', 180),
  /** How long someone may hold collected cash before it counts as late. */
  cashHours: () => amount('CASH_OVERDUE_HOURS', 72),
};
