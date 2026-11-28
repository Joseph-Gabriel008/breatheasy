const API_ROOT = 'https://generativelanguage.googleapis.com/v1beta/models';
const DEFAULT_MODEL = 'gemini-2.0-flash';
export const GEMINI_TIMEOUT_MS = 20000;

const LANGUAGE_NAMES = Object.freeze({ en: 'English', ta: 'Tamil', hi: 'Hindi' });

/** A sanitized Gemini failure that never contains credentials or upstream bodies. */
export class GeminiError extends Error {
  /**
   * @param {string} code
   * @param {string} message
   */
  constructor(code, message) {
    super(message);
    this.name = 'GeminiError';
    this.code = code;
  }
}

function configuredModel(env) {
  const model = String(env.GEMINI_MODEL || DEFAULT_MODEL)
    .trim()
    .replace(/^models\//, '');
  return /^[a-zA-Z0-9._-]{1,100}$/.test(model) ? model : DEFAULT_MODEL;
}

function stripMarkdownFences(value) {
  const trimmed = value.trim();
  const match = trimmed.match(/^```(?:json)?[ \t]*\r?\n?([\s\S]*?)\r?\n?```$/i);
  return match ? match[1].trim() : trimmed;
}

function candidateText(payload) {
  const candidates = Array.isArray(payload?.candidates) ? payload.candidates : [];
  for (const candidate of candidates) {
    const parts = Array.isArray(candidate?.content?.parts) ? candidate.content.parts : [];
    const text = parts
      .filter((part) => part && typeof part.text === 'string')
      .map((part) => part.text)
      .join('\n')
      .trim();
    if (text) return stripMarkdownFences(text);
  }
  throw new GeminiError('INVALID_RESPONSE', 'The AI service returned an invalid response.');
}

function sanitizeFailure(error, timedOut = false) {
  if (error instanceof GeminiError) return error;
  if (timedOut || error?.name === 'AbortError') {
    return new GeminiError('TIMEOUT', 'The AI service timed out.');
  }
  if (error instanceof TypeError) {
    return new GeminiError('NETWORK', 'The AI service is unavailable.');
  }
  return new GeminiError('UPSTREAM', 'The AI service could not complete the request.');
}

/**
 * Call the Gemini REST API using only a server-side credential.
 * @param {{systemPrompt:string,userPayload:unknown,language:string,responseMimeType?:string}} input
 * @param {{env?:Record<string,string|undefined>,fetchImpl?:Function,timeoutMs?:number}} [options]
 * @returns {Promise<object|string>}
 */
export async function callGemini(
  { systemPrompt, userPayload, language, responseMimeType = 'application/json' },
  { env = process.env, fetchImpl = globalThis.fetch, timeoutMs = GEMINI_TIMEOUT_MS } = {},
) {
  const apiKey = typeof env.GEMINI_API_KEY === 'string' ? env.GEMINI_API_KEY.trim() : '';
  const hasControlCharacters = [...apiKey].some((character) => {
    const code = character.charCodeAt(0);
    return code <= 0x1f || code === 0x7f;
  });
  if (!apiKey || apiKey.length > 4096 || hasControlCharacters) {
    throw new GeminiError('MISSING_API_KEY', 'The AI service is not configured.');
  }
  if (typeof systemPrompt !== 'string' || !systemPrompt.trim() || systemPrompt.length > 20000) {
    throw new GeminiError('INVALID_INPUT', 'The AI request is invalid.');
  }
  if (!LANGUAGE_NAMES[language])
    throw new GeminiError('INVALID_INPUT', 'The AI request language is invalid.');
  if (!['application/json', 'text/plain'].includes(responseMimeType)) {
    throw new GeminiError('INVALID_INPUT', 'The AI response format is invalid.');
  }
  if (typeof fetchImpl !== 'function')
    throw new GeminiError('NETWORK', 'The AI service is unavailable.');

  let serializedPayload;
  try {
    serializedPayload = typeof userPayload === 'string' ? userPayload : JSON.stringify(userPayload);
  } catch {
    throw new GeminiError('INVALID_INPUT', 'The AI request is invalid.');
  }
  if (typeof serializedPayload !== 'string' || !serializedPayload) {
    throw new GeminiError('INVALID_INPUT', 'The AI request is invalid.');
  }

  const controller = new AbortController();
  let timedOut = false;
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => {
      timedOut = true;
      controller.abort();
      reject(new GeminiError('TIMEOUT', 'The AI service timed out.'));
    }, timeoutMs);
    timer.unref?.();
  });

  try {
    const fetchPromise = fetchImpl(`${API_ROOT}/${configuredModel(env)}:generateContent`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify({
        systemInstruction: {
          parts: [
            {
              text: `${systemPrompt.trim()}\nWrite all human-readable output in ${LANGUAGE_NAMES[language]}.`,
            },
          ],
        },
        contents: [{ role: 'user', parts: [{ text: serializedPayload }] }],
        generationConfig: {
          temperature: 0.2,
          maxOutputTokens: 4096,
          responseMimeType,
        },
      }),
      signal: controller.signal,
    });
    const response = await Promise.race([fetchPromise, timeout]);
    if (!response?.ok) {
      const status = Number(response?.status) || 502;
      if (status === 429) throw new GeminiError('QUOTA', 'The AI service quota is exhausted.');
      if (status === 401 || status === 403)
        throw new GeminiError('AUTH', 'The AI service credential was rejected.');
      throw new GeminiError('UPSTREAM', 'The AI service is unavailable.');
    }
    let payload;
    try {
      payload = await Promise.race([response.json(), timeout]);
    } catch (error) {
      throw sanitizeFailure(error, timedOut);
    }
    const text = candidateText(payload);
    if (responseMimeType === 'text/plain') return text;
    try {
      return JSON.parse(text);
    } catch {
      throw new GeminiError('INVALID_RESPONSE', 'The AI service returned invalid JSON.');
    }
  } catch (error) {
    throw sanitizeFailure(error, timedOut);
  } finally {
    clearTimeout(timer);
  }
}
