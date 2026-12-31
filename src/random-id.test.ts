import { test, expect } from 'bun:test';
import { randomId } from './random-id';

const UUID_V4 = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;

async function withoutRandomUUID<T>(action: () => Promise<T> | T): Promise<T> {
  const cryptoObject = globalThis.crypto as any;
  Object.defineProperty(cryptoObject, 'randomUUID', { value: undefined, configurable: true, writable: true });
  try { return await action(); }
  finally { delete cryptoObject.randomUUID; }
}

test('randomId returns a lowercase UUID v4 when crypto.randomUUID exists', () => {
  expect(randomId()).toMatch(UUID_V4);
});

test('randomId falls back to getRandomValues when crypto.randomUUID is unavailable (insecure origin)', async () => {
  await withoutRandomUUID(() => {
    const ids = new Set(Array.from({ length: 50 }, () => randomId()));
    for (const id of ids) expect(id).toMatch(UUID_V4);
    expect(ids.size).toBe(50);
  });
});
