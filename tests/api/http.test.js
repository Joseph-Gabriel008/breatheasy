import { describe, expect, it } from 'vitest';
import {
  HttpError,
  MAX_BODY_BYTES,
  assertContentLength,
  assertJsonContentType,
  authorizeOrigin,
  errorResponse,
  getClientIp,
  jsonResponse,
  optionsResponse,
  readJsonBody,
  sendResponse,
} from '../../api/_lib/http.js';
import { makeRequest, ORIGIN } from './fixtures.js';

describe('HTTP helpers', () => {
  it('adds security headers and only reflects an authorized origin', () => {
    const response = jsonResponse(200, { ok: true }, { allowedOrigin: ORIGIN });
    expect(response.headers.get('content-type')).toContain('application/json');
    expect(response.headers.get('x-content-type-options')).toBe('nosniff');
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(response.headers.get('x-frame-options')).toBe('DENY');
    expect(response.headers.get('access-control-allow-origin')).toBe(ORIGIN);
    expect(response.headers.get('access-control-allow-credentials')).toBeNull();
  });

  it('allows exact same-origin and configured origins but rejects wildcards and malformed origins', () => {
    expect(authorizeOrigin(makeRequest({}, { origin: ORIGIN }), {}).allowedOrigin).toBe(ORIGIN);
    expect(
      authorizeOrigin(makeRequest({}, { origin: 'http://localhost:5173' }), {
        APP_ORIGIN: 'https://other.test, http://localhost:5173/',
      }).allowedOrigin,
    ).toBe('http://localhost:5173');
    expect(
      authorizeOrigin(makeRequest({}, { origin: 'https://evil.test' }), { APP_ORIGIN: '*' }).error
        ?.statusCode,
    ).toBe(403);
    expect(authorizeOrigin(makeRequest({}, { origin: 'null' }), {}).error?.code).toBe(
      'ORIGIN_NOT_ALLOWED',
    );
    expect(
      authorizeOrigin(makeRequest({}, { origin: `${ORIGIN}/path` }), {}).error?.statusCode,
    ).toBe(403);
  });

  it('does not grant CORS to requests without an Origin header', () => {
    const result = authorizeOrigin(makeRequest({}, { origin: null }), {});
    expect(result).toEqual({ allowedOrigin: null, error: null });
  });

  it('supports narrow POST preflights and rejects unsupported methods or headers', () => {
    const request = makeRequest(null, {
      method: 'OPTIONS',
      headers: {
        'Access-Control-Request-Method': 'POST',
        'Access-Control-Request-Headers': 'content-type',
      },
    });
    const response = optionsResponse(request, ORIGIN);
    expect(response.status).toBe(204);
    expect(response.headers.get('access-control-allow-methods')).toBe('POST, OPTIONS');
    expect(response.headers.get('access-control-allow-headers')).toBe('Content-Type');
    expect(() =>
      optionsResponse(
        makeRequest(null, {
          method: 'OPTIONS',
          headers: { 'Access-Control-Request-Method': 'DELETE' },
        }),
        ORIGIN,
      ),
    ).toThrow(HttpError);
    expect(() =>
      optionsResponse(
        makeRequest(null, {
          method: 'OPTIONS',
          headers: { 'Access-Control-Request-Headers': 'authorization' },
        }),
        ORIGIN,
      ),
    ).toThrow(HttpError);
  });

  it('parses bounded JSON and strips no data at exactly 24 KiB', async () => {
    const payload = { value: 'x'.repeat(MAX_BODY_BYTES - JSON.stringify({ value: '' }).length) };
    const request = makeRequest(payload);
    expect(Buffer.byteLength(await request.text())).toBe(MAX_BODY_BYTES);
    const parsed = await readJsonBody(makeRequest(payload));
    expect(parsed.value).toHaveLength(payload.value.length);
  });

  it('rejects declared and streamed bodies over 24 KiB', async () => {
    const declared = makeRequest('{}', {
      headers: { 'Content-Length': String(MAX_BODY_BYTES + 1) },
    });
    await expect(readJsonBody(declared)).rejects.toMatchObject({
      statusCode: 413,
      code: 'BODY_TOO_LARGE',
    });

    const streamed = {
      headers: { 'content-length': '1' },
      body: (async function* () {
        yield Buffer.from('x'.repeat(MAX_BODY_BYTES));
        yield Buffer.from('x');
      })(),
    };
    await expect(readJsonBody(streamed)).rejects.toMatchObject({ statusCode: 413 });
  });

  it('rejects empty, malformed, unreadable, and invalidly typed bodies', async () => {
    await expect(readJsonBody(makeRequest(''))).rejects.toMatchObject({
      statusCode: 400,
      code: 'INVALID_JSON',
    });
    await expect(readJsonBody(makeRequest('{broken'))).rejects.toMatchObject({
      statusCode: 400,
      code: 'INVALID_JSON',
    });
    await expect(readJsonBody({ headers: {}, body: 42 })).rejects.toMatchObject({
      statusCode: 400,
      code: 'INVALID_BODY',
    });
    expect(() => assertContentLength({ headers: { 'content-length': 'abc' } })).toThrow(HttpError);
    expect(() => assertJsonContentType({ headers: { 'content-type': 'text/plain' } })).toThrow(
      HttpError,
    );
    expect(() =>
      assertJsonContentType({ headers: { 'content-type': 'application/json; charset=utf-8' } }),
    ).not.toThrow();
  });

  it('extracts the first trusted forwarding address and falls back safely', () => {
    expect(getClientIp({ headers: { 'x-forwarded-for': '203.0.113.9, 10.0.0.1' } })).toBe(
      '203.0.113.9',
    );
    expect(
      getClientIp({
        headers: { 'x-real-ip': '198.51.100.4' },
        socket: { remoteAddress: '127.0.0.1' },
      }),
    ).toBe('198.51.100.4');
    expect(getClientIp({ socket: { remoteAddress: '::ffff:192.0.2.1' } })).toBe('192.0.2.1');
    expect(getClientIp({ headers: { 'x-forwarded-for': 'not-an-ip' } })).toBe('unknown');
  });

  it('returns sanitized unexpected errors', async () => {
    const response = errorResponse(null, new Error('secret-token'));
    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({
      error: 'Unable to complete the request.',
      code: 'INTERNAL_ERROR',
    });
  });

  it('delivers web responses to Node response-like objects', async () => {
    const headers = new Map();
    const nodeResponse = {
      statusCode: 0,
      body: null,
      setHeader(name, value) {
        headers.set(name.toLowerCase(), value);
      },
      end(body) {
        this.body = body ? Buffer.from(body).toString() : '';
        return this;
      },
    };
    await sendResponse(nodeResponse, jsonResponse(200, { ok: true }));
    expect(nodeResponse.statusCode).toBe(200);
    expect(headers.get('x-content-type-options')).toBe('nosniff');
    expect(JSON.parse(nodeResponse.body)).toEqual({ ok: true });
  });
});
