import "server-only";

/**
 * Shared counters for rate limits and the LLM spend cap.
 *
 * Serverless instances don't share memory, so production needs a shared store
 * (Upstash Redis over its REST API). The in-memory store is for local dev and
 * tests only. `getCounterStore` returns null in production when Upstash is not
 * configured: callers must then refuse to call the LLM (fail closed), because a
 * per-instance cap would not bound total spend.
 */
export interface CounterStore {
  /** Increment an integer counter; returns the new value. */
  incr(key: string, ttlSeconds: number): Promise<number>;
  /** Add a (possibly negative) float; returns the new total. */
  incrByFloat(key: string, amount: number, ttlSeconds: number): Promise<number>;
}

export class MemoryStore implements CounterStore {
  private values = new Map<string, { value: number; expiresAt: number }>();

  constructor(private now: () => number = Date.now) {}

  private bump(key: string, amount: number, ttlSeconds: number): number {
    const current = this.values.get(key);
    const live = current && current.expiresAt > this.now() ? current.value : 0;
    const value = live + amount;
    this.values.set(key, { value, expiresAt: this.now() + ttlSeconds * 1000 });
    return value;
  }

  async incr(key: string, ttlSeconds: number) {
    return this.bump(key, 1, ttlSeconds);
  }

  async incrByFloat(key: string, amount: number, ttlSeconds: number) {
    return this.bump(key, amount, ttlSeconds);
  }
}

/** Upstash Redis REST API: one pipelined round trip per operation. */
export class UpstashStore implements CounterStore {
  constructor(
    private url: string,
    private token: string,
  ) {}

  private async pipeline(commands: (string | number)[][]): Promise<unknown[]> {
    const res = await fetch(`${this.url}/pipeline`, {
      method: "POST",
      headers: { Authorization: `Bearer ${this.token}`, "Content-Type": "application/json" },
      body: JSON.stringify(commands),
      cache: "no-store",
    });
    if (!res.ok) throw new Error(`Upstash error ${res.status}`);
    const results = (await res.json()) as { result?: unknown; error?: string }[];
    const failed = results.find((r) => r.error);
    if (failed) throw new Error(`Upstash error: ${failed.error}`);
    return results.map((r) => r.result);
  }

  async incr(key: string, ttlSeconds: number) {
    // Keys are bucketed by time window, so refreshing the TTL on each hit is harmless.
    const [value] = await this.pipeline([["INCR", key], ["EXPIRE", key, ttlSeconds]]);
    return Number(value);
  }

  async incrByFloat(key: string, amount: number, ttlSeconds: number) {
    const [value] = await this.pipeline([
      ["INCRBYFLOAT", key, amount.toFixed(8)],
      ["EXPIRE", key, ttlSeconds],
    ]);
    return Number(value);
  }
}

let devStore: MemoryStore | undefined;

export function getCounterStore(): CounterStore | null {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (url && token) return new UpstashStore(url, token);
  if (process.env.NODE_ENV === "production") return null;
  devStore ??= new MemoryStore();
  return devStore;
}
