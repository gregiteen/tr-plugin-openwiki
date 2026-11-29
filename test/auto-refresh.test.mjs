import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { EventEmitter } from 'node:events';
import { DEFAULT_IGNORES, EXCLUDED, NO_WIKI, buildGeneratorInvocation, effectiveIgnores, ensureDefaultIgnores, generationMode, ignoreMatches, ignorePathspecs, isDue, readProjects, refreshProject, refreshProjectAsync, staleness, versionOnlyCommits } from '../src/refresh.mjs';
import { refreshDiagnostics } from '../src/refresh-diagnostics.mjs';
import { loadOpenWikiConfig, resetOpenWikiConfig, setExcludedRoots } from '../src/config.mjs';
import { generateWiki } from '../src/generate.mjs';
import { propagateUpdates } from '../src/upstream-watcher.mjs';
import { autoRefreshBudgetMs, excludeCommand, refreshCommand, scheduleCommand } from '../cli.mjs';

const commit = 'a'.repeat(40), nextCommit = 'b'.repeat(40);
const completedAt = '2026-11-09T22:00:00.000Z';
const SIX_HOURS = 6 * 60 * 60 * 1000;
let configHome, savedConfig;
before(() => {
  configHome = fs.mkdtempSync(path.join(os.tmpdir(), 'openwiki-auto-config-'));
  savedConfig = process.env.OPENWIKI_CONFIG_PATH;
  process.env.OPENWIKI_CONFIG_PATH = path.join(configHome, 'config.json');
  fs.writeFileSync(process.env.OPENWIKI_CONFIG_PATH, JSON.stringify({ provider: 'openrouter', model: 'fixture/model' }));
});
after(() => {
  if (savedConfig === undefined) delete process.env.OPENWIKI_CONFIG_PATH;
  else process.env.OPENWIKI_CONFIG_PATH = savedConfig;
  fs.rmSync(configHome, { recursive: true, force: true });
});

function fixture(t, { git = true, pages = true } = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'openwiki-auto-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  if (git) fs.mkdirSync(path.join(root, '.git'));
  if (pages) {
    fs.mkdirSync(path.join(root, 'openwiki'));
    fs.writeFileSync(path.join(root, 'openwiki', 'index.md'), '# Before\n');
    json(root, '.last-update.json', { updatedAt: '2026-11-09T21:59:59.000Z' });
  }
  return { name: path.basename(root), root };
}
function json(root, file, data) {
  fs.mkdirSync(path.join(root, 'openwiki'), { recursive: true });
  fs.writeFileSync(path.join(root, 'openwiki', file), JSON.stringify(data));
}
function read(root, file) { return JSON.parse(fs.readFileSync(path.join(root, 'openwiki', file), 'utf8')); }
function gitStub(_command, args) {
  if (args.includes('HEAD') && args.includes('rev-parse')) return { status: 0, stdout: commit };
  if (args.includes('log')) return { status: 0, stdout: '2026-11-09T21:00:00Z' };
  if (args.includes('rev-list')) return { status: 0, stdout: '1' };
  return { status: 1, stdout: '' };
}
function complete(root) {
  json(root, '.last-update.json', { updatedAt: completedAt, status: 'complete' });
  json(root, '.run.json', { mode: 'init', phase: 'complete' });
}
function child(run) {
  return (_command, args, options) => {
    const proc = new EventEmitter();
    proc.stdout = new EventEmitter(); proc.stderr = new EventEmitter();
    queueMicrotask(() => run(proc, args, options));
    return proc;
  };
}

for (const pages of [true, false]) {
  for (const asyncRun of [false, true]) {
    test(`interrupted init resumes with saved state (${pages ? 'pages' : 'no pages'}, ${asyncRun ? 'async' : 'sync'})`, async t => {
      const p = fixture(t, { pages });
      const saved = { mode: 'init', phase: 'generating', runId: 'keep-this-run', plan: { pages: ['pending'] } };
      json(p.root, '.run.json', saved);
      json(p.root, '.last-update.json', { updatedAt: completedAt, status: 'interrupted' });
      assert.equal(generationMode(p.root), 'init');
      // The refresh never resumes a creation: only `openwiki generate` does.
      for (const now of [Date.parse(completedAt), Date.parse(completedAt) + SIX_HOURS + 1]) {
        const state = isDue(p, { git: gitStub, now });
        assert.equal(state.due, false, 'An interrupted creation is never resumed by the refresh');
        assert.equal(state.uninitialized, true);
        assert.equal(state.reason, NO_WIKI);
      }
      assert.equal(isDue(p, { git: gitStub, force: true }).due, false, '--force does not create a wiki either');
      const check = args => {
        assert.ok(args.includes('--init'));
        assert.ok(!args.includes('--update'));
        assert.deepEqual(read(p.root, '.run.json'), saved, 'The driver must preserve progress');
        complete(p.root);
      };
      // Advance the marker from the interrupted attempt.
      json(p.root, '.last-update.json', { updatedAt: '2026-11-09T21:59:59Z', status: 'interrupted' });
      const options = { key: 'fixture-secret', binary: 'fixture-generator', git: gitStub, clock: () => Date.parse(completedAt) };
      const result = asyncRun
        ? await refreshProjectAsync(p, { ...options, spawnProcess: child((proc, args) => { check(args); proc.emit('close', 0, null); }) })
        : refreshProject(p, { ...options, run: (bin, args) => { if (bin === 'git') return gitStub(bin, args); check(args); return { status: 0 }; } });
      assert.equal(result.action, 'initialized');
      assert.deepEqual(read(p.root, '.generation.json'), { commit, completedAt });
      assert.equal(result.generationCommit, commit);
      assert.equal(result.generationTime, completedAt);
      assert.equal(result.commitsSince, 0);
      assert.equal(result.stale, false);
    });
  }
}

test('a completed init uses update and an interrupted update stays update', t => {
  const p = fixture(t);
  for (const state of [{ mode: 'init', phase: 'complete' }, { mode: 'update', phase: 'generating' }]) {
    json(p.root, '.run.json', state);
    assert.equal(generationMode(p.root), 'update');
  }
});

test('non-git brains are skipped even with force, without resolving a key or running a generator', async t => {
  const p = fixture(t, { git: false });
  const git = () => ({ status: 128, stdout: '' });
  assert.deepEqual(isDue(p, { force: true, git }), { due: false, skipped: true, reason: 'not a git repository' });
  assert.equal(refreshProject(p, { run: git }).action, 'skipped');
  assert.equal((await refreshProjectAsync(p, { git, spawnProcess: () => assert.fail('must not spawn') })).action, 'skipped');
  await capture(async () => {
    const result = await refreshCommand(['--apply', '--force', '--json'], {
      read: () => [p], dueFor: (project, options) => isDue(project, { ...options, git }),
      getKey: () => assert.fail('must not request credentials'),
    });
    assert.equal(result.ok, true);
    assert.equal(result.counts.skipped, 1);
    assert.equal(result.counts.due, 0);
  });
  assert.ok(!fs.existsSync(path.join(p.root, 'openwiki', '.generation.json')));
});

test('a non-git brain nested under a repository is not treated as that repository', t => {
  const p = fixture(t, { git: false });
  const git = (_bin, args) => ({ status: 0, stdout: args.includes('--show-toplevel') ? path.dirname(p.root) : 'true' });
  assert.equal(isDue(p, { force: true, git }).skipped, true);
});

for (const outcome of ['failure', 'signal', 'timeout', 'partial', 'noop']) {
  test(`${outcome} retains the successful commit and full redacted attempt output`, async t => {
    const p = fixture(t);
    const prior = { commit: nextCommit, completedAt: '2026-11-08T00:00:00.000Z' };
    json(p.root, '.generation.json', prior);
    const key = 'fixture-secret';
    const stdout = `first line ${key}\n${'x'.repeat(70000)}\nlast line`;
    const result = await refreshProjectAsync(p, {
      key, binary: 'fixture-generator', git: gitStub,
      spawnProcess: child(proc => {
        if (outcome !== 'noop') complete(p.root);
        if (outcome !== 'noop') fs.unlinkSync(path.join(p.root, 'openwiki', '.generation.json'));
        if (outcome === 'partial') json(p.root, '.run.json', { mode: 'update', phase: 'generating' });
        proc.stdout.emit('data', stdout);
        proc.stderr.emit('data', `Error Diagnostics\nProvider returned error: context_length_exceeded ${key}`);
        if (outcome === 'timeout') proc.emit('error', Object.assign(new Error('fixture timeout'), { code: 'ETIMEDOUT' }));
        proc.emit('close', outcome === 'signal' ? null : outcome === 'failure' ? 1 : 0, outcome === 'signal' ? 'SIGTERM' : null);
      }),
    });
    assert.equal(result.action, outcome === 'partial' ? 'partial' : 'failed');
    if (outcome === 'signal') { assert.equal(result.exitCode, 1); assert.match(result.reason, /SIGTERM/); }
    if (outcome === 'failure') assert.match(result.reason, /context_length_exceeded/);
    assert.deepEqual(read(p.root, '.generation.json'), prior);
    assert.equal(result.generationCommit, prior.commit);
    assert.equal(result.generationTime, prior.completedAt);
    const attempt = read(p.root, '.refresh-attempt.json');
    assert.equal(attempt.stdout, stdout.replace(key, '[REDACTED]'));
    assert.ok(!JSON.stringify(attempt).includes(key));
    assert.ok(!result.reason.includes(key));
    assert.equal(fs.statSync(result.logPath).mode & 0o777, 0o600);
  });
}

test('commit range detects old-dated commits and unknown history remains stale', t => {
  const p = fixture(t);
  json(p.root, '.generation.json', { commit, completedAt });
  const calls = [];
  const git = (bin, args) => { calls.push(args); return gitStub(bin, args); };
  const state = staleness(p.root, { git });
  assert.equal(state.generationCommit, commit);
  assert.equal(state.generationTime, completedAt);
  assert.equal(state.stale, true);
  const range = calls.find(args => args.includes('rev-list'));
  assert.ok(range.includes(`${commit}..HEAD`));
  assert.ok(!range.some(arg => arg.startsWith('--since=')));
  assert.equal(staleness(p.root, { git: (bin, args) => args.includes('rev-list') ? { status: 128 } : gitStub(bin, args) }).stale, true);
});

test('legacy and malformed generation receipts do not invent a generation commit or time', t => {
  const p = fixture(t);
  for (const receipt of [null, { commit, completedAt: 'invalid' }, { commit: '--unsafe', completedAt }]) {
    if (receipt) json(p.root, '.generation.json', receipt);
    const state = staleness(p.root, { git: gitStub });
    assert.equal(state.generationCommit, null);
    assert.equal(state.generationTime, null);
  }
});

test('successful repositories keep separate commit receipts when HEAD moves during generation', async t => {
  const first = fixture(t), second = fixture(t);
  let head = commit;
  for (const p of [first, second]) {
    const source = head;
    const result = await refreshProjectAsync(p, {
      key: 'fixture-secret', binary: 'fixture-generator',
      git: (bin, args) => args.includes('rev-parse') ? { status: 0, stdout: head } : gitStub(bin, args),
      clock: () => Date.parse(completedAt),
      spawnProcess: child(proc => { complete(p.root); head = nextCommit; proc.emit('close', 0, null); }),
    });
    assert.equal(result.generationCommit, source);
    assert.equal(result.stale, source !== head);
  }
  assert.deepEqual(read(first.root, '.generation.json'), { commit, completedAt });
  assert.deepEqual(read(second.root, '.generation.json'), { commit: nextCommit, completedAt });
});

test('real asynchronous child completion and signal failure use the same receipt contract', async t => {
  const p = fixture(t);
  const script = path.join(p.root, 'fixture-generator.mjs');
  fs.writeFileSync(script, `import fs from 'node:fs';
    fs.writeFileSync('openwiki/.last-update.json', JSON.stringify({updatedAt: ${JSON.stringify(completedAt)}, status: 'complete'}));
    process.stdout.write('fixture generator output');
    if (process.argv.includes('--signal')) process.kill(process.pid, 'SIGTERM');
  `);
  const options = { key: 'fixture-secret', binary: process.execPath, binaryArgs: [script], git: gitStub };
  const success = await refreshProjectAsync(p, options);
  assert.equal(success.action, 'refreshed');
  const receipt = read(p.root, '.generation.json');
  const failed = await refreshProjectAsync(p, { ...options, binaryArgs: [script, '--signal'] });
  assert.equal(failed.action, 'failed');
  assert.equal(failed.signal, 'SIGTERM');
  assert.deepEqual(read(p.root, '.generation.json'), receipt);
  assert.equal(read(p.root, '.refresh-attempt.json').stdout, 'fixture generator output');
});

async function capture(work) {
  const output = [], log = console.log, exitCode = process.exitCode;
  console.log = (...args) => output.push(args.join(' '));
  process.exitCode = undefined;
  try { await work(output); } finally { console.log = log; process.exitCode = exitCode; }
}

async function quiet(work) {
  const log = console.log, error = console.error;
  console.log = () => {}; console.error = () => {};
  try { return await work(); } finally { console.log = log; console.error = error; }
}

test('CLI continues after a thrown project failure and makes partial results nonzero', async t => {
  const projects = [fixture(t), fixture(t), fixture(t)];
  await capture(async () => {
    let index = 0;
    const result = await refreshCommand(['--apply', '--concurrency=1', '--json'], {
      read: () => projects, dueFor: () => ({ due: true }), configFor: () => ({ model: 'fixture/model' }), getKey: () => ({ key: 'fixture-key' }),
      refresh: async () => { index++; if (index === 1) throw new Error('fixture failure'); return { action: index === 2 ? 'partial' : 'refreshed', generationCommit: commit, generationTime: completedAt }; },
    });
    assert.equal(index, 3);
    assert.equal(result.ok, false);
    assert.equal(process.exitCode, 1);
    assert.equal(result.counts.partial, 1);
    assert.equal(result.counts.failed, 1);
    assert.equal(result.counts.refreshed, 1);
    assert.equal(result.reports[2].generationCommit, commit);
  });
});

test('text summary places failures after skipped brains', async t => {
  const projects = [fixture(t), fixture(t)];
  await capture(async output => {
    await refreshCommand([], {
      read: () => projects,
      dueFor: p => { if (p === projects[0]) throw new Error('fixture repository error'); return { skipped: true, reason: 'not a git repository' }; },
    });
    assert.equal(process.exitCode, 1);
    assert.match(output.at(-1), /fixture repository error/);
    assert.match(output.at(-2), /outside repository generation/);
  });
});

test('diagnostics reads complete retained output and task events through the owner service', async t => {
  const p = fixture(t);
  const attempt = { stdout: 'begin\n' + 'x'.repeat(70000) + '\nend', stderr: 'fixture failure' };
  json(p.root, '.refresh-attempt.json', attempt);
  const event = { kind: 'plugin.task_run', plugin_id: 'openwiki', command: 'auto-refresh', slot: 'fixture-slot', ok: false, output_tail: 'retained tail' };
  const result = await refreshDiagnostics({ projects: [p], vaultRoot: p.root, slot: 'fixture-slot', listEvents: async options => {
    assert.equal(options.vaultRoot, p.root);
    return [{ timestamp: completedAt, content: JSON.stringify(event) }, { content: 'invalid' }, { payload: { ...event, command: 'watch' } }];
  } });
  assert.equal(result.ok, true);
  assert.deepEqual(result.reports[0].attempt, attempt);
  assert.deepEqual(result.taskEvents, [{ at: completedAt, ...event }]);
});

test('missing logs and an event owner failure remain explicit', async t => {
  const p = fixture(t);
  const result = await refreshDiagnostics({ projects: [p], listEvents: async () => { throw new Error('fixture event owner unavailable'); } });
  assert.equal(result.ok, false);
  assert.match(result.eventError, /unavailable/);
  assert.match(result.reports[0].logError, /No retained generator output/);
  assert.match(result.note, /cannot be reconstructed/);
});

// REFRESH-COST-01: a scheduled refresh spends only on runs that can finish.

test('an attempt killed before it ends still holds the next retry for the interval', t => {
  const p = fixture(t);
  json(p.root, '.last-update.json', { updatedAt: '2026-11-01T00:00:00.000Z', status: 'interrupted' });
  json(p.root, '.run.json', { mode: 'update', phase: 'generating' });
  json(p.root, '.refresh-started.json', { startedAt: completedAt, sourceCommit: commit });
  const held = isDue(p, { git: gitStub, now: Date.parse(completedAt) + 30 * 60 * 1000 });
  assert.equal(held.due, false);
  assert.equal(held.held, true);
  assert.match(held.reason, /resumes after 2026-11-10T04:00:00.000Z/);
  assert.equal(isDue(p, { git: gitStub, now: Date.parse(completedAt) + SIX_HOURS + 1 }).due, true);
});

test('a failed initialization is never retried by the refresh', t => {
  const p = fixture(t, { pages: false });
  json(p.root, '.refresh-attempt.json', { startedAt: completedAt, action: 'failed' });
  const held = isDue(p, { git: gitStub, now: Date.parse(completedAt) + 60 * 1000 });
  assert.equal(held.due, false);
  assert.equal(held.uninitialized, true);
  assert.equal(isDue(p, { git: gitStub, now: Date.parse(completedAt) + SIX_HOURS + 1 }).due, false);
});

// REFRESH-COST-03: wikis only for the operator's own repositories.

test('a registered repository with no wiki is reported, never created', async t => {
  const p = fixture(t, { pages: false });
  let refreshed = 0;
  const payload = await quiet(() => refreshCommand(['--apply', '--json'], {
    read: () => [p], dueFor: (project, options) => isDue(project, { ...options, git: gitStub }),
    refresh: async () => { refreshed++; return { action: 'initialized' }; },
    getKey: () => ({ key: 'fixture-secret', from: 'fixture' }),
  }));
  assert.equal(refreshed, 0, 'No generator runs for a repository without a wiki');
  assert.equal(payload.reports[0].action, 'no-wiki');
  assert.equal(payload.counts.due, 0);
  assert.equal(payload.counts.uninitialized, 1);
});

test('an excluded repository is never refreshed, even when stale or forced', async t => {
  const p = { ...fixture(t), excluded: true };
  assert.deepEqual(isDue(p, { git: gitStub, force: true }), { due: false, excluded: true, reason: EXCLUDED });
  let refreshed = 0;
  const payload = await quiet(() => refreshCommand(['--apply', '--force', '--json'], {
    read: () => [p], dueFor: (project, options) => isDue(project, { ...options, git: gitStub }),
    refresh: async () => { refreshed++; return { action: 'refreshed' }; },
    getKey: () => ({ key: 'fixture-secret', from: 'fixture' }),
  }));
  assert.equal(refreshed, 0);
  assert.equal(payload.reports[0].action, 'excluded');
  assert.equal(payload.counts.excluded, 1);
  assert.equal(payload.counts.withPages, 0);
});

test('readProjects marks excluded roots and keeps everything else', t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'openwiki-exclude-registry-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const registry = path.join(dir, 'registry.json');
  const mine = path.join(dir, 'mine'), clone = path.join(dir, 'clone');
  fs.writeFileSync(registry, JSON.stringify([{ name: 'mine', path: mine }, { name: 'clone', path: clone }]));
  const projects = readProjects({ registry, exclude: [clone] });
  assert.deepEqual(projects.map((p) => [p.name, p.excluded]), [['mine', false], ['clone', true]]);
});

test('openwiki exclude adds by name or path, lists, and removes', async t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'openwiki-exclude-cmd-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const configPath = path.join(dir, 'openwiki.json');
  fs.writeFileSync(configPath, JSON.stringify({ provider: 'openrouter', model: 'fixture/model' }));
  const clone = path.join(dir, 'clone'), backup = path.join(dir, 'backup.bak');
  const deps = {
    read: () => [{ name: 'clone', root: clone }],
    load: () => loadOpenWikiConfig({ configPath }),
    save: (roots) => setExcludedRoots(roots, { configPath }),
  };
  let payload = await quiet(() => excludeCommand(['clone', backup, '--json'], deps));
  assert.deepEqual(payload.exclude, [backup, clone].sort());
  assert.equal(loadOpenWikiConfig({ configPath }).model, 'fixture/model', 'Other settings survive');
  payload = await quiet(() => excludeCommand(['--json'], deps));
  assert.equal(payload.changed, false);
  assert.equal(payload.exclude.length, 2);
  payload = await quiet(() => excludeCommand(['clone', '--remove', '--json'], deps));
  assert.deepEqual(payload.exclude, [backup]);
  const exitCode = process.exitCode;
  payload = await quiet(() => excludeCommand(['not-registered', '--json'], deps));
  assert.equal(payload, undefined, 'A bare name that is not registered is refused');
  assert.equal(process.exitCode, 1);
  process.exitCode = exitCode;
  // A config reset keeps the list.
  resetOpenWikiConfig({ configPath });
  assert.deepEqual(loadOpenWikiConfig({ configPath }).exclude, [backup]);
});

test('generate refuses an excluded repository', async t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'openwiki-exclude-generate-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const saved = fs.readFileSync(process.env.OPENWIKI_CONFIG_PATH, 'utf8');
  t.after(() => fs.writeFileSync(process.env.OPENWIKI_CONFIG_PATH, saved));
  setExcludedRoots([root]);
  await assert.rejects(generateWiki({ targetPath: root, dryRun: true }), /excluded from OpenWiki/);
});

test('propagation skips excluded repositories and unfinished wikis', async t => {
  const mine = fixture(t), clone = { ...fixture(t), excluded: true }, unfinished = fixture(t, { pages: false });
  const payload = await propagateUpdates({
    dryRun: true,
    statePath: path.join(configHome, 'upstream-state.json'),
    projectsReader: () => [mine, clone, unfinished],
  });
  assert.deepEqual(payload.reports.map((r) => r.name), [mine.name]);
});

for (const asyncRun of [false, true]) {
  test(`the attempt start is recorded before the generator runs (${asyncRun ? 'async' : 'sync'})`, async t => {
    const p = fixture(t);
    const check = () => {
      const started = read(p.root, '.refresh-started.json');
      assert.equal(started.startedAt, new Date(Date.parse(completedAt)).toISOString());
      assert.equal(started.sourceCommit, commit);
    };
    const options = { key: 'fixture-secret', binary: 'fixture-generator', git: gitStub, now: Date.parse(completedAt), clock: () => Date.parse(completedAt) };
    if (asyncRun) await refreshProjectAsync(p, { ...options, spawnProcess: child(proc => { check(); proc.emit('close', null, 'SIGTERM'); }) });
    else refreshProject(p, { ...options, run: (bin, args) => { if (bin === 'git') return gitStub(bin, args); check(); return { status: null, signal: 'SIGTERM' }; } });
    assert.equal(isDue(p, { git: gitStub, now: Date.parse(completedAt) + 60 * 1000 }).due, false);
  });
}

test('no generation starts without time to finish inside the budget', async t => {
  const projects = [fixture(t), fixture(t), fixture(t)];
  let now = 0, started = 0;
  await capture(async () => {
    const result = await refreshCommand(['--apply', '--concurrency=1', '--budget-ms=540000', '--json'], {
      read: () => projects, dueFor: () => ({ due: true }), configFor: () => ({ model: 'fixture/model', timeout_ms: 300000 }), getKey: () => ({ key: 'fixture-key' }),
      clock: () => now,
      refresh: async () => { started++; now += 250000; return { action: 'refreshed', generationCommit: commit, generationTime: completedAt }; },
    });
    assert.equal(started, 1, 'the second generation would end after the budget');
    assert.equal(result.counts.deferred, 2);
    assert.match(result.note, /2 project\(s\) not started: fewer than 300s left/);
    assert.equal(result.ok, true, 'deferred work is not a failure');
  });
});

// REFRESH-STALL-01: a per-wiki timeout above the run budget started nothing
// every night from 2026-11-18 while the run reported success.
test('a per-wiki timeout longer than the run budget fails the run and names both limits', async t => {
  const projects = [fixture(t), fixture(t)];
  let started = 0;
  await capture(async () => {
    process.exitCode = 0;
    const result = await refreshCommand(['--apply', '--budget-ms=540000', '--json'], {
      read: () => projects, dueFor: () => ({ due: true }), configFor: () => ({ model: 'fixture/model', timeout_ms: 900000 }), getKey: () => ({ key: 'fixture-key' }),
      clock: () => 0,
      refresh: async () => { started++; return { action: 'refreshed' }; },
    });
    assert.equal(started, 0);
    assert.equal(result.ok, false);
    assert.equal(result.counts.deferred, 2);
    assert.match(result.error, /one wiki may take 900s .* this run has 540s/);
    assert.equal(process.exitCode, 1);
    process.exitCode = 0;
  });
});

test('due work that starts nothing is a failed run', async t => {
  const projects = [fixture(t)];
  await capture(async () => {
    process.exitCode = 0;
    const result = await refreshCommand(['--apply', '--budget-ms=400000', '--json'], {
      read: () => projects, dueFor: () => ({ due: true }), configFor: () => ({ model: 'fixture/model', timeout_ms: 300000 }), getKey: () => ({ key: 'fixture-key' }),
      clock: (() => { let calls = 0; return () => (calls++ === 0 ? 0 : 200000); })(),
      refresh: async () => assert.fail('must not start'),
    });
    assert.equal(result.ok, false);
    assert.match(result.error, /1 project\(s\) due and none started/);
    assert.equal(process.exitCode, 1);
    process.exitCode = 0;
  });
});

test('a credit refusal stops the remaining queue', async t => {
  const projects = [fixture(t), fixture(t), fixture(t), fixture(t)];
  let started = 0;
  await capture(async () => {
    const result = await refreshCommand(['--apply', '--concurrency=1', '--json'], {
      read: () => projects, dueFor: () => ({ due: true }), configFor: () => ({ model: 'fixture/model' }), getKey: () => ({ key: 'fixture-key' }),
      refresh: async () => { started++; return { action: 'failed', reason: 'Provider returned error: 402 This request requires more credits' }; },
    });
    assert.equal(started, 1);
    assert.equal(result.counts.failed, 1);
    assert.equal(result.counts.deferred, 3);
    assert.match(result.note, /refused .* for credit/);
    assert.equal(process.exitCode, 1);
  });
});

test('auto-refresh budget sits a minute inside its task timeout', async t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'openwiki-manifest-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const manifest = path.join(dir, 'plugin.json');
  fs.writeFileSync(manifest, JSON.stringify({ tasks: [{ command: 'auto-refresh', timeout_ms: 600000 }] }));
  assert.equal(autoRefreshBudgetMs(manifest), 540000);
  assert.equal(autoRefreshBudgetMs(path.join(dir, 'missing.json')), 540000);
  const shipped = JSON.parse(fs.readFileSync(new URL('../plugin.json', import.meta.url), 'utf8'));
  const task = shipped.tasks.find(entry => entry.command === 'auto-refresh');
  assert.equal(task.placement, 'selected-node', 'the scheduled refresh runs only where an operator selects it');
});

// REFRESH-COST-02: refresh from real changes, on a schedule, with a chosen model.

test('default ignores cover lockfiles, root instruction files and copied skills, not real code', () => {
  for (const file of ['package-lock.json', 'jsn/package-lock.json', 'CLAUDE.md', '.cursorrules', '.cursor/rules/total-recall.mdc', '.agent/skills/total-recall/SKILL.md', '.claude/skills/ssss/SKILL.md']) {
    assert.ok(DEFAULT_IGNORES.some(pattern => ignoreMatches(pattern, file)), `${file} is ignored`);
  }
  for (const file of ['package.json', 'src/CLAUDE.md', 'docs/AGENTS.md', '.agent/skills/jsn/SKILL.md', 'scaffold/.agent/skills/total-recall/SKILL.md', 'scripts/serve.mjs']) {
    assert.ok(!DEFAULT_IGNORES.some(pattern => ignoreMatches(pattern, file)), `${file} stays in scope`);
  }
});

test('a path the wiki cites is never ignored', t => {
  const p = fixture(t);
  fs.mkdirSync(path.join(p.root, 'openwiki', '.claims'), { recursive: true });
  json(p.root, '.claims/architecture.json', { claims: [{ evidence: [{ resource: 'repo://CLAUDE.md#L1-L4' }] }] });
  fs.writeFileSync(path.join(p.root, 'openwiki', 'index.md'), '---\nsources:\n  - resource: repo://.agent/skills/total-recall/SKILL.md\n---\n# Index\n');
  const patterns = effectiveIgnores(p.root);
  assert.ok(!patterns.includes('/CLAUDE.md'));
  assert.ok(!patterns.includes('/.agent/skills/total-recall/'));
  assert.ok(patterns.includes('package-lock.json'));
});

test('the managed ignore block keeps the owner lines and rewrites only when it changes', t => {
  const p = fixture(t);
  const file = path.join(p.root, '.openwikiignore');
  fs.writeFileSync(file, '# mine\n/docs/projects/\n');
  assert.equal(ensureDefaultIgnores(p.root, ['package-lock.json']).written, true);
  const first = fs.readFileSync(file, 'utf8');
  assert.match(first, /^# mine\n\/docs\/projects\/\n\n# >>> total-recall openwiki defaults/);
  assert.match(first, /\npackage-lock\.json\n# <<< total-recall openwiki defaults\n$/);
  assert.equal(ensureDefaultIgnores(p.root, ['package-lock.json']).written, false);
  ensureDefaultIgnores(p.root, ['package-lock.json', '/CLAUDE.md']);
  const second = fs.readFileSync(file, 'utf8');
  assert.equal(second.match(/# >>> total-recall/g).length, 1, 'one managed block');
  assert.match(second, /^# mine\n\/docs\/projects\/\n/);
  assert.match(second, /\n\/CLAUDE\.md\n# <<< /);
});

test('staleness leaves ignored paths out of the commit count', t => {
  const p = fixture(t);
  json(p.root, '.generation.json', { commit, completedAt });
  let scope = null;
  const git = (_command, args) => {
    if (args.includes('rev-list')) { scope = args.slice(args.indexOf('--')); return { status: 0, stdout: '0' }; }
    return gitStub(_command, args);
  };
  assert.equal(staleness(p.root, { git }).commitsSince, 0);
  assert.ok(scope.includes(':!openwiki'));
  assert.ok(scope.includes(':(exclude,glob)**/package-lock.json'));
  assert.ok(scope.includes(':(exclude)CLAUDE.md'));
  assert.ok(scope.includes(':(exclude).agent/skills/total-recall'));
});

test('ignorePathspecs anchors root patterns and globs bare names', () => {
  assert.deepEqual(ignorePathspecs(['yarn.lock', '/AGENTS.md', '/.claude/skills/ssss/']), [':(exclude,glob)**/yarn.lock', ':(exclude)AGENTS.md', ':(exclude).claude/skills/ssss']);
});

test('no configured model stops a refresh before credentials or any generator run', async t => {
  const p = fixture(t);
  assert.throws(() => buildGeneratorInvocation({ config: {} }), /No OpenWiki model is configured/);
  await capture(async () => {
    const result = await refreshCommand(['--apply', '--json'], {
      read: () => [p], dueFor: () => ({ due: true }), configFor: () => ({ model: null }),
      getKey: () => assert.fail('must not read a credential'), refresh: () => assert.fail('must not refresh'),
    });
    assert.equal(result, undefined);
    assert.equal(process.exitCode, 1);
  });
});

test('the generator receives the configured model and the ignore block is written first', async t => {
  const p = fixture(t);
  const options = { key: 'fixture-secret', binary: 'fixture-generator', git: gitStub, clock: () => Date.parse(completedAt) };
  await refreshProjectAsync(p, { ...options, model: 'fixture/chosen', spawnProcess: child((proc, args) => {
    assert.deepEqual(args.slice(-2), ['--modelId', 'fixture/chosen']);
    assert.ok(fs.readFileSync(path.join(p.root, '.openwikiignore'), 'utf8').includes('package-lock.json'));
    complete(p.root);
    proc.emit('close', 0, null);
  }) });
});

test('repositories refresh two at a time by default', async t => {
  const projects = [fixture(t), fixture(t), fixture(t), fixture(t)];
  let running = 0, peak = 0;
  await capture(async () => {
    await refreshCommand(['--apply', '--json'], {
      read: () => projects, dueFor: () => ({ due: true }), configFor: () => ({ model: 'fixture/model' }), getKey: () => ({ key: 'fixture-key' }),
      refresh: async () => { running++; peak = Math.max(peak, running); await new Promise(r => setTimeout(r, 5)); running--; return { action: 'refreshed' }; },
    });
  });
  assert.equal(peak, 2);
});

test('schedule selects, reports and clears the node that runs the nightly refresh', async () => {
  let record = { task_nodes: { other: 'cloud' } };
  const core = {
    getPlugin: () => ({ valid: true, manifest: { tasks: [{ command: 'auto-refresh', schedule: '20 1-5 * * *', placement: 'selected-node' }] } }),
    readPluginRecord: () => record,
    patchPluginRecord: async (_plugin, patch) => { record = { ...record, ...patch }; },
    getMeshSelf: () => ({ hostname: 'macmini.mesh.example' }),
  };
  await capture(async (output) => {
    await scheduleCommand(['--node', 'self', '--json'], { core, config: () => ({ model: 'fixture/model' }) });
    assert.deepEqual(record.task_nodes, { other: 'cloud', 'auto-refresh': 'macmini.mesh.example' });
    assert.deepEqual(JSON.parse(output.at(-1)), { ok: true, task: 'auto-refresh', schedule: '20 1-5 * * *', placement: 'selected-node', node: 'macmini.mesh.example', model: 'fixture/model', ready: true });
    await scheduleCommand(['--off', '--json'], { core, config: () => ({ model: null }) });
    assert.deepEqual(record.task_nodes, { other: 'cloud' });
    assert.equal(JSON.parse(output.at(-1)).ready, false);
    await scheduleCommand(['--node', '--json'], { core, config: () => ({}) });
    assert.equal(JSON.parse(output.at(-1)).ok, false);
  });
});

test('version-pin commits in package.json are not changes to document; other edits are', () => {
  const pin = [
    '\x1eCOMMIT aaa', '', 'diff --git a/package.json b/package.json', 'index 1..2 100644', '--- a/package.json', '+++ b/package.json',
    '@@ -30 +30 @@', '-    "total-recall-brain": "3.45.0"', '+    "total-recall-brain": "3.46.2"',
    'diff --git a/jsn/package.json b/jsn/package.json', '--- a/jsn/package.json', '+++ b/jsn/package.json',
    '@@ -3 +3 @@', '-  "version": "1.1.4",', '+  "version": "1.1.5",',
    '@@ -40 +40 @@', '-    "@ssss/cli": "npm:@gregiteen/ssss-cli@0.14.4"', '+    "@ssss/cli": "npm:@gregiteen/ssss-cli@0.14.5"',
  ].join('\n');
  const script = ['\x1eCOMMIT bbb', '', 'diff --git a/package.json b/package.json', '--- a/package.json', '+++ b/package.json',
    '@@ -5 +5 @@', '-    "test": "node --test"', '+    "test": "node --test test/*.mjs"'].join('\n');
  const added = ['\x1eCOMMIT ccc', '', 'diff --git a/package.json b/package.json', '--- a/package.json', '+++ b/package.json',
    '@@ -30,0 +31 @@', '+    "stripe": "^22.3.1",'].join('\n');
  const code = ['\x1eCOMMIT ddd', '', 'diff --git a/package.json b/package.json', '--- a/package.json', '+++ b/package.json',
    '@@ -30 +30 @@', '-    "total-recall-brain": "3.45.0"', '+    "total-recall-brain": "3.46.2"',
    'diff --git a/src/a.mjs b/src/a.mjs', '--- a/src/a.mjs', '+++ b/src/a.mjs', '@@ -1 +1 @@', '-a', '+b'].join('\n');
  const merge = '\x1eCOMMIT eee\n';
  assert.equal(versionOnlyCommits(pin), 1);
  assert.equal(versionOnlyCommits(script), 0);
  assert.equal(versionOnlyCommits(added), 0);
  assert.equal(versionOnlyCommits(code), 0);
  assert.equal(versionOnlyCommits(merge), 0);
  assert.equal(versionOnlyCommits(pin + '\n' + script + '\n' + pin), 2);
});

test('staleness subtracts version-only commits from the count', t => {
  const p = fixture(t);
  json(p.root, '.generation.json', { commit, completedAt });
  const pin = ['\x1eCOMMIT aaa', 'diff --git a/package.json b/package.json', '--- a/package.json', '+++ b/package.json', '-    "total-recall-brain": "3.45.0"', '+    "total-recall-brain": "3.46.2"'].join('\n');
  const git = (_command, args) => {
    if (args.includes('rev-list')) return { status: 0, stdout: '2' };
    if (args.includes('-p')) return { status: 0, stdout: `${pin}\n\x1eCOMMIT bbb\ndiff --git a/src/x.mjs b/src/x.mjs\n+x\n` };
    return gitStub(_command, args);
  };
  assert.equal(staleness(p.root, { git }).commitsSince, 1);
  const onlyPins = (_command, args) => (args.includes('rev-list') ? { status: 0, stdout: '1' } : args.includes('-p') ? { status: 0, stdout: pin } : gitStub(_command, args));
  const state = staleness(p.root, { git: onlyPins });
  assert.equal(state.commitsSince, 0);
  assert.equal(state.stale, false);
});
