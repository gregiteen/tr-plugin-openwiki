import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DEFAULT_IGNORES, EXCLUDED, NO_WIKI, effectiveIgnores, ensureDefaultIgnores, generationMode, ignoreMatches, ignorePathspecs, isDue, readProjects, staleness, versionOnlyCommits } from '../src/refresh.mjs';
import { refreshDiagnostics } from '../src/refresh-diagnostics.mjs';
import { loadOpenWikiConfig, resetOpenWikiConfig, setExcludedRoots } from '../src/config.mjs';
import { generateWiki } from '../src/generate.mjs';
import { excludeCommand, refreshCommand, scheduleCommand } from '../cli.mjs';

const commit = 'a'.repeat(40);
const completedAt = '2026-11-09T22:00:00.000Z';
const SIX_HOURS = 6 * 60 * 60 * 1000;
const runner = { agent: 'codex', model: 'fixture-model', provider: 'openai' };
let configHome, savedConfig;
before(() => {
  configHome = fs.mkdtempSync(path.join(os.tmpdir(), 'openwiki-auto-config-'));
  savedConfig = process.env.OPENWIKI_CONFIG_PATH;
  process.env.OPENWIKI_CONFIG_PATH = path.join(configHome, 'config.json');
  fs.writeFileSync(process.env.OPENWIKI_CONFIG_PATH, JSON.stringify({ timeout_ms: 1800000 }));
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


test('an interrupted creation is never resumed by the refresh, --force included', t => {
  const p = fixture(t, { pages: false });
  json(p.root, '.run.json', { mode: 'init', phase: 'generating', runId: 'keep-this-run' });
  json(p.root, '.last-update.json', { updatedAt: completedAt, status: 'interrupted' });
  assert.equal(generationMode(p.root), 'init');
  for (const now of [Date.parse(completedAt), Date.parse(completedAt) + SIX_HOURS + 1]) {
    const state = isDue(p, { git: gitStub, now });
    assert.equal(state.due, false);
    assert.equal(state.uninitialized, true);
    assert.equal(state.reason, NO_WIKI);
  }
  assert.equal(isDue(p, { git: gitStub, force: true }).due, false);
});

test('a completed init uses update and an interrupted update stays update', t => {
  const p = fixture(t);
  for (const state of [{ mode: 'init', phase: 'complete' }, { mode: 'update', phase: 'generating' }]) {
    json(p.root, '.run.json', state);
    assert.equal(generationMode(p.root), 'update');
  }
});


test('non-git brains are skipped even with force, without resolving a model or starting a job', async t => {
  const p = fixture(t, { git: false });
  const git = () => ({ status: 128, stdout: '' });
  assert.deepEqual(isDue(p, { force: true, git }), { due: false, skipped: true, reason: 'not a git repository' });
  await capture(async () => {
    const result = await refreshCommand(['--apply', '--force', '--json'], {
      read: () => [p], dueFor: (project, options) => isDue(project, { ...options, git }), collect: () => null,
      resolve: () => assert.fail('must not resolve a model'), start: () => assert.fail('must not start a job'),
    });
    assert.equal(result.ok, true);
    assert.equal(result.counts.skipped, 1);
    assert.equal(result.counts.due, 0);
  });
});

test('a non-git brain nested under a repository is not treated as that repository', t => {
  const p = fixture(t, { git: false });
  const git = (_bin, args) => ({ status: 0, stdout: args.includes('--show-toplevel') ? path.dirname(p.root) : 'true' });
  assert.equal(isDue(p, { force: true, git }).skipped, true);
});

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


// REFRESH-JOBS-01: the run collects, then starts background jobs; it never generates in-process.

test('apply collects finished jobs before selecting due work, and a collected project is not started again', async t => {
  const projects = [fixture(t), fixture(t), fixture(t)];
  const started = [];
  await capture(async () => {
    const result = await refreshCommand(['--apply', '--json'], {
      read: () => projects,
      collect: p => (p === projects[0] ? { ...p, action: 'refreshed', job: 'done-1' } : p === projects[1] ? { ...p, action: 'running', job: 'run-1' } : null),
      dueFor: () => ({ due: true, mode: 'update' }), resolve: () => runner, budget: () => null,
      start: (p, options) => { started.push([p.name, options.mode, options.runner, options.timeoutMs]); return { ...p, action: 'dispatched', job: 'new-1', agent: runner.agent, model: runner.model }; },
    });
    assert.deepEqual(started, [[projects[2].name, 'update', runner, 1800000]]);
    assert.equal(result.ok, true);
    assert.deepEqual([result.counts.refreshed, result.counts.running, result.counts.dispatched], [1, 1, 1]);
  });
});

test('jobs start two at a time by default, counting jobs already running', async t => {
  const projects = [fixture(t), fixture(t), fixture(t), fixture(t)];
  let started = 0;
  await capture(async () => {
    const result = await refreshCommand(['--apply', '--json'], {
      read: () => projects, collect: p => (p === projects[0] ? { ...p, action: 'running' } : null),
      dueFor: () => ({ due: true }), resolve: () => runner, budget: () => null,
      start: p => { started++; return { ...p, action: 'dispatched', job: `job-${started}` }; },
    });
    assert.equal(started, 1, 'one slot is free while one job runs');
    assert.equal(result.counts.deferred, 2);
    assert.match(result.reports[3].reason, /free job slot/);
    assert.equal(result.ok, true, 'waiting for a slot is not a failure');
  });
  started = 0;
  await capture(async () => {
    const result = await refreshCommand(['--apply', '--concurrency=3', '--json'], {
      read: () => projects, collect: () => null, dueFor: () => ({ due: true }), resolve: () => runner, budget: () => null,
      start: p => { started++; return { ...p, action: 'dispatched' }; },
    });
    assert.equal(started, 3);
    assert.equal(result.counts.deferred, 1);
  });
});

test('a failed start and a failed collection fail the run, and the rest still proceed', async t => {
  const projects = [fixture(t), fixture(t), fixture(t)];
  let calls = 0;
  await capture(async () => {
    const result = await refreshCommand(['--apply', '--concurrency=5', '--json'], {
      read: () => projects,
      collect: p => { if (p === projects[0]) throw new Error('fixture collection error'); return null; },
      dueFor: () => ({ due: true }), resolve: () => runner, budget: () => null,
      start: p => { calls++; if (calls === 1) throw new Error('fixture dispatch error'); return { ...p, action: 'dispatched' }; },
    });
    assert.equal(calls, 2);
    assert.equal(result.ok, false);
    assert.equal(result.counts.failed, 2);
    assert.match(result.reports[0].reason, /could not collect the wiki job: fixture collection error/);
    assert.match(result.reports[1].reason, /fixture dispatch error/);
    assert.equal(process.exitCode, 1);
  });
});

test('no usable model fails the run, names the cause last, and starts nothing', async t => {
  const projects = [fixture(t)];
  const errors = [];
  const error = console.error;
  console.error = (...args) => errors.push(args.join(' '));
  t.after(() => { console.error = error; });
  await capture(async () => {
    const result = await refreshCommand(['--apply'], {
      read: () => projects, collect: () => null, dueFor: () => ({ due: true }),
      budget: () => null, resolve: () => { throw new Error('No ai-models profile openwiki/wiki. Set one: fixture'); }, start: () => assert.fail('must not start'),
    });
    assert.equal(result.ok, false);
    assert.equal(result.counts.deferred, 1);
    assert.match(errors.at(-1), /OpenWiki refresh failed: No ai-models profile openwiki\/wiki/);
    assert.equal(process.exitCode, 1);
  });
});

test('due work that starts nothing while no job runs is a failed run', async t => {
  const projects = [fixture(t)];
  await capture(async () => {
    const result = await refreshCommand(['--apply', '--json'], {
      read: () => projects, collect: () => null, dueFor: () => ({ due: true }), resolve: () => runner, budget: () => null,
      start: p => ({ ...p, action: 'skipped', reason: 'not a git repository' }),
    });
    assert.equal(result.ok, false);
    assert.match(result.error, /1 project\(s\) due and no job started/);
  });
});

test('a report run neither collects nor starts, and shows a running job', async t => {
  const p = fixture(t);
  json(p.root, '.refresh-started.json', { startedAt: completedAt, sourceCommit: commit, job: 'job-1', log: '/tmp/job-1.log' });
  await capture(async () => {
    const result = await refreshCommand(['--json'], {
      read: () => [p], dueFor: (project, options) => isDue(project, { ...options, git: gitStub }),
      collect: () => assert.fail('a report must not collect'), start: () => assert.fail('a report must not start'),
    });
    assert.equal(result.reports[0].action, 'running');
    assert.equal(result.counts.running, 1);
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
  assert.match(result.reports[0].logError, /No retained job attempt/);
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
  const payload = await quiet(() => refreshCommand(['--apply', '--json'], {
    read: () => [p], collect: () => null, dueFor: (project, options) => isDue(project, { ...options, git: gitStub }),
    resolve: () => runner, budget: () => null, start: () => assert.fail('no job for a repository without a wiki'),
  }));
  assert.equal(payload.reports[0].action, 'no-wiki');
  assert.equal(payload.counts.due, 0);
  assert.equal(payload.counts.uninitialized, 1);
});

test('an excluded repository is never refreshed, even when stale or forced', async t => {
  const p = { ...fixture(t), excluded: true };
  assert.deepEqual(isDue(p, { git: gitStub, force: true }), { due: false, excluded: true, reason: EXCLUDED });
  const payload = await quiet(() => refreshCommand(['--apply', '--force', '--json'], {
    read: () => [p], collect: () => null, dueFor: (project, options) => isDue(project, { ...options, git: gitStub }),
    resolve: () => runner, budget: () => null, start: () => assert.fail('no job for an excluded repository'),
  }));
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
  fs.writeFileSync(configPath, JSON.stringify({ timeout_ms: 2400000 }));
  const clone = path.join(dir, 'clone'), backup = path.join(dir, 'backup.bak');
  const deps = {
    read: () => [{ name: 'clone', root: clone }],
    load: () => loadOpenWikiConfig({ configPath }),
    save: (roots) => setExcludedRoots(roots, { configPath }),
  };
  let payload = await quiet(() => excludeCommand(['clone', backup, '--json'], deps));
  assert.deepEqual(payload.exclude, [backup, clone].sort());
  assert.equal(loadOpenWikiConfig({ configPath }).timeout_ms, 2400000, 'Other settings survive');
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


test('schedule selects, reports and clears the node that runs the nightly refresh, with its job model', async () => {
  let record = { task_nodes: { other: 'cloud' } };
  const core = {
    getPlugin: () => ({ valid: true, manifest: { tasks: [{ command: 'auto-refresh', schedule: '20 1-5 * * *', placement: 'selected-node' }] } }),
    readPluginRecord: () => record,
    patchPluginRecord: async (_plugin, patch) => { record = { ...record, ...patch }; },
    getMeshSelf: () => ({ hostname: 'macmini.mesh.example' }),
  };
  await capture(async (output) => {
    await scheduleCommand(['--node', 'self', '--json'], { core, runner: () => runner });
    assert.deepEqual(record.task_nodes, { other: 'cloud', 'auto-refresh': 'macmini.mesh.example' });
    assert.deepEqual(JSON.parse(output.at(-1)), { ok: true, task: 'auto-refresh', schedule: '20 1-5 * * *', placement: 'selected-node', node: 'macmini.mesh.example', agent: 'codex', model: 'fixture-model', ready: true });
    await scheduleCommand(['--off', '--json'], { core, runner: () => { throw new Error('No ai-models profile'); } });
    assert.deepEqual(record.task_nodes, { other: 'cloud' });
    const off = JSON.parse(output.at(-1));
    assert.equal(off.ready, false);
    assert.match(off.runnerError, /No ai-models profile/);
    await scheduleCommand(['--node', '--json'], { core, runner: () => runner });
    assert.equal(JSON.parse(output.at(-1)).ok, false);
    await scheduleCommand(['--task', 'watch', '--json'], { core, runner: () => runner });
    assert.equal(JSON.parse(output.at(-1)).ok, false, 'the release watcher was removed');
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

// REFRESH-BREAKER-01: the run starts no job the Metaharness circuit breaker would refuse.

test('an open circuit breaker starts nothing and is not a failed run', async t => {
  const projects = [fixture(t), fixture(t)];
  await capture(async () => {
    const result = await refreshCommand(['--apply', '--json'], {
      read: () => projects, collect: () => null, dueFor: () => ({ due: true }), resolve: () => runner,
      budget: () => ({ tripped: true, slots: 0, reason: 'Metaharness circuit breaker is open: 1h background token burn' }),
      start: () => assert.fail('no job while the breaker is open'),
    });
    assert.equal(result.ok, true);
    assert.equal(result.counts.deferred, 2);
    assert.match(result.reports[0].reason, /circuit breaker is open/);
    assert.match(result.note, /circuit breaker is open/);
  });
});

test('the hour\'s token headroom limits how many jobs start', async t => {
  const projects = [fixture(t), fixture(t), fixture(t)];
  let started = 0;
  await capture(async () => {
    const result = await refreshCommand(['--apply', '--concurrency=3', '--json'], {
      read: () => projects, collect: () => null, dueFor: () => ({ due: true }), resolve: () => runner,
      budget: () => ({ tripped: false, slots: 1, reason: 'Metaharness token budget: 11000000 of 15000000' }),
      start: p => { started++; return { ...p, action: 'dispatched' }; },
    });
    assert.equal(started, 1);
    assert.equal(result.counts.deferred, 2);
    assert.match(result.reports[2].reason, /token budget/);
    assert.equal(result.ok, true);
  });
});

test('a job refused at launch is selected again in the same run', async t => {
  const p = fixture(t);
  const started = [];
  await capture(async () => {
    const result = await refreshCommand(['--apply', '--json'], {
      read: () => [p], collect: project => ({ ...project, action: 'not-started', reason: 'not started (circuit-breaker)' }),
      dueFor: () => ({ due: true, mode: 'update' }), resolve: () => runner, budget: () => null,
      start: project => { started.push(project.name); return { ...project, action: 'dispatched', job: 'retry' }; },
    });
    assert.deepEqual(started, [p.name]);
    assert.equal(result.counts.dispatched, 1);
    assert.equal(result.counts.failed, 0);
  });
});

test('a refused launch does not hold the wiki for the retry interval', t => {
  const p = fixture(t);
  json(p.root, '.generation.json', { commit, completedAt: '2026-11-01T00:00:00.000Z' });
  json(p.root, '.last-update.json', { updatedAt: '2026-11-01T00:00:00.000Z', status: 'complete' });
  json(p.root, '.refresh-started.json', { startedAt: completedAt, job: 'j', log: '/tmp/j.log', collectedAt: completedAt, notStarted: true });
  json(p.root, '.refresh-attempt.json', { startedAt: completedAt, action: 'not-started' });
  assert.equal(isDue(p, { git: gitStub, now: Date.parse(completedAt) + 60 * 1000 }).due, true);
  json(p.root, '.refresh-attempt.json', { startedAt: completedAt, action: 'failed' });
  assert.equal(isDue(p, { git: gitStub, now: Date.parse(completedAt) + 60 * 1000 }).due, false, 'a real failed attempt still waits');
});
