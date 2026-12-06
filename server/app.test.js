import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createRequire } from 'node:module';

process.env.JWT_SECRET = 'test-secret-that-is-long-enough-1234';
const require = createRequire(import.meta.url);
const jwt = require('jsonwebtoken');
const app = require('./app');

let server;
let base;

beforeAll(async () => {
  await new Promise((resolve) => {
    server = app.listen(0, resolve);
  });
  base = `http://127.0.0.1:${server.address().port}`;
});

afterAll(() => server.close());

const send = (path, { method = 'GET', headers = {}, body } = {}) =>
  fetch(base + path, { method, headers: { 'x-requested-with': 'fetch', ...headers }, body });

describe('request guards', () => {
  it('blocks state-changing requests without the CSRF header', async () => {
    const res = await fetch(`${base}/api/auth/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: '{}',
    });
    expect(res.status).toBe(403);
  });

  it('answers malformed JSON with a 400, not a stack trace', async () => {
    const res = await send('/api/auth/login', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: '{not json',
    });
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ message: 'Malformed request body' });
  });

  it('rejects oversized JSON bodies', async () => {
    const res = await send('/api/auth/login', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: 'a@b.co', password: 'x'.repeat(40_000) }),
    });
    expect(res.status).toBe(413);
  });
});

describe('authentication', () => {
  it('requires a session cookie on protected routes', async () => {
    expect((await send('/api/folders')).status).toBe(401);
    expect((await send('/api/memes?q=a')).status).toBe(401);
  });

  it('ignores a bearer header, only the cookie counts', async () => {
    const token = jwt.sign({}, process.env.JWT_SECRET, { subject: 'u1', issuer: 'meme-vault' });
    expect((await send('/api/folders', { headers: { authorization: `Bearer ${token}` } })).status).toBe(401);
  });

  it('rejects tokens signed with another secret, with no signature, or for another issuer', async () => {
    const wrongSecret = jwt.sign({}, 'another-secret-another-secret', { subject: 'u1', issuer: 'meme-vault' });
    const noAlg = jwt.sign({}, '', { algorithm: 'none', subject: 'u1', issuer: 'meme-vault' });
    const wrongIssuer = jwt.sign({}, process.env.JWT_SECRET, { subject: 'u1', issuer: 'someone-else' });
    for (const token of [wrongSecret, noAlg, wrongIssuer]) {
      const res = await send('/api/folders', { headers: { cookie: `mv_session=${token}` } });
      expect(res.status).toBe(401);
    }
  });

  it('clears the cookie when it is invalid', async () => {
    const res = await send('/api/folders', { headers: { cookie: 'mv_session=garbage' } });
    expect(res.headers.get('set-cookie')).toMatch(/mv_session=;/);
  });
});

describe('response headers', () => {
  it('sets hardening headers and hides the framework', async () => {
    const res = await send('/api/folders');
    expect(res.headers.get('x-powered-by')).toBeNull();
    expect(res.headers.get('x-content-type-options')).toBe('nosniff');
    expect(res.headers.get('cache-control')).toBe('no-store');
    expect(res.headers.get('access-control-allow-origin')).toBeNull();
  });
});
