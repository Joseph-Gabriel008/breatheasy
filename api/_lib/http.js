/** Maximum accepted JSON request size (24 KiB). */
export const MAX_BODY_BYTES = 24 * 1024;

const SECURITY_HEADERS = Object.freeze({
  'Cache-Control': 'no-store',
  'Content-Security-Policy':
    "default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'no-referrer',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
});

/** An HTTP error whose message and code are safe to return to a caller. */
export class HttpError extends Error {
  /**
   * @param {number} statusCode
   * @param {string} code
   * @param {string} message
   * @param {Record<string,string>} [headers]
   */
  constructor(statusCode, code, message, headers = {}) {
    super(message);
    this.name = 'HttpError';
    this.statusCode = statusCode;
    this.code = code;
    this.headers = headers;
  }
}

/**
 * Read a header from a Fetch Request, Node IncomingMessage, or test double.
 * @param {object} request
 * @param {string} name
 * @returns {string|undefined}
 */
export function getHeader(request, name) {
  const headers = request?.headers;
  if (!headers) return undefined;
  if (typeof headers.get === 'function') return headers.get(name) ?? undefined;
  const key = Object.keys(headers).find((item) => item.toLowerCase() === name.toLowerCase());
  const value = key ? headers[key] : undefined;
  return Array.isArray(value) ? value.join(',') : value == null ? undefined : String(value);
}

/**
 * Build a JSON response with security and narrowly scoped CORS headers.
 * @param {number} statusCode
 * @param {unknown} payload
 * @param {{allowedOrigin?:string|null,headers?:Record<string,string>}} [options]
 * @returns {Response}
 */
export function jsonResponse(statusCode, payload, { allowedOrigin = null, headers = {} } = {}) {
  const responseHeaders = new Headers(SECURITY_HEADERS);
  responseHeaders.set('Content-Type', 'application/json; charset=utf-8');
  if (allowedOrigin) {
    responseHeaders.set('Access-Control-Allow-Origin', allowedOrigin);
    responseHeaders.set('Vary', 'Origin');
  }
  for (const [name, value] of Object.entries(headers)) responseHeaders.set(name, value);
  return new Response(JSON.stringify(payload), { status: statusCode, headers: responseHeaders });
}

/**
 * Return a consistent public error response.
 * @param {Response} response
 * @param {HttpError|Error|{statusCode?:number,code?:string,message?:string}} error
 * @param {string|null} [allowedOrigin]
 * @returns {Response}
 */
export function errorResponse(response, error, allowedOrigin = null) {
  const known = error instanceof HttpError;
  const statusCode = known ? error.statusCode : 500;
  const code = known ? error.code : 'INTERNAL_ERROR';
  const message = known ? error.message : 'Unable to complete the request.';
  if (response && typeof response.setHeader === 'function') {
    for (const [name, value] of Object.entries(SECURITY_HEADERS)) response.setHeader(name, value);
    response.setHeader('Content-Type', 'application/json; charset=utf-8');
    if (allowedOrigin) {
      response.setHeader('Access-Control-Allow-Origin', allowedOrigin);
      response.setHeader('Vary', 'Origin');
    }
    for (const [name, value] of Object.entries(error?.headers || {}))
      response.setHeader(name, value);
    response.statusCode = statusCode;
    return response.end(JSON.stringify({ error: message, code }));
  }
  return jsonResponse(
    statusCode,
    { error: message, code },
    { allowedOrigin, headers: error?.headers },
  );
}

/**
 * Deliver a Fetch Response to either a Node ServerResponse or a direct-call test.
 * @param {object|null} response
 * @param {Response} webResponse
 * @returns {Promise<object|Response>}
 */
export async function sendResponse(response, webResponse) {
  if (!response || typeof response.end !== 'function' || typeof response.setHeader !== 'function')
    return webResponse;
  for (const [name, value] of webResponse.headers) response.setHeader(name, value);
  response.statusCode = webResponse.status;
  if (webResponse.status === 204 || webResponse.status === 304) return response.end();
  const body = Buffer.from(await webResponse.arrayBuffer());
  return response.end(body);
}

/**
 * Normalize an origin and reject URLs with paths, credentials, or non-HTTP schemes.
 * @param {string} value
 * @returns {string|null}
 */
function normalizeOrigin(value) {
  if (typeof value !== 'string' || !value.trim()) return null;
  try {
    const url = new URL(value.trim());
    if (!['http:', 'https:'].includes(url.protocol)) return null;
    if (url.username || url.password || url.search || url.hash) return null;
    if (url.pathname !== '/') return null;
    return url.origin;
  } catch {
    return null;
  }
}

/**
 * Resolve the origin of the incoming request without trusting arbitrary URL paths.
 * @param {object} request
 * @returns {string|null}
 */
function getRequestOrigin(request) {
  try {
    if (request?.url) {
      const absolute = new URL(request.url);
      if (absolute.protocol === 'http:' || absolute.protocol === 'https:') return absolute.origin;
    }
  } catch {
    // Relative Vercel URLs need the forwarded host/protocol below.
  }
  const hostHeader = getHeader(request, 'x-forwarded-host') || getHeader(request, 'host');
  const host = hostHeader?.split(',')[0]?.trim();
  if (!host || /[\s/\\]/.test(host)) return null;
  const protocolHeader = getHeader(request, 'x-forwarded-proto')
    ?.split(',')[0]
    ?.trim()
    .toLowerCase();
  const protocol = request?.socket?.encrypted
    ? 'https:'
    : protocolHeader === 'http' || protocolHeader === 'https'
      ? `${protocolHeader}:`
      : 'https:';
  return normalizeOrigin(`${protocol}//${host}`);
}

/**
 * Strictly authorize a supplied Origin against same-origin or APP_ORIGIN.
 * Requests without Origin are treated as non-browser calls and receive no CORS grant.
 * @param {object} request
 * @param {Record<string,string|undefined>} [env]
 * @returns {{allowedOrigin:string|null,error:HttpError|null}}
 */
export function authorizeOrigin(request, env = process.env) {
  const rawOrigin = getHeader(request, 'origin');
  if (!rawOrigin) return { allowedOrigin: null, error: null };
  if (rawOrigin.includes(','))
    return {
      allowedOrigin: null,
      error: new HttpError(403, 'ORIGIN_NOT_ALLOWED', 'Origin is not allowed.'),
    };

  const origin = normalizeOrigin(rawOrigin);
  if (!origin)
    return {
      allowedOrigin: null,
      error: new HttpError(403, 'ORIGIN_NOT_ALLOWED', 'Origin is not allowed.'),
    };

  const configured = String(env.APP_ORIGIN || '')
    .split(',')
    .map(normalizeOrigin)
    .filter(Boolean);
  if (origin === getRequestOrigin(request) || configured.includes(origin)) {
    return { allowedOrigin: origin, error: null };
  }
  return {
    allowedOrigin: null,
    error: new HttpError(403, 'ORIGIN_NOT_ALLOWED', 'Origin is not allowed.'),
  };
}

/**
 * Handle an authorized CORS preflight.
 * @param {object} request
 * @param {string|null} allowedOrigin
 * @returns {Response}
 */
export function optionsResponse(request, allowedOrigin) {
  const requestedMethod = getHeader(request, 'access-control-request-method')?.toUpperCase();
  const requestedHeaders = (getHeader(request, 'access-control-request-headers') || '')
    .split(',')
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
  if (
    (requestedMethod && requestedMethod !== 'POST') ||
    requestedHeaders.some((item) => item !== 'content-type')
  ) {
    throw new HttpError(403, 'ORIGIN_NOT_ALLOWED', 'CORS preflight is not allowed.');
  }
  const headers = new Headers(SECURITY_HEADERS);
  if (allowedOrigin) {
    headers.set('Access-Control-Allow-Origin', allowedOrigin);
    headers.set('Access-Control-Allow-Methods', 'POST, OPTIONS');
    headers.set('Access-Control-Allow-Headers', 'Content-Type');
    headers.set('Access-Control-Max-Age', '600');
    headers.set('Vary', 'Origin, Access-Control-Request-Method, Access-Control-Request-Headers');
  }
  return new Response(null, { status: 204, headers });
}

/**
 * Check a declared Content-Length before consuming a request stream.
 * @param {object} request
 * @param {number} [limit]
 */
export function assertContentLength(request, limit = MAX_BODY_BYTES) {
  const header = getHeader(request, 'content-length');
  if (header == null || header === '') return;
  if (!/^\d+$/.test(header) || Number(header) > limit) {
    throw new HttpError(
      Number(header) > limit ? 413 : 400,
      Number(header) > limit ? 'BODY_TOO_LARGE' : 'INVALID_CONTENT_LENGTH',
      Number(header) > limit ? 'Request body is too large.' : 'Invalid Content-Length.',
    );
  }
}

/**
 * Require a JSON content type, with an optional UTF-8 charset.
 * @param {object} request
 */
export function assertJsonContentType(request) {
  const contentType = getHeader(request, 'content-type')?.split(';')[0]?.trim().toLowerCase();
  if (contentType !== 'application/json') {
    throw new HttpError(400, 'INVALID_CONTENT_TYPE', 'Content-Type must be application/json.');
  }
}

async function readBodyText(request, limit) {
  assertContentLength(request, limit);
  const body = request?.body;
  if (body == null) return '';
  if (typeof body === 'string') {
    if (new TextEncoder().encode(body).byteLength > limit)
      throw new HttpError(413, 'BODY_TOO_LARGE', 'Request body is too large.');
    return body;
  }
  if (body instanceof Uint8Array) {
    if (body.byteLength > limit)
      throw new HttpError(413, 'BODY_TOO_LARGE', 'Request body is too large.');
    return new TextDecoder('utf-8', { fatal: true }).decode(body);
  }

  const chunks = [];
  let size = 0;
  const decoder = new TextDecoder('utf-8', { fatal: true });
  if (typeof body.getReader === 'function') {
    const reader = body.getReader();
    try {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        size += value.byteLength;
        if (size > limit) {
          await reader.cancel().catch(() => {});
          throw new HttpError(413, 'BODY_TOO_LARGE', 'Request body is too large.');
        }
        chunks.push(decoder.decode(value, { stream: true }));
      }
      chunks.push(decoder.decode());
    } finally {
      reader.releaseLock();
    }
    return chunks.join('');
  }
  if (typeof body[Symbol.asyncIterator] === 'function') {
    for await (const chunk of body) {
      const bytes =
        typeof chunk === 'string' ? new TextEncoder().encode(chunk) : Buffer.from(chunk);
      size += bytes.byteLength;
      if (size > limit) throw new HttpError(413, 'BODY_TOO_LARGE', 'Request body is too large.');
      chunks.push(decoder.decode(bytes, { stream: true }));
    }
    chunks.push(decoder.decode());
    return chunks.join('');
  }
  throw new HttpError(400, 'INVALID_BODY', 'Request body is not readable.');
}

/**
 * Read a bounded UTF-8 body and parse it as JSON.
 * @param {object} request
 * @param {number} [limit]
 * @returns {Promise<unknown>}
 */
export async function readJsonBody(request, limit = MAX_BODY_BYTES) {
  let text;
  try {
    text = await readBodyText(request, limit);
  } catch (error) {
    if (error instanceof HttpError) throw error;
    throw new HttpError(400, 'INVALID_BODY', 'Request body could not be read.');
  }
  if (!text.trim()) throw new HttpError(400, 'INVALID_JSON', 'A JSON request body is required.');
  try {
    return JSON.parse(text);
  } catch {
    throw new HttpError(400, 'INVALID_JSON', 'Request body must be valid JSON.');
  }
}

/**
 * Extract a client IP using platform forwarding headers, then the socket address.
 * @param {object} request
 * @returns {string}
 */
export function getClientIp(request) {
  const forwarded =
    getHeader(request, 'x-vercel-forwarded-for') ||
    getHeader(request, 'x-nf-client-connection-ip') ||
    getHeader(request, 'x-forwarded-for');
  const candidates = [
    forwarded?.split(',')[0],
    getHeader(request, 'x-real-ip'),
    request?.ip,
    request?.socket?.remoteAddress,
  ];
  for (const candidate of candidates) {
    if (typeof candidate !== 'string') continue;
    const value = candidate
      .trim()
      .replace(/^::ffff:/i, '')
      .slice(0, 80);
    if (/^(?:\d{1,3}\.){3}\d{1,3}$/.test(value) || /^[0-9a-f:]+$/i.test(value)) return value;
  }
  return 'unknown';
}
