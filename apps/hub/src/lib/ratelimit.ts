// A sliding-window rate limiter held in memory. It is per server process: on a serverless host each instance counts for itself,
// so treat it as a brake on bursts and brute force, not an exact global quota (see docs/security-audit.md).
const buckets = new Map<string, number[]>();

export type Limit = { ok: boolean; remaining: number; retryAfter: number };

/** Counts one hit for `key` and says whether it is within `limit` hits per `windowMs`. */
export function rateLimit(key: string, limit: number, windowMs: number, now = Date.now()): Limit {
  const hits = (buckets.get(key) ?? []).filter((t) => now - t < windowMs);
  if (hits.length >= limit) {
    buckets.set(key, hits);
    return { ok: false, remaining: 0, retryAfter: Math.max(1, Math.ceil((windowMs - (now - hits[0]!)) / 1000)) };
  }
  hits.push(now);
  buckets.set(key, hits);
  if (buckets.size > 5000) for (const [k, v] of buckets) if (!v.some((t) => now - t < windowMs)) buckets.delete(k);
  return { ok: true, remaining: limit - hits.length, retryAfter: 0 };
}

/** Clears every counter. Used by tests. */
export function resetRateLimits(): void { buckets.clear(); }
