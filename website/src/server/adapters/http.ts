/** A provider call with a deadline and a clear error. Secrets never appear in the message. */
export async function call(provider: string, url: string, init: RequestInit, retries = 0): Promise<unknown> {
  for (let attempt = 0; ; attempt++) {
    let reason: string;
    try {
      const res = await fetch(url, { ...init, signal: AbortSignal.timeout(15_000) });
      const text = await res.text();
      if (res.ok) return text ? JSON.parse(text) as unknown : null;
      reason = `answered ${res.status}`;
      // The provider understood and said no: asking again will not help.
      if (res.status < 500 && res.status !== 429) throw new ProviderError(provider, reason, res.status);
    } catch (error) {
      if (error instanceof ProviderError) throw error;
      reason = error instanceof Error ? error.name : 'failed';
    }
    if (attempt >= retries) throw new ProviderError(provider, reason!);
    await new Promise((r) => setTimeout(r, Number(process.env.PROVIDER_RETRY_MS ?? 400) * 2 ** attempt));
  }
}
export class ProviderError extends Error { constructor(provider: string, reason: string, readonly status?: number) { super(`${provider} ${reason}`); this.name = 'ProviderError'; } }
export function need(provider: string, ...names: string[]): string[] {
  const missing = names.filter((n) => !process.env[n]);
  if (missing.length > 0) throw new Error(`${provider} is selected but these settings are missing: ${missing.join(', ')}`);
  return names.map((n) => process.env[n]!);
}
export const isProduction = (): boolean => process.env.NODE_ENV === 'production';
