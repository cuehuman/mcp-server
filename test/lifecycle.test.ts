/**
 * Process lifecycle over the real stdio transport.
 *
 * These run the built binary rather than importing modules, because the properties under test -
 * the version a host sees, exiting when the host closes stdin, refusing an unsafe base URL - are
 * properties of the process, not of any function.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { spawn, type ChildProcess } from 'node:child_process';
import { mkdtempSync, rmSync, symlinkSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const ENTRYPOINT = resolve(here, '..', 'dist', 'index.js');
const { version: PACKAGE_VERSION } = createRequire(import.meta.url)('../package.json') as { version: string };

interface JsonRpcMessage { id?: number; result?: Record<string, unknown>; error?: { message: string } }

function start(env: Record<string, string | undefined>, entrypoint: string = ENTRYPOINT): ChildProcess {
  const merged: Record<string, string> = {};
  for (const [k, v] of Object.entries({ ...process.env, ...env })) if (v !== undefined) merged[k] = v;
  return spawn(process.execPath, [entrypoint], { env: merged, stdio: ['pipe', 'pipe', 'pipe'] });
}

function collect(child: ChildProcess): { stdout: () => string; stderr: () => string } {
  let out = '';
  let err = '';
  child.stdout?.on('data', (d: Buffer) => { out += d.toString(); });
  child.stderr?.on('data', (d: Buffer) => { err += d.toString(); });
  return { stdout: () => out, stderr: () => err };
}

function exited(child: ChildProcess, withinMs: number): Promise<number | null> {
  return new Promise((resolvePromise, reject) => {
    const timer = setTimeout(() => reject(new Error(`process did not exit within ${withinMs}ms`)), withinMs);
    child.on('exit', (code) => { clearTimeout(timer); resolvePromise(code); });
  });
}

async function initialize(child: ChildProcess): Promise<JsonRpcMessage> {
  const { stdout } = collect(child);
  child.stdin?.write(JSON.stringify({
    jsonrpc: '2.0', id: 1, method: 'initialize',
    params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'lifecycle-test', version: '0' } },
  }) + '\n');
  const deadline = Date.now() + 5000;
  while (Date.now() < deadline) {
    const line = stdout().split('\n').find((l) => l.includes('"id":1'));
    if (line) return JSON.parse(line) as JsonRpcMessage;
    await new Promise((r) => setTimeout(r, 25));
  }
  throw new Error(`no initialize response; stdout so far: ${stdout()}`);
}

describe('stdio lifecycle', () => {
  it('reports the package.json version and exits when the host closes stdin', async () => {
    const child = start({ CUEHUMAN_API_KEY: 'cue_test_lifecycle' });
    try {
      const init = await initialize(child);
      const serverInfo = init.result?.serverInfo as { name: string; version: string } | undefined;
      assert.equal(serverInfo?.name, 'cuehuman');
      assert.equal(serverInfo?.version, PACKAGE_VERSION, 'serverInfo.version must come from package.json');
      child.stdin?.end();
      const code = await exited(child, 2000);
      assert.equal(code, 0, 'closing stdin must end the process cleanly');
    } finally {
      if (child.exitCode === null) child.kill('SIGKILL');
    }
  });

  it('starts when run through a link to the entrypoint, as `npx -y @cuehuman/mcp` runs it', async () => {
    // npm installs the command as node_modules/.bin/cuehuman-mcp, a link to dist/index.js. The
    // published 1.0.0 compared the link's path with the file's and never started under npx.
    const dir = mkdtempSync(resolve(tmpdir(), 'cuehuman-mcp-bin-'));
    const link = resolve(dir, 'cuehuman-mcp');
    symlinkSync(ENTRYPOINT, link);
    const child = start({ CUEHUMAN_API_KEY: 'cue_test_lifecycle' }, link);
    try {
      const init = await initialize(child);
      assert.equal((init.result?.serverInfo as { name: string } | undefined)?.name, 'cuehuman');
    } finally {
      child.kill('SIGKILL');
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('starts without an API key so tools/list still works, and says so on stderr', async () => {
    const child = start({ CUEHUMAN_API_KEY: undefined });
    const { stderr } = collect(child);
    try {
      const init = await initialize(child);
      assert.ok(init.result, 'initialize must succeed without a key');
      assert.match(stderr(), /CUEHUMAN_API_KEY is not set/);
    } finally {
      child.kill('SIGKILL');
    }
  });

  it('refuses a plain-http CUEHUMAN_API_URL that is not localhost', async () => {
    const child = start({ CUEHUMAN_API_KEY: 'cue_test_lifecycle', CUEHUMAN_API_URL: 'http://api.example.com' });
    const { stderr } = collect(child);
    const code = await exited(child, 5000);
    assert.equal(code, 1);
    assert.match(stderr(), /must use https/);
  });

  it('accepts plain http for localhost', async () => {
    const child = start({ CUEHUMAN_API_KEY: 'cue_test_lifecycle', CUEHUMAN_API_URL: 'http://localhost:3000' });
    try {
      const init = await initialize(child);
      assert.ok(init.result);
    } finally {
      child.kill('SIGKILL');
    }
  });
});
