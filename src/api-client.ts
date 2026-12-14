/**
 * The MCP server's HTTP client for the CueHuman Agent API.
 *
 * Three things every call gets that a bare `fetch` does not, all of them the difference
 * between a tool an unattended agent can rely on and one it cannot (audit M-3, M-4, M-8):
 *
 * 1. A deadline. CloudFront abandons the origin at 30 s, so nothing useful arrives after
 *    that; the default of 35 s lets the edge's own 504 arrive as a definite answer while
 *    still catching a dead socket. Long-polls get `wait + 10` s. Every deadline is combined
 *    with the host's cancellation signal so a user pressing stop aborts the HTTP call.
 * 2. A retry policy that follows the contract (the Skill's Errors section) exactly: network errors, 5xx and
 *    429s that carry `Retry-After` are retried with jittered backoff; 4xx and the terminal
 *    429s (`quota_exceeded`, `spend_cap_exceeded`) never are; a POST is retried only when
 *    the caller marks it idempotent (a create carrying `external_task_id`). A whole-call
 *    budget bounds the sum of attempts and sleeps so one tool call stays inside the host's
 *    own deadline.
 * 3. Nothing thrown away. Status, headers and the parsed body come back together, and a
 *    failure carries the API's `code` and `details` - the fields the contract tells agents
 *    to branch on - rather than only its prose.
 */

export type HttpMethod = 'GET' | 'POST' | 'PATCH' | 'DELETE';

export interface ApiClientOptions {
  apiKey: string;
  baseUrl: string;
  userAgent: string;
  fetchImpl?: typeof fetch;
  /** Injected so tests can run the backoff schedule without waiting for it. */
  sleep?: (ms: number, signal?: AbortSignal) => Promise<void>;
  /** Injected so jitter is deterministic in tests. */
  random?: () => number;
}

export interface ApiCallOptions {
  method?: HttpMethod;
  body?: unknown;
  query?: Record<string, string | number | boolean | undefined>;
  /** Per-attempt deadline. Default 35 s. */
  deadlineMs?: number;
  /** Whole-call budget across attempts and sleeps. Default 60 s. */
  budgetMs?: number;
  /** Retry a POST body. GET/DELETE/PATCH are idempotent by construction. */
  idempotent?: boolean;
  /** The host's cancellation signal for this tool call. */
  signal?: AbortSignal;
  maxAttempts?: number;
}

export interface ApiResponse<T> {
  status: number;
  headers: Headers;
  data: T;
  attempts: number;
}

export interface ApiFailureFields {
  http_status: number;
  code: string;
  error: string;
  details?: Record<string, unknown>;
  retryable: boolean;
  retry_after_seconds?: number;
  attempts: number;
}

/** A call that did not produce a usable response after the retry policy was exhausted. */
export class ApiFailure extends Error implements ApiFailureFields {
  http_status: number;
  code: string;
  error: string;
  details?: Record<string, unknown>;
  retryable: boolean;
  retry_after_seconds?: number;
  attempts: number;

  constructor(fields: ApiFailureFields) {
    super(fields.error);
    this.name = 'ApiFailure';
    this.http_status = fields.http_status;
    this.code = fields.code;
    this.error = fields.error;
    this.details = fields.details;
    this.retryable = fields.retryable;
    this.retry_after_seconds = fields.retry_after_seconds;
    this.attempts = fields.attempts;
  }

  toJSON(): ApiFailureFields {
    const out: ApiFailureFields = {
      http_status: this.http_status,
      code: this.code,
      error: this.error,
      retryable: this.retryable,
      attempts: this.attempts,
    };
    if (this.details) out.details = this.details;
    if (this.retry_after_seconds !== undefined) out.retry_after_seconds = this.retry_after_seconds;
    return out;
  }
}

/** Response metadata the contract tells agents to check, lifted from headers (audit M-8). */
export interface ToolMeta {
  http_status: number;
  attempts: number;
  idempotent_replay?: true;
  rate_limit?: { limit: number; remaining: number; reset_at: string };
  quota?: { limit: number; remaining: number; reset_at: string };
  collection_rate_limit?: { limit: number; remaining: number };
  health_warning?: string;
}

export const DEFAULT_DEADLINE_MS = 35_000;
export const DEFAULT_BUDGET_MS = 60_000;
export const DEFAULT_MAX_ATTEMPTS = 3;

/** 429 codes the contract marks as NOT transient: retrying cannot succeed until billing changes. */
const TERMINAL_RATE_LIMIT_CODES = new Set(['quota_exceeded', 'spend_cap_exceeded']);

function epochSecondsToIso(value: string | null): string | undefined {
  if (value === null) return undefined;
  const n = Number(value);
  if (!Number.isFinite(n)) return undefined;
  return new Date(n * 1000).toISOString();
}

function intHeader(headers: Headers, name: string): number | undefined {
  const raw = headers.get(name);
  if (raw === null) return undefined;
  const n = Number(raw);
  return Number.isFinite(n) ? n : undefined;
}

export function toMeta(res: { status: number; headers: Headers; attempts: number }): ToolMeta {
  const meta: ToolMeta = { http_status: res.status, attempts: res.attempts };
  if (res.headers.get('idempotent-replay') === 'true') meta.idempotent_replay = true;

  const rlLimit = intHeader(res.headers, 'x-ratelimit-limit');
  const rlRemaining = intHeader(res.headers, 'x-ratelimit-remaining');
  const rlReset = epochSecondsToIso(res.headers.get('x-ratelimit-reset'));
  if (rlLimit !== undefined && rlRemaining !== undefined && rlReset !== undefined) {
    meta.rate_limit = { limit: rlLimit, remaining: rlRemaining, reset_at: rlReset };
  }

  const qLimit = intHeader(res.headers, 'x-quota-limit');
  const qRemaining = intHeader(res.headers, 'x-quota-remaining');
  const qReset = epochSecondsToIso(res.headers.get('x-quota-reset'));
  if (qLimit !== undefined && qRemaining !== undefined && qReset !== undefined) {
    meta.quota = { limit: qLimit, remaining: qRemaining, reset_at: qReset };
  }

  const cLimit = intHeader(res.headers, 'x-ratelimit-collection-limit');
  const cRemaining = intHeader(res.headers, 'x-ratelimit-collection-remaining');
  if (cLimit !== undefined && cRemaining !== undefined) {
    meta.collection_rate_limit = { limit: cLimit, remaining: cRemaining };
  }

  const warning = res.headers.get('x-cuehuman-health-warning');
  if (warning) meta.health_warning = warning;
  return meta;
}

function defaultSleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolvePromise, reject) => {
    if (signal?.aborted) {
      reject(signal.reason instanceof Error ? signal.reason : new Error('aborted'));
      return;
    }
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolvePromise();
    }, ms);
    function onAbort() {
      clearTimeout(timer);
      reject(signal?.reason instanceof Error ? signal.reason : new Error('aborted'));
    }
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

function retryAfterSeconds(headers: Headers, details: Record<string, unknown> | undefined): number | undefined {
  const header = headers.get('retry-after');
  if (header !== null && Number.isFinite(Number(header))) return Number(header);
  const fromDetails = details?.retry_after;
  if (typeof fromDetails === 'number' && Number.isFinite(fromDetails)) return fromDetails;
  return undefined;
}

/** Whether an HTTP failure is transient under the contract's own retry rule. */
function isRetryableResponse(status: number, code: string, retryAfter: number | undefined): boolean {
  if (status >= 500) return true;
  if (status === 429) return !TERMINAL_RATE_LIMIT_CODES.has(code) && retryAfter !== undefined;
  return false;
}

interface ParsedBody {
  json: Record<string, unknown> | undefined;
  text: string;
}

function parseBody(text: string): ParsedBody {
  if (!text) return { json: undefined, text };
  try {
    const parsed: unknown = JSON.parse(text);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) return { json: parsed as Record<string, unknown>, text };
    return { json: { value: parsed }, text };
  } catch {
    return { json: undefined, text };
  }
}

export interface ApiClient {
  readonly baseUrl: string;
  request<T = Record<string, unknown>>(path: string, options?: ApiCallOptions): Promise<ApiResponse<T>>;
}

export function createApiClient(options: ApiClientOptions): ApiClient {
  const fetchImpl = options.fetchImpl ?? fetch;
  const sleep = options.sleep ?? defaultSleep;
  const random = options.random ?? Math.random;
  const baseUrl = options.baseUrl.replace(/\/+$/, '');

  function buildUrl(path: string, query: ApiCallOptions['query']): string {
    let url = `${baseUrl}${path}`;
    if (query) {
      const q = new URLSearchParams();
      for (const [k, v] of Object.entries(query)) {
        if (v !== undefined && v !== null) q.append(k, String(v));
      }
      const qs = q.toString();
      if (qs) url += (url.includes('?') ? '&' : '?') + qs;
    }
    return url;
  }

  async function request<T>(path: string, callOptions: ApiCallOptions = {}): Promise<ApiResponse<T>> {
    const method: HttpMethod = callOptions.method ?? 'GET';
    const deadlineMs = callOptions.deadlineMs ?? DEFAULT_DEADLINE_MS;
    const budgetMs = callOptions.budgetMs ?? DEFAULT_BUDGET_MS;
    const maxAttempts = callOptions.maxAttempts ?? DEFAULT_MAX_ATTEMPTS;
    const hostSignal = callOptions.signal;
    const mayRetryMethod = method !== 'POST' || callOptions.idempotent === true;
    const startedAt = Date.now();
    const remaining = () => budgetMs - (Date.now() - startedAt);

    const headers: Record<string, string> = {
      Authorization: `Bearer ${options.apiKey}`,
      Accept: 'application/json',
      'User-Agent': options.userAgent,
    };
    const body = callOptions.body !== undefined ? JSON.stringify(callOptions.body) : undefined;
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    const url = buildUrl(path, callOptions.query);

    let attempts = 0;
    for (;;) {
      attempts += 1;
      if (hostSignal?.aborted) {
        throw new ApiFailure({ http_status: 0, code: 'canceled', error: 'The tool call was canceled by the host.', retryable: false, attempts });
      }

      const attemptSignal = hostSignal
        ? AbortSignal.any([AbortSignal.timeout(Math.min(deadlineMs, Math.max(1, remaining()))), hostSignal])
        : AbortSignal.timeout(Math.min(deadlineMs, Math.max(1, remaining())));

      let failure: ApiFailure;
      try {
        const response = await fetchImpl(url, { method, headers, body, signal: attemptSignal });
        const parsed = parseBody(await response.text());

        if (response.ok) {
          return { status: response.status, headers: response.headers, data: (parsed.json ?? {}) as T, attempts };
        }

        const details = parsed.json?.details && typeof parsed.json.details === 'object'
          ? (parsed.json.details as Record<string, unknown>)
          : undefined;
        const retryAfter = retryAfterSeconds(response.headers, details);
        if (parsed.json && typeof parsed.json.code === 'string') {
          failure = new ApiFailure({
            http_status: response.status,
            code: parsed.json.code,
            error: typeof parsed.json.error === 'string' ? parsed.json.error : `HTTP ${response.status}`,
            details,
            retryable: isRetryableResponse(response.status, parsed.json.code, retryAfter),
            retry_after_seconds: retryAfter,
            attempts,
          });
        } else {
          // Not the API's envelope: a CloudFront 403/504 or similar edge response with an
          // HTML body. The Skill says a body that is not the error JSON comes from the network
          // in front of the API; that is recognized here so the agent never has to.
          failure = new ApiFailure({
            http_status: response.status,
            code: 'edge_error',
            error: `HTTP ${response.status} from the edge with a non-JSON body: ${parsed.text.replace(/\s+/g, ' ').slice(0, 200)}`,
            retryable: response.status >= 500,
            retry_after_seconds: retryAfter,
            attempts,
          });
        }
      } catch (err: unknown) {
        if (hostSignal?.aborted) {
          throw new ApiFailure({ http_status: 0, code: 'canceled', error: 'The tool call was canceled by the host.', retryable: false, attempts });
        }
        const name = err instanceof Error ? err.name : '';
        if (name === 'TimeoutError' || name === 'AbortError') {
          failure = new ApiFailure({ http_status: 0, code: 'timeout', error: `No response within ${Math.min(deadlineMs, budgetMs)} ms.`, retryable: true, attempts });
        } else {
          const message = err instanceof Error ? (err.cause instanceof Error ? `${err.message}: ${err.cause.message}` : err.message) : String(err);
          failure = new ApiFailure({ http_status: 0, code: 'network_error', error: message, retryable: true, attempts });
        }
      }

      const canRetry = failure.retryable && mayRetryMethod && attempts < maxAttempts;
      if (!canRetry) throw failure;

      const backoffMs = failure.retry_after_seconds !== undefined
        ? failure.retry_after_seconds * 1000
        : Math.round(500 * 2 ** (attempts - 1) * (0.75 + random() * 0.5));
      // A sleep that would exhaust the budget before the next attempt could complete is not
      // worth taking: hand the retryable failure back so the agent decides, with
      // retry_after_seconds intact.
      if (backoffMs + 1000 > remaining()) throw failure;
      await sleep(backoffMs, hostSignal);
    }
  }

  return { baseUrl, request };
}
