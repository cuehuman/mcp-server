/**
 * The upload path policy (audit M-11) and partial-failure reporting, on the real functions.
 */
import { describe, it, before } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, symlink, realpath } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createApiClient } from '../src/api-client.js';
import { UploadPathError, normalizeRoots, resolveAllowedPath, uploadAttachments } from '../src/upload.js';

let root: string;
let outside: string;

before(async () => {
  root = await realpath(await mkdtemp(join(tmpdir(), 'cuehuman-root-')));
  outside = await realpath(await mkdtemp(join(tmpdir(), 'cuehuman-outside-')));
  await writeFile(join(root, 'invoice.pdf'), '%PDF-1.4 test');
  await writeFile(join(root, 'notes.txt'), 'hello');
  await writeFile(join(root, '.env'), 'SECRET=1');
  await writeFile(join(root, 'server.key'), 'key');
  await mkdir(join(root, '.ssh'));
  await writeFile(join(root, '.ssh', 'id_ed25519'), 'key');
  await writeFile(join(outside, 'leak.pdf'), '%PDF');
  await symlink(join(outside, 'leak.pdf'), join(root, 'link.pdf'));
});

async function refused(p: string, roots: readonly string[], pattern: RegExp): Promise<void> {
  await assert.rejects(resolveAllowedPath(p, roots), (err: unknown) => err instanceof UploadPathError && pattern.test(err.message));
}

describe('upload path policy', () => {
  it('allows an ordinary file inside a root and returns its real path', async () => {
    assert.equal(await resolveAllowedPath(join(root, 'invoice.pdf'), [root]), join(root, 'invoice.pdf'));
  });

  it('refuses everything when no root is configured, naming the variable', async () => {
    await refused(join(root, 'invoice.pdf'), [], /CUEHUMAN_UPLOAD_ROOT/);
  });

  it('refuses a relative path', async () => {
    await refused('invoice.pdf', [root], /absolute path/);
  });

  it('refuses a file outside every root', async () => {
    await refused(join(outside, 'leak.pdf'), [root], /outside every upload root/);
  });

  it('refuses a symlink inside a root that points outside it', async () => {
    await refused(join(root, 'link.pdf'), [root], /outside every upload root/);
  });

  it('refuses dotfiles and credential-shaped files even inside a root', async () => {
    await refused(join(root, '.env'), [root], /dotfile or a credential/);
    await refused(join(root, 'server.key'), [root], /dotfile or a credential/);
    await refused(join(root, '.ssh', 'id_ed25519'), [root], /holds credentials/);
  });

  it('refuses a missing file with a plain message', async () => {
    await refused(join(root, 'nope.pdf'), [root], /no such file/);
  });

  it('normalizes client file:// roots, falls back to the env root only when the client declares none', async () => {
    assert.deepEqual(await normalizeRoots([pathToFileURL(root).href], outside), [root]);
    assert.deepEqual(await normalizeRoots([], `${root}:${outside}`), [root, outside]);
    assert.deepEqual(await normalizeRoots([], '/definitely/not/here'), []);
    assert.deepEqual(await normalizeRoots(['other://x'], undefined), []);
  });
});

describe('upload partial failure', () => {
  it('reports the handles that landed and the file that failed, then stops', async () => {
    const puts: string[] = [];
    const apiFetch = (async () =>
      new Response(JSON.stringify({ uploads: [
        { id: 'att_000000000000000000001', name: 'invoice.pdf', upload_url: 'https://s3.example/1' },
        { id: 'att_000000000000000000002', name: 'notes.txt', upload_url: 'https://s3.example/2' },
      ] }), { status: 200, headers: { 'content-type': 'application/json' } })) as typeof fetch;
    const putFetch = (async (input: string | URL | Request) => {
      puts.push(String(input));
      return String(input).endsWith('/2') ? new Response('<Error>SlowDown</Error>', { status: 503 }) : new Response('', { status: 200 });
    }) as typeof fetch;
    const api = createApiClient({ apiKey: 'k', baseUrl: 'https://example.test', userAgent: 't', fetchImpl: apiFetch });
    const outcome = await uploadAttachments([join(root, 'invoice.pdf'), join(root, 'notes.txt')], undefined, { api, fetchImpl: putFetch, roots: [root] });
    assert.deepEqual(outcome.uploaded.map((u) => u.id), ['att_000000000000000000001']);
    assert.equal(outcome.failed?.http_status, 503);
    assert.equal(outcome.failed?.path, join(root, 'notes.txt'));
    assert.match(String(outcome.failed?.detail), /SlowDown/);
    assert.deepEqual(puts, ['https://s3.example/1', 'https://s3.example/2']);
  });
});
