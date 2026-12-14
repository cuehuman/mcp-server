#!/usr/bin/env node

/**
 * Official CueHuman Model Context Protocol (MCP) Server - stdio entrypoint.
 *
 * Exposes Human-in-the-Loop (HITL) tools to AI agents:
 * - Requests: create, retrieve, wait for submission, reissue, nudge, cancel
 * - Humans: list, create, get, update, delete, add/remove contacts, suppress/reverse a suppression
 * - Webhooks: list, retrieve
 * - Organization and templates: retrieve
 * - Files: upload local files and obtain their attachment IDs, save a request's files to a folder
 * - Reference: text on receiving webhooks and on errors
 *
 * The tools themselves live in ./tools.ts, registered from the generated definitions; this
 * file only resolves configuration, builds the server, and owns the process lifetime.
 */

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { realpathSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createApiClient } from './api-client.js';
import { MCP_INSTRUCTIONS } from './generated/schema.js';
import { registerCueHumanResources, registerCueHumanTools, type ToolDeps } from './tools.js';

// The one version string. package.json is the source; serverInfo and User-Agent read it here
// rather than carrying their own copies that drift on the next release.
const { version: PACKAGE_VERSION } = createRequire(import.meta.url)('../package.json') as { version: string };

const API_KEY = process.env.CUEHUMAN_API_KEY || '';
const CUSTOM_BASE_URL = process.env.CUEHUMAN_API_URL;

/**
 * Refuses a CUEHUMAN_API_URL that would send the API key in clear. Plain http is allowed only to
 * the local machine; anything else is a misconfiguration worth stopping at startup, before a
 * single credentialed request leaves the process.
 */
function assertSafeBaseUrl(raw: string): void {
  let parsed: URL;
  try {
    parsed = new URL(raw);
  } catch {
    throw new Error(`CUEHUMAN_API_URL is not a valid URL: "${raw}"`);
  }
  const localHosts = new Set(['localhost', '127.0.0.1', '[::1]']);
  if (parsed.protocol === 'http:' && !localHosts.has(parsed.hostname)) {
    throw new Error(`CUEHUMAN_API_URL must use https (plain http is allowed only for localhost): "${raw}"`);
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error(`CUEHUMAN_API_URL must be an http(s) URL: "${raw}"`);
  }
}

/**
 * One host for both key modes (ADR 0066): the prefix is the key's MODE, never a
 * gateway. A cue_test_ key creates member-only, unbilled test requests on the same
 * API a cue_live_ key uses. Only CUEHUMAN_API_URL selects another host.
 */
function resolveBaseUrl(): string {
  if (CUSTOM_BASE_URL) return CUSTOM_BASE_URL.replace(/\/+$/, '');
  return 'https://api.cuehuman.ai';
}

/** Builds the MCP server with every tool registered. Exported so tests can drive it over an in-memory transport. */
export function createServer(deps: ToolDeps): McpServer {
  const server = new McpServer({ name: 'cuehuman', version: PACKAGE_VERSION }, { instructions: MCP_INSTRUCTIONS });
  registerCueHumanTools(server, deps);
  registerCueHumanResources(server);
  return server;
}

async function main() {
  if (CUSTOM_BASE_URL) assertSafeBaseUrl(CUSTOM_BASE_URL);
  if (!API_KEY) {
    // Keep starting: tools/list must work so a host can show what the server offers. Every
    // tools/call will answer with the same message until the key is configured.
    console.error('[CueHuman MCP] CUEHUMAN_API_KEY is not set; tool calls will fail until it is provided.');
  }

  const api = createApiClient({ apiKey: API_KEY, baseUrl: resolveBaseUrl(), userAgent: `CueHuman-MCP-Server/${PACKAGE_VERSION}` });
  const server = createServer({ api, apiKeyPresent: API_KEY.length > 0, uploadRoot: process.env.CUEHUMAN_UPLOAD_ROOT });

  const transport = new StdioServerTransport();
  // The host owns this process's lifetime. When it closes our stdin the transport reports
  // onclose and nothing else would end the process, leaving an orphan holding no useful state.
  transport.onclose = () => process.exit(0);
  const shutdown = () => {
    void server.close().finally(() => process.exit(0));
  };
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);

  await server.connect(transport);
  console.error(`[CueHuman MCP] v${PACKAGE_VERSION} running on stdio (${resolveBaseUrl()})`);
  if (!process.env.CUEHUMAN_UPLOAD_ROOT) {
    console.error('[CueHuman MCP] CUEHUMAN_UPLOAD_ROOT is not set; uploads and downloads are allowed only inside roots the client declares.');
  }
}

// Run only as the entrypoint; tests import createServer without starting a transport.
//
// The path the process was started with is followed through symbolic links before it is compared.
// npm installs the command as a link (node_modules/.bin/cuehuman-mcp -> dist/index.js), so under
// `npx -y @cuehuman/mcp` argv[1] is the link while import.meta.url is the file it points at.
// Compared as written they never matched there: the published 1.0.0 exited at once, with no
// output, under the one command every host is told to use (found 2026-12-13).
function startedAsEntrypoint(): boolean {
  const started = process.argv[1];
  if (started === undefined) return false;
  try {
    return import.meta.url === pathToFileURL(realpathSync(resolve(started))).href;
  } catch {
    return false;
  }
}
const invokedDirectly = startedAsEntrypoint();
if (invokedDirectly) {
  main().catch((err) => {
    console.error('[CueHuman MCP] Fatal error in main():', err);
    process.exit(1);
  });
}
