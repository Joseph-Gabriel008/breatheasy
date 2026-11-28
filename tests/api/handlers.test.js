import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import adviceHandler from '../../api/advice.js';
import chatHandler from '../../api/chat.js';
import { resetRateLimits } from '../../api/_lib/rateLimit.js';
import {
  geminiResponse,
  invoke,
  makeRequest,
  ORIGIN,
  validAdvicePayload,
  validChatPayload,
  validPlan,
} from './fixtures.js';

const routes = [
  { name: 'advice', handler: adviceHandler, payload: validAdvicePayload, path: '/api/advice' },
  { name: 'chat', handler: chatHandler, payload: validChatPayload, path: '/api/chat' },
];

beforeEach(() => {
  resetRateLimits();
  vi.stubEnv('GEMINI_API_KEY', '');
  vi.stubEnv('APP_ORIGIN', '');
});

afterEach(() => {
  resetRateLimits();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe('advice and chat handlers', () => {
  it.each(routes)(
    '$name rejects a malformed payload before calling Gemini',
    async ({ handler, payload }) => {
      const fetchMock = vi.fn();
      vi.stubGlobal('fetch', fetchMock);
      const response = await invoke(handler, makeRequest({ ...payload(), language: 'es' }));
      expect(response.status).toBe(400);
      expect(await response.json()).toMatchObject({ code: 'INVALID_PAYLOAD' });
      expect(fetchMock).not.toHaveBeenCalled();
    },
  );

  it.each(routes)(
    '$name rejects invalid message/profile enums',
    async ({ name, handler, payload }) => {
      const invalid =
        name === 'chat'
          ? { ...payload(), messages: [{ role: 'system', content: 'Hello' }] }
          : { ...payload(), profile: { ...payload().profile, commuteMode: 'helicopter' } };
      const response = await invoke(handler, makeRequest(invalid));
      expect(response.status).toBe(400);
    },
  );

  it.each(routes)('$name enforces POST and supports OPTIONS', async ({ handler, path }) => {
    const getResponse = await invoke(
      handler,
      makeRequest(null, { method: 'GET', url: `${ORIGIN}${path}` }),
    );
    expect(getResponse.status).toBe(405);
    expect(getResponse.headers.get('allow')).toBe('POST, OPTIONS');
    const optionsResponse = await invoke(
      handler,
      makeRequest(null, {
        method: 'OPTIONS',
        url: `${ORIGIN}${path}`,
        headers: {
          'Access-Control-Request-Method': 'POST',
          'Access-Control-Request-Headers': 'Content-Type',
        },
      }),
    );
    expect(optionsResponse.status).toBe(204);
    expect(optionsResponse.headers.get('access-control-allow-origin')).toBe(ORIGIN);
  });

  it.each(routes)(
    '$name rejects an untrusted Origin without a CORS grant',
    async ({ handler, payload }) => {
      const response = await invoke(
        handler,
        makeRequest(payload(), { origin: 'https://evil.test' }),
      );
      expect(response.status).toBe(403);
      expect(await response.json()).toEqual({
        error: 'Origin is not allowed.',
        code: 'ORIGIN_NOT_ALLOWED',
      });
      expect(response.headers.get('access-control-allow-origin')).toBeNull();
    },
  );

  it('allows an exact APP_ORIGIN entry and reflects it', async () => {
    vi.stubEnv('APP_ORIGIN', 'https://allowed.test, https://second.test');
    const response = await invoke(
      adviceHandler,
      makeRequest(validAdvicePayload(), { origin: 'https://allowed.test' }),
    );
    expect(response.status).toBe(200);
    expect(response.headers.get('access-control-allow-origin')).toBe('https://allowed.test');
  });

  it.each(routes)('$name enforces the 24 KiB body limit', async ({ handler }) => {
    const response = await invoke(handler, makeRequest('x'.repeat(24 * 1024 + 1)));
    expect(response.status).toBe(413);
    expect(await response.json()).toMatchObject({ code: 'BODY_TOO_LARGE' });
  });

  it('enforces advice at 12 requests per IP per ten minutes', async () => {
    for (let index = 0; index < 12; index += 1) {
      const response = await invoke(
        adviceHandler,
        makeRequest(validAdvicePayload(), { ip: '192.0.2.20' }),
      );
      expect(response.status).toBe(200);
    }
    const blocked = await invoke(
      adviceHandler,
      makeRequest(validAdvicePayload(), { ip: '192.0.2.20' }),
    );
    expect(blocked.status).toBe(429);
    expect(Number(blocked.headers.get('retry-after'))).toBeGreaterThan(0);
    const otherIp = await invoke(
      adviceHandler,
      makeRequest(validAdvicePayload(), { ip: '192.0.2.21' }),
    );
    expect(otherIp.status).toBe(200);
  });

  it('enforces chat at 20 requests per IP per ten minutes', async () => {
    for (let index = 0; index < 20; index += 1) {
      const response = await invoke(
        chatHandler,
        makeRequest(validChatPayload(), { ip: '192.0.2.30' }),
      );
      expect(response.status).toBe(200);
    }
    const blocked = await invoke(
      chatHandler,
      makeRequest(validChatPayload(), { ip: '192.0.2.30' }),
    );
    expect(blocked.status).toBe(429);
    expect(await blocked.json()).toMatchObject({ code: 'RATE_LIMITED' });
  });

  it('returns validated Gemini advice and sends only sanitized AQI, forecast, and profile data', async () => {
    vi.stubEnv('GEMINI_API_KEY', 'server-secret');
    const fetchMock = vi.fn().mockResolvedValue(geminiResponse(validPlan(), { fenced: true }));
    vi.stubGlobal('fetch', fetchMock);
    const response = await invoke(
      adviceHandler,
      makeRequest({ ...validAdvicePayload(), secret: 'not-forwarded' }),
    );
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.source).toBe('gemini');
    expect(body.plan.todayRisk.level).toBe('moderate');
    expect(body.disclaimer).toContain('not medical advice');
    const [url, options] = fetchMock.mock.calls[0];
    expect(url).not.toContain('server-secret');
    const sent = JSON.parse(JSON.parse(options.body).contents[0].parts[0].text);
    expect(sent).toHaveProperty('aqi');
    expect(sent).toHaveProperty('forecast');
    expect(sent).toHaveProperty('profile');
    expect(sent).not.toHaveProperty('secret');
  });

  it('returns validated Gemini chat and sends only the latest six allowed messages', async () => {
    vi.stubEnv('GEMINI_API_KEY', 'server-secret');
    const fetchMock = vi.fn().mockResolvedValue(
      geminiResponse({
        reply: 'Use a well-fitting N95 for particles.',
        disclaimer: 'Not medical advice.',
      }),
    );
    vi.stubGlobal('fetch', fetchMock);
    const messages = [
      { role: 'user', content: 'Question one?' },
      { role: 'assistant', content: 'Answer one.' },
      { role: 'user', content: 'Question two?' },
      { role: 'assistant', content: 'Answer two.' },
      { role: 'user', content: 'Question three?' },
      { role: 'user', content: 'What about masks?' },
    ];
    const response = await invoke(chatHandler, makeRequest(validChatPayload({ messages })));
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      source: 'gemini',
      reply: 'Use a well-fitting N95 for particles.',
    });
    const sent = JSON.parse(JSON.parse(fetchMock.mock.calls[0][1].body).contents[0].parts[0].text);
    expect(sent.messages).toEqual(messages.slice(-6));
    expect(sent.aqi.usAqi).toBe(72);
  });

  it.each(routes)(
    '$name falls back on mocked network failure without leaking details',
    async ({ handler, payload }) => {
      vi.stubEnv('GEMINI_API_KEY', 'server-secret');
      vi.stubGlobal(
        'fetch',
        vi.fn().mockRejectedValue(new TypeError('network server-secret personal-data')),
      );
      const response = await invoke(handler, makeRequest(payload()));
      expect(response.status).toBe(200);
      const body = await response.json();
      expect(body.source).toBe('fallback');
      expect(JSON.stringify(body)).not.toContain('server-secret');
      expect(JSON.stringify(body)).not.toContain('personal-data');
    },
  );

  it.each(routes)(
    '$name falls back when Gemini returns invalid JSON',
    async ({ handler, payload }) => {
      vi.stubEnv('GEMINI_API_KEY', 'server-secret');
      vi.stubGlobal('fetch', vi.fn().mockResolvedValue(geminiResponse('{broken json')));
      const response = await invoke(handler, makeRequest(payload()));
      expect(response.status).toBe(200);
      expect((await response.json()).source).toBe('fallback');
    },
  );

  it.each(routes)(
    '$name falls back without an API key and makes no network call',
    async ({ handler, payload }) => {
      const fetchMock = vi.fn();
      vi.stubGlobal('fetch', fetchMock);
      const response = await invoke(handler, makeRequest(payload()));
      expect(response.status).toBe(200);
      expect((await response.json()).source).toBe('fallback');
      expect(fetchMock).not.toHaveBeenCalled();
    },
  );

  it.each(routes)(
    '$name falls back on schema-invalid or dangerous model output',
    async ({ handler, payload }) => {
      vi.stubEnv('GEMINI_API_KEY', 'server-secret');
      const unsafe =
        payload === validAdvicePayload
          ? { ...validPlan(), schoolAdvice: '<script>alert(1)</script>' }
          : { reply: '<img src=x onerror=alert(1)>', disclaimer: 'Not medical advice.' };
      vi.stubGlobal('fetch', vi.fn().mockResolvedValue(geminiResponse(unsafe)));
      const response = await invoke(handler, makeRequest(payload()));
      expect(response.status).toBe(200);
      const body = await response.json();
      expect(body.source).toBe('fallback');
      expect(JSON.stringify(body)).not.toContain('<script>');
      expect(JSON.stringify(body)).not.toContain('<img');
    },
  );

  it('returns 500 only for unexpected failures and never logs their secrets', async () => {
    const logSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const request = {
      method: 'POST',
      headers: {
        get() {
          throw new Error('unexpected server-secret');
        },
      },
    };
    const response = await invoke(adviceHandler, request);
    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({
      error: 'Unable to complete the request.',
      code: 'INTERNAL_ERROR',
    });
    expect(logSpy).not.toHaveBeenCalled();
  });
});
