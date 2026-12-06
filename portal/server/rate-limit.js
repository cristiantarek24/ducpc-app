// Small in-process rate limiter (fixed window per client and bucket).
//
// The portal runs as one Node process, so a Map is enough: no Redis, no extra
// dependency, nothing to configure on a teammate's machine. The clock can be
// injected, which is what the tests use.
//
// Usage:
//   const limiter = createRateLimiter({ name: 'api', windowMs: 60000, max: 240 });
//   app.use('/api', limiter);

const buckets = new Map(); // "name|key" -> { count, resetAt }
const MAX_BUCKETS = 5000;

// Keeps the map from growing without bound when many clients show up: expired
// windows are dropped once the map gets large.
function sweep(now) {
  if (buckets.size < MAX_BUCKETS) return;
  for (const [key, entry] of buckets) {
    if (entry.resetAt <= now) buckets.delete(key);
  }
}

export function clientKey(req) {
  return String(req.ip || req.socket?.remoteAddress || 'unknown');
}

export function createRateLimiter({
  name = 'default',
  windowMs = 60_000,
  max = 240,
  keyFn,
  now = () => Date.now(),
  message,
} = {}) {
  return function rateLimit(req, res, next) {
    const key = `${name}|${keyFn ? keyFn(req) : clientKey(req)}`;
    const at = now();
    sweep(at);

    let entry = buckets.get(key);
    if (!entry || entry.resetAt <= at) {
      entry = { count: 0, resetAt: at + windowMs };
      buckets.set(key, entry);
    }
    entry.count += 1;

    const remaining = Math.max(0, max - entry.count);
    res.setHeader('X-RateLimit-Limit', String(max));
    res.setHeader('X-RateLimit-Remaining', String(remaining));

    if (entry.count > max) {
      const retryAfter = Math.max(1, Math.ceil((entry.resetAt - at) / 1000));
      res.setHeader('Retry-After', String(retryAfter));
      return res.status(429).json({
        error: message || `Too many requests. Try again in ${retryAfter} seconds.`,
        retryAfter,
      });
    }
    return next();
  };
}

// Only used by the tests, so one test's counters never leak into another.
export function resetRateLimits() {
  buckets.clear();
}
