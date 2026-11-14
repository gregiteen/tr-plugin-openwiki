import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { hasWiki, isDue, readProjects, refreshProject, refreshProjectAsync, resolveGenerator, resolveKey, staleness } from '../src/refresh.mjs';

// The driver has no model default; these fixtures configure one.
let configDir, savedConfigPath;
before(() => {
  configDir = fs.mkdtempSync(path.join(os.tmpdir(), 'openwiki-refresh-config-'));
  savedConfigPath = process.env.OPENWIKI_CONFIG_PATH;
  process.env.OPENWIKI_CONFIG_PATH = path.join(configDir, 'openwiki.json');
  fs.writeFileSync(process.env.OPENWIKI_CONFIG_PATH, JSON.stringify({ provider: 'openrouter', model: 'fixture/model' }));
});
after(() => {
  if (savedConfigPath === undefined) delete process.env.OPENWIKI_CONFIG_PATH;
  else process.env.OPENWIKI_CONFIG_PATH = savedConfigPath;
  fs.rmSync(configDir, { recursive: true, force: true });
});

// These pin the failure the capability exists to end: pages that rot while every
// command involved reports success. A refresh is only real if the generated
// marker actually advanced, and a project without pages is skipped rather than
// silently given some.

function project(t, { wiki = true, generatedAt = '2025-01-01T00:00:00.000Z' } = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'openwiki-refresh-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  fs.mkdirSync(path.join(root, '.git'), { recursive: true });
  if (wiki) {
    fs.mkdirSync(path.join(root, 'openwiki'), { recursive: true });
    fs.writeFileSync(path.join(root, 'openwiki', 'architecture.md'), '# Architecture\n');
    if (generatedAt) {
      fs.writeFileSync(path.join(root, 'openwiki', '.last-update.json'), JSON.stringify({ updatedAt: generatedAt, command: 'update' }));
    }
  }
  return { name: path.basename(root), root };
}

/** A git stub: count is what staleness derives "commits since" from. */
function gitStub({ commits = 3, head = 'abc123', lastChange = '2026-01-01T00:00:00+00:00' } = {}) {
  return (bin, argv) => {
    if (argv.includes('rev-parse')) return { status: 0, stdout: `${head}\n`, error: null };
    if (argv.includes('--count')) return { status: 0, stdout: `${commits}\n`, error: null };
    if (argv.includes('log')) return { status: 0, stdout: `${lastChange}\n`, error: null };
    return { status: 1, stdout: '', error: null };
  };
}

test('async refresh keeps the native error and redacts the supplied credential', async t => {
  const p = project(t);
  const key = 'disposable-credential';
  const script = 'process.stderr.write("Planner rejected " + process.env.OPENROUTER_API_KEY + "\\n\\nError Diagnostics\\nStatus: 400\\n"); process.exitCode = 1;';
  const result = await refreshProjectAsync(p, {
    key, provider: 'openrouter', binary: process.execPath, binaryArgs: ['-e', script, '--'],
  });
  assert.equal(result.action, 'failed');
  assert.equal(result.exitCode, 1);
  assert.equal(result.reason, 'Planner rejected [REDACTED]');
  assert.equal(fs.readFileSync(path.join(p.root, 'openwiki', 'architecture.md'), 'utf8'), '# Architecture\n');
});

test('async refresh reports a terminated generator as a failed child', async t => {
  const result = await refreshProjectAsync(project(t), {
    key: 'disposable-credential', provider: 'openrouter', binary: process.execPath,
    binaryArgs: ['-e', 'process.kill(process.pid, "SIGTERM")', '--'],
  });
  assert.equal(result.action, 'failed');
  assert.equal(result.exitCode, 1);
  assert.equal(result.reason, 'generator stopped by SIGTERM');
});

test('a repository with no generated pages is initialized with --init', t => {
  const p = project(t, { wiki: false });
  assert.equal(hasWiki(p.root), false);
  const existing = path.join(p.root, '.github', 'workflows', 'openwiki-update.yml');
  fs.mkdirSync(path.dirname(existing), { recursive: true });
  fs.writeFileSync(existing, '# Existing operator file\n');
  const calls = [];
  const run = (bin, argv) => {
    if (bin === 'git') return gitStub()(bin, argv);
    calls.push({ bin, argv });
    fs.mkdirSync(path.join(p.root, 'openwiki'), { recursive: true });
    fs.writeFileSync(path.join(p.root, 'openwiki', 'overview.md'), '# Overview\n');
    fs.writeFileSync(path.join(p.root, 'openwiki', '.last-update.json'), JSON.stringify({ updatedAt: '2026-11-03T00:00:00.000Z' }));
    return { status: 0, stdout: '', stderr: '', error: null };
  };
  const result = refreshProject(p, { key: 'k', run, binary: 'openwiki' });
  assert.equal(result.action, 'initialized');
  assert.equal(hasWiki(p.root), true);
  assert.ok(calls.some(c => c.argv.includes('--init')));
  assert.ok(calls.some(c => c.argv.includes('--modelId')));
  assert.equal(fs.readFileSync(existing, 'utf8'), '# Existing operator file\n');
});

test('automatic initialization refuses fallback generators when the bundle is missing', t => {
  const p = project(t, { wiki: false });
  const run = (bin, argv) => {
    assert.equal(bin, 'git');
    return gitStub()(bin, argv);
  };
  const result = refreshProject(p, { key: 'k', run, pluginRoot: p.root });
  assert.equal(result.action, 'failed');
  assert.match(result.reason, /requires the bundled plugin generator/);
  assert.equal(hasWiki(p.root), false);
});

test('pages carrying no marker are stale', t => {
  const p = project(t, { generatedAt: null });
  const state = staleness(p.root, { git: gitStub() });
  assert.equal(state.generatedAt, null);
  assert.equal(state.stale, true);
});

test('pages older than the code are due; a run inside the interval is not', t => {
  const p = project(t);
  const due = isDue(p, { git: gitStub({ commits: 5 }), now: Date.parse('2026-06-01T00:00:00Z') });
  assert.equal(due.due, true);
  assert.equal(due.commitsSince, 5);

  const recent = project(t, { generatedAt: new Date().toISOString() });
  const held = isDue(recent, { git: gitStub({ commits: 5 }) });
  assert.equal(held.due, false);
  assert.equal(held.reason, 'refreshed recently');
});

test('an exit code of 0 is not proof: the marker must advance', t => {
  const p = project(t);
  // A refresh that claims success but rewrites nothing is exactly the defect
  // that left three repositories months stale.
  const noop = () => ({ status: 0, stdout: '', stderr: '', error: null });
  const result = refreshProject(p, { key: 'k', run: (bin, argv, opts) => (argv ? noop() : noop()) });
  assert.equal(result.action, 'failed');
  assert.match(result.reason, /no page changed/);
});

test('a run cut off mid-generation is partial, not a failure and not a success', t => {
  // Regression: the marker is written when generation BEGINS, so every refresh
  // killed by the runner's 600 s cap advanced the marker while the run was
  // still generating. Reporting that as 'refreshed' claimed success on an
  // incomplete run; reporting it as 'failed' hid that real pages were written.
  const p = project(t);
  const started = '2026-10-31T00:11:53.340Z';
  const run = (bin, argv) => {
    if (bin === 'git') return gitStub()(bin, argv);
    fs.writeFileSync(path.join(p.root, 'openwiki', 'architecture.md'), '# Rewritten\\n');
    fs.writeFileSync(path.join(p.root, 'openwiki', '.last-update.json'), JSON.stringify({ updatedAt: started, status: 'interrupted' }));
    fs.writeFileSync(path.join(p.root, 'openwiki', '.run.json'), JSON.stringify({ phase: 'generating' }));
    return { status: null, stdout: '', stderr: '', error: { code: 'ETIMEDOUT', message: 'spawnSync openwiki ETIMEDOUT' } };
  };
  const result = refreshProject(p, { key: 'k', run, binary: 'openwiki' });
  assert.equal(result.action, 'partial');
  assert.match(result.reason, /did not finish/);
  assert.equal(result.to, started);
});

test('a refresh that advances the marker is reported with its window', t => {
  const p = project(t);
  const advanced = '2026-10-29T21:36:58.911Z';
  const run = (bin, argv, opts) => {
    if (bin === 'git') return gitStub()(bin, argv);
    fs.writeFileSync(path.join(p.root, 'openwiki', '.last-update.json'), JSON.stringify({ updatedAt: advanced }));
    return { status: 0, stdout: '', stderr: '', error: null };
  };
  const result = refreshProject(p, { key: 'k', run });
  assert.equal(result.action, 'refreshed');
  assert.equal(result.to, advanced);
});

test('a non-zero exit is a failure carrying its reason', t => {
  const p = project(t);
  const run = (bin, argv) => (bin === 'git' ? gitStub()(bin, argv) : { status: 1, stdout: '', stderr: '', error: { message: 'boom', code: 1 } });
  const result = refreshProject(p, { key: 'k', run, binary: 'openwiki' });
  assert.equal(result.action, 'failed');
  assert.match(result.reason, /boom/);
});

test('a missing generator is reported, never silently skipped', t => {
  const p = project(t);
  const run = () => ({ status: 1, stdout: '', stderr: '', error: { code: 'ENOENT', message: 'spawnSync openwiki ENOENT' } });
  const empty = fs.mkdtempSync(path.join(os.tmpdir(), 'openwiki-nogen-'));
  t.after(() => fs.rmSync(empty, { recursive: true, force: true }));
  const saved = os.homedir;
  os.homedir = () => empty; // no npx cache, so resolution genuinely fails
  t.after(() => { os.homedir = saved; });
  const result = refreshProject(p, { key: 'k', run, pluginRoot: empty });
  assert.equal(result.action, 'failed');
  assert.match(result.reason, /no openwiki generator available/);
});

test('the credential comes from the auth plugin, and a refusal is not a key', () => {
  const calls = [];
  const run = (bin, argv) => {
    calls.push(argv.join(' '));
    if (argv.join(' ') === 'auth secret get OPENROUTER_API_KEY') return { status: 0, stdout: 'sk-or-v1-realvalue\n', error: null };
    return { status: 0, stdout: 'Credential commands belong to the auth plugin. Use total-recall auth secret --help.\n', error: null };
  };
  const found = resolveKey({ run, env: {} });
  assert.equal(found.key, 'sk-or-v1-realvalue');
  assert.match(found.from, /auth secret get/);
  assert.ok(calls.some((c) => c.startsWith('auth secret get')));

  // The refused form prints advice and exits 0, so only the text distinguishes it.
  const refused = resolveKey({ run: () => ({ status: 0, stdout: 'Credential commands belong to the auth plugin.\n', error: null }), env: {} });
  assert.equal(refused.key, null);
});

test('a project registry with duplicates and bad entries yields one root each', t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'openwiki-registry-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const a = path.join(dir, 'a');
  fs.mkdirSync(a);
  const registry = path.join(dir, 'registry.json');
  fs.writeFileSync(registry, JSON.stringify([
    { name: 'a', path: a },
    { name: 'a-again', path: a },
    { name: 'relative', path: 'not/absolute' },
    null,
    { name: 'b', path: path.join(dir, 'b') },
  ]));
  const projects = readProjects({ registry });
  assert.deepEqual(projects.map((p) => p.name), ['a', 'b']);
});

test('the report counts pages it actually found, not projects it looked at', async t => {
  // Regression: hasWiki was consulted only inside refreshProject, so every
  // registered project was reported as having pages and therefore "due".
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'openwiki-report-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const withPages = path.join(dir, 'has-wiki');
  const withoutPages = path.join(dir, 'no-wiki');
  fs.mkdirSync(path.join(withPages, 'openwiki'), { recursive: true });
  fs.writeFileSync(path.join(withPages, 'openwiki', 'architecture.md'), '# A\n');
  fs.writeFileSync(path.join(withPages, 'openwiki', '.last-update.json'), JSON.stringify({ updatedAt: '2025-01-01T00:00:00.000Z' }));
  fs.mkdirSync(withoutPages, { recursive: true });

  assert.equal(hasWiki(withPages), true);
  assert.equal(hasWiki(withoutPages), false);

  const registry = path.join(dir, 'registry.json');
  fs.writeFileSync(registry, JSON.stringify([{ name: 'has-wiki', path: withPages }, { name: 'no-wiki', path: withoutPages }]));
  const projects = readProjects({ registry });
  const reported = projects.map((p) => ({ ...p, wiki: hasWiki(p.root) }));
  assert.equal(reported.filter((r) => r.wiki).length, 1);
  assert.equal(reported.filter((r) => !r.wiki).length, 1);
});

test('a cached npx install is preferred over re-resolving through the network', t => {
  // Regression: npx was the fallback, so a slow registry failed the whole
  // refresh with 'spawnSync npx ETIMEDOUT' even though a fetched copy was
  // already sitting in the npx cache.
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'openwiki-npxcache-'));
  t.after(() => fs.rmSync(home, { recursive: true, force: true }));
  const binDir = path.join(home, '.npm', '_npx', 'abc123', 'node_modules', '.bin');
  fs.mkdirSync(binDir, { recursive: true });
  const cached = path.join(binDir, 'openwiki');
  fs.writeFileSync(cached, '#!/bin/sh\n');

  const empty = fs.mkdtempSync(path.join(os.tmpdir(), 'openwiki-nocache-'));
  t.after(() => fs.rmSync(empty, { recursive: true, force: true }));

  const run = (bin, argv) => (bin === 'which' ? { status: 1, stdout: '', error: null } : { status: 1, stdout: '', error: null });
  const resolved = resolveGenerator({ run, home, pluginRoot: empty });
  assert.equal(resolved.command, cached);
  assert.equal(resolved.via, 'npx cache');

  // With no cache and no PATH entry, npx is still offered, but labelled as the
  // network path so a timeout is attributable.
  // `which openwiki` must fail while `which npx` succeeds, or this resolves as PATH.
  const viaNpx = resolveGenerator({
    run: (bin, argv) => (bin === 'which' && argv[0] === 'npx'
      ? { status: 0, stdout: '/usr/bin/npx\n', error: null }
      : { status: 1, stdout: '', error: null }),
    home: empty,
    pluginRoot: empty,
  });
  assert.match(viaNpx.via, /network/);
});

test('resolveGenerator discovers bundled vendor/openwiki.mjs', () => {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const res = resolveGenerator({ pluginRoot: root });
  assert.equal(res.via, 'bundled plugin generator');
  assert.equal(res.command, process.execPath);
  assert.ok(res.args[0].endsWith(path.join('vendor', 'openwiki.mjs')));
});
