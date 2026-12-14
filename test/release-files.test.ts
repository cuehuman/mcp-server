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
  // The Registry's limit.
  assert.ok(server.description.length <= 100, `description is ${server.description.length} characters`);
});
