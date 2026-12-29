import { Redis as UpstashRedis } from "@upstash/redis";
import IORedis from "ioredis";
import { getEnv } from "./env";

export interface CacheClient {
  readonly mode: "upstash" | "ioredis" | "memory";
  get<T = string>(key: string): Promise<T | null>;
  set(key: string, value: unknown, ttlSeconds?: number): Promise<void>;
  del(key: string): Promise<void>;
  ping(): Promise<boolean>;
}

class MemoryCacheClient implements CacheClient {
  readonly mode = "memory" as const;
  private store = new Map<string, { value: string; expiresAt?: number }>();

  async get<T = string>(key: string): Promise<T | null> {
    const entry = this.store.get(key);
    if (!entry) return null;
    if (entry.expiresAt && Date.now() > entry.expiresAt) {
      this.store.delete(key);
      return null;
    }
    try {
      return JSON.parse(entry.value) as T;
    } catch {
      return entry.value as unknown as T;
    }
  }

  async set(key: string, value: unknown, ttlSeconds?: number): Promise<void> {
    const serialized = typeof value === "string" ? value : JSON.stringify(value);
    const expiresAt = ttlSeconds ? Date.now() + ttlSeconds * 1000 : undefined;
    this.store.set(key, { value: serialized, expiresAt });
  }

  async del(key: string): Promise<void> {
    this.store.delete(key);
  }

  async ping(): Promise<boolean> {
    return true;
  }
}

class UpstashCacheClient implements CacheClient {
  readonly mode = "upstash" as const;
  private client: UpstashRedis;

  constructor(url: string, token: string) {
    this.client = new UpstashRedis({ url, token });
  }

  async get<T = string>(key: string): Promise<T | null> {
    return await this.client.get<T>(key);
  }

  async set(key: string, value: unknown, ttlSeconds?: number): Promise<void> {
    if (ttlSeconds) {
      await this.client.set(key, value, { ex: ttlSeconds });
    } else {
      await this.client.set(key, value);
    }
  }

  async del(key: string): Promise<void> {
    await this.client.del(key);
  }

  async ping(): Promise<boolean> {
    const res = await this.client.ping();
    return res === "PONG";
  }
}

class IoRedisCacheClient implements CacheClient {
  readonly mode = "ioredis" as const;
  private client: IORedis;

  constructor(redisUrl: string) {
    this.client = new IORedis(redisUrl, {
      maxRetriesPerRequest: 2,
      lazyConnect: true,
    });
  }

  async get<T = string>(key: string): Promise<T | null> {
    const raw = await this.client.get(key);
    if (raw === null) return null;
    try {
      return JSON.parse(raw) as T;
    } catch {
      return raw as unknown as T;
    }
  }

  async set(key: string, value: unknown, ttlSeconds?: number): Promise<void> {
    const serialized = typeof value === "string" ? value : JSON.stringify(value);
    if (ttlSeconds) {
      await this.client.set(key, serialized, "EX", ttlSeconds);
    } else {
      await this.client.set(key, serialized);
    }
  }

  async del(key: string): Promise<void> {
    await this.client.del(key);
  }

  async ping(): Promise<boolean> {
    const res = await this.client.ping();
    return res === "PONG";
  }
}

const globalForCache = globalThis as unknown as {
  vvCacheClient?: CacheClient;
};

/**
 * Portable cache client:
 * - Uses Upstash REST when UPSTASH_REDIS_REST_URL + TOKEN are configured (Vercel Dev/Staging)
 * - Uses standard TCP ioredis when REDIS_URL is configured (Bluehost VPS Docker)
 * - Falls back gracefully to in-memory cache for zero-config local dev
 */
export function getCache(): CacheClient {
  if (globalForCache.vvCacheClient) {
    return globalForCache.vvCacheClient;
  }

  const env = getEnv();

  if (env.UPSTASH_REDIS_REST_URL && env.UPSTASH_REDIS_REST_TOKEN) {
    globalForCache.vvCacheClient = new UpstashCacheClient(
      env.UPSTASH_REDIS_REST_URL,
      env.UPSTASH_REDIS_REST_TOKEN
    );
  } else if (env.REDIS_URL) {
    globalForCache.vvCacheClient = new IoRedisCacheClient(env.REDIS_URL);
  } else {
    globalForCache.vvCacheClient = new MemoryCacheClient();
  }

  return globalForCache.vvCacheClient;
}
