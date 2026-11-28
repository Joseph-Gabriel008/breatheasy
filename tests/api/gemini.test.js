import { afterEach, describe, expect, it, vi } from 'vitest';
import { callGemini, GeminiError } from '../../api/_lib/gemini.js';
import { geminiResponse } from './fixtures.js';

const input = { systemPrompt: 'Return JSON.', userPayload: { aqi: 50 }, language: 'en' };
const env = { GEMINI_API_KEY: 'server-secret', GEMINI_MODEL: 'gemini-2.0-flash' };

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('Gemini REST client', () => {
  it('uses global fetch, the configured model, a header credential, and parses fenced JSON', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(geminiResponse({ reply: 'Hello' }, { fenced: true }));
    vi.stubGlobal('fetch', fetchMock);
    await expect(callGemini(input, { env })).resolves.toEqual({ reply: 'Hello' });
    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toBe(
      'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent',
    );
    expect(url).not.toContain('server-secret');
    expect(options.headers['x-goog-api-key']).toBe('server-secret');
    expect(options.signal).toBeInstanceOf(AbortSignal);
    const body = JSON.parse(options.body);
    expect(body.generationConfig.responseMimeType).toBe('application/json');
    expect(JSON.parse(body.contents[0].parts[0].text)).toEqual({ aqi: 50 });
  });

  it('defaults the model and supports plain text responses', async () => {
    const fetchMock = vi.fn().mockResolvedValue(geminiResponse('A short answer'));
    vi.stubGlobal('fetch', fetchMock);
    await expect(
      callGemini({ ...input, responseMimeType: 'text/plain' }, { env: { GEMINI_API_KEY: 'key' } }),
    ).resolves.toBe('A short answer');
    expect(fetchMock.mock.calls[0][0]).toContain('/gemini-2.0-flash:generateContent');
  });

  it('fails closed without an API key and never calls the network', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    await expect(callGemini(input, { env: {} })).rejects.toMatchObject({
      name: 'GeminiError',
      code: 'MISSING_API_KEY',
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('sanitizes network errors and does not expose secrets or upstream messages', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockRejectedValue(new TypeError('network leaked server-secret')),
    );
    const error = await callGemini(input, { env }).catch((failure) => failure);
    expect(error).toBeInstanceOf(GeminiError);
    expect(error.code).toBe('NETWORK');
    expect(error.message).not.toContain('server-secret');
    expect(error.message).not.toContain('network leaked');
  });

  it('maps quota and credential responses to sanitized errors', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(geminiResponse('quota details server-secret', { status: 429 }));
    vi.stubGlobal('fetch', fetchMock);
    await expect(callGemini(input, { env })).rejects.toMatchObject({ code: 'QUOTA' });
    fetchMock.mockResolvedValue(geminiResponse('rejected', { status: 401 }));
    await expect(callGemini(input, { env })).rejects.toMatchObject({ code: 'AUTH' });
  });

  it('aborts and rejects after 20 seconds even if fetch ignores the signal', async () => {
    vi.useFakeTimers();
    let signal;
    vi.stubGlobal(
      'fetch',
      vi.fn((_url, options) => {
        signal = options.signal;
        return new Promise(() => {});
      }),
    );
    const promise = callGemini(input, { env });
    const assertion = expect(promise).rejects.toMatchObject({ code: 'TIMEOUT' });
    await vi.advanceTimersByTimeAsync(20000);
    await assertion;
    expect(signal.aborted).toBe(true);
  });

  it.each([
    ['{not valid json', 'INVALID_RESPONSE'],
    ['', 'INVALID_RESPONSE'],
  ])('rejects invalid candidate output %j', async (text, code) => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(geminiResponse(text)));
    await expect(callGemini(input, { env })).rejects.toMatchObject({ code });
  });

  it('rejects empty candidates without returning partial data', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response(JSON.stringify({ candidates: [] }), { status: 200 })),
    );
    await expect(callGemini(input, { env })).rejects.toMatchObject({ code: 'INVALID_RESPONSE' });
  });
});
