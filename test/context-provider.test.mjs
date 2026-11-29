import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { retrieveContext } from '../src/context-provider.mjs';

const cli = fileURLToPath(new URL('../cli.mjs', import.meta.url));
const manifest = JSON.parse(fs.readFileSync(new URL('../plugin.json', import.meta.url), 'utf8'));
const sha256 = text => crypto.createHash('sha256').update(text).digest('hex');
const recent = { stale: false, commitsSince: 0, generatedAt: '2026-11-05T16:00:00Z', generatedStatus: 'complete' };

function workspace(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'openwiki-context-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  fs.mkdirSync(path.join(root, 'openwiki'));
  fs.mkdirSync(path.join(root, 'src'));
  return root;
}

function readTask(root, task, freshness = recent) {
  return retrieveContext({ projectRoot: root, task, inspectFreshness: () => freshness,
    git: () => ({ status: 0, stdout: '' }) });
}

test('retrieves a late task passage and its explicit current source reference', async t => {
  const root = workspace(t);
  const code = 'export function rotatePassword() {\n  return "current-implementation";\n}\n';
  fs.writeFileSync(path.join(root, 'src', 'rotate.mjs'), code);
  fs.mkdirSync(path.join(root, 'openwiki', 'concepts'));
  fs.writeFileSync(path.join(root, 'openwiki', 'README.md'), '---\nmetadata-only: password rotation reference\n---\n# Overview\nGeneral introduction.\n');
  fs.writeFileSync(path.join(root, 'openwiki', 'concepts', 'rotation.md'), `# Overview\n${'General introduction.\n'.repeat(180)}[Outdated testing](missing.md) is referenced in examples.\nPassword rotation uses the [implementation](repo://src/rotate.mjs#L2).\n`);
  const result = await readTask(root, 'password rotation reference');
  const hub = result.candidates.find(item => item.source.kind === 'wiki');
  const source = result.candidates.find(item => item.source.kind === 'source');
  assert.ok(hub.source.startLine > 170);
  assert.match(hub.source.path, /openwiki\/concepts\/rotation\.md$/);
  assert.match(hub.text, /Password rotation/);
  assert.match(source.text, /current-implementation/);
  assert.equal(source.source.hash, sha256(code));
  assert.equal(source.source.stale, false);
  assert.equal(source.relatedTo, hub.id);
  assert.ok(source.score < hub.score);
  assert.ok(!result.diagnostics.some(message => message.includes('missing.md')));
  assert.ok(result.candidates.every(item => !item.text.includes('metadata-only')));
  assert.equal(result.coverage.hubsScanned, 2);
  assert.equal(result.coverage.repositoryFilesIndexed, false);
});

test('an interrupted generation marker does not certify wiki freshness', async t => {
  const root = workspace(t);
  fs.writeFileSync(path.join(root, 'openwiki', 'README.md'), '# Overview\nPassword rotation is documented here.\n');
  const result = await readTask(root, 'password rotation', { ...recent, generatedStatus: 'interrupted' });
  assert.equal(result.coverage.generatedAt, null);
  assert.equal(result.coverage.generationAttemptAt, recent.generatedAt);
  assert.equal(result.coverage.wikiFreshness, 'unknown');
  assert.equal(result.candidates[0].source.stale, 'unknown');
  assert.match(result.diagnostics.join(' '), /generation incomplete/);
});

test('linked source reflects edits and deletions and refuses symlinks outside the workspace', async t => {
  const root = workspace(t);
  const outside = workspace(t);
  const privateSource = path.join(outside, 'src', 'private.mjs');
  const currentSource = path.join(root, 'src', 'rotate.mjs');
  fs.writeFileSync(privateSource, 'Private source outside selected workspace.');
  fs.symlinkSync(privateSource, path.join(root, 'src', 'outside.mjs'));
  fs.writeFileSync(currentSource, 'export const passwordRotation = "before";\n');
  fs.writeFileSync(path.join(root, 'openwiki', 'README.md'), '# Overview\nPassword rotation uses [current](../src/rotate.mjs) and [outside](../src/outside.mjs).\n');
  const first = await readTask(root, 'password rotation');
  const firstSource = first.candidates.find(item => item.source.kind === 'source');
  assert.match(firstSource.text, /before/);
  assert.ok(first.candidates.every(item => item.source.path !== privateSource));
  assert.match(first.diagnostics.join(' '), /outside permitted workspace/);
  fs.writeFileSync(currentSource, 'export const passwordRotation = "after";\n');
  const second = await readTask(root, 'password rotation');
  const secondSource = second.candidates.find(item => item.source.kind === 'source');
  assert.match(secondSource.text, /after/);
  assert.notEqual(secondSource.source.hash, firstSource.source.hash);
  fs.unlinkSync(currentSource);
  const third = await readTask(root, 'password rotation');
  assert.equal(third.coverage.sourceExcerpts, 0);
  assert.match(third.diagnostics.join(' '), /referenced file missing: src\/rotate\.mjs/);
});

test('manifest operations match the executable router and context CLI exposes owner evidence', t => {
  const root = workspace(t);
  fs.writeFileSync(path.join(root, 'openwiki', 'README.md'), '# Overview\nPassword rotation is documented here.\n');
  const run = (...args) => {
    const result = spawnSync(process.execPath, [cli, ...args, '--json'], { cwd: root, encoding: 'utf8', timeout: 3000 });
    assert.equal(result.status, 0, result.stderr || result.stdout);
    return JSON.parse(result.stdout);
  };
  const status = run('status');
  const commands = new Map(manifest.cli.subcommands.map(operation => [operation.name, operation]));
  assert.deepEqual([...commands.keys()].sort(), ['status', ...status.implemented.filter(name => name !== 'autorefresh')].sort());
  for (const operation of ['context', 'search', 'graph', 'lint']) assert.equal(commands.get(operation).effect, 'read');
  assert.equal(commands.get('generate').effect, 'write');
  for (const removed of ['token', 'watch', 'propagate']) assert.equal(commands.has(removed), false, `${removed} was removed with the bundled generator`);
  assert.equal(manifest.secrets, undefined, 'OpenWiki stores no provider credential');
  assert.equal(manifest.runtime.modules['context-provider'], 'src/context-provider.mjs');
  const evidence = run('context', 'password rotation');
  assert.equal(evidence.ok, true);
  assert.match(evidence.candidates[0].text, /Password rotation/);
  assert.equal(run('search', 'password rotation', '--limit', '1').count, 1);
  assert.equal(run('generate', '--dry-run').dryRun, true);
});
