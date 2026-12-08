/**
 * Simple in-memory rate limiter
 *
 * Tracks request counts per identifier (email or IP) within a time window.
 * Suitable for single-server deployments (Next.js serverless or dev).
 *
 * For production multi-server deployments, replace with Redis-backed rate limiting.
 */

interface RateLimitEntry {
  count: number;
  resetTime: number;
}

const store = new Map<string, RateLimitEntry>();

/**
 * Check if an identifier is rate-limited.
 * Returns { allowed: boolean, remaining: number, retryAfter: number }
 */
export function rateLimit(
  identifier: string,
  options: {
    windowMs: number;
    maxRequests: number;
  }
): { allowed: boolean; remaining: number; retryAfter: number } {
  const now = Date.now();
  const entry = store.get(identifier);

  if (!entry || now > entry.resetTime) {
    store.set(identifier, {
      count: 1,
      resetTime: now + options.windowMs,
    });
    return { allowed: true, remaining: options.maxRequests - 1, retryAfter: 0 };
  }

  if (entry.count >= options.maxRequests) {
    return { allowed: false, remaining: 0, retryAfter: entry.resetTime - now };
  }

  entry.count++;
  return {
    allowed: true,
    remaining: options.maxRequests - entry.count,
    retryAfter: 0,
  };
}

/**
 * Clean up expired entries (call periodically in production)
 */
export function cleanupRateLimitStore(): void {
  const now = Date.now();
  for (const [key, entry] of store.entries()) {
    if (now > entry.resetTime) {
      store.delete(key);
    }
  }
}

// Clean up every 10 minutes
setInterval(cleanupRateLimitStore, 10 * 60 * 1000);
