/**
 * The download tool's boundary and its no-overwrite, no-partial-file rules, on the real functions.
 */
import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, readFile, readdir, realpath, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createApiClient } from '../src/api-client.js';
import { DownloadPathError, downloadFiles } from '../src/download.js';

type Json = Record<string, unknown>;

let root: string;
let outside: string;

beforeEach(async () => {
  root = await realpath(await mkdtemp(join(tmpdir(), 'cuehuman-dl-root-')));
  outside = await realpath(await mkdtemp(join(tmpdir(), 'cuehuman-dl-outside-')));
});

/** A stubbed API that answers the request read, and a stubbed file host that answers each download link. */
function deps(request: Json, bodies: Record<string, string> = {}) {
  const apiCalls: string[] = [];
  const fetched: string[] = [];
  const apiFetch = (async (input: string | URL | Request) => {
    apiCalls.push(String(input));
    return new Response(JSON.stringify(request), { status: 200, headers: { 'content-type': 'application/json' } });
  }) as typeof fetch;
  const fileFetch = (async (input: string | URL | Request) => {
    fetched.push(String(input));
    const body = bodies[String(input)];
    return body === undefined ? new Response('gone', { status: 403 }) : new Response(body, { status: 200 });
  }) as typeof fetch;
  const api = createApiClient({ apiKey: 'k', baseUrl: 'https://example.test', userAgent: 't', fetchImpl: apiFetch });
  return { apiCalls, fetched, deps: { api, fetchImpl: fileFetch, roots: [root] } };
}

const resultFile = (name: string, url: string, size: number): Json => ({
  id: 'fil_000000000000000000001', name, category: 'document', size_bytes: size, content_type: 'application/pdf', download_url: url, uploaded_at: '2026-11-12T00:00:00.000Z',
});
const answered = (files: Json[]): Json => ({ request_id: 'req_000000000000000000001', status: 'completed', result: { type: 'file', files }, attachments: [] });

describe('cuehuman_download_files', () => {
  it('saves a result file inside the root and returns its path', async () => {
    const h = deps(answered([resultFile('signed.pdf', 'https://files.example/1', 13)]), { 'https://files.example/1': '%PDF-1.4 test' });
    const outcome = await downloadFiles('req_000000000000000000001', root, 'result', h.deps);
    assert.deepEqual(outcome.saved, [{ id: 'fil_000000000000000000001', name: 'signed.pdf', path: join(root, 'signed.pdf'), size_bytes: 13, content_type: 'application/pdf' }]);
    assert.deepEqual(outcome.not_saved, []);
    assert.equal(outcome.status, 'completed');
    assert.equal(await readFile(join(root, 'signed.pdf'), 'utf8'), '%PDF-1.4 test');
  });

  it('refuses a folder outside every root, and a hidden folder inside one, before any call', async () => {
    await mkdir(join(root, '.git'));
    const h = deps(answered([resultFile('signed.pdf', 'https://files.example/1', 13)]), { 'https://files.example/1': '%PDF-1.4 test' });
    await assert.rejects(downloadFiles('req_1', outside, 'result', h.deps), (err: unknown) => err instanceof DownloadPathError && err.message.includes(root));
    await assert.rejects(downloadFiles('req_1', join(root, '.git'), 'result', h.deps), DownloadPathError);
    await assert.rejects(downloadFiles('req_1', join(root, 'missing'), 'result', h.deps), DownloadPathError);
    assert.deepEqual(h.apiCalls, []);
    assert.deepEqual(h.fetched, []);
    assert.deepEqual(await readdir(outside), []);
    assert.deepEqual(await readdir(join(root, '.git')), []);
  });

  it('does not overwrite a file that exists', async () => {
    await writeFile(join(root, 'signed.pdf'), 'mine');
    const h = deps(answered([resultFile('signed.pdf', 'https://files.example/1', 13)]), { 'https://files.example/1': '%PDF-1.4 test' });
    const outcome = await downloadFiles('req_1', root, 'result', h.deps);
    assert.deepEqual(outcome.saved, []);
    assert.match(outcome.not_saved[0].reason, /already exists/);
    assert.equal(await readFile(join(root, 'signed.pdf'), 'utf8'), 'mine');
    assert.deepEqual(h.fetched, []);
  });

  it('saves a name with path segments inside the folder and does not save a dot name', async () => {
    const h = deps(
      answered([resultFile('../../escape.pdf', 'https://files.example/1', 4), resultFile('..\\.bashrc', 'https://files.example/2', 4), resultFile('..', 'https://files.example/3', 4)]),
      { 'https://files.example/1': 'safe', 'https://files.example/2': 'evil', 'https://files.example/3': 'evil' },
    );
    const outcome = await downloadFiles('req_1', root, 'result', h.deps);
    assert.deepEqual(outcome.saved.map((f) => f.path), [join(root, 'escape.pdf')]);
    assert.deepEqual(outcome.not_saved.map((f) => f.name), ['..\\.bashrc', '..']);
    assert.deepEqual(await readdir(root), ['escape.pdf']);
    assert.deepEqual(h.fetched, ['https://files.example/1']);
  });

  it('leaves no file behind when the size is not the size the request gives, or the link fails', async () => {
    const h = deps(
      answered([resultFile('short.pdf', 'https://files.example/1', 100), resultFile('long.pdf', 'https://files.example/2', 2), resultFile('expired.pdf', 'https://files.example/3', 5)]),
      { 'https://files.example/1': 'cut', 'https://files.example/2': 'too long' },
    );
    const outcome = await downloadFiles('req_1', root, 'result', h.deps);
    assert.deepEqual(outcome.saved, []);
    assert.deepEqual(outcome.not_saved.map((f) => f.name), ['short.pdf', 'long.pdf', 'expired.pdf']);
    assert.match(outcome.not_saved[2].reason, /HTTP 403/);
    assert.deepEqual(await readdir(root), []);
  });

  it('gives a name with no extension the one for its type, numbers a repeated name, and names the files the same way on a second call', async () => {
    const file = (n: number, name: string, type: string): Json => ({
      kind: 'file', id: `att_00000000000000000000${n}`, name, description: null, content_type: type, size_bytes: 1, url: null, download_url: `https://files.example/${n}`, upload_status: 'success',
    });
    const request: Json = {
      request_id: 'req_000000000000000000001', status: 'pending', result: null,
      attachments: [
        file(1, 'attachment', 'application/pdf'), file(2, 'attachment', 'application/pdf'), file(3, 'Attachment.PDF', 'application/pdf'),
        file(4, 'Report v1.2', 'image/jpeg; charset=binary'), file(5, 'notes.xyz', 'application/pdf'), file(6, 'blob', 'application/x-not-listed'),
      ],
    };
    const bodies = Object.fromEntries([1, 2, 3, 4, 5, 6].map((n) => [`https://files.example/${n}`, String(n)]));
    const names = ['attachment.pdf', 'attachment-2.pdf', 'Attachment-3.PDF', 'Report v1.2.jpg', 'notes.xyz', 'blob'];

    const first = await downloadFiles('req_1', root, 'attachments', deps(request, bodies).deps);
    assert.deepEqual(first.saved.map((f) => f.name), names);
    assert.deepEqual(first.not_saved, []);
    for (const [i, name] of names.entries()) assert.equal(await readFile(join(root, name), 'utf8'), String(i + 1));

    // The second call gives each file the name it had, so nothing is saved twice or written over.
    const again = deps(request, bodies);
    const second = await downloadFiles('req_1', root, 'attachments', again.deps);
    assert.deepEqual(second.saved, []);
    assert.equal(second.not_saved.length, 6);
    assert.deepEqual(again.fetched, []);
    assert.deepEqual((await readdir(root)).sort(), [...names].sort());
  });

  it('reports a link attachment and a failed upload without fetching either', async () => {
    const request: Json = {
      request_id: 'req_000000000000000000001', status: 'pending', result: null,
      attachments: [
        { kind: 'link', id: 'att_000000000000000000001', name: 'Spec', description: null, content_type: null, size_bytes: null, url: 'https://example.com/spec', download_url: null, upload_status: null },
        { kind: 'file', id: 'att_000000000000000000002', name: 'lost.pdf', description: null, content_type: 'application/pdf', size_bytes: 9, url: null, download_url: null, upload_status: 'failed' },
        { kind: 'file', id: 'att_000000000000000000003', name: 'brief.pdf', description: null, content_type: 'application/pdf', size_bytes: 5, url: null, download_url: 'https://files.example/3', upload_status: 'success' },
      ],
    };
    const h = deps(request, { 'https://files.example/3': 'brief' });
    const outcome = await downloadFiles('req_1', root, 'attachments', h.deps);
    assert.deepEqual(outcome.saved.map((f) => f.id), ['att_000000000000000000003']);
    assert.deepEqual(outcome.not_saved.map((f) => f.name), ['Spec', 'lost.pdf']);
    assert.deepEqual(h.fetched, ['https://files.example/3']);
    assert.equal(outcome.status, 'pending');
  });
});
