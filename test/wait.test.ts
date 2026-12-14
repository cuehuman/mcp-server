/**
 * The wait tool, driven through the real MCP protocol over an in-memory transport with a
 * stubbed API. Covers the properties audit M-5 asked for: bounded budget, one long-poll per
 * iteration, progress on every poll, cancellation, back-off on a full slot table, and the
 * last observed record on timeout - plus the M-3 property that an API failure is a result.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js';
import { createApiClient } from '../src/api-client.js';
import { createServer } from '../src/index.js';

function jsonResponse(status: number, body: unknown, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', ...headers } });
}

interface Harness {
  client: Client;
  calls: string[];
  sleeps: number[];
  advance: (seconds: number) => void;
}

async function harness(sequence: Array<Response | ((url: string) => Response)>, opts: { apiKeyPresent?: boolean } = {}): Promise<Harness> {
  const calls: string[] = [];
  const sleeps: number[] = [];
  let clock = 1_000_000;
  const fetchImpl = (async (input: string | URL | Request) => {
    const url = String(input);
    calls.push(url);
    const next = sequence.shift();
    if (next === undefined) throw new Error(`stub exhausted at ${url}`);
    // Each poll "takes" the wait it asked for, so the budget advances without real time.
    const wait = Number(new URL(url).searchParams.get('wait') ?? '0');
    clock += wait * 1000;
    return typeof next === 'function' ? next(url) : next;
  }) as typeof fetch;
  const api = createApiClient({ apiKey: 'cue_test_x', baseUrl: 'https://example.test', userAgent: 'test', fetchImpl, sleep: async (ms) => { sleeps.push(ms); clock += ms; }, random: () => 0.5 });
  const server = createServer({ api, apiKeyPresent: opts.apiKeyPresent ?? true, now: () => clock, sleep: async (ms) => { sleeps.push(ms); clock += ms; }, random: () => 0.5 });
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  await server.connect(serverTransport);
  const client = new Client({ name: 'wait-test', version: '0' });
  await client.connect(clientTransport);
  return { client, calls, sleeps, advance: (s) => { clock += s * 1000; } };
}

function parse(result: CallToolResult): Record<string, unknown> {
  assert.notEqual(result.isError, true, JSON.stringify(result.content));
  assert.ok(result.structuredContent, 'every success carries structuredContent');
  return result.structuredContent as Record<string, unknown>;
}

describe('cuehuman_wait_for_request', () => {
  it('returns the completed record the moment the human submits', async () => {
    const h = await harness([
      jsonResponse(200, { request_id: 'req_1', status: 'notified' }),
      jsonResponse(200, { request_id: 'req_1', status: 'completed', result: { choice: 'Approve' } }),
    ]);
    const progress: number[] = [];
    const result = (await h.client.callTool({ name: 'cuehuman_wait_for_request', arguments: { id: 'req_1', timeout_seconds: 120 } }, undefined, { onprogress: (p) => progress.push(p.progress) })) as CallToolResult;
    const body = parse(result);
    assert.equal(body.outcome, 'completed');
    assert.equal((body.request as Record<string, unknown>).status, 'completed');
    assert.equal(body.polls, 2);
    assert.equal(h.calls.length, 2);
    assert.match(h.calls[0], /\/v1\/requests\/req_1\?wait=25$/);
    assert.ok(progress.length >= 1, 'a progress notification per non-terminal poll');
  });

  it('treats human_submitted as completion, since the read itself advances the request', async () => {
    const h = await harness([jsonResponse(200, { request_id: 'req_1', status: 'human_submitted', result: { choice: 'Reject' } })]);
    const body = parse((await h.client.callTool({ name: 'cuehuman_wait_for_request', arguments: { id: 'req_1' } })) as CallToolResult);
    assert.equal(body.outcome, 'completed');
    assert.equal(((body.request as Record<string, unknown>).result as Record<string, unknown>).choice, 'Reject');
  });

  it('reports expiry and cancellation as outcomes, not errors', async () => {
    for (const status of ['expired', 'canceled']) {
      const h = await harness([jsonResponse(200, { request_id: 'req_1', status })]);
      const body = parse((await h.client.callTool({ name: 'cuehuman_wait_for_request', arguments: { id: 'req_1' } })) as CallToolResult);
      assert.equal(body.outcome, status);
    }
  });

  it('returns the last observed record with a hint when the budget ends', async () => {
    const pending = () => jsonResponse(200, { request_id: 'req_1', status: 'notified', expires_at: '2026-10-06T00:00:00.000Z' });
    const h = await harness([pending(), pending(), pending()]);
    const body = parse((await h.client.callTool({ name: 'cuehuman_wait_for_request', arguments: { id: 'req_1', timeout_seconds: 60 } })) as CallToolResult);
    assert.equal(body.outcome, 'timed_out');
    assert.equal((body.request as Record<string, unknown>).status, 'notified');
    assert.equal(body.polls, 3, '25 + 25 + 8 seconds');
    assert.match(String(body.hint), /still notified/);
    assert.match(h.calls[2], /wait=8$/, 'the last iteration is shortened to the remaining budget less 2 seconds');
  });

  it('at timeout_seconds 25 returns timed_out, holding for less than the time limit it gives the call', async () => {
    // The limit the API client puts on each attempt is the AbortSignal.timeout it creates.
    const limitsMs: number[] = [];
    const realTimeout = AbortSignal.timeout.bind(AbortSignal);
    AbortSignal.timeout = (ms: number) => { limitsMs.push(ms); return realTimeout(ms); };
    try {
      const h = await harness([jsonResponse(200, { request_id: 'req_1', status: 'notified' })]);
      const body = parse((await h.client.callTool({ name: 'cuehuman_wait_for_request', arguments: { id: 'req_1', timeout_seconds: 25 } })) as CallToolResult);
      assert.equal(body.outcome, 'timed_out');
      assert.equal(h.calls.length, 1);
      const hold = Number(new URL(h.calls[0]).searchParams.get('wait'));
      assert.ok(hold >= 1 && hold < 25, `hold ${hold} s`);
      assert.equal(limitsMs.length, 1);
      assert.ok(limitsMs[0] > hold * 1000, `the call's limit (${limitsMs[0]} ms) must outlast the hold (${hold} s)`);
    } finally {
      AbortSignal.timeout = realTimeout;
    }
  });

  it('backs off and continues when every long-poll slot is taken', async () => {
    const h = await harness([
      jsonResponse(429, { error: 'busy', code: 'max_concurrent_polls_exceeded' }),
      jsonResponse(200, { request_id: 'req_1', status: 'completed' }),
    ]);
    const body = parse((await h.client.callTool({ name: 'cuehuman_wait_for_request', arguments: { id: 'req_1' } })) as CallToolResult);
    assert.equal(body.outcome, 'completed');
    assert.deepEqual(h.sleeps, [3500], 'jittered 2-5 s sleep before the next poll');
  });

  it('refuses a budget above the cap before any call is made', async () => {
    const h = await harness([]);
    // Enforced by the generated zod shape before the handler runs; McpServer reports it as an isError result.
    const result = (await h.client.callTool({ name: 'cuehuman_wait_for_request', arguments: { id: 'req_1', timeout_seconds: 601 } })) as CallToolResult;
    assert.equal(result.isError, true);
    assert.match((result.content[0] as { text: string }).text, /600/);
    assert.equal(h.calls.length, 0);
  });

  it('surfaces an API failure as an isError result carrying the code', async () => {
    const h = await harness([jsonResponse(404, { error: 'Request not found', code: 'request_not_found' })]);
    const result = (await h.client.callTool({ name: 'cuehuman_wait_for_request', arguments: { id: 'req_missing' } })) as CallToolResult;
    assert.equal(result.isError, true);
    const structured = result.structuredContent as Record<string, unknown>;
    assert.equal(structured.code, 'request_not_found');
    assert.equal(structured.http_status, 404);
    assert.equal(structured.retryable, false);
  });
});

describe('every tool reports API failures as results, never protocol errors', () => {
  it('cuehuman_get_request on a 401 returns isError with the code and a hint', async () => {
    const h = await harness([jsonResponse(401, { error: 'Invalid or inactive Agent API key.', code: 'unauthorized_key' })]);
    const result = (await h.client.callTool({ name: 'cuehuman_get_request', arguments: { id: 'req_1' } })) as CallToolResult;
    assert.equal(result.isError, true);
    const structured = result.structuredContent as Record<string, unknown>;
    assert.equal(structured.code, 'unauthorized_key');
    assert.match(String(structured.hint), /CUEHUMAN_API_KEY/);
    const text = result.content[0];
    assert.ok(text.type === 'text' && text.text.includes('unauthorized_key'));
  });

  it('a create without external_task_id is not retried; with one it is', async () => {
    const h1 = await harness([jsonResponse(500, { error: 'x', code: 'internal_error' })]);
    const r1 = (await h1.client.callTool({ name: 'cuehuman_create_request', arguments: { prompt: 'x', human: { email: 'a@b.co' } } })) as CallToolResult;
    assert.equal((r1.structuredContent as Record<string, unknown>).attempts, 1);
    const h2 = await harness([jsonResponse(500, { error: 'x', code: 'internal_error' }), jsonResponse(202, { request_id: 'req_2', status: 'pending' })]);
    const r2 = (await h2.client.callTool({ name: 'cuehuman_create_request', arguments: { prompt: 'x', human: { email: 'a@b.co' }, external_task_id: 'task_1' } })) as CallToolResult;
    assert.notEqual(r2.isError, true);
    assert.equal(parse(r2).request_id, 'req_2');
    assert.equal(((r2.structuredContent as Record<string, unknown>).meta as Record<string, unknown>).attempts, 2);
  });

  it('a missing API key is an isError result naming the variable, since no call could succeed', async () => {
    const h = await harness([], { apiKeyPresent: false });
    const result = (await h.client.callTool({ name: 'cuehuman_get_request', arguments: { id: 'req_1' } })) as CallToolResult;
    assert.equal(result.isError, true);
    assert.match(String((result.content[0] as { text: string }).text), /CUEHUMAN_API_KEY/);
  });
});
