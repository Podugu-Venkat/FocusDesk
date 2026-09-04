import Redis from "ioredis";

let redisClient = null;
let isOffline = false;

/**
 * Initializes and returns a singleton Redis client.
 * Includes automatic offline fallback.
 */
export function getRedis() {
  if (isOffline) return null;
  if (redisClient) return redisClient;

  try {
    const redisUrl = process.env.REDIS_URL || "redis://localhost:6379";
    redisClient = new Redis(redisUrl, {
      maxRetriesPerRequest: 1,
      connectTimeout: 2000,
      lazyConnect: true,
      enableOfflineQueue: false,
    });

    redisClient.on("connect", () => {
      console.log("⚡ [Redis] Connected successfully");
      isOffline = false;
    });

    redisClient.on("error", (err) => {
      // Suppress spammy connection errors when Redis is not running locally
      if (!isOffline) {
        console.log(`ℹ️ [Redis Offline] Running in direct DB mode (Redis disabled/unreachable)`);
        isOffline = true;
      }
    });

    // Attempt initial connect in background
    redisClient.connect().catch(() => {
      isOffline = true;
    });

    return redisClient;
  } catch (err) {
    isOffline = true;
    return null;
  }
}

/**
 * Get JSON cached value by key.
 */
export async function getCached(key) {
  try {
    const client = getRedis();
    if (!client || isOffline) return null;
    const data = await client.get(key);
    return data ? JSON.parse(data) : null;
  } catch {
    return null;
  }
}

/**
 * Store value as JSON with a time-to-live (TTL in seconds).
 */
export async function setCached(key, value, ttlSeconds = 60) {
  try {
    const client = getRedis();
    if (!client || isOffline) return;
    await client.set(key, JSON.stringify(value), "EX", ttlSeconds);
  } catch {
    // Graceful skip
  }
}

/**
 * Delete a cache key (Cache Invalidation).
 */
export async function invalidateCache(key) {
  try {
    const client = getRedis();
    if (!client || isOffline) return;
    await client.del(key);
  } catch {
    // Graceful skip
  }
}
