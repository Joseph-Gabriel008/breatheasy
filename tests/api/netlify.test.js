import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import netlifyAdviceHandler from '../../netlify/functions/advice.js';
import netlifyChatHandler from '../../netlify/functions/chat.js';
import { getClientIp } from '../../api/_lib/http.js';
import { resetRateLimits } from '../../api/_lib/rateLimit.js';
import { makeRequest, validAdvicePayload, validChatPayload } from './fixtures.js';

beforeEach(() => {
  resetRateLimits();
  vi.stubEnv('GEMINI_API_KEY', '');
  vi.stubEnv('APP_ORIGIN', '');
});

afterEach(() => {
  resetRateLimits();
  vi.unstubAllEnvs();
});

describe('Netlify function adapters', () => {
  it('serves /api/advice fallback over Web Request/Response', async () => {
    const response = await netlifyAdviceHandler(makeRequest(validAdvicePayload()));
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.source).toBe('fallback');
    expect(body.plan).toBeDefined();
  });

  it('serves /api/chat fallback over Web Request/Response', async () => {
    const response = await netlifyChatHandler(makeRequest(validChatPayload()));
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.source).toBe('fallback');
    expect(typeof body.reply).toBe('string');
  });

  it('enforces CORS and method validation via Netlify adapters', async () => {
    const badOrigin = await netlifyAdviceHandler(
      makeRequest(validAdvicePayload(), { origin: 'https://evil.test' }),
    );
    expect(badOrigin.status).toBe(403);

    const badMethod = await netlifyChatHandler(makeRequest(null, { method: 'GET' }));
    expect(badMethod.status).toBe(405);
  });

  it('extracts Netlify x-nf-client-connection-ip header for rate limiting', () => {
    const ip = getClientIp({
      headers: {
        'x-nf-client-connection-ip': '198.51.100.42',
        'x-forwarded-for': '203.0.113.9',
      },
    });
    expect(ip).toBe('198.51.100.42');
  });
});
