import { getRedis } from "./redis.js";

/**
 * Sliding-window rate limiter using Redis.
 * 
 * In High-Level Design (HLD), rate limiting protects APIs from:
 * 1. Denial-of-service (DoS) or reorder spamming
 * 2. Uncontrolled resource consumption
 *
 * @param {string} identifier - User ID, IP address, or API route key
 * @param {Object} options
 * @param {number} options.limit - Max allowed requests per window (default: 30)
 * @param {number} options.windowSeconds - Window duration in seconds (default: 60)
 * @returns {Promise<{ allowed: boolean, remaining: number, resetIn: number }>}
 */
export async function checkRateLimit(identifier, { limit = 30, windowSeconds = 60 } = {}) {
  const redis = getRedis();

  // If Redis is offline, fail-open (allow request) so local dev is never blocked
  if (!redis) {
    return { allowed: true, remaining: limit, resetIn: windowSeconds };
  }

  const key = `ratelimit:${identifier}`;

  try {
    const current = await redis.incr(key);

    // Set TTL on the first request in the window
    if (current === 1) {
      await redis.expire(key, windowSeconds);
    }

    const ttl = await redis.ttl(key);
    const resetIn = ttl > 0 ? ttl : windowSeconds;

    if (current > limit) {
      return {
        allowed: false,
        remaining: 0,
        resetIn,
      };
    }

    return {
      allowed: true,
      remaining: Math.max(0, limit - current),
      resetIn,
    };
  } catch (err) {
    // If Redis throws, allow request safely
    return { allowed: true, remaining: limit, resetIn: windowSeconds };
  }
}
