/**
 * Tool registration and handlers, independent of any transport.
 *
 * Everything an MCP host can call lives here, registered on the SDK's McpServer from the
 * generated definitions in ./generated/schema.ts: the zod shape validates arguments before a
 * handler runs (audit M-7), the title and annotations tell a host what may run unattended
 * (M-9), and every result carries structuredContent with a `meta` block lifted from the
 * response headers (M-8, M-10). Handlers build paths, queries and bodies from the VALIDATED
 * arguments, never by forwarding whatever arrived.
 *
 * This module is the seam a hosted Streamable HTTP endpoint would import (audit M-17); it
 * must not touch process state or a transport.
 */
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { ErrorCode, McpError, type CallToolResult, type ServerNotification, type ServerRequest } from '@modelcontextprotocol/sdk/types.js';
import type { RequestHandlerExtra } from '@modelcontextprotocol/sdk/shared/protocol.js';
import { ERROR_CATALOGUE, MCP_REFERENCE, MCP_TOOLS } from './generated/schema.js';
import { RootsListChangedNotificationSchema } from '@modelcontextprotocol/sdk/types.js';
import { UploadPathError, normalizeRoots, uploadAttachments as performUpload } from './upload.js';
import { DownloadPathError, downloadFiles as performDownload, type DownloadSource } from './download.js';
import { MCP_TOOL_SHAPES } from './generated/shapes.js';
import { ApiFailure, toMeta, type ApiCallOptions, type ApiClient, type ApiResponse, type ToolMeta } from './api-client.js';
import { toFailureResult } from './failure.js';

export interface ToolDeps {
  api: ApiClient;
  apiKeyPresent: boolean;
  /** For the S3 PUT in the upload tool and the file reads in the download tool; the API client has its own. */
  fetchImpl?: typeof fetch;
  /** CUEHUMAN_UPLOAD_ROOT: the fallback boundary for uploads and downloads when the client declares no roots. */
  uploadRoot?: string;
  sleep?: (ms: number, signal?: AbortSignal) => Promise<void>;
  now?: () => number;
  random?: () => number;
}

type Args = Record<string, unknown>;
type Query = Record<string, string | number | boolean | undefined>;
type Extra = RequestHandlerExtra<ServerRequest, ServerNotification>;
type Json = Record<string, unknown>;

interface HandlerContext {
  api: ApiClient;
  call: (path: string, options?: ApiCallOptions) => Promise<CallToolResult>;
  fetchImpl: typeof fetch;
  /** Absolute real paths files may be uploaded from and saved in, resolved per call from client roots or the env root. */
  uploadRoots: () => Promise<readonly string[]>;
  sleep: (ms: number, signal?: AbortSignal) => Promise<void>;
  now: () => number;
  random: () => number;
}

type Handler = (args: Args, extra: Extra, ctx: HandlerContext) => Promise<CallToolResult>;

export const MISSING_KEY_MESSAGE =
  'CUEHUMAN_API_KEY environment variable is not set. Please provide your CueHuman API key (cue_live_... or cue_test_...).';

/** Wait-tool budget: default 120 s, hard cap 600 s (audit M-5). */
export const WAIT_DEFAULT_SECONDS = 120;
export const WAIT_MAX_SECONDS = 600;
/** One long-poll per iteration; the API holds at most 25 s. */
const LONG_POLL_SECONDS = 25;
/** The longest `attachments[].name` a request takes (the contract's `maxLength`). */
const ATTACHMENT_NAME_MAX_LENGTH = 100;

const seg = encodeURIComponent;
const str = (v: unknown): string => (typeof v === 'string' ? v : String(v ?? ''));
const hasExternalTaskId = (a: Args): boolean => typeof a.external_task_id === 'string' && a.external_task_id.length > 0;

// ---------------------------------------------------------------------------
// Result rendering
// ---------------------------------------------------------------------------

function listLine(item: Json): string | undefined {
  if (typeof item.request_id === 'string') {
    return `${item.request_id} | ${str(item.status)} | ${str(item.external_task_id) || '-'} | expires ${str(item.expires_at)}`;
  }
  if (typeof item.id === 'string' && Array.isArray(item.contacts)) {
    return `${item.id} | ${str(item.display_name) || '-'} | ${str(item.external_human_id) || '-'} | ${item.contacts.length} contact(s)`;
  }
  if (typeof item.name === 'string' && typeof item.webhook_url === 'string') {
    const events = Array.isArray(item.events) ? item.events.length : 0;
    return `${item.name} | ${item.is_active ? 'active' : 'inactive'} | ${events} event(s)`;
  }
  return undefined;
}

/** Compact text: one line per list item plus the pagination line; otherwise the object as compact JSON. */
export function compactText(data: Json): string {
  const listKey = ['requests', 'humans', 'webhooks'].find((k) => Array.isArray(data[k]));
  if (listKey) {
    const items = data[listKey] as Json[];
    const lines = items.map((item) => listLine(item) ?? JSON.stringify(item));
    const pagination = data.pagination as Json | undefined;
    if (pagination) {
      lines.push(`${items.length} ${listKey}${pagination.has_more ? `; next_cursor ${str(pagination.next_cursor)}` : ''}`);
    }
    return lines.length > 0 ? lines.join('\n') : `No ${listKey}.`;
  }
  return JSON.stringify(data);
}

function successResult(res: ApiResponse<Json>): CallToolResult {
  const meta = toMeta(res);
  const lines: string[] = [];
  if (meta.idempotent_replay) {
    lines.push('Idempotent replay: the existing request for this external_task_id was returned and the payload you sent was NOT applied.');
  }
  if (meta.health_warning) lines.push(`Health warning: ${meta.health_warning}.`);
  lines.push(compactText(res.data));
  return { content: [{ type: 'text', text: lines.join('\n') }], structuredContent: { ...res.data, meta } };
}

function structuredResult(data: Json, text: string, meta?: ToolMeta): CallToolResult {
  return { content: [{ type: 'text', text }], structuredContent: meta ? { ...data, meta } : data };
}

// ---------------------------------------------------------------------------
// Composite tools
// ---------------------------------------------------------------------------

/**
 * Long-polls one request until a human answers, it expires, it is canceled, or the budget ends.
 *
 * Each iteration is a single GET ?wait=25 under its own deadline. Progress is reported on every
 * iteration when the client supplied a progressToken, so a host that extends its deadline on
 * activity keeps the call alive; the host's cancellation signal stops the loop at once, so an
 * abandoned call never keeps holding one of the organization's 10 long-poll slots. When every
 * slot is taken the tool backs off a few seconds and continues rather than failing (audit M-5).
 */
async function waitForRequest(args: Args, extra: Extra, ctx: HandlerContext): Promise<CallToolResult> {
  const id = str(args.id);
  const budgetSeconds = typeof args.timeout_seconds === 'number' ? args.timeout_seconds : WAIT_DEFAULT_SECONDS;
  const startedAt = ctx.now();
  const elapsed = () => (ctx.now() - startedAt) / 1000;
  const progressToken = extra._meta?.progressToken;
  const notify = async (message: string) => {
    if (progressToken === undefined) return;
    await extra.sendNotification({
      method: 'notifications/progress',
      params: { progressToken, progress: Math.min(Math.round(elapsed()), budgetSeconds), total: budgetSeconds, message },
    });
  };

  let polls = 0;
  let last: Json | undefined;
  let lastMeta: ToolMeta | undefined;
  const finish = (outcome: string, hint?: string): CallToolResult => {
    const data: Json = { outcome, request: last ?? null, waited_seconds: Math.round(elapsed()), polls, ...(hint ? { hint } : {}) };
    const summary = last ? compactText(last) : 'no record observed';
    return structuredResult(data, `${outcome} after ${Math.round(elapsed())}s (${polls} poll${polls === 1 ? '' : 's'})${hint ? `. ${hint}` : ''}\n${summary}`, lastMeta);
  };

  for (;;) {
    const remaining = budgetSeconds - elapsed();
    // The hold ends 2 s before the time left, and the call's limit is the hold plus 10 s, so
    // the API always answers inside the limit: a hold equal to the limit ended in `timeout`.
    const hold = Math.min(LONG_POLL_SECONDS, Math.floor(remaining - 2));
    // Too little time left to hold: one plain read, so even a 1-second wait sees the request.
    // Once one read has been made, the time is up.
    if (hold < 1 && polls > 0) break;

    let res: ApiResponse<Json>;
    try {
      res = await ctx.api.request<Json>(
        `/v1/requests/${seg(id)}`,
        hold >= 1
          ? { query: { wait: hold }, deadlineMs: hold * 1000 + 10_000, budgetMs: hold * 1000 + 10_000, signal: extra.signal }
          : { signal: extra.signal }
      );
    } catch (err: unknown) {
      if (err instanceof ApiFailure && err.code === 'max_concurrent_polls_exceeded' && !extra.signal.aborted) {
        const backoffMs = Math.round(2000 + ctx.random() * 3000);
        if (backoffMs / 1000 + 1 > budgetSeconds - elapsed()) {
          return finish('timed_out', 'Every long-poll slot was busy for the whole budget; retry shortly or configure a webhook.');
        }
        await notify(`All long-poll slots busy; retrying in ${Math.round(backoffMs / 1000)}s`);
        await ctx.sleep(backoffMs, extra.signal).catch(() => undefined);
        continue;
      }
      throw err;
    }

    polls += 1;
    last = res.data;
    lastMeta = toMeta(res);
    const status = str(last.status);
    if (status === 'completed' || status === 'human_submitted') return finish('completed');
    if (status === 'expired' || status === 'canceled') return finish(status);
    await notify(`Request is ${status || 'pending'} after ${Math.round(elapsed())}s`);
  }

  const status = str(last?.status) || 'unknown';
  return finish('timed_out', `The request is still ${status}. Call cuehuman_wait_for_request again, or configure a webhook in the Developer Portal to be notified instead of polling.`);
}

/**
 * The upload tool: presign + PUT via ./upload.ts, bounded by the client's roots or
 * CUEHUMAN_UPLOAD_ROOT. A partial failure is an isError result that still lists every attachment ID
 * that landed, so the retry is one file rather than the whole batch.
 */
async function uploadAttachments(args: Args, extra: Extra, ctx: HandlerContext): Promise<CallToolResult> {
  const filePaths = args.file_paths as string[];
  const contentTypeOverride = typeof args.content_type === 'string' ? args.content_type : undefined;
  const roots = await ctx.uploadRoots();
  const outcome = await performUpload(filePaths, contentTypeOverride, { api: ctx.api, fetchImpl: ctx.fetchImpl, roots, signal: extra.signal });
  // Every file is listed with its name: an agent copies the example, and an attachment sent
  // without a name is titled `attachment`. A name on a request holds 100 characters, fewer
  // than a file name can have, so a longer one is cut to fit and the example stays valid.
  const attachmentList = outcome.uploaded
    .map((u) => `{"id": ${JSON.stringify(u.id)}, "name": ${JSON.stringify([...u.name].slice(0, ATTACHMENT_NAME_MAX_LENGTH).join(''))}}`)
    .join(', ');
  const next_step =
    `Pass these as attachments when creating a request: {"attachments": [${attachmentList}]}. ` +
    'Send `name` with each attachment ID: an attachment sent without one is titled `attachment`.';
  const lines = outcome.uploaded.map((u) => `${u.id} | ${u.name} | ${u.content_type} | ${u.size_bytes} bytes`);
  if (outcome.failed) {
    lines.push(`FAILED ${outcome.failed.path}: HTTP ${outcome.failed.http_status} ${outcome.failed.detail}`.trim());
    lines.push(`${outcome.uploaded.length} of ${filePaths.length} file(s) landed; their attachment IDs are valid. Retry only the failed file.`);
    return { isError: true, content: [{ type: 'text', text: lines.join('\n') }], structuredContent: { uploaded: outcome.uploaded, failed: outcome.failed, code: 'upload_failed', retryable: outcome.failed.http_status === 0 || outcome.failed.http_status >= 500 } };
  }
  return structuredResult({ uploaded: outcome.uploaded, next_step }, `${lines.join('\n')}\n${next_step}`, outcome.meta);
}

/**
 * The download tool: one read of the request, then each file fetched from its download link
 * and saved via ./download.ts, bounded by the same roots as an upload. A file that was not
 * saved is listed with its reason and does not make the call an error.
 */
async function downloadRequestFiles(args: Args, extra: Extra, ctx: HandlerContext): Promise<CallToolResult> {
  const source: DownloadSource = args.source === 'attachments' ? 'attachments' : 'result';
  const roots = await ctx.uploadRoots();
  const outcome = await performDownload(str(args.id), str(args.directory), source, { api: ctx.api, fetchImpl: ctx.fetchImpl, roots, signal: extra.signal });
  const lines = [
    ...outcome.saved.map((f) => `saved ${f.path} | ${f.content_type} | ${f.size_bytes} bytes`),
    ...outcome.not_saved.map((f) => `NOT SAVED ${f.name}: ${f.reason}`),
  ];
  if (lines.length === 0) lines.push(`The request (${outcome.status}) has no ${source === 'attachments' ? 'attachments' : 'result files'} to save.`);
  return structuredResult({ status: outcome.status, saved: outcome.saved, not_saved: outcome.not_saved }, lines.join('\n'), outcome.meta);
}

/** The reference tool: text built at generation time, returned as it is. It calls no API. */
async function getReference(args: Args): Promise<CallToolResult> {
  const topic = str(args.topic) as keyof typeof MCP_REFERENCE;
  const text = MCP_REFERENCE[topic];
  return structuredResult({ topic, text }, text);
}

// ---------------------------------------------------------------------------
// Handlers, one per tool. Paths, queries and bodies are built from validated arguments.
// ---------------------------------------------------------------------------

const HANDLERS: Record<string, Handler> = {
  cuehuman_list_requests: (a, x, c) => c.call('/v1/requests', { query: a as Query, signal: x.signal }),
  // A create carrying external_task_id replays idempotently, so a retry cannot contact the
  // human twice; without one a retry would create a second request, so none is attempted.
  cuehuman_create_request: (a, x, c) => c.call('/v1/requests', { method: 'POST', body: a, idempotent: hasExternalTaskId(a), signal: x.signal }),
  cuehuman_get_request: (a, x, c) => c.call(`/v1/requests/${seg(str(a.id))}`, { signal: x.signal }),
  cuehuman_get_receipt: (a, x, c) => c.call(`/v1/requests/${seg(str(a.id))}/receipt`, { signal: x.signal }),
  cuehuman_wait_for_request: waitForRequest,
  cuehuman_reissue_request: ({ id, ...body }, x, c) => c.call(`/v1/requests/${seg(str(id))}/reissue`, { method: 'POST', body, idempotent: hasExternalTaskId(body), signal: x.signal }),
  cuehuman_nudge_request: ({ id, ...body }, x, c) => c.call(`/v1/requests/${seg(str(id))}/nudge`, { method: 'POST', body, signal: x.signal }),
  // Cancel is idempotent at the API: a second cancel returns the same tombstone (200), never a re-scrub.
  cuehuman_cancel_request: ({ id, ...body }, x, c) => c.call(`/v1/requests/${seg(str(id))}/cancel`, { method: 'POST', body, idempotent: true, signal: x.signal }),
  cuehuman_list_humans: (a, x, c) => c.call('/v1/humans', { query: a as Query, signal: x.signal }),
  cuehuman_create_human: (a, x, c) => c.call('/v1/humans', { method: 'POST', body: a, signal: x.signal }),
  cuehuman_get_human: (a, x, c) => c.call(`/v1/humans/${seg(str(a.id))}`, { signal: x.signal }),
  cuehuman_update_human: ({ id, ...body }, x, c) => c.call(`/v1/humans/${seg(str(id))}`, { method: 'PATCH', body, signal: x.signal }),
  cuehuman_delete_human: (a, x, c) => c.call(`/v1/humans/${seg(str(a.id))}`, { method: 'DELETE', signal: x.signal }),
  // Attaching an address already on this human returns the existing contact, so a retry is safe.
  cuehuman_add_contact: ({ id, ...body }, x, c) => c.call(`/v1/humans/${seg(str(id))}/contacts`, { method: 'POST', body, idempotent: true, signal: x.signal }),
  cuehuman_remove_contact: (a, x, c) => c.call(`/v1/humans/${seg(str(a.id))}/contacts/${seg(str(a.contact_id))}`, { method: 'DELETE', signal: x.signal }),
  cuehuman_suppress_contact: ({ id, ...body }, x, c) => c.call(`/v1/humans/${seg(str(id))}/suppressions`, { method: 'POST', body, idempotent: true, signal: x.signal }),
  cuehuman_reverse_suppression: (a, x, c) => c.call(`/v1/humans/${seg(str(a.id))}/suppressions/${seg(str(a.contact_id))}`, { method: 'DELETE', signal: x.signal }),
  cuehuman_list_webhooks: (a, x, c) => c.call('/v1/webhooks', { query: a as Query, signal: x.signal }),
  cuehuman_get_webhook: (a, x, c) => c.call(`/v1/webhooks/${seg(str(a.name))}`, { signal: x.signal }),
  cuehuman_get_organization: (_a, x, c) => c.call('/v1/organization', { signal: x.signal }),
  cuehuman_list_templates: (_a, x, c) => c.call('/v1/templates', { signal: x.signal }),
  cuehuman_get_template: (a, x, c) => c.call(`/v1/templates/${seg(str(a.id))}`, { signal: x.signal }),
  cuehuman_upload_attachment: uploadAttachments,
  cuehuman_download_files: downloadRequestFiles,
  cuehuman_get_reference: getReference,
};

/** Registers every generated tool on the server. Throws at startup if a tool has no handler. */
export function registerCueHumanTools(server: McpServer, deps: ToolDeps): void {
  // Client roots, fetched once per session and refreshed when the client says they changed.
  // A client that declares the roots capability bounds uploads and downloads with them; otherwise the env root.
  let clientRoots: readonly string[] | undefined;
  server.server.setNotificationHandler(RootsListChangedNotificationSchema, async () => {
    clientRoots = undefined;
  });
  const resolveUploadRoots = async (): Promise<readonly string[]> => {
    if (clientRoots === undefined) {
      const declaresRoots = Boolean(server.server.getClientCapabilities()?.roots);
      if (declaresRoots) {
        try {
          const result = await server.server.listRoots();
          clientRoots = result.roots.map((r) => r.uri);
        } catch {
          clientRoots = [];
        }
      } else {
        clientRoots = [];
      }
    }
    return normalizeRoots(clientRoots, deps.uploadRoot);
  };

  const ctx: HandlerContext = {
    api: deps.api,
    call: async (path, options) => successResult(await deps.api.request<Json>(path, options)),
    fetchImpl: deps.fetchImpl ?? fetch,
    uploadRoots: () => resolveUploadRoots(),
    sleep:
      deps.sleep ??
      ((ms, signal) =>
        new Promise<void>((res, rej) => {
          const t = setTimeout(res, ms);
          signal?.addEventListener('abort', () => { clearTimeout(t); rej(new Error('aborted')); }, { once: true });
        })),
    now: deps.now ?? Date.now,
    random: deps.random ?? Math.random,
  };

  for (const tool of MCP_TOOLS) {
    const handler = HANDLERS[tool.name];
    if (!handler) throw new Error(`[CueHuman MCP] No handler registered for generated tool ${tool.name}`);
    const shapes = MCP_TOOL_SHAPES[tool.name];
    if (!shapes) throw new Error(`[CueHuman MCP] No zod shapes generated for tool ${tool.name}`);
    server.registerTool(
      tool.name,
      { title: tool.title, description: tool.description, inputSchema: shapes.inputShape, outputSchema: shapes.outputShape, annotations: tool.annotations },
      async (args, extra): Promise<CallToolResult> => {
        if (!deps.apiKeyPresent) {
          return { isError: true, content: [{ type: 'text', text: MISSING_KEY_MESSAGE }], structuredContent: { code: 'missing_api_key', error: MISSING_KEY_MESSAGE, retryable: false } };
        }
        try {
          return await handler(args as Args, extra, ctx);
        } catch (err: unknown) {
          if (err instanceof ApiFailure) return toFailureResult(err);
          if (err instanceof UploadPathError) {
            return { isError: true, content: [{ type: 'text', text: err.message }], structuredContent: { code: 'upload_path_refused', error: err.message, retryable: false } };
          }
          if (err instanceof DownloadPathError) {
            return { isError: true, content: [{ type: 'text', text: err.message }], structuredContent: { code: 'download_path_refused', error: err.message, retryable: false } };
          }
          if (err instanceof McpError) throw err;
          return { isError: true, content: [{ type: 'text', text: `CueHuman Tool Execution Error: ${err instanceof Error ? err.message : String(err)}` }] };
        }
      }
    );
  }
}

/**
 * Read-only resource: the error catalogue, embedded at generation time so the server can
 * never serve a stale copy (audit M-12).
 */
export function registerCueHumanResources(server: McpServer): void {
  server.registerResource(
    'cuehuman-errors',
    'cuehuman://errors',
    { title: 'CueHuman API error codes', description: 'Each error code with its HTTP status, what it means, the keys of its details object. The codes for one invalid field (invalid_<field>) are not listed.', mimeType: 'application/json' },
    async (uri) => ({ contents: [{ uri: uri.href, mimeType: 'application/json', text: JSON.stringify(ERROR_CATALOGUE, null, 2) }] })
  );
}
