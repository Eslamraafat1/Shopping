import { expect, it } from 'vitest';
import { NextRequest } from 'next/server';
import { asProxySaw, callerIp, readText } from '@/server/caller';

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
it('passes on a Next request with its body and one address', async () => {
  const r = asProxySaw(new NextRequest('http://x.test/api/auth/sign-in', { method: 'POST', body: '{"a":1}', headers: { 'x-forwarded-for': '9.9.9.9, 41.2.3.4', cookie: 'a=b' } }));
  expect([r.method, r.headers.get('x-forwarded-for'), r.headers.get('cookie'), await r.json()]).toEqual(['POST', '41.2.3.4', 'a=b', { a: 1 }]);
});
