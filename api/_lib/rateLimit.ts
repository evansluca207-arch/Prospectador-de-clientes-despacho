export interface RateLimitDecision {
  allowed: boolean;
  retryAfterSeconds: number;
  remaining: number;
}

export interface RateLimiterOptions {
  windowMs: number;
  maxRequests: number;
}

export function createInMemoryRateLimiter(options: RateLimiterOptions) {
  const buckets = new Map<string, number[]>();

  return {
    check(key: string, nowMs: number = Date.now()): RateLimitDecision {
      const normalizedKey = key.trim() || 'unknown';
      const cutoff = nowMs - options.windowMs;
      const previous = buckets.get(normalizedKey) ?? [];
      const active = previous.filter((ts) => ts > cutoff);

      if (active.length >= options.maxRequests) {
        const oldest = active[0] ?? nowMs;
        const retryAfterSeconds = Math.max(1, Math.ceil((oldest + options.windowMs - nowMs) / 1000));
        buckets.set(normalizedKey, active);
        return { allowed: false, retryAfterSeconds, remaining: 0 };
      }

      active.push(nowMs);
      buckets.set(normalizedKey, active);

      // Opportunistic cleanup so long-lived Node servers don't retain stale keys
      if (buckets.size > 1000) {
        for (const [entryKey, timestamps] of buckets.entries()) {
          const valid = timestamps.filter((ts) => ts > cutoff);
          if (valid.length === 0) {
            buckets.delete(entryKey);
          } else {
            buckets.set(entryKey, valid);
          }
        }
      }

      return {
        allowed: true,
        retryAfterSeconds: 0,
        remaining: Math.max(0, options.maxRequests - active.length),
      };
    },
  };
}

export function getClientIpFromHeaders(
  headers: Record<string, string | string[] | undefined> | undefined,
  fallbackIp?: string
): string {
  const forwarded = headers?.['x-forwarded-for'];
  const raw = Array.isArray(forwarded) ? forwarded[0] : forwarded;
  if (typeof raw === 'string' && raw.trim()) {
    return raw.split(',')[0].trim();
  }
  const realIp = headers?.['x-real-ip'];
  const singleReal = Array.isArray(realIp) ? realIp[0] : realIp;
  if (typeof singleReal === 'string' && singleReal.trim()) {
    return singleReal.trim();
  }
  return fallbackIp?.trim() || 'unknown';
}

export const pinVerifyRateLimiter = createInMemoryRateLimiter({
  windowMs: 15 * 60 * 1000, // 15 minutes
  maxRequests: 10,
});

export const aiPublicRateLimiter = createInMemoryRateLimiter({
  windowMs: 60 * 1000, // 1 minute
  maxRequests: 25,
});
