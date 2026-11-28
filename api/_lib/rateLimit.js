/** Default policy for the advice endpoint. */
export const ADVICE_RATE_LIMIT = Object.freeze({ limit: 12, windowMs: 10 * 60 * 1000 });
/** Default policy for the chat endpoint. */
export const CHAT_RATE_LIMIT = Object.freeze({ limit: 20, windowMs: 10 * 60 * 1000 });

function validatePolicy(policy) {
  const limit = policy.limit;
  const windowMs = policy.windowMs;
  if (!Number.isInteger(limit) || limit < 1)
    throw new RangeError('Rate limit must be a positive integer.');
  if (!Number.isFinite(windowMs) || windowMs < 1)
    throw new RangeError('Rate limit window must be positive.');
  return { limit, windowMs };
}

/**
 * Create an isolated, fixed-window, per-IP rate limiter.
 * Expired entries are removed opportunistically and by an unreferenced cleanup timer.
 * @param {{limit:number,windowMs:number,now?:Function,store?:Map<string,object>,cleanupIntervalMs?:number,maxEntries?:number}} options
 * @returns {{check:Function,cleanup:Function,reset:Function,size:Function}}
 */
export function createRateLimiter({
  limit,
  windowMs,
  now = Date.now,
  store = new Map(),
  cleanupIntervalMs = Math.max(1000, windowMs),
  maxEntries = 10000,
}) {
  const policy = validatePolicy({ limit, windowMs });
  if (typeof now !== 'function') throw new TypeError('now must be a function.');
  if (!Number.isInteger(maxEntries) || maxEntries < 1)
    throw new RangeError('maxEntries must be a positive integer.');
  if (!Number.isFinite(cleanupIntervalMs) || cleanupIntervalMs < 0)
    throw new RangeError('cleanupIntervalMs must be non-negative.');

  const storeSize = () => (typeof store.size === 'function' ? store.size() : store.size);
  let lastCleanupAt = now();
  const cleanup = () => {
    const timestamp = now();
    lastCleanupAt = timestamp;
    for (const [key, entry] of store) {
      if (entry.resetAt <= timestamp) store.delete(key);
    }
  };

  const check = (ip, overrides = {}) => {
    const activePolicy = validatePolicy({
      limit: overrides.limit ?? policy.limit,
      windowMs: overrides.windowMs ?? policy.windowMs,
    });
    const timestamp = overrides.now ? overrides.now() : now();
    const key = typeof ip === 'string' && ip.trim() ? ip.trim().slice(0, 80) : 'unknown';
    if (
      (cleanupIntervalMs > 0 && timestamp - lastCleanupAt >= cleanupIntervalMs) ||
      storeSize() >= maxEntries
    )
      cleanup();
    let entry = store.get(key);
    if (!entry || entry.resetAt <= timestamp) {
      if (storeSize() >= maxEntries) {
        let oldestKey = store.keys().next().value;
        let oldestReset = store.get(oldestKey)?.resetAt ?? Infinity;
        for (const [candidateKey, candidate] of store) {
          if (candidate.resetAt < oldestReset) {
            oldestKey = candidateKey;
            oldestReset = candidate.resetAt;
          }
        }
        store.delete(oldestKey);
      }
      entry = { count: 0, resetAt: timestamp + activePolicy.windowMs };
      store.set(key, entry);
    }
    entry.count += 1;
    const allowed = entry.count <= activePolicy.limit;
    return {
      allowed,
      limit: activePolicy.limit,
      remaining: Math.max(0, activePolicy.limit - entry.count),
      resetAt: entry.resetAt,
      retryAfter: allowed ? 0 : Math.max(1, Math.ceil((entry.resetAt - timestamp) / 1000)),
    };
  };

  const reset = () => store.clear();
  const size = () => storeSize();
  const timer = cleanupIntervalMs > 0 ? setInterval(cleanup, cleanupIntervalMs) : null;
  timer?.unref?.();
  return { check, cleanup, reset, size };
}

const defaultLimiter = createRateLimiter({ ...ADVICE_RATE_LIMIT });
export const adviceLimiter = createRateLimiter({ ...ADVICE_RATE_LIMIT });
export const chatLimiter = createRateLimiter({ ...CHAT_RATE_LIMIT });

/**
 * Check a key against a limiter. The shared default uses the advice policy.
 * @param {string} ip
 * @param {{limiter?:object,limit?:number,windowMs?:number,now?:Function}} [options]
 * @returns {{allowed:boolean,limit:number,remaining:number,resetAt:number,retryAfter:number}}
 */
export function checkRateLimit(ip, { limiter = defaultLimiter, limit, windowMs, now } = {}) {
  return limiter.check(ip, { limit, windowMs, now });
}

/** Clear the shared limiters, primarily for isolated tests. */
export function resetRateLimits() {
  defaultLimiter.reset();
  adviceLimiter.reset();
  chatLimiter.reset();
}
