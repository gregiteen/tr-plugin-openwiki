import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { runOpenWikiIngest } from '../src/ingest.mjs';

test('runOpenWikiIngest is a callable function', () => {
  assert.equal(typeof runOpenWikiIngest, 'function');
});

test('runOpenWikiIngest handles help flag gracefully', async () => {
  const result = await runOpenWikiIngest(['--help']);
  assert.equal(result.ok, true);
  assert.equal(result.imported, 0);
});

test('ingest JSON preview separates planned pages from committed imports', t => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'openwiki-ingest-preview-'));
  t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
  fs.writeFileSync(path.join(directory, 'page.md'), '# A documentation page\n');
  const cli = fileURLToPath(new URL('../cli.mjs', import.meta.url));
  const result = spawnSync(process.execPath, [cli, 'ingest', directory, '--dry-run', '--json'], { encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(JSON.parse(result.stdout), { ok: true, dryRun: true, imported: 0, planned: 1, errors: 0 });
  const missing = spawnSync(process.execPath, [cli, 'ingest', path.join(directory, 'missing'), '--json'], { encoding: 'utf8' });
  assert.equal(missing.status, 1);
  assert.equal(JSON.parse(missing.stdout).ok, false);
});
