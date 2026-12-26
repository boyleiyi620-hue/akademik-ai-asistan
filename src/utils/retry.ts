import pRetry, { AbortError } from 'p-retry';

export { AbortError };

export interface RetryOptions {
  retries?: number;
  minTimeout?: number;
  maxTimeout?: number;
}

export async function withRetry<T>(
  fn: (attempt: number) => Promise<T>,
  opts: RetryOptions = {},
): Promise<T> {
  return pRetry(fn, {
    retries: opts.retries ?? 2,
    minTimeout: opts.minTimeout ?? 1000,
    maxTimeout: opts.maxTimeout ?? 6000,
    factor: 2,
    randomize: true,
  });
}

export function isRetryableStatus(status: number): boolean {
  return status === 429 || status === 500 || status === 502 || status === 503 || status === 504;
}

export async function fetchWithRetry(
  input: RequestInfo | URL,
  init?: RequestInit,
  opts: RetryOptions = {},
): Promise<Response> {
  return withRetry(async () => {
    let res: Response;
    try {
      res = await fetch(input, init);
    } catch (err) {
      // Ağ hatası: tekrar dene
      throw err;
    }
    if (res.ok) return res;
    if (isRetryableStatus(res.status)) {
      const retryAfter = res.headers.get('retry-after');
      if (retryAfter) {
        const sec = Number(retryAfter);
        if (!Number.isNaN(sec) && sec > 0) {
          await new Promise((r) => setTimeout(r, Math.min(sec, 10) * 1000));
        }
      }
      throw new Error(`HTTP ${res.status} ${res.statusText}`);
    }
    // 4xx (429 hariç) yeniden denemek anlamsız
    throw new AbortError(`HTTP ${res.status} ${res.statusText}`);
  }, opts);
}
