import { expect, it } from 'vitest';
import { callerIp, readText } from '@/server/caller';

it('believes only the address our own proxy wrote', () => {
  expect(callerIp(new Headers({ 'x-forwarded-for': '1.1.1.1, 41.2.3.4' }))).toBe('41.2.3.4');
  expect(callerIp(new Headers({ 'x-forwarded-for': '41.2.3.4' }))).toBe('41.2.3.4');
  expect(callerIp(new Headers())).toBe('local');
});
it('reads Arabic whole and stops a body over the limit', async () => {
  const post = (body: string) => new Request('http://x.test', { method: 'POST', body });
  expect(await readText(post('بالمرّة'), 100)).toBe('بالمرّة');
  await expect(readText(post('ب'.repeat(80)), 100)).rejects.toThrow();
});
