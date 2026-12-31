import { test, expect } from 'bun:test';
import { parseSyncRequest } from './sync-request';
import { GalleryError } from './library';

const project = { id: 'known', name: 'Known', directory: '/work/known' };
const parse = (extra: Record<string, unknown>) => parseSyncRequest(JSON.stringify({ projects: [project], ...extra }));

test('loopback host origins are kept for the local host routes', () => {
  for (const origin of ['http://127.0.0.1:3000', 'http://localhost:3000', 'http://[::1]:3000', 'https://127.0.0.1']) {
    expect(parse({ hostOrigin: origin }).hostOrigin).toBe(origin);
  }
});

test('LAN origin from the browser address bar is accepted and its host origin dropped, never fetched', () => {
  const body = parse({ hostOrigin: 'http://192.168.0.10:3000', sessionId: 'ses_abc' });
  expect(body.hostOrigin).toBeUndefined();
  expect(body.projects).toEqual([project]);
  expect(body.sessionId).toBe('ses_abc');
});

test('foreign, credentialed, pathful or lookalike origins are ignored instead of trusted', () => {
  for (const origin of ['https://example.com', 'http://127.0.0.1.evil.test', 'http://user:pw@127.0.0.1:3000', 'http://127.0.0.1:3000/path', 'http://localhost@evil.test', 'http://10.0.0.5:3000', 'http://169.254.169.254/latest', 'file:///etc/passwd', 'http://127.0.0.1:99999x']) {
    const body = parse({ hostOrigin: origin });
    expect(body.hostOrigin).toBeUndefined();
    expect(body.projects).toEqual([project]);
  }
});

test('non-string host origins stay a 400 rather than being silently coerced', () => {
  for (const origin of [42, null, { href: 'http://127.0.0.1:3000' }]) {
    expect(() => parse({ hostOrigin: origin })).toThrow(GalleryError);
  }
});

test('project entries keep only id, name and directory', () => {
  const body = parseSyncRequest(JSON.stringify({ projects: [{ ...project, extra: 'x' }] }));
  expect(body.projects).toEqual([project]);
});

test('malformed bodies are rejected with the same 400 messages as before', () => {
  expect(() => parseSyncRequest('{not json')).toThrow('Requête invalide.');
  expect(() => parseSyncRequest('null')).toThrow('Projets, session ou hôte invalides.');
  expect(() => parse({ sessionId: 'bad id' })).toThrow('Projets, session ou hôte invalides.');
  expect(() => parseSyncRequest(JSON.stringify({ projects: [{ id: 'x', name: 'y' }] }))).toThrow('Projets, session ou hôte invalides.');
});
