/** Instants are stored in UTC (epoch ms). Schedules are wall-clock times in a country's zone. */
export const MINUTE = 60_000;
export const HOUR = 60 * MINUTE;

const formatters = new Map<string, Intl.DateTimeFormat>();
function formatter(timeZone: string): Intl.DateTimeFormat {
  let f = formatters.get(timeZone);
  if (!f) {
    f = new Intl.DateTimeFormat('en-CA', {
      timeZone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', second: '2-digit',
    });
    formatters.set(timeZone, f);
  }
  return f;
}

export type WallTime = { date: string; time: string; weekday: number; minuteOfDay: number };

/** UTC instant to wall clock. Weekday: 0 is Sunday. */
export function toWall(instant: number, timeZone: string): WallTime {
  const p = Object.fromEntries(formatter(timeZone).formatToParts(instant).map((x) => [x.type, x.value]));
  const date = `${p.year}-${p.month}-${p.day}`;
  return {
    date,
    time: `${p.hour}:${p.minute}`,
    weekday: new Date(`${date}T00:00:00Z`).getUTCDay(),
    minuteOfDay: Number(p.hour) * 60 + Number(p.minute),
  };
}

function offsetAt(instant: number, timeZone: string): number {
  const w = toWall(instant, timeZone);
  return Date.parse(`${w.date}T${w.time}:00Z`) - Math.floor(instant / MINUTE) * MINUTE;
}

/**
 * Wall clock to UTC. A time that daylight saving skips moves forward by the gap;
 * a time that happens twice resolves to its first occurrence.
 */
export function fromWall(date: string, time: string, timeZone: string): number {
  const naive = Date.parse(`${date}T${time}:00Z`);
  if (Number.isNaN(naive)) throw new RangeError(`Invalid wall time ${date} ${time}`);
  const before = offsetAt(naive - 12 * HOUR, timeZone);
  const after = offsetAt(naive + 12 * HOUR, timeZone);
  const matches = [naive - before, naive - after].filter((t) => {
    const w = toWall(t, timeZone);
    return w.date === date && w.time === time;
  });
  return matches.length > 0 ? Math.min(...matches) : naive - before;
}

export function addDays(date: string, days: number): string {
  return new Date(Date.parse(`${date}T00:00:00Z`) + days * 24 * HOUR).toISOString().slice(0, 10);
}
