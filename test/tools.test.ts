/**
 * The registered tool surface, driven through the real MCP protocol over an in-memory
 * transport with a stubbed API: what a host sees in tools/list, what each tool sends to the
 * API for valid arguments, what it refuses before any call, and what comes back.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, realpath, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { ListRootsRequestSchema, type CallToolResult } from '@modelcontextprotocol/sdk/types.js';
import { pathToFileURL } from 'node:url';
import { createApiClient } from '../src/api-client.js';
import { createServer } from '../src/index.js';
import { ERROR_CATALOGUE, MCP_INSTRUCTIONS, MCP_REFERENCE, MCP_TOOLS } from '../src/generated/schema.js';

type Json = Record<string, unknown>;
interface Captured { method: string; url: string; body: Json | undefined }

function jsonResponse(status: number, body: unknown, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', ...headers } });
}

async function harness(sequence: Array<Response | ((c: Captured) => Response)>, opts: { apiKeyPresent?: boolean; putFetch?: typeof fetch; uploadRoot?: string; clientRoots?: string[] } = {}) {
  const calls: Captured[] = [];
  const fetchImpl = (async (input: string | URL | Request, init?: RequestInit) => {
    const captured: Captured = { method: init?.method ?? 'GET', url: String(input), body: typeof init?.body === 'string' ? (JSON.parse(init.body) as Json) : undefined };
    calls.push(captured);
    const next = sequence.shift();
    if (next === undefined) throw new Error(`stub exhausted at ${captured.method} ${captured.url}`);
    return typeof next === 'function' ? next(captured) : next;
  }) as typeof fetch;
  const api = createApiClient({ apiKey: 'cue_test_x', baseUrl: 'https://example.test', userAgent: 'test', fetchImpl, sleep: async () => undefined, random: () => 0.5 });
  const server = createServer({ api, apiKeyPresent: opts.apiKeyPresent ?? true, fetchImpl: opts.putFetch, uploadRoot: opts.uploadRoot, sleep: async () => undefined });
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  await server.connect(serverTransport);
  const client = new Client({ name: 'tools-test', version: '0' }, opts.clientRoots ? { capabilities: { roots: { listChanged: true } } } : undefined);
  if (opts.clientRoots) {
    const roots = opts.clientRoots.map((dir) => ({ uri: pathToFileURL(dir).href, name: dir }));
    client.setRequestHandler(ListRootsRequestSchema, async () => ({ roots }));
  }
  await client.connect(clientTransport);
  return { client, calls };
}

describe('tools/list: what a host sees', () => {
  it('lists every generated tool with a title, four annotation hints, an input schema and an output schema', async () => {
    const h = await harness([]);
    const { tools } = await h.client.listTools();
    assert.equal(tools.length, MCP_TOOLS.length);
    for (const tool of tools) {
      assert.ok(tool.title, `${tool.name} has no title`);
      assert.ok(tool.description && tool.description.length > 20, `${tool.name} has no description`);
      const a = tool.annotations as Record<string, unknown> | undefined;
      for (const hint of ['readOnlyHint', 'destructiveHint', 'idempotentHint', 'openWorldHint']) {
        assert.equal(typeof a?.[hint], 'boolean', `${tool.name} lacks ${hint}`);
      }
      assert.equal(tool.inputSchema.type, 'object');
      assert.ok(tool.outputSchema, `${tool.name} has no outputSchema`);
    }
  });

  it('derives the wire input schema from the same shape the generated JSON declares', async () => {
    const h = await harness([]);
    const { tools } = await h.client.listTools();
    for (const wire of tools) {
      const generated = MCP_TOOLS.find((t) => t.name === wire.name)!;
      assert.deepEqual(Object.keys(wire.inputSchema.properties ?? {}).sort(), Object.keys(generated.inputSchema.properties).sort(), `${wire.name}: property names differ`);
      assert.deepEqual([...(wire.inputSchema.required ?? [])].sort(), [...(generated.inputSchema.required ?? [])].sort(), `${wire.name}: required differs`);
      assert.equal((wire.inputSchema as Json).additionalProperties, false, `${wire.name}: wire schema must be closed`);
    }
  });

  it('marks the destructive and outreach tools so a host can gate them', async () => {
    const h = await harness([]);
    const { tools } = await h.client.listTools();
    const hints = (name: string) => tools.find((t) => t.name === name)!.annotations as Record<string, boolean>;
    assert.equal(hints('cuehuman_cancel_request').destructiveHint, true);
    assert.equal(hints('cuehuman_delete_human').destructiveHint, true);
    assert.equal(hints('cuehuman_upload_attachment').destructiveHint, false);
    assert.equal(hints('cuehuman_upload_attachment').openWorldHint, false);
    assert.equal(hints('cuehuman_create_request').openWorldHint, true);
    assert.equal(hints('cuehuman_get_request').readOnlyHint, true);
    assert.equal(hints('cuehuman_wait_for_request').readOnlyHint, true);
    assert.equal(hints('cuehuman_list_humans').destructiveHint, false);
  });
});

describe('tools/call: what each tool sends to the API', () => {
  const cases: Array<{ tool: string; args: Json; method: string; path: string; body?: Json }> = [
    { tool: 'cuehuman_list_requests', args: { status: 'pending,notified', limit: 5 }, method: 'GET', path: '/v1/requests?status=pending%2Cnotified&limit=5' },
    { tool: 'cuehuman_create_request', args: { prompt: 'Approve?', human: { email: 'a@b.co' }, external_task_id: 'task_1' }, method: 'POST', path: '/v1/requests', body: { prompt: 'Approve?', human: { email: 'a@b.co' }, external_task_id: 'task_1' } },
    { tool: 'cuehuman_get_request', args: { id: 'task_1' }, method: 'GET', path: '/v1/requests/task_1' },
    { tool: 'cuehuman_get_receipt', args: { id: 'task_1' }, method: 'GET', path: '/v1/requests/task_1/receipt' },
    { tool: 'cuehuman_reissue_request', args: { id: 'req_000000000000000000001', prompt: 'Again' }, method: 'POST', path: '/v1/requests/req_000000000000000000001/reissue', body: { prompt: 'Again' } },
    { tool: 'cuehuman_nudge_request', args: { id: 'task_1' }, method: 'POST', path: '/v1/requests/task_1/nudge', body: {} },
    { tool: 'cuehuman_cancel_request', args: { id: 'task_1', reason: 'Done elsewhere' }, method: 'POST', path: '/v1/requests/task_1/cancel', body: { reason: 'Done elsewhere' } },
    { tool: 'cuehuman_list_humans', args: { email: 'jane+tag@example.com' }, method: 'GET', path: '/v1/humans?email=jane%2Btag%40example.com' },
    { tool: 'cuehuman_create_human', args: { external_human_id: 'acct-1', contacts: [{ channel: 'email', value: 'a@b.co' }] }, method: 'POST', path: '/v1/humans', body: { external_human_id: 'acct-1', contacts: [{ channel: 'email', value: 'a@b.co' }] } },
    { tool: 'cuehuman_get_human', args: { id: 'acct-1' }, method: 'GET', path: '/v1/humans/acct-1' },
    { tool: 'cuehuman_update_human', args: { id: 'hum_000000000000000000001', display_name: 'Jane' }, method: 'PATCH', path: '/v1/humans/hum_000000000000000000001', body: { display_name: 'Jane' } },
    { tool: 'cuehuman_delete_human', args: { id: 'hum_000000000000000000001' }, method: 'DELETE', path: '/v1/humans/hum_000000000000000000001' },
    { tool: 'cuehuman_add_contact', args: { id: 'hum_000000000000000000001', channel: 'email', value: 'b@c.co' }, method: 'POST', path: '/v1/humans/hum_000000000000000000001/contacts', body: { channel: 'email', value: 'b@c.co' } },
    { tool: 'cuehuman_remove_contact', args: { id: 'hum_000000000000000000001', contact_id: 'con_000000000000000000001' }, method: 'DELETE', path: '/v1/humans/hum_000000000000000000001/contacts/con_000000000000000000001' },
    { tool: 'cuehuman_suppress_contact', args: { id: 'hum_000000000000000000001', contact_id: 'con_000000000000000000001', reason: 'opt_out' }, method: 'POST', path: '/v1/humans/hum_000000000000000000001/suppressions', body: { contact_id: 'con_000000000000000000001', reason: 'opt_out' } },
    { tool: 'cuehuman_reverse_suppression', args: { id: 'hum_000000000000000000001', contact_id: 'con_000000000000000000001' }, method: 'DELETE', path: '/v1/humans/hum_000000000000000000001/suppressions/con_000000000000000000001' },
    { tool: 'cuehuman_list_webhooks', args: { is_active: true }, method: 'GET', path: '/v1/webhooks?is_active=true' },
    { tool: 'cuehuman_get_webhook', args: { name: 'my-webhook' }, method: 'GET', path: '/v1/webhooks/my-webhook' },
    { tool: 'cuehuman_get_organization', args: {}, method: 'GET', path: '/v1/organization' },
    { tool: 'cuehuman_list_templates', args: {}, method: 'GET', path: '/v1/templates' },
    { tool: 'cuehuman_get_template', args: { id: 'sms.request.decision' }, method: 'GET', path: '/v1/templates/sms.request.decision' },
  ];

  for (const c of cases) {
    it(`${c.tool} → ${c.method} ${c.path}`, async () => {
      const h = await harness([jsonResponse(200, { ok: true })]);
      const result = (await h.client.callTool({ name: c.tool, arguments: c.args })) as CallToolResult;
      assert.notEqual(result.isError, true, JSON.stringify(result.content));
      assert.equal(h.calls.length, 1);
      assert.equal(h.calls[0].method, c.method);
      assert.equal(h.calls[0].url, `https://example.test${c.path}`);
      assert.deepEqual(h.calls[0].body, c.body);
    });
  }

  it('refuses an invalid argument before any call is made, as an isError result naming it', async () => {
    // McpServer reports validation failures inside the result (isError) so the model can read
    // and correct them, and never reaches the handler - so no HTTP request is made.
    const h = await harness([]);
    const refused = async (args: Json, pattern: RegExp) => {
      const result = (await h.client.callTool({ name: args.prompt === undefined && args.human === undefined ? 'cuehuman_list_requests' : 'cuehuman_create_request', arguments: args })) as CallToolResult;
      assert.equal(result.isError, true, JSON.stringify(result));
      assert.match((result.content[0] as { text: string }).text, pattern);
    };
    await refused({ human_id: 'x' }, /human_id/);
    await refused({ prompt: '', human: { email: 'a@b.co' } }, /prompt|Too small/);
    await refused({ prompt: 'x', human: { email: 'a@b.co' }, type: 'file', schema: { options: ['A'] } }, /"file" variant/);
    assert.equal(h.calls.length, 0);
  });
});

describe('tools/call: what comes back', () => {
  it('returns structuredContent with the record and a meta block lifted from the headers', async () => {
    const h = await harness([jsonResponse(202, { request_id: 'req_1', status: 'pending' }, { 'x-ratelimit-limit': '30', 'x-ratelimit-remaining': '29', 'x-ratelimit-reset': '1790000000', 'x-quota-limit': '1000', 'x-quota-remaining': '915', 'x-quota-reset': '1790000000' })]);
    const result = (await h.client.callTool({ name: 'cuehuman_create_request', arguments: { prompt: 'x', human: { email: 'a@b.co' } } })) as CallToolResult;
    const s = result.structuredContent as Json;
    assert.equal(s.request_id, 'req_1');
    const meta = s.meta as Json;
    assert.equal(meta.http_status, 202);
    assert.deepEqual(meta.rate_limit, { limit: 30, remaining: 29, reset_at: new Date(1790000000 * 1000).toISOString() });
    assert.deepEqual(meta.quota, { limit: 1000, remaining: 915, reset_at: new Date(1790000000 * 1000).toISOString() });
    const text = result.content[0];
    assert.ok(text.type === 'text' && text.text === JSON.stringify({ request_id: 'req_1', status: 'pending' }), 'compact JSON text, not pretty-printed');
  });

  it('says so in the text when the API replayed an existing request', async () => {
    const h = await harness([jsonResponse(200, { request_id: 'req_1', status: 'notified' }, { 'idempotent-replay': 'true' })]);
    const result = (await h.client.callTool({ name: 'cuehuman_create_request', arguments: { prompt: 'changed', human: { email: 'a@b.co' }, external_task_id: 'task_1' } })) as CallToolResult;
    const text = result.content[0];
    assert.ok(text.type === 'text' && text.text.startsWith('Idempotent replay:'));
    assert.equal(((result.structuredContent as Json).meta as Json).idempotent_replay, true);
  });

  it('renders a list as one line per item plus the pagination line', async () => {
    const h = await harness([jsonResponse(200, {
      requests: [
        { request_id: 'req_1', status: 'notified', external_task_id: 'task_1', expires_at: '2026-10-06T00:00:00.000Z' },
        { request_id: 'req_2', status: 'completed', external_task_id: null, expires_at: '2026-10-07T00:00:00.000Z' },
      ],
      pagination: { limit: 10, cursor: null, next_cursor: 'req_2', has_more: true },
    })]);
    const result = (await h.client.callTool({ name: 'cuehuman_list_requests', arguments: {} })) as CallToolResult;
    const text = result.content[0];
    assert.ok(text.type === 'text');
    assert.deepEqual(text.text.split('\n'), [
      'req_1 | notified | task_1 | expires 2026-10-06T00:00:00.000Z',
      'req_2 | completed | - | expires 2026-10-07T00:00:00.000Z',
      '2 requests; next_cursor req_2',
    ]);
    assert.equal(((result.structuredContent as Json).requests as Json[]).length, 2);
  });

  it('reports an API failure as an isError result with the code, never a protocol error', async () => {
    const h = await harness([jsonResponse(409, { error: 'exists', code: 'external_task_id_conflict', details: { request_id: 'req_9', status: 'completed' } })]);
    const result = (await h.client.callTool({ name: 'cuehuman_create_request', arguments: { prompt: 'x', human: { email: 'a@b.co' }, external_task_id: 'task_1' } })) as CallToolResult;
    assert.equal(result.isError, true);
    const s = result.structuredContent as Json;
    assert.equal(s.code, 'external_task_id_conflict');
    assert.equal(s.retryable, false);
    assert.match(String(s.hint), /details\.request_id/);
  });

  it('answers every call with a configuration error when no API key is set', async () => {
    const h = await harness([], { apiKeyPresent: false });
    const result = (await h.client.callTool({ name: 'cuehuman_get_request', arguments: { id: 'req_1' } })) as CallToolResult;
    assert.equal(result.isError, true);
    assert.equal((result.structuredContent as Json).code, 'missing_api_key');
    assert.equal(h.calls.length, 0);
  });

  it('returns the reference text for each topic without calling the API', async () => {
    const h = await harness([]);
    for (const topic of Object.keys(MCP_REFERENCE) as Array<keyof typeof MCP_REFERENCE>) {
      const result = (await h.client.callTool({ name: 'cuehuman_get_reference', arguments: { topic } })) as CallToolResult;
      assert.notEqual(result.isError, true);
      assert.deepEqual(result.structuredContent, { topic, text: MCP_REFERENCE[topic] });
      assert.equal((result.content as Array<{ text: string }>)[0].text, MCP_REFERENCE[topic]);
    }
    assert.equal(h.calls.length, 0);
  });

  it('refuses a download folder outside the roots as a tool error, before reading the request', async () => {
    const dir = await realpath(await mkdtemp(join(tmpdir(), 'cuehuman-mcp-dl-')));
    const elsewhere = await realpath(await mkdtemp(join(tmpdir(), 'cuehuman-mcp-dl-out-')));
    const h = await harness([], { uploadRoot: dir });
    const result = (await h.client.callTool({ name: 'cuehuman_download_files', arguments: { id: 'req_1', directory: elsewhere } })) as CallToolResult;
    assert.equal(result.isError, true);
    assert.equal((result.structuredContent as Json).code, 'download_path_refused');
    assert.equal(h.calls.length, 0);
  });

  describe('cuehuman_upload_attachment', () => {
    const presignStub = (c: Captured) => {
      assert.deepEqual(c.body, { purpose: 'request_attachment', files: [{ name: 'invoice.pdf', content_type: 'application/pdf', size_bytes: 13 }] });
      return jsonResponse(200, { uploads: [{ id: 'att_000000000000000000001', name: 'invoice.pdf', upload_url: 'https://s3.example/signed' }] });
    };
    const putRecorder = () => {
      const puts: Array<{ url: string; length: number; contentType: string }> = [];
      const putFetch = (async (input: string | URL | Request, init?: RequestInit) => {
        puts.push({ url: String(input), length: (init?.body as Uint8Array).byteLength, contentType: (init?.headers as Record<string, string>)['Content-Type'] });
        return new Response('', { status: 200 });
      }) as typeof fetch;
      return { puts, putFetch };
    };
    const tempFile = async () => {
      const dir = await realpath(await mkdtemp(join(tmpdir(), 'cuehuman-mcp-')));
      const file = join(dir, 'invoice.pdf');
      await writeFile(file, Buffer.from('%PDF-1.4 test'));
      return { dir, file };
    };

    it('inside CUEHUMAN_UPLOAD_ROOT: presigns with the measured size, PUTs the bytes, returns the handle', async () => {
      const { dir, file } = await tempFile();
      const { puts, putFetch } = putRecorder();
      const h = await harness([presignStub], { putFetch, uploadRoot: dir });
      const result = (await h.client.callTool({ name: 'cuehuman_upload_attachment', arguments: { file_paths: [file] } })) as CallToolResult;
      assert.notEqual(result.isError, true, JSON.stringify(result.content));
      assert.deepEqual(puts, [{ url: 'https://s3.example/signed', length: 13, contentType: 'application/pdf' }]);
      assert.deepEqual((result.structuredContent as Json).uploaded, [{ id: 'att_000000000000000000001', name: 'invoice.pdf', content_type: 'application/pdf', size_bytes: 13 }]);
    });

    it('inside a root the client declares, with no env root configured', async () => {
      const { dir, file } = await tempFile();
      const { puts, putFetch } = putRecorder();
      const h = await harness([presignStub], { putFetch, clientRoots: [dir] });
      const result = (await h.client.callTool({ name: 'cuehuman_upload_attachment', arguments: { file_paths: [file] } })) as CallToolResult;
      assert.notEqual(result.isError, true, JSON.stringify(result.content));
      assert.equal(puts.length, 1);
    });

    it('refuses every path when neither the client nor the environment declares a root, before any call', async () => {
      const { file } = await tempFile();
      const h = await harness([]);
      const result = (await h.client.callTool({ name: 'cuehuman_upload_attachment', arguments: { file_paths: [file] } })) as CallToolResult;
      assert.equal(result.isError, true);
      assert.equal((result.structuredContent as Json).code, 'upload_path_refused');
      assert.match((result.content[0] as { text: string }).text, /CUEHUMAN_UPLOAD_ROOT/);
      assert.equal(h.calls.length, 0);
    });

    it('refuses a file outside the declared root and a credential-shaped file inside it', async () => {
      const { dir, file } = await tempFile();
      const other = await realpath(await mkdtemp(join(tmpdir(), 'cuehuman-other-')));
      const keyFile = join(dir, 'deploy.key');
      await writeFile(keyFile, 'k');
      const h = await harness([], { uploadRoot: other });
      const r1 = (await h.client.callTool({ name: 'cuehuman_upload_attachment', arguments: { file_paths: [file] } })) as CallToolResult;
      assert.match((r1.content[0] as { text: string }).text, /outside every upload root/);
      const h2 = await harness([], { uploadRoot: dir });
      const r2 = (await h2.client.callTool({ name: 'cuehuman_upload_attachment', arguments: { file_paths: [keyFile] } })) as CallToolResult;
      assert.match((r2.content[0] as { text: string }).text, /credential/);
      assert.equal(h.calls.length + h2.calls.length, 0);
    });

    it('reports a partial failure with the handles that landed', async () => {
      const dir = await realpath(await mkdtemp(join(tmpdir(), 'cuehuman-mcp-')));
      await writeFile(join(dir, 'a.pdf'), '%PDF-a');
      await writeFile(join(dir, 'b.pdf'), '%PDF-b');
      const putFetch = (async (input: string | URL | Request) => (String(input).endsWith('/b') ? new Response('', { status: 500 }) : new Response('', { status: 200 }))) as typeof fetch;
      const h = await harness([jsonResponse(200, { uploads: [
        { id: 'att_000000000000000000001', name: 'a.pdf', upload_url: 'https://s3.example/a' },
        { id: 'att_000000000000000000002', name: 'b.pdf', upload_url: 'https://s3.example/b' },
      ] })], { putFetch, uploadRoot: dir });
      const result = (await h.client.callTool({ name: 'cuehuman_upload_attachment', arguments: { file_paths: [join(dir, 'a.pdf'), join(dir, 'b.pdf')] } })) as CallToolResult;
      assert.equal(result.isError, true);
      const s = result.structuredContent as Json;
      assert.deepEqual((s.uploaded as Json[]).map((u) => u.id), ['att_000000000000000000001']);
      assert.equal((s.failed as Json).http_status, 500);
      assert.equal(s.retryable, true);
      assert.match((result.content[0] as { text: string }).text, /1 of 2 file\(s\) landed/);
    });
  });
});

describe('orientation and resources', () => {
  it('hands the host instructions at initialize', async () => {
    const h = await harness([]);
    const instructions = h.client.getInstructions();
    assert.equal(instructions, MCP_INSTRUCTIONS);
    assert.match(String(instructions), /cuehuman_create_request/);
    assert.match(String(instructions), /Branch on `code`/);
  });

  it('serves the error catalogue as its one resource', async () => {
    const h = await harness([]);
    const { resources } = await h.client.listResources();
    assert.deepEqual(resources.map((r) => r.uri), ['cuehuman://errors']);
    const errors = await h.client.readResource({ uri: 'cuehuman://errors' });
    const rows = JSON.parse((errors.contents[0] as { text: string }).text) as Array<{ code: string; http_status: number }>;
    assert.equal(rows.length, ERROR_CATALOGUE.length);
    assert.ok(rows.some((r) => r.code === 'external_task_id_conflict' && r.http_status === 409));
    assert.ok(rows.some((r) => r.code === 'quota_exceeded' && r.http_status === 429));
  });
});
