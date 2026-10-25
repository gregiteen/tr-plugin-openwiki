import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { bootstrapOpenWiki } from '../src/bootstrap.mjs';

const cli = fileURLToPath(new URL('../cli.mjs', import.meta.url));
const command = `const {run}=await import(${JSON.stringify(new URL('../cli.mjs', import.meta.url).href)}); await run([process.execPath,${JSON.stringify(cli)},'openwiki',...process.argv.slice(1)]);`;

function fixture(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'openwiki-bootstrap-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  return { root, brain: path.join(root, 'brain'), projectRoot: path.join(root, 'project with spaces') };
}

test('bootstrap owns brain/repo pages and preserves authored content on repeated runs', t => {
  const { brain, projectRoot } = fixture(t);
  fs.mkdirSync(path.join(brain, 'openwiki'), { recursive: true });
  const authored = '# Authored notes\n\nKeep these exact bytes.\n';
  fs.writeFileSync(path.join(brain, 'openwiki', 'README.md'), authored);
  const first = bootstrapOpenWiki({ brain, projectRoot });
  assert.equal(first.ok, true);
  assert.equal(first.files_created, 11);
  assert.equal(first.files_preserved, 1);
  assert.equal(fs.readFileSync(path.join(brain, 'openwiki', 'README.md'), 'utf8'), authored);
  assert.match(fs.readFileSync(path.join(projectRoot, 'openwiki', 'README.md'), 'utf8'), /OpenWiki plugin/);
  assert.match(fs.readFileSync(path.join(projectRoot, 'openwiki', 'secrets.md'), 'utf8'), /total-recall auth secret/);
  const second = bootstrapOpenWiki({ brain, projectRoot });
  assert.equal(second.files_created, 0);
  assert.equal(second.files_preserved, 12);
});

test('dry run reports missing pages without creating selected roots', t => {
  const { brain, projectRoot } = fixture(t);
  const result = bootstrapOpenWiki({ brain, projectRoot, dryRun: true });
  assert.equal(result.files_planned, 12);
  assert.equal(result.files_created, 0);
  assert.equal(fs.existsSync(brain), false);
  assert.equal(fs.existsSync(projectRoot), false);
});

test('requires explicit absolute destinations and rejects invalid roots', t => {
  const { root, brain } = fixture(t);
  assert.throws(() => bootstrapOpenWiki(), /absolute directory path/);
  assert.throws(() => bootstrapOpenWiki({ brain: './relative' }), /absolute directory path/);
  fs.writeFileSync(brain, 'file, not directory');
  assert.throws(() => bootstrapOpenWiki({ brain }), /Unsafe documentation directory/);
  assert.equal(fs.readdirSync(root).length, 1);
});

test('rejects a symlinked wiki before any selected destination is created', t => {
  const { root, brain, projectRoot } = fixture(t);
  const outside = path.join(root, 'outside');
  fs.mkdirSync(outside);
  fs.mkdirSync(projectRoot);
  fs.symlinkSync(outside, path.join(projectRoot, 'openwiki'));
  assert.throws(() => bootstrapOpenWiki({ brain, projectRoot }), /Unsafe documentation directory/);
  assert.equal(fs.existsSync(brain), false);
  assert.deepEqual(fs.readdirSync(outside), []);
});

test('preserves existing page symlinks without modifying their targets', t => {
  const { root, brain } = fixture(t);
  const outside = path.join(root, 'authored.md');
  fs.writeFileSync(outside, 'authored elsewhere');
  fs.mkdirSync(path.join(brain, 'openwiki'), { recursive: true });
  fs.symlinkSync(outside, path.join(brain, 'openwiki', 'README.md'));
  const result = bootstrapOpenWiki({ brain });
  assert.equal(result.files_created, 5);
  assert.equal(result.files_preserved, 1);
  assert.equal(fs.readFileSync(outside, 'utf8'), 'authored elsewhere');
  assert.equal(fs.lstatSync(path.join(brain, 'openwiki', 'README.md')).isSymbolicLink(), true);
});

test('a non-file page blocks the entire bootstrap before writes', t => {
  const { brain } = fixture(t);
  fs.mkdirSync(path.join(brain, 'openwiki', 'skills.md'), { recursive: true });
  assert.throws(() => bootstrapOpenWiki({ brain }), /page is not a file/);
  assert.deepEqual(fs.readdirSync(path.join(brain, 'openwiki')), ['skills.md']);
});

test('actual CLI bootstrap emits JSON and succeeds without the Total Recall runtime', t => {
  const { brain, projectRoot } = fixture(t);
  const result = spawnSync(process.execPath, ['--input-type=module', '-e', command,
    'bootstrap', '--brain', brain, '--project-root', projectRoot, '--json'], {
    encoding: 'utf8', timeout: 5000, env: { PATH: '/nonexistent' },
  });
  assert.equal(result.status, 0, result.stderr);
  const report = JSON.parse(result.stdout);
  assert.equal(report.ok, true);
  assert.equal(report.files_created, 12);
  assert.equal(fs.existsSync(path.join(brain, 'openwiki', 'architecture.md')), true);
});

test('actual CLI bootstrap returns structured failure and nonzero status', t => {
  const { root } = fixture(t);
  const result = spawnSync(process.execPath, ['--input-type=module', '-e', command,
    'bootstrap', '--brain', 'relative', '--json'], { cwd: root, encoding: 'utf8', timeout: 5000 });
  assert.equal(result.status, 1);
  assert.equal(JSON.parse(result.stdout).ok, false);
  assert.match(result.stderr, /absolute directory path/);
  assert.deepEqual(fs.readdirSync(root), []);
});

test('prototype operation names are not executable handlers', () => {
  const result = spawnSync(process.execPath, ['--input-type=module', '-e', command, 'constructor', '--json'], { encoding: 'utf8', timeout: 5000 });
  assert.equal(result.status, 2);
  assert.equal(JSON.parse(result.stdout).ok, false);
});
