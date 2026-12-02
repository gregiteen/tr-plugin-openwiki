import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { NO_PROFILE, acceptJobCommit, buildJobPrompt, collectJob, hasFrontMatter, jobState, pendingJob, resolveRunner, startJob } from '../src/jobs.mjs';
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

test('the runner is the first profile target its harness accepts', () => {
  const calls = [];
  const run = (args) => {
    calls.push(args.join(' '));
    if (args[1] === 'profile') return { status: 0, stdout: JSON.stringify({ ok: true, profile: { primary: { provider: 'openai', model: 'refused-model' }, fallbacks: [{ provider: 'openrouter', model: 'x/y' }, { provider: 'anthropic', model: 'fixture-claude' }] } }) };
    const model = args[args.indexOf('--model') + 1];
    return model === 'fixture-claude' ? { status: 0, stdout: '{"ok":true}' } : { status: 1, stdout: JSON.stringify({ ok: false, reason: 'not in catalog' }) };
  };
  assert.deepEqual(resolveRunner({ run }), { agent: 'claude', model: 'fixture-claude', provider: 'anthropic' });
  assert.deepEqual(calls, [
    'ai-models profile get --app openwiki --use wiki --json',
    'ai-models validate --harness codex --model refused-model --json',
    'ai-models validate --harness claude --model fixture-claude --json',
  ], 'a provider with no coding harness is never validated');
});

test('a missing profile and a profile with no usable target are explicit failures', () => {
  const missing = () => ({ status: 1, stdout: JSON.stringify({ ok: false, error: { code: 'not_found', message: 'No profile' } }) });
  assert.throws(() => resolveRunner({ run: missing }), (error) => error.message === NO_PROFILE);
  const refused = (args) => (args[1] === 'profile'
    ? { status: 0, stdout: JSON.stringify({ ok: true, profile: { primary: { provider: 'openai', model: 'm' } } }) }
    : { status: 1, stdout: JSON.stringify({ ok: false, reason: 'not in catalog' }) });
  assert.throws(() => resolveRunner({ run: refused }), /No usable target .*codex m: not in catalog/);
});

test('the prompt carries the mode, the commit range and the page rules', () => {
  const update = buildJobPrompt({ name: 'fixture', root: '/r', mode: 'update', generationCommit: 'abc1234', head: 'def5678', ignores: ['package-lock.json'] });
  assert.match(update, /git diff --name-status abc1234\.\.def5678 --/);
  assert.match(update, /git diff abc1234\.\.def5678 -- <paths>/);
  assert.match(update, /If output is truncated, recover the complete inventory/);
  assert.match(update, /Unrelated untouched pages are outside this review/);
  assert.match(update, /skip a cited file merely because it is unchanged/);
  assert.match(update, /verify every changed claim and citation against the pinned source/);
  assert.match(update, /Check that affected wiki links resolve/);
  assert.match(update, /Do not delete or rename existing pages/);
  assert.match(update, /Write only under openwiki\//);
  assert.match(update, /`title` and `description`/);
  assert.match(update, /package-lock\.json/);
  const legacy = buildJobPrompt({ name: 'fixture', root: '/r', mode: 'update', head: 'def5678' });
  assert.match(legacy, /Review every existing wiki page and claim against the pinned source/);
  assert.doesNotMatch(legacy, /diff --name-status/);
  const init = buildJobPrompt({ name: 'fixture', root: '/r', mode: 'init' });
  assert.match(init, /Create the OpenWiki documentation/);
  assert.match(init, /openwiki\/quickstart\.md/);
});

test('starting a job dispatches a background write job and records it', t => {
  const p = repo(t);
  const generationCommit = p.head;
  fs.writeFileSync(path.join(p.root, 'openwiki', '.generation.json'), JSON.stringify({ commit: generationCommit, completedAt: '2026-11-28T01:20:00Z' }));
  fs.writeFileSync(path.join(p.root, 'app.mjs'), 'export const a = 2;\n');
  sh(p.root, 'add', 'app.mjs');
  sh(p.root, 'commit', '-q', '-m', 'change source');
  const sourceCommit = sh(p.root, 'rev-parse', 'HEAD');
  let request = null, argv = null;
  const run = (args, options) => { argv = args; request = JSON.parse(options.input); return { status: 0, stdout: JSON.stringify({ ok: true, background: true, job: 'job-9', log: '/tmp/job-9.log' }) }; };
  const result = startJob(p, { runner: { agent: 'codex', model: 'fixture-model' }, timeoutMs: 1800000, run, git, clock: () => Date.parse('2026-11-29T01:20:00Z') });
  assert.equal(result.action, 'dispatched');
  assert.deepEqual(argv, ['meta-harness', 'dispatch', '--stdin', '--background', '--json']);
  assert.equal(request.agent, 'codex');
  assert.equal(request.model, 'fixture-model');
  assert.equal(request.cwd, p.root);
  assert.equal(request.timeoutMs, 1800000);
  assert.equal(request.maxTokens, 3_000_000);
  assert.deepEqual(request.permissions, { read: true, write: true });
  assert.match(request.prompt, /Update the OpenWiki documentation/);
  assert.ok(request.prompt.includes(`total-recall git diff --name-status ${generationCommit}..${sourceCommit} --`));
  assert.ok(request.goal.includes(`Inventory the complete range ${generationCommit}..${sourceCommit}`));
  assert.match(request.goal, /Correct unsupported claims/);
  assert.match(request.goal, /Verify changed claims and exact citations against pinned source/);
  assert.match(request.goal, /Ingestion, live browsing, commits, push and rollout are outside scope/);
  assert.deepEqual(readMarker(p, '.refresh-started.json'), { startedAt: '2026-11-29T01:20:00.000Z', sourceCommit, mode: 'update', job: 'job-9', log: '/tmp/job-9.log', agent: 'codex', model: 'fixture-model' });
  assert.ok(fs.readFileSync(path.join(p.root, '.openwikiignore'), 'utf8').includes('package-lock.json'), 'the ignore block is written before the job starts');
  assert.equal(isDue(p, { git, force: true }).running, true);
});

test('a legacy update reviews the whole wiki and init keeps its original dispatch contract', t => {
  const runner = { agent: 'codex', model: 'fixture-model' };
  const requests = [];
  const run = (_args, options) => {
    requests.push(JSON.parse(options.input));
    return { status: 0, stdout: JSON.stringify({ ok: true, job: 'fixture-job' }) };
  };
  const legacy = repo(t);
  assert.equal(startJob(legacy, { runner, git, run }).action, 'dispatched');
  assert.ok(requests[0].goal.includes(`Review every existing wiki page and claim against pinned source ${legacy.head}`));
  assert.equal(requests[0].maxTokens, 3_000_000);

  const init = repo(t, { wiki: false });
  assert.equal(startJob(init, { runner, git, run }).action, 'dispatched');
  assert.match(requests[1].prompt, /Create the OpenWiki documentation/);
  assert.equal(requests[1].goal, undefined);
  assert.equal(requests[1].maxTokens, undefined);
});

test('a refused dispatch records nothing and reports the cause', t => {
  const p = repo(t);
  const run = () => ({ status: 1, stdout: JSON.stringify({ ok: false, error: 'circuit breaker open' }) });
  const result = startJob(p, { runner: { agent: 'codex', model: 'm' }, run, git });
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
