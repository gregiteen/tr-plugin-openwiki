import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { acceptJobCommit, buildJobPrompt, buildUpdatePlan, collectJob, hasFrontMatter, jobState, pendingJob, startJob, UPDATE_JOB_MAX_TOKENS } from '../src/jobs.mjs';
import { isDue, staleness } from '../src/refresh.mjs';

// Real git in a disposable repository, with a fixed identity and no user config.
const gitEnv = { ...process.env, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_SYSTEM: '/dev/null', GIT_AUTHOR_NAME: 'Fixture', GIT_AUTHOR_EMAIL: 'fixture@example.invalid', GIT_COMMITTER_NAME: 'Fixture', GIT_COMMITTER_EMAIL: 'fixture@example.invalid' };
const git = (_command, args, options = {}) => spawnSync('git', args, { encoding: 'utf8', ...options, env: gitEnv });
function sh(root, ...args) {
  const result = git('git', ['-C', root, ...args]);
  assert.equal(result.status, 0, result.stderr);
  return result.stdout.trim();
}
const page = (title, body = 'Body.') => `---\ntitle: ${title}\ndescription: ${title} page.\ntype: guide\ntags: [fixture]\n---\n# ${title}\n\n${body}\n`;

function repo(t, { wiki = true } = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'openwiki-jobs-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  sh(root, 'init', '-q', '-b', 'main');
  fs.writeFileSync(path.join(root, 'app.mjs'), 'export const a = 1;\n');
  if (wiki) {
    fs.mkdirSync(path.join(root, 'openwiki'));
    fs.writeFileSync(path.join(root, 'openwiki', 'quickstart.md'), page('Quickstart'));
    fs.writeFileSync(path.join(root, 'openwiki', 'architecture.md'), page('Architecture', 'Old.'));
  }
  sh(root, 'add', '-A');
  sh(root, 'commit', '-q', '-m', 'initial');
  return { name: path.basename(root), root, head: sh(root, 'rev-parse', 'HEAD') };
}

/** What a Metaharness write job leaves: one commit on its own branch, the checkout untouched. */
function jobBranch(p, edit) {
  const branch = 'meta-harness/dispatch-fixture';
  sh(p.root, 'checkout', '-q', '-b', branch);
  edit(p.root);
  sh(p.root, 'add', '-A');
  sh(p.root, 'commit', '-q', '-m', 'meta-harness: dispatch changes');
  const commit = sh(p.root, 'rev-parse', 'HEAD');
  sh(p.root, 'checkout', '-q', 'main');
  return { branch, commit };
}

function routedJobBranch(p, base, edit) {
  const branch = 'meta-harness/routed-fixture';
  const checkout = `${p.root}-routed-job`;
  sh(p.root, 'worktree', 'add', '-q', '-b', branch, checkout, base);
  edit(checkout);
  sh(checkout, 'add', '-A');
  sh(checkout, 'commit', '-q', '-m', 'meta-harness: routed changes');
  const commit = sh(checkout, 'rev-parse', 'HEAD');
  sh(p.root, 'worktree', 'remove', '-f', checkout);
  return { branch, commit };
}

function record(p, t, { result = null, mode = 'update', running = false } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'openwiki-jobs-log-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const log = path.join(dir, 'job-1.log');
  const lines = [JSON.stringify({ job: 'job-1', pid: running ? process.pid : 999999999, operation: 'dispatch', startedAt: '2026-11-29T01:20:00.000Z' }), '{"progress":"x"}'];
  if (result) lines.push(JSON.stringify(result));
  fs.writeFileSync(log, `${lines.join('\n')}\n`);
  fs.mkdirSync(path.join(p.root, 'openwiki'), { recursive: true });
  fs.writeFileSync(path.join(p.root, 'openwiki', '.refresh-started.json'), JSON.stringify({ startedAt: '2026-11-29T01:20:00.000Z', sourceCommit: p.head, mode, job: 'job-1', log, agent: 'codex', model: 'fixture-model' }));
  return log;
}

const readMarker = (p, name) => JSON.parse(fs.readFileSync(path.join(p.root, 'openwiki', name), 'utf8'));

test('the prompt carries the mode, the commit range and the page rules', () => {
  const update = buildJobPrompt({ name: 'fixture', root: '/r', mode: 'update', generationCommit: 'abc1234', head: 'def5678', ignores: ['package-lock.json'], batch: { index: 0, total: 2, pages: ['openwiki/a.md'] }, sourcePaths: ['src/a.mjs'] });
  assert.match(update, /last fully accepted source revision is abc1234; the target source revision is def5678/);
  assert.match(update, /Only update these existing pages: openwiki\/a\.md/);
  assert.match(update, /src\/a\.mjs/);
  assert.match(update, /Do not delete or rename existing pages/);
  assert.match(update, /Write only under openwiki\//);
  assert.match(update, /`title` and `description`/);
  assert.match(update, /package-lock\.json/);
  const init = buildJobPrompt({ name: 'fixture', root: '/r', mode: 'init' });
  assert.match(init, /Create the OpenWiki documentation/);
  assert.match(init, /openwiki\/quickstart\.md/);
});

test('starting a job hands it to Metaharness route, naming no harness or model, and records it', t => {
  const p = repo(t);
  let argv = null;
  const run = (args) => { argv = args; return { status: 0, stdout: JSON.stringify({ ok: true, background: true, job: 'job-9', log: '/tmp/job-9.log' }) }; };
  const result = startJob(p, { timeoutMs: 1800000, run, git, clock: () => Date.parse('2026-11-29T01:20:00Z') });
  assert.equal(result.action, 'dispatched');
  assert.deepEqual(argv.slice(0, 2), ['meta-harness', 'route']);
  assert.match(argv[2], /Update the OpenWiki documentation/);
  assert.deepEqual(argv.slice(3), ['--execute', '--background', '--cwd', p.root, '--timeout-ms', '1800000', '--max-tokens', '3000000', '--json']);
  for (const pinned of ['--agent', '--model']) assert.equal(argv.includes(pinned), false, 'Metaharness chooses the harness and model');
  const started = readMarker(p, '.refresh-started.json');
  assert.equal(started.sourceCommit, p.head);
  assert.equal(started.mode, 'update');
  assert.deepEqual(started.batchPages, ['openwiki/architecture.md', 'openwiki/quickstart.md']);
  assert.equal(started.batchIndex, 0);
  assert.ok(started.jobBase);
  assert.equal(readMarker(p, '.refresh-plan.json').targetCommit, p.head);
  assert.ok(fs.readFileSync(path.join(p.root, '.openwikiignore'), 'utf8').includes('package-lock.json'), 'the ignore block is written before the job starts');
  assert.equal(isDue(p, { git, force: true }).running, true);
});

test('a refused dispatch records nothing and reports the cause', t => {
  const p = repo(t);
  const run = () => ({ status: 1, stdout: JSON.stringify({ ok: false, error: 'circuit breaker open' }) });
  const result = startJob(p, { run, git });
  assert.equal(result.action, 'failed');
  assert.match(result.reason, /circuit breaker open/);
  assert.equal(pendingJob(p.root), null);
});

test('job state follows the log: no final line and a live process is running', t => {
  const p = repo(t);
  const log = record(p, t, { running: true });
  assert.equal(jobState(pendingJob(p.root)).state, 'running');
  fs.appendFileSync(log, `${JSON.stringify({ ok: true, commit: 'abc' })}\n`);
  assert.deepEqual(jobState(pendingJob(p.root)), { state: 'finished', result: { ok: true, commit: 'abc' } });
  const dead = repo(t);
  record(dead, t, { running: false });
  assert.equal(jobState(pendingJob(dead.root)).state, 'lost');
  assert.equal(collectJob(p, { git, state: () => ({ state: 'running' }) }).action, 'running');
});

test('an accepted job commits only its pages and the markers, writes the markers and deletes its branch', t => {
  const p = repo(t);
  const { branch, commit } = jobBranch(p, (root) => {
    fs.writeFileSync(path.join(root, 'openwiki', 'architecture.md'), page('Architecture', 'New.'));
    fs.mkdirSync(path.join(root, 'openwiki', 'guides'));
    fs.writeFileSync(path.join(root, 'openwiki', 'guides', 'cli.md'), page('CLI'));
  });
  record(p, t, { result: { ok: true, branch, commit } });
  // Someone else's uncommitted work, inside and outside openwiki/, must stay theirs.
  fs.writeFileSync(path.join(p.root, 'app.mjs'), 'export const a = 3;\n');
  fs.writeFileSync(path.join(p.root, 'openwiki', 'quickstart.md'), page('Quickstart', 'Mine.'));
  fs.writeFileSync(path.join(p.root, 'notes.txt'), 'untracked\n');
  const report = collectJob(p, { git, clock: () => Date.parse('2026-11-29T02:00:00Z') });
  assert.equal(report.action, 'refreshed');
  assert.equal(report.files, 2);
  assert.match(fs.readFileSync(path.join(p.root, 'openwiki', 'architecture.md'), 'utf8'), /New\./);
  assert.ok(fs.existsSync(path.join(p.root, 'openwiki', 'guides', 'cli.md')));
  assert.equal(report.commit, sh(p.root, 'rev-parse', 'HEAD'));
  assert.deepEqual(sh(p.root, 'show', '--name-only', '--format=', 'HEAD').split('\n').sort(), [
    'openwiki/.generation.json', 'openwiki/.last-update.json', 'openwiki/.refresh-attempt.json', 'openwiki/.refresh-started.json',
    'openwiki/architecture.md', 'openwiki/guides/cli.md']);
  assert.equal(sh(p.root, 'diff', '--cached', '--name-only'), '', 'nothing is left staged');
  const status = git('git', ['-C', p.root, 'status', '--porcelain']).stdout.split('\n').filter(Boolean).sort();
  assert.deepEqual(status, [' M app.mjs', ' M openwiki/quickstart.md', '?? notes.txt'], 'other work stays uncommitted and unstaged');
  assert.deepEqual(readMarker(p, '.generation.json'), { commit: p.head, completedAt: '2026-11-29T02:00:00.000Z' });
  assert.equal(readMarker(p, '.last-update.json').status, 'complete');
  assert.equal(readMarker(p, '.refresh-attempt.json').action, 'refreshed');
  assert.equal(pendingJob(p.root), null, 'the job is collected');
  assert.equal(git('git', ['-C', p.root, 'rev-parse', '--verify', branch]).status, 128, 'the job branch is deleted');
  assert.equal(staleness(p.root, { git }).stale, false);
});

for (const [name, edit, reason] of [
  ['a change outside openwiki/', (root) => fs.writeFileSync(path.join(root, 'app.mjs'), 'export const a = 2;\n'), /outside openwiki\/: app\.mjs/],
  ['a deleted page', (root) => fs.rmSync(path.join(root, 'openwiki', 'architecture.md')), /deleted pages: openwiki\/architecture\.md/],
  ['a page without front matter', (root) => fs.writeFileSync(path.join(root, 'openwiki', 'architecture.md'), '# Architecture\n'), /without title and description front matter/],
  ['only plugin markers', (root) => fs.writeFileSync(path.join(root, 'openwiki', '.last-update.json'), '{}'), /changed no page/],
]) {
  test(`a job with ${name} is rejected and the checkout is untouched`, t => {
    const p = repo(t);
    const { branch, commit } = jobBranch(p, edit);
    record(p, t, { result: { ok: true, branch, commit } });
    const before = fs.readFileSync(path.join(p.root, 'openwiki', 'architecture.md'), 'utf8');
    const report = collectJob(p, { git });
    assert.equal(report.action, 'failed');
    assert.match(report.reason, reason);
    assert.match(report.reason, /stay on branch meta-harness\/dispatch-fixture/);
    assert.equal(fs.readFileSync(path.join(p.root, 'openwiki', 'architecture.md'), 'utf8'), before);
    assert.equal(fs.readFileSync(path.join(p.root, 'app.mjs'), 'utf8'), 'export const a = 1;\n');
    assert.equal(fs.existsSync(path.join(p.root, 'openwiki', '.generation.json')), false);
    assert.equal(git('git', ['-C', p.root, 'rev-parse', '--verify', branch]).status, 0, 'the branch is kept for review');
  });
}

test('uncommitted edits to a page the job changed are never overwritten', t => {
  const p = repo(t);
  const { branch, commit } = jobBranch(p, (root) => fs.writeFileSync(path.join(root, 'openwiki', 'architecture.md'), page('Architecture', 'Job.')));
  fs.writeFileSync(path.join(p.root, 'openwiki', 'architecture.md'), page('Architecture', 'Mine.'));
  record(p, t, { result: { ok: true, branch, commit } });
  const report = collectJob(p, { git });
  assert.equal(report.action, 'failed');
  assert.match(report.reason, /uncommitted edits to 1 of the job's pages/);
  assert.match(fs.readFileSync(path.join(p.root, 'openwiki', 'architecture.md'), 'utf8'), /Mine\./);
});

test('collecting the same accepted page twice is safe after an interrupted local commit', t => {
  const p = repo(t);
  const { branch, commit } = jobBranch(p, root => fs.writeFileSync(path.join(root, 'openwiki', 'architecture.md'), page('Architecture', 'Accepted.')));
  const accepted = { commit, base: p.head, mode: 'update', git };
  assert.equal(acceptJobCommit(p.root, accepted).ok, true);
  assert.equal(acceptJobCommit(p.root, accepted).ok, true, 'matching restored pages are idempotent while unrelated edits remain protected');
  assert.match(fs.readFileSync(path.join(p.root, 'openwiki', 'architecture.md'), 'utf8'), /Accepted\./);
  sh(p.root, 'branch', '-D', branch);
});

test('a new wiki needs a quickstart and may replace pages', t => {
  const p = repo(t, { wiki: false });
  fs.mkdirSync(path.join(p.root, 'openwiki'));
  const { branch, commit } = jobBranch(p, (root) => fs.writeFileSync(path.join(root, 'openwiki', 'overview.md'), page('Overview')));
  record(p, t, { result: { ok: true, branch, commit }, mode: 'init' });
  assert.match(collectJob(p, { git }).reason, /needs openwiki\/quickstart\.md/);
  const q = repo(t, { wiki: false });
  fs.mkdirSync(path.join(q.root, 'openwiki'));
  const job = jobBranch(q, (root) => { fs.writeFileSync(path.join(root, 'openwiki', 'quickstart.md'), page('Quickstart')); fs.writeFileSync(path.join(root, 'openwiki', 'index.md'), page('Index')); });
  record(q, t, { result: { ok: true, ...job }, mode: 'init' });
  assert.equal(collectJob(q, { git }).action, 'initialized');
  assert.ok(fs.existsSync(path.join(q.root, 'openwiki', 'quickstart.md')));
});

test('a failed job is recorded, a lost job is a failure, and a quota-queued copy is cancelled', t => {
  const p = repo(t);
  const prior = { commit: 'b'.repeat(40), completedAt: '2026-11-01T00:00:00.000Z' };
  fs.writeFileSync(path.join(p.root, 'openwiki', '.generation.json'), JSON.stringify(prior));
  record(p, t, { result: { ok: false, failureKind: 'quota', error: 'Claude usage limit', queued: true, queueId: 'q-7' } });
  const calls = [];
  const report = collectJob(p, { git, run: (args) => { calls.push(args.join(' ')); return { status: 0, stdout: '{"ok":true}' }; } });
  assert.equal(report.action, 'failed');
  assert.match(report.reason, /failed \(quota\): Claude usage limit; removed from the usage queue/);
  assert.deepEqual(calls, ['meta-harness usage-cancel q-7 --json']);
  assert.deepEqual(readMarker(p, '.generation.json'), prior, 'a failure keeps the last successful generation');
  assert.equal(readMarker(p, '.refresh-attempt.json').action, 'failed');
  const lost = repo(t);
  record(lost, t, { running: false });
  assert.match(collectJob(lost, { git }).reason, /stopped without a result/);
});

test('an update job that changes nothing is current; a creation that writes nothing failed', t => {
  const p = repo(t);
  record(p, t, { result: { ok: true } });
  const report = collectJob(p, { git, clock: () => Date.parse('2026-11-29T02:00:00Z') });
  assert.equal(report.action, 'refreshed');
  assert.equal(report.files, 0);
  assert.deepEqual(readMarker(p, '.generation.json'), { commit: p.head, completedAt: '2026-11-29T02:00:00.000Z' });
  assert.equal(isDue(p, { git, now: Date.parse('2026-11-30T12:00:00Z') }).due, false, 'it is not dispatched again');
  const q = repo(t, { wiki: false });
  record(q, t, { result: { ok: true }, mode: 'init' });
  assert.match(collectJob(q, { git }).reason, /finished without writing a page/);
});

test('front matter needs a title and a description', () => {
  assert.equal(hasFrontMatter(page('A')), true);
  assert.equal(hasFrontMatter('---\ntitle: A\n---\n# A\n'), false);
  assert.equal(hasFrontMatter('# A\n'), false);
});

test('acceptJobCommit refuses a job that changed nothing', t => {
  const p = repo(t);
  assert.deepEqual(acceptJobCommit(p.root, { commit: p.head, base: p.head, mode: 'update', git }), { ok: false, reason: 'the job changed no file' });
});

test('a job refused at launch is collected as not started and keeps the last generation', t => {
  const p = repo(t);
  const prior = { commit: 'b'.repeat(40), completedAt: '2026-11-01T00:00:00.000Z' };
  fs.writeFileSync(path.join(p.root, 'openwiki', '.generation.json'), JSON.stringify(prior));
  record(p, t, { result: { ok: false, failureKind: 'circuit-breaker', launchPrevented: true, error: 'Metaharness circuit breaker tripped' } });
  const report = collectJob(p, { git });
  assert.equal(report.action, 'not-started');
  assert.match(report.reason, /not started \(circuit-breaker\)/);
  assert.equal(readMarker(p, '.refresh-started.json').notStarted, true);
  assert.equal(readMarker(p, '.refresh-attempt.json').action, 'not-started');
  assert.deepEqual(readMarker(p, '.generation.json'), prior);
  assert.equal(pendingJob(p.root), null);
});

test('breaker headroom reads the Metaharness breaker and counts whole jobs', async () => {
  const { breakerHeadroom } = await import('../src/jobs.mjs');
  const answer = breaker => () => ({ status: 0, stdout: JSON.stringify({ ok: true, breaker }) });
  assert.deepEqual(breakerHeadroom({ run: answer({ tripped: false, metrics: { tokens1h: 4_100_000 }, limits: { maxHourlyTokenBurn: 15_000_000 } }) }), { tripped: false, slots: 3, reason: null });
  const full = breakerHeadroom({ run: answer({ tripped: false, metrics: { tokens1h: 13_000_000 }, limits: { maxHourlyTokenBurn: 15_000_000 } }) });
  assert.equal(full.slots, 0);
  assert.match(full.reason, /token budget/);
  const open = breakerHeadroom({ run: answer({ tripped: true, reasons: ['1h background token burn (25,188,114) exceeded limit'] }) });
  assert.equal(open.tripped, true);
  assert.match(open.reason, /circuit breaker is open: 1h background token burn/);
  assert.equal(breakerHeadroom({ run: () => ({ status: 1, stdout: '' }) }), null, 'an unreadable breaker leaves admission to dispatch');
});

test('update plans select pages citing changed sources and split the rest into bounded batches', t => {
  const p = repo(t);
  fs.mkdirSync(path.join(p.root, 'src'));
  fs.writeFileSync(path.join(p.root, 'src', 'changed.mjs'), 'export const changed = 1;\n');
  fs.writeFileSync(path.join(p.root, 'src', 'other.mjs'), 'export const other = 1;\n');
  sh(p.root, 'add', '-A');
  sh(p.root, 'commit', '-q', '-m', 'add source files');
  const base = sh(p.root, 'rev-parse', 'HEAD');
  for (let index = 0; index < 9; index += 1) {
    fs.writeFileSync(path.join(p.root, 'openwiki', `area-${index}.md`), page(`Area ${index}`, `Source: repo://src/changed.mjs`));
  }
  fs.writeFileSync(path.join(p.root, 'openwiki', 'unrelated.md'), page('Unrelated', 'Source: repo://src/other.mjs'));
  fs.writeFileSync(path.join(p.root, 'openwiki', '.generation.json'), JSON.stringify({ commit: base, completedAt: '2026-11-01T00:00:00.000Z' }));
  sh(p.root, 'add', '-A');
  sh(p.root, 'commit', '-q', '-m', 'seed accepted revision');
  fs.writeFileSync(path.join(p.root, 'src', 'changed.mjs'), 'export const changed = 2;\n');
  sh(p.root, 'add', '-A');
  sh(p.root, 'commit', '-q', '-m', 'change cited source');
  const target = sh(p.root, 'rev-parse', 'HEAD');
  const plan = buildUpdatePlan(p.root, { baseCommit: base, targetCommit: target, git, clock: () => Date.parse('2026-12-06T04:00:00Z') });
  assert.deepEqual(plan.changedSources, ['src/changed.mjs']);
  assert.equal(plan.fallback, false);
  assert.equal(plan.affectedPages.length, 9);
  assert.equal(plan.batches.length, 3);
  assert.deepEqual(plan.batches.map(batch => batch.pages.length), [4, 4, 1]);
  assert.ok(plan.batches.flatMap(batch => batch.pages).every(pagePath => pagePath !== 'openwiki/unrelated.md'));
});

test('a token-limited update is split, resumed, and only marks its target current after all pages are accepted', t => {
  const p = repo(t, { wiki: false });
  fs.mkdirSync(path.join(p.root, 'openwiki'), { recursive: true });
  fs.mkdirSync(path.join(p.root, 'src'));
  fs.writeFileSync(path.join(p.root, 'src', 'app.mjs'), 'export const a = 1;\n');
  for (let index = 0; index < 5; index += 1) {
    fs.writeFileSync(path.join(p.root, 'openwiki', `page-${index}.md`), page(`Page ${index}`, 'Source: repo://src/app.mjs'));
  }
  fs.writeFileSync(path.join(p.root, 'openwiki', 'unrelated.md'), page('Unrelated', 'Source: repo://src/other.mjs'));
  fs.writeFileSync(path.join(p.root, 'openwiki', '.generation.json'), JSON.stringify({ commit: p.head, completedAt: '2026-11-01T00:00:00.000Z' }));
  sh(p.root, 'add', '-A');
  sh(p.root, 'commit', '-q', '-m', 'seed accepted wiki');
  const base = p.head;
  fs.writeFileSync(path.join(p.root, 'src', 'app.mjs'), 'export const a = 2;\n');
  sh(p.root, 'add', '-A');
  sh(p.root, 'commit', '-q', '-m', 'change app source');
  const target = sh(p.root, 'rev-parse', 'HEAD');
  const clock = () => Date.parse('2026-12-03T02:00:00Z');
  const dispatch = [];
  const run = args => {
    dispatch.push(args);
    return { status: 0, stdout: JSON.stringify({ ok: true, background: true, job: `job-${dispatch.length}`, log: `/tmp/job-${dispatch.length}.log` }) };
  };
  const started = startJob(p, { run, git, clock });
  assert.equal(started.action, 'dispatched');
  assert.equal(dispatch[0].includes('--max-tokens'), true);
  assert.equal(dispatch[0][dispatch[0].indexOf('--max-tokens') + 1], String(UPDATE_JOB_MAX_TOKENS));
  assert.equal(readMarker(p, '.refresh-plan.json').batches.length, 2);
  const first = readMarker(p, '.refresh-started.json');
  const failed = collectJob(p, { git, clock, state: () => ({ state: 'finished', result: { ok: false, error: 'Job token limit reached.' } }) });
  assert.equal(failed.action, 'failed');
  assert.match(failed.reason, /split into smaller restartable batches/);
  assert.deepEqual(readMarker(p, '.generation.json'), { commit: p.head, completedAt: '2026-11-01T00:00:00.000Z' });
  assert.deepEqual(readMarker(p, '.refresh-plan.json').batches.map(batch => batch.pages.length), [2, 2, 1]);
  assert.equal(isDue(p, { git, now: Date.parse('2026-12-03T02:00:01Z') }).due, false, 'a failed batch keeps the configured retry interval');

  const acceptedBatches = [];
  let currentTime = Date.parse('2026-12-04T02:00:00Z');
  while (fs.existsSync(path.join(p.root, 'openwiki', '.refresh-plan.json'))
    && readMarker(p, '.refresh-plan.json').nextBatch < readMarker(p, '.refresh-plan.json').batches.length) {
    currentTime += 1_000;
    const batchStart = startJob(p, { run, git, clock: () => currentTime });
    assert.equal(batchStart.action, 'dispatched');
    const record = readMarker(p, '.refresh-started.json');
    assert.equal(dispatch.at(-1)[dispatch.at(-1).indexOf('--max-tokens') + 1], String(UPDATE_JOB_MAX_TOKENS));
    assert.ok(dispatch.at(-1)[2].includes(record.batchPages.join(', ')));
    acceptedBatches.push(record.batchPages);
    const job = routedJobBranch(p, record.jobBase, root => {
      for (const pagePath of record.batchPages) fs.writeFileSync(path.join(root, pagePath), page(path.basename(pagePath), `Accepted at target ${target}.`));
    });
    const done = collectJob(p, { git, clock: () => currentTime, state: () => ({ state: 'finished', result: { ok: true, ...job } }) });
    assert.ok(['batch-refreshed', 'refreshed'].includes(done.action));
    if (done.action === 'batch-refreshed') assert.equal(isDue(p, { git, now: currentTime + 1_000 }).due, true, 'accepted progress continues without waiting six hours');
  }
  assert.deepEqual(acceptedBatches.map(batch => batch.length), [2, 2, 1]);
  assert.equal(readMarker(p, '.generation.json').commit, target);
  assert.equal(fs.existsSync(path.join(p.root, 'openwiki', '.refresh-plan.json')), false);
  assert.equal(isDue(p, { git, now: currentTime + 10_000 }).due, false);
  assert.equal(fs.readFileSync(path.join(p.root, 'openwiki', 'unrelated.md'), 'utf8'), page('Unrelated', 'Source: repo://src/other.mjs'));
  assert.equal(first.batchIndex, 0);
});

test('a route result is collected: refused attempts are not started, and the harness Metaharness chose is recorded', t => {
  const p = repo(t);
  record(p, t, { result: { ok: false, attempts: [{ harness: 'codex', launchPrevented: true, failureKind: 'circuit-breaker', ok: false }], error: 'breaker' } });
  const refused = collectJob(p, { git });
  assert.equal(refused.action, 'not-started');
  assert.match(refused.reason, /not started \(circuit-breaker\)/);
  const q = repo(t);
  const { branch, commit } = jobBranch(q, (root) => fs.writeFileSync(path.join(root, 'openwiki', 'architecture.md'), page('Architecture', 'Routed.')));
  record(q, t, { result: { ok: true, harness: 'agy', branch, commit, attempts: [{ harness: 'agy', observedModel: 'chosen-by-metaharness', ok: true }] } });
  const done = collectJob(q, { git, clock: () => Date.parse('2026-12-03T02:00:00Z') });
  assert.equal(done.action, 'refreshed');
  assert.equal(readMarker(q, '.last-update.json').harness, 'agy');
  assert.equal(readMarker(q, '.refresh-attempt.json').model, 'chosen-by-metaharness');
  assert.match(sh(q.root, 'log', '-1', '--format=%s'), /\(update, agy chosen-by-metaharness, job job-1\)/);
});
