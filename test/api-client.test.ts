/**
 * The retry and deadline policy, exercised on the real client with a stubbed fetch.
 * Each case is one row of skill §2.12's retry rule, or one of the audit's failure modes.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { ApiFailure, createApiClient, toMeta } from '../src/api-client.js';

type Stub = (input: string | URL | Request, init?: RequestInit) => Promise<Response> | Response;

function jsonResponse(status: number, body: unknown, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', ...headers } });
}

function client(sequence: Array<Response | Error | 'hang'>, opts: { sleeps?: number[] } = {}) {
  const calls: Array<{ url: string; init: RequestInit | undefined }> = [];
  const sleeps = opts.sleeps ?? [];
  const fetchImpl: Stub = (input, init) => {
    calls.push({ url: String(input), init });
    const next = sequence.shift();
    if (next === undefined) throw new Error('stub exhausted');
    if (next === 'hang') {
      return new Promise<Response>((_, reject) => {
        init?.signal?.addEventListener('abort', () => reject(init.signal!.reason), { once: true });
      });
    }
    if (next instanceof Error) throw next;
    return next;
  };
  const api = createApiClient({
    apiKey: 'cue_test_x',
    baseUrl: 'https://example.test',
    userAgent: 'test',
    fetchImpl: fetchImpl as typeof fetch,
    sleep: async (ms) => { sleeps.push(ms); },
    random: () => 0.5,
  });
  return { api, calls, sleeps };
}

async function failure(p: Promise<unknown>): Promise<ApiFailure> {
  try {
    await p;
  } catch (err) {
    if (err instanceof ApiFailure) return err;
    throw err;
  }
  throw new Error('expected the call to fail');
}

describe('api client: successes carry status, headers and attempts', () => {
  it('returns the parsed body with the response metadata', async () => {
    const { api, calls } = client([jsonResponse(202, { request_id: 'req_1' }, { 'x-ratelimit-limit': '30' })]);
    const res = await api.request<{ request_id: string }>('/v1/requests', { method: 'POST', body: { prompt: 'x' }, query: { a: 1, b: undefined } });
    assert.equal(res.status, 202);
    assert.equal(res.data.request_id, 'req_1');
    assert.equal(res.attempts, 1);
    assert.equal(res.headers.get('x-ratelimit-limit'), '30');
    assert.equal(calls[0].url, 'https://example.test/v1/requests?a=1');
    const headers = calls[0].init?.headers as Record<string, string>;
    assert.equal(headers.Authorization, 'Bearer cue_test_x');
    assert.equal(headers['Content-Type'], 'application/json');
  });
});

describe('api client: the contract\'s retry rule', () => {
  it('retries a 5xx with backoff, then surfaces it after three attempts', async () => {
    const { api, sleeps } = client([jsonResponse(500, { error: 'x', code: 'internal_error' }), jsonResponse(500, { error: 'x', code: 'internal_error' }), jsonResponse(500, { error: 'boom', code: 'internal_error' })]);
    const f = await failure(api.request('/v1/requests/req_1'));
    assert.equal(f.code, 'internal_error');
    assert.equal(f.attempts, 3);
    assert.equal(f.retryable, true);
    assert.deepEqual(sleeps, [500, 1000]);
  });

  it('honours Retry-After on a transient 429 and succeeds on the retry', async () => {
    const { api, sleeps } = client([
      jsonResponse(429, { error: 'slow down', code: 'agent_rate_limit_exceeded', details: { retry_after: 2 } }, { 'retry-after': '2' }),
      jsonResponse(200, { ok: true }),
    ]);
    const res = await api.request('/v1/requests/req_1');
    assert.equal(res.attempts, 2);
    assert.deepEqual(sleeps, [2000]);
  });

  it('never retries the terminal 429s, and says so', async () => {
    const { api, sleeps } = client([jsonResponse(429, { error: 'quota', code: 'quota_exceeded', details: { quota_used: 1000, quota_limit: 1000 } })]);
    const f = await failure(api.request('/v1/requests', { method: 'POST', body: {}, idempotent: true }));
    assert.equal(f.code, 'quota_exceeded');
    assert.equal(f.retryable, false);
    assert.equal(f.attempts, 1);
    assert.deepEqual(sleeps, []);
    assert.deepEqual(f.details, { quota_used: 1000, quota_limit: 1000 });
  });

  it('never retries a 4xx', async () => {
    const { api } = client([jsonResponse(400, { error: 'bad', code: 'invalid_prompt_min_length' })]);
    const f = await failure(api.request('/v1/requests', { method: 'POST', body: {}, idempotent: true }));
    assert.equal(f.attempts, 1);
    assert.equal(f.retryable, false);
  });

  it('retries a 503 validation_unavailable with its Retry-After', async () => {
    const { api, sleeps } = client([jsonResponse(503, { error: 'later', code: 'validation_unavailable' }, { 'retry-after': '1' }), jsonResponse(202, { ok: true })]);
    const res = await api.request('/v1/requests', { method: 'POST', body: {}, idempotent: true });
    assert.equal(res.attempts, 2);
    assert.deepEqual(sleeps, [1000]);
  });

  it('retries a POST only when the caller marks it idempotent', async () => {
    const seq = () => [jsonResponse(500, { error: 'x', code: 'internal_error' }), jsonResponse(202, { ok: true })];
    const notIdempotent = client(seq());
    const f = await failure(notIdempotent.api.request('/v1/requests', { method: 'POST', body: {} }));
    assert.equal(f.attempts, 1, 'a create without external_task_id must not be retried');
    const idempotent = client(seq());
    const res = await idempotent.api.request('/v1/requests', { method: 'POST', body: {}, idempotent: true });
    assert.equal(res.attempts, 2);
  });

  it('retries a network error', async () => {
    const { api } = client([Object.assign(new TypeError('fetch failed'), { cause: new Error('ECONNRESET') }), jsonResponse(200, { ok: true })]);
    const res = await api.request('/v1/humans');
    assert.equal(res.attempts, 2);
  });

  it('stops retrying when the Retry-After would exhaust the whole-call budget', async () => {
    const { api, sleeps } = client([jsonResponse(429, { error: 'slow', code: 'org_rpm_limit_exceeded' }, { 'retry-after': '50' })]);
    const f = await failure(api.request('/v1/requests/req_1', { budgetMs: 10_000 }));
    assert.equal(f.code, 'org_rpm_limit_exceeded');
    assert.equal(f.retryable, true);
    assert.equal(f.retry_after_seconds, 50);
    assert.deepEqual(sleeps, [], 'the agent decides, not a sleep longer than the budget');
  });
});

describe('api client: deadlines and cancellation', () => {
  it('aborts a hung connection at the deadline and reports a timeout', async () => {
    const { api } = client(['hang', 'hang', 'hang']);
    // The budget is generous and the sleep is stubbed, so all three attempts run without waiting.
    const f = await failure(api.request('/v1/requests/req_1', { deadlineMs: 20, budgetMs: 10_000 }));
    assert.equal(f.code, 'timeout');
    assert.equal(f.retryable, true);
    assert.equal(f.attempts, 3);
  });

  it('stops immediately when the host cancels', async () => {
    const controller = new AbortController();
    const { api } = client(['hang']);
    const pending = api.request('/v1/requests/req_1', { signal: controller.signal, deadlineMs: 5000 });
    setTimeout(() => controller.abort(new Error('user stopped')), 10);
    const f = await failure(pending);
    assert.equal(f.code, 'canceled');
    assert.equal(f.retryable, false);
  });
});

describe('api client: the edge and the envelope', () => {
  it('classifies a non-JSON 403 as an edge error that is not retryable', async () => {
    const { api } = client([new Response('<html>Forbidden</html>', { status: 403, headers: { 'content-type': 'text/html' } })]);
    const f = await failure(api.request('/v1/requests/req_1'));
    assert.equal(f.code, 'edge_error');
    assert.equal(f.http_status, 403);
    assert.equal(f.retryable, false);
  });

  it('classifies a non-JSON 504 as an edge error that is retryable', async () => {
    const { api } = client([new Response('<html>504</html>', { status: 504 }), jsonResponse(200, { ok: true })]);
    const res = await api.request('/v1/requests/req_1');
    assert.equal(res.attempts, 2);
  });

  it('lifts the metadata headers the contract tells agents to check', () => {
    const headers = new Headers({
      'idempotent-replay': 'true',
      'x-ratelimit-limit': '30', 'x-ratelimit-remaining': '12', 'x-ratelimit-reset': '1790000000',
      'x-quota-limit': '1000', 'x-quota-remaining': '915', 'x-quota-reset': '1790000000',
      'x-ratelimit-collection-limit': '10', 'x-ratelimit-collection-remaining': '4',
      'x-cuehuman-health-warning': 'email_outreach_warning',
    });
    const meta = toMeta({ status: 200, headers, attempts: 2 });
    assert.equal(meta.idempotent_replay, true);
    // A literal, not the implementation's own conversion: 1790000000 s is 2026-09-21T14:13:20Z.
    const resetAt = '2026-09-21T14:13:20.000Z';
    assert.deepEqual(meta.rate_limit, { limit: 30, remaining: 12, reset_at: resetAt });
    assert.deepEqual(meta.quota, { limit: 1000, remaining: 915, reset_at: resetAt });
    assert.deepEqual(meta.collection_rate_limit, { limit: 10, remaining: 4 });
    assert.equal(meta.health_warning, 'email_outreach_warning');
    assert.equal(meta.attempts, 2);
    assert.deepEqual(toMeta({ status: 200, headers: new Headers(), attempts: 1 }), { http_status: 200, attempts: 1 });
  });
});
