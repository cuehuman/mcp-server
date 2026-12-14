/**
 * Attachment upload: presign, PUT, and the path policy that bounds what may be read.
 *
 * The tool reads files an agent names. Without a boundary that is an exfiltration primitive
 * under prompt injection: a hostile page the agent reads can tell it to attach a private key
 * to a request addressed to an attacker's inbox. So a path is read only when it lies inside a
 * root the CLIENT declared (MCP `roots`) or, failing that, inside CUEHUMAN_UPLOAD_ROOT; with
 * neither configured every upload is refused with a message naming the variable. Dotfiles
 * and well-known secret locations are refused even inside a root (audit M-11).
 */
import { readFile, realpath } from 'node:fs/promises';
import { basename, extname, isAbsolute, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { EXTENSION_CONTENT_TYPES } from './generated/schema.js';
import { ApiFailure, toMeta, type ApiClient, type ToolMeta } from './api-client.js';

export interface UploadedFile {
  id: string;
  name: string;
  content_type: string;
  size_bytes: number;
}

export interface UploadFailure {
  path: string;
  http_status: number;
  detail: string;
}

export interface UploadOutcome {
  uploaded: UploadedFile[];
  failed?: UploadFailure;
  meta?: ToolMeta;
}

/** A refused path. The message is the whole point: it must tell the agent how to fix it. */
export class UploadPathError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'UploadPathError';
  }
}

/** Client roots arrive as file:// URIs; the env var as paths. Both become absolute real paths. */
export async function normalizeRoots(clientRoots: readonly string[], envRoot: string | undefined): Promise<string[]> {
  const raw: string[] = [];
  for (const uri of clientRoots) {
    try {
      raw.push(uri.startsWith('file:') ? fileURLToPath(uri) : uri);
    } catch {
      // A root that is not a file URI (some hosts declare other schemes) cannot bound a file read; skip it.
    }
  }
  if (clientRoots.length === 0 && envRoot) {
    for (const part of envRoot.split(':').map((p) => p.trim()).filter(Boolean)) raw.push(part);
  }
  const out: string[] = [];
  for (const r of raw) {
    if (!isAbsolute(r)) continue;
    try {
      out.push(await realpath(r));
    } catch {
      // A root that does not exist bounds nothing.
    }
  }
  return out;
}

const SECRET_DIRS = new Set(['.ssh', '.aws', '.gnupg', '.kube', '.docker', '.config']);
const SECRET_FILE_PATTERNS = [/\.pem$/i, /\.key$/i, /^id_(rsa|dsa|ecdsa|ed25519)(\..*)?$/i, /^\.env(\..*)?$/i, /^\.npmrc$/i, /^\.netrc$/i, /credentials/i];

export function isInside(root: string, target: string): boolean {
  const rel = relative(root, target);
  return rel === '' || (!rel.startsWith('..') && !isAbsolute(rel));
}

/**
 * Returns the real absolute path if it may be read, or throws UploadPathError saying why not.
 * Symlinks are resolved first, so a link inside a root that points outside it is refused.
 */
export async function resolveAllowedPath(filePath: string, roots: readonly string[]): Promise<string> {
  if (!isAbsolute(filePath)) {
    throw new UploadPathError(`"${filePath}" is not an absolute path. Pass the full path to the file.`);
  }
  if (roots.length === 0) {
    throw new UploadPathError(
      'Uploads are disabled because no upload root is configured. Either the MCP client must declare roots, or set CUEHUMAN_UPLOAD_ROOT to the directory (or a colon-separated list of directories) files may be uploaded from.'
    );
  }
  let real: string;
  try {
    real = await realpath(filePath);
  } catch {
    throw new UploadPathError(`Cannot read "${filePath}": no such file.`);
  }
  if (!roots.some((root) => isInside(root, real))) {
    throw new UploadPathError(`"${filePath}" is outside every upload root (${roots.join(', ')}). Only files inside a declared root may be uploaded.`);
  }
  const segments = real.split(sep).filter(Boolean);
  const name = basename(real);
  if (segments.some((s) => SECRET_DIRS.has(s))) {
    throw new UploadPathError(`"${filePath}" is inside a directory that holds credentials and is never uploaded.`);
  }
  if (name.startsWith('.') || SECRET_FILE_PATTERNS.some((re) => re.test(name))) {
    throw new UploadPathError(`"${name}" looks like a dotfile or a credential and is never uploaded.`);
  }
  return real;
}

/** Milliseconds allowed for one S3 PUT: a base plus a per-megabyte allowance, capped at the presigned URL's life (audit M-4). */
export function uploadDeadlineMs(sizeBytes: number): number {
  const perMb = 2_000;
  const base = 60_000;
  const presignLifetimeMs = 5 * 60_000;
  return Math.min(base + Math.ceil(sizeBytes / 1_048_576) * perMb, presignLifetimeMs);
}

export interface UploadDeps {
  api: ApiClient;
  fetchImpl: typeof fetch;
  roots: readonly string[];
  signal?: AbortSignal;
}

/**
 * Uploads local files as request attachments and returns their `att_` attachment IDs.
 *
 * Two API steps, joined here because an MCP client cannot generally perform the second:
 * POST /v1/assets/presign-upload returns a signed URL per file, and the bytes must then be
 * PUT to it with a body length EXACTLY equal to the declared `size_bytes` and a `Content-Type`
 * equal to the declared `content_type` - both are signed into the URL, so any other value fails
 * the signature and S3 answers `403 SignatureDoesNotMatch`, an error that points at credentials
 * when the real fault is a mismatch. Measuring each file here, and sending the same type to both
 * calls, makes either mismatch impossible.
 *
 * A failed PUT stops the batch but reports every attachment ID that already landed, so the retry is
 * one file, not ten. Throws UploadPathError for a refused path and ApiFailure for a presign
 * failure; both are surfaced by the caller as isError results.
 */
export async function uploadAttachments(filePaths: readonly string[], contentTypeOverride: string | undefined, deps: UploadDeps): Promise<UploadOutcome> {
  const staged: Array<{ path: string; name: string; bytes: Buffer; content_type: string }> = [];
  for (const filePath of filePaths) {
    const real = await resolveAllowedPath(filePath, deps.roots);
    const bytes = await readFile(real);
    const name = basename(real);
    const contentType = contentTypeOverride || EXTENSION_CONTENT_TYPES[extname(real).toLowerCase()];
    if (!contentType) {
      throw new UploadPathError(`Cannot determine a content type for "${name}" from its extension. Pass content_type explicitly, or rename the file to a supported extension.`);
    }
    if (bytes.byteLength === 0) {
      throw new UploadPathError(`"${name}" is empty; CueHuman requires at least 1 byte.`);
    }
    staged.push({ path: real, name, bytes, content_type: contentType });
  }

  const presigned = await deps.api.request<{ uploads: Array<{ id: string; name: string; upload_url: string }> }>('/v1/assets/presign-upload', {
    method: 'POST',
    idempotent: true,
    signal: deps.signal,
    body: {
      purpose: 'request_attachment',
      files: staged.map((f) => ({ name: f.name, content_type: f.content_type, size_bytes: f.bytes.byteLength })),
    },
  });
  const meta = toMeta(presigned);
  const uploads = presigned.data.uploads || [];
  if (uploads.length !== staged.length) {
    throw new ApiFailure({ http_status: presigned.status, code: 'presign_count_mismatch', error: `Presign returned ${uploads.length} URL(s) for ${staged.length} file(s); not uploading a partial set.`, retryable: true, attempts: presigned.attempts });
  }

  const uploaded: UploadedFile[] = [];
  for (let i = 0; i < staged.length; i++) {
    const file = staged[i];
    const upload = uploads[i];
    // Content-Type must match what was signed, and the body length must equal size_bytes.
    const deadline = AbortSignal.timeout(uploadDeadlineMs(file.bytes.byteLength));
    let put: Response;
    try {
      put = await deps.fetchImpl(upload.upload_url, {
        method: 'PUT',
        headers: { 'Content-Type': file.content_type },
        body: new Uint8Array(file.bytes),
        signal: deps.signal ? AbortSignal.any([deadline, deps.signal]) : deadline,
      });
    } catch (err: unknown) {
      return { uploaded, failed: { path: file.path, http_status: 0, detail: err instanceof Error ? err.message : String(err) }, meta };
    }
    if (!put.ok) {
      const detail = await put.text().catch(() => '');
      return { uploaded, failed: { path: file.path, http_status: put.status, detail: detail.slice(0, 300) }, meta };
    }
    uploaded.push({ id: upload.id, name: upload.name, content_type: file.content_type, size_bytes: file.bytes.byteLength });
  }
  return { uploaded, meta };
}
