/**
 * File download: read a request, then save its files into a folder the agent names.
 *
 * The tool writes files whose names a human or an agent chose. Without a boundary that is a
 * way to plant a file anywhere the server can write, so the folder is bounded by the same
 * roots as an upload (the client's MCP `roots` or, failing that, CUEHUMAN_UPLOAD_ROOT), a
 * hidden folder below a root is refused, a name is cut to its last path segment, a dot name
 * is never written, and a file that already exists is never overwritten.
 */
import { open, realpath, stat, unlink } from 'node:fs/promises';
import { extname, isAbsolute, join, relative, sep } from 'node:path';
import { ApiFailure, toMeta, type ApiClient, type ToolMeta } from './api-client.js';
import { EXTENSION_CONTENT_TYPES } from './generated/schema.js';
import { isInside, uploadDeadlineMs } from './upload.js';

export interface SavedFile {
  id: string;
  name: string;
  path: string;
  size_bytes: number;
  content_type: string;
}

export interface NotSavedFile {
  name: string;
  reason: string;
}

export interface DownloadOutcome {
  status: string;
  saved: SavedFile[];
  not_saved: NotSavedFile[];
  meta: ToolMeta;
}

export type DownloadSource = 'result' | 'attachments';

/** A refused folder. The message is the whole point: it must tell the agent how to fix it. */
export class DownloadPathError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'DownloadPathError';
  }
}

/**
 * Returns the real absolute path of the folder if files may be saved in it, or throws
 * DownloadPathError saying why not. Symlinks are resolved first, so a link inside a root that
 * points outside it is refused.
 */
export async function resolveAllowedDirectory(directory: string, roots: readonly string[]): Promise<string> {
  if (!isAbsolute(directory)) {
    throw new DownloadPathError(`"${directory}" is not an absolute path. Pass the full path to the folder.`);
  }
  if (roots.length === 0) {
    throw new DownloadPathError(
      'Downloads are disabled because no folder is allowed. Either the MCP client must declare roots, or set CUEHUMAN_UPLOAD_ROOT to the folder (or a colon-separated list of folders) files may be saved in.'
    );
  }
  let real: string;
  try {
    real = await realpath(directory);
    if (!(await stat(real)).isDirectory()) throw new Error('not a folder');
  } catch {
    throw new DownloadPathError(`"${directory}" is not an existing folder. Create it first, or pass one that exists.`);
  }
  const containing = roots.filter((root) => isInside(root, real));
  if (containing.length === 0) {
    throw new DownloadPathError(`"${directory}" is outside every allowed folder (${roots.join(', ')}). Files are saved only inside one of them.`);
  }
  const hiddenBelow = (root: string) => relative(root, real).split(sep).some((s) => s.startsWith('.'));
  if (containing.every(hiddenBelow)) {
    throw new DownloadPathError(`"${directory}" is a hidden folder, or inside one, and files are never saved there. The allowed folders are: ${roots.join(', ')}.`);
  }
  return real;
}

/** The name a file is saved under: its last path segment, or undefined when that cannot be a visible file name. */
export function safeFileName(name: string): string | undefined {
  const last = name.split(/[/\\]/).pop() ?? '';
  if (last === '' || last.startsWith('.') || last.includes('\0')) return undefined;
  return last;
}

/**
 * The name one file of a call is saved under.
 *
 * An attachment sent without a title is named `attachment` by the API, and a title is often
 * not a file name at all, so a name with no extension gets the first extension the upload
 * tool maps to the file's content type; an extension the name already has is kept, whatever
 * the type. An ending such as `.2` in `Report v1.2` is not an extension. A name another file
 * of the same call already took gets a number before the extension, so two files that share
 * a name are both saved. The number follows the file's place in the request, so a second
 * call names every file the same way and the no-overwrite rule still holds.
 */
export function saveName(base: string, contentType: string, taken: Set<string>): string {
  let name = base;
  if (!/^\.[a-z][a-z0-9]*$/i.test(extname(base))) {
    const type = contentType.split(';')[0].trim().toLowerCase();
    name += Object.keys(EXTENSION_CONTENT_TYPES).find((ext) => EXTENSION_CONTENT_TYPES[ext] === type) ?? '';
  }
  const ext = /^\.[a-z][a-z0-9]*$/i.test(extname(name)) ? extname(name) : '';
  const stem = name.slice(0, name.length - ext.length);
  // Compared in lower case: on a file system that ignores case, `A.pdf` and `a.pdf` are one file.
  for (let n = 2; taken.has(name.toLowerCase()); n++) name = `${stem}-${n}${ext}`;
  taken.add(name.toLowerCase());
  return name;
}

export interface DownloadDeps {
  api: ApiClient;
  fetchImpl: typeof fetch;
  roots: readonly string[];
  signal?: AbortSignal;
}

type Json = Record<string, unknown>;

/**
 * Saves the files of one request and reports each one that was not saved, with the reason.
 *
 * The folder is checked before the request is read, so a refused folder costs no API call
 * and does not complete a request the human has answered. Each file is created with the
 * exclusive flag, which fails on an existing file or link rather than writing through it,
 * and a file that did not arrive whole is removed: only a file this call created is ever
 * deleted. Throws DownloadPathError for a refused folder and ApiFailure when the request
 * cannot be read.
 */
export async function downloadFiles(id: string, directory: string, source: DownloadSource, deps: DownloadDeps): Promise<DownloadOutcome> {
  const folder = await resolveAllowedDirectory(directory, deps.roots);
  const res = await deps.api.request<Json>(`/v1/requests/${encodeURIComponent(id)}`, { signal: deps.signal });

  const result = res.data.result as Json | null | undefined;
  const listed = source === 'attachments' ? res.data.attachments : result?.files;
  const items = Array.isArray(listed) ? (listed as Json[]) : [];

  const saved: SavedFile[] = [];
  const not_saved: NotSavedFile[] = [];
  const taken = new Set<string>();
  for (const item of items) {
    const listedName = typeof item.name === 'string' ? item.name : '';
    const refuse = (reason: string) => not_saved.push({ name: listedName, reason });

    if (item.kind === 'link') {
      refuse('A link has nothing to download; its address is `url` on the request.');
      continue;
    }
    if (item.upload_status === 'failed') {
      refuse('The upload of this file failed, so there is nothing to download.');
      continue;
    }
    if (typeof item.download_url !== 'string') {
      refuse('The request gives no download link for this file.');
      continue;
    }
    const safe = safeFileName(listedName);
    if (!safe) {
      refuse('The name cannot be used as a file name: it is empty or starts with a dot.');
      continue;
    }
    const name = saveName(safe, typeof item.content_type === 'string' ? item.content_type : '', taken);

    const target = join(folder, name);
    let handle;
    try {
      handle = await open(target, 'wx');
    } catch (err: unknown) {
      refuse((err as NodeJS.ErrnoException).code === 'EEXIST'
        ? `A file named "${name}" already exists in the folder; it was not overwritten.`
        : `The file could not be created: ${err instanceof Error ? err.message : String(err)}`);
      continue;
    }

    const expected = typeof item.size_bytes === 'number' ? item.size_bytes : undefined;
    let written = 0;
    let failure: string | undefined;
    try {
      const timeout = AbortSignal.timeout(uploadDeadlineMs(expected ?? 0));
      const response = await deps.fetchImpl(item.download_url, { signal: deps.signal ? AbortSignal.any([deps.signal, timeout]) : timeout });
      if (!response.ok || !response.body) {
        failure = `The download returned HTTP ${response.status}.`;
      } else {
        for await (const chunk of response.body as unknown as AsyncIterable<Uint8Array>) {
          written += chunk.byteLength;
          // A body longer than the request says is not this file; stop before it fills the disk.
          if (expected !== undefined && written > expected) break;
          await handle.write(chunk);
        }
        if (expected !== undefined && written !== expected) {
          failure = `The download was ${written > expected ? 'more than' : `${written} of`} the ${expected} bytes the request gives for this file.`;
        }
      }
    } catch (err: unknown) {
      failure = `The download failed: ${err instanceof Error ? err.message : String(err)}`;
    } finally {
      await handle.close();
    }

    if (failure) {
      await unlink(target).catch(() => undefined);
      if (deps.signal?.aborted) {
        throw new ApiFailure({ http_status: 0, code: 'canceled', error: 'The tool call was canceled by the host.', retryable: false, attempts: res.attempts });
      }
      refuse(failure);
      continue;
    }
    saved.push({
      id: typeof item.id === 'string' ? item.id : '',
      name,
      path: target,
      size_bytes: written,
      content_type: typeof item.content_type === 'string' ? item.content_type : '',
    });
  }

  return { status: typeof res.data.status === 'string' ? res.data.status : '', saved, not_saved, meta: toMeta(res) };
}
