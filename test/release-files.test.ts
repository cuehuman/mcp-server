import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

/**
 * A release publishes package.json to npm and server.json to the MCP Registry, and the
 * Registry refuses a listing whose name differs from the package's `mcpName`. Its entry for
 * a version can never be changed afterwards, so a mismatch is caught here, before a tag.
 */
const read = (name: string) => JSON.parse(readFileSync(new URL(`../${name}`, import.meta.url), 'utf8'));

test('server.json and package.json describe the same release', () => {
  const pkg = read('package.json');
  const server = read('server.json');

  assert.equal(server.name, pkg.mcpName);
  assert.equal(server.version, pkg.version);
  assert.equal(server.packages.length, 1);
  assert.equal(server.packages[0].identifier, pkg.name);
  assert.equal(server.packages[0].version, pkg.version);
  // One sentence describes the server on npm and in the Registry.
  assert.equal(server.description, pkg.description);
  // The Registry's limit.
  assert.ok(server.description.length <= 100, `description is ${server.description.length} characters`);
});

test('the README has no <placeholder> outside code', () => {
  // GitHub and npm read `<your email address>` in plain text as an HTML tag and drop it, which
  // leaves a sentence with a hole in it. Inside a code block or `inline code` it is shown.
  const readme = readFileSync(new URL('../README.md', import.meta.url), 'utf8');
  let inFence = false;
  const dropped: string[] = [];
  readme.split('\n').forEach((line, i) => {
    if (line.startsWith('```')) { inFence = !inFence; return; }
    if (inFence) return;
    const text = line.replace(/`[^`]*`/g, '').replace(/<!--.*?-->/g, '');
    if (/<[A-Za-z][^>]*>/.test(text)) dropped.push(`line ${i + 1}: ${line.trim().slice(0, 80)}`);
  });
  assert.deepEqual(dropped, []);
});
