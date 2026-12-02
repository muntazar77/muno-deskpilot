import { NextResponse } from "next/server";

interface BucketEntry {
  timestamps: number[];
}

declare global {
  var __monoDeskRateLimitStore: Map<string, BucketEntry> | undefined;
}

function getStore(): Map<string, BucketEntry> {
  if (!globalThis.__monoDeskRateLimitStore) {
    globalThis.__monoDeskRateLimitStore = new Map<string, BucketEntry>();
  }
  return globalThis.__monoDeskRateLimitStore;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAtMs: number;
}

/**
 * Sliding-window rate limiter keyed by endpoint + client IP or user ID.
 */
export function checkRateLimit(
  key: string,
  limit: number,
  windowMs: number
): RateLimitResult {
  const now = Date.now();
  const windowStart = now - windowMs;
  const store = getStore();

  const existing = store.get(key);
  const recent = existing
    ? existing.timestamps.filter((ts) => ts > windowStart)
    : [];

  if (recent.length >= limit) {
    const oldest = recent[0] ?? now;
    return {
      allowed: false,
      remaining: 0,
      resetAtMs: oldest + windowMs,
    };
  }

  recent.push(now);
  store.set(key, { timestamps: recent });

  // Occasional cleanup of expired entries
  if (store.size > 5000) {
    for (const [k, v] of store.entries()) {
      if (v.timestamps.every((ts) => ts <= windowStart)) {
        store.delete(k);
      }
    }
  }

  return {
    allowed: true,
    remaining: Math.max(0, limit - recent.length),
    resetAtMs: now + windowMs,
  };
}

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0]?.trim() || "unknown";
  }
  return request.headers.get("x-real-ip") || "unknown";
}

export function rateLimitResponse(resetAtMs: number) {
  const retryAfterSeconds = Math.max(
    1,
    Math.ceil((resetAtMs - Date.now()) / 1000)
  );
  return NextResponse.json(
    {
      error: `Zu viele Anfragen. Bitte warten Sie ${retryAfterSeconds} Sekunden und versuchen Sie es erneut.`,
    },
    {
      status: 429,
      headers: {
        "Retry-After": String(retryAfterSeconds),
      },
    }
  );
}
