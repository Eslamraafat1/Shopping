import { hasLocale } from 'next-intl';
import { getRequestConfig } from 'next-intl/server';
import { routing } from './routing';

/** Text is written as Arabic and English pairs in the code (src/lib/pair.ts), so there is no message file. */
export default getRequestConfig(async ({ requestLocale }) => {
  const requested = await requestLocale;
  return { locale: hasLocale(routing.locales, requested) ? requested : routing.defaultLocale, timeZone: 'Africa/Cairo', messages: {} };
});
