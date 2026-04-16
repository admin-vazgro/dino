/**
 * Simple in-memory rate limiter.
 * For production with multiple server instances, replace with Upstash Redis.
 */

interface Record {
  count: number
  resetAt: number
}

const store = new Map<string, Record>()

/**
 * Returns true if the request is allowed, false if it should be blocked.
 * @param key        Unique key (e.g. "login:1.2.3.4" or "register:user@x.com")
 * @param limit      Max attempts allowed in the window
 * @param windowMs   Window duration in milliseconds
 */
export function checkRateLimit(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now()
  const record = store.get(key)

  if (!record || now > record.resetAt) {
    store.set(key, { count: 1, resetAt: now + windowMs })
    return true
  }

  if (record.count >= limit) {
    return false
  }

  record.count++
  return true
}

// Periodically clean up expired entries to prevent memory growth
if (typeof setInterval !== "undefined") {
  setInterval(() => {
    const now = Date.now()
    for (const [key, record] of store.entries()) {
      if (now > record.resetAt) store.delete(key)
    }
  }, 60_000)
}
