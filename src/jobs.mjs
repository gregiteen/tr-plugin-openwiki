/**
 * Wiki generation as Metaharness jobs.
 *
 * A wiki update takes longer than the 10 minutes a scheduled plugin task may run,
 * and OpenWiki owns no model, harness or credential: each wiki job is a background
 * `meta-harness route`, and Metaharness chooses the harness and the model on the
 * included plans. The scheduled run only starts jobs and, on a later run,
 * collects their results.
 *
 * A write job commits on its own branch. Its result reaches the checkout only
 * after it passes the checks in `collectJob`, and only as working-tree changes
 * under openwiki/, so the repository owner commits the pages with their work.
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { effectiveIgnores, ensureDefaultIgnores, hasWiki, ignorePathspecs, isGitRepo, staleness } from './refresh.mjs';

export const DEFAULT_JOB_TIMEOUT_MS = 30 * 60 * 1000;
export const UPDATE_JOB_MAX_TOKENS = 3_000_000;
export const UPDATE_BATCH_PAGE_LIMIT = 4;
export const UPDATE_PLAN_FILE = '.refresh-plan.json';
/** Files the plugin itself writes in openwiki/. A job never needs to change them, and the checks ignore them. */
export const MARKER_FILES = Object.freeze(['.last-update.json', '.generation.json', '.refresh-started.json', '.refresh-attempt.json', '.refresh-plan.json', '.run.json']);

const tr = (args, options = {}) => spawnSync('total-recall', args, { encoding: 'utf8', timeout: 120_000, ...options });
const gitRun = (_command, args, options) => spawnSync('total-recall', ['git', ...args], options);

function readJson(file) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return null; }
}

function writeMarker(root, name, value) {
  const dir = path.join(root, 'openwiki');
  fs.mkdirSync(dir, { recursive: true });
  const target = path.join(dir, name);
  const tmp = `${target}.${process.pid}.${Date.now()}.tmp`;
  try {
    fs.writeFileSync(tmp, `${JSON.stringify(value, null, 2)}\n`, { flag: 'wx', mode: 0o600 });
    fs.renameSync(tmp, target);
  } finally {
    fs.rmSync(tmp, { force: true });
  }
}

function parseJson(text) {
  try { return JSON.parse(String(text || '').trim()); } catch { return null; }
}

/** The instructions a wiki job receives. Kept to what the checks in collectJob enforce, plus the page conventions. */
export function buildJobPrompt({ name, root, mode, generationCommit = null, head = '', ignores = [], batch = null, sourcePaths = [] }) {
  const scope = mode === 'init'
    ? [
      `Create the OpenWiki documentation for the repository "${name}" in openwiki/.`,
      'Read the source and tests first. Write openwiki/quickstart.md (what the project is, how to run it, a map of the other pages) and openwiki/index.md (links to every page), then one page per major area: architecture, each subsystem, data and storage, interfaces (CLI, API, UI), configuration, testing and operations. Use subdirectories with their own index.md when an area needs several pages.',
    ]
    : [
      `Update the OpenWiki documentation of the repository "${name}" in openwiki/ so it matches the code at HEAD${head ? ` (${head})` : ''}.`,
      generationCommit
        ? `The last fully accepted source revision is ${generationCommit}; the target source revision is ${head}. The changed source paths for this batch are: ${sourcePaths.join(', ') || '(none recorded)'}. Read only the listed source files relevant to the selected page; do not scan unrelated code.`
        : `No accepted source revision is recorded. The target source revision is ${head}. Read the source paths relevant to this batch before editing pages.`,
      batch?.pages?.length
        ? `This is restartable batch ${batch.index + 1} of ${batch.total}. Only update these existing pages: ${batch.pages.join(', ')}. Do not edit any other OpenWiki page.`
        : 'Compare the existing pages with the current source and update only pages whose cited source files changed.',
      'Correct statements the code no longer supports and document new behavior in the selected pages. Do not delete or rename existing pages; when a page\'s subject is gone, say so on that page.',
    ];
  return [
    ...scope,
    '',
    'Rules for every page:',
    '- Write only under openwiki/. Do not change any other file, and do not edit the dot files in openwiki/ (the plugin maintains them).',
    '- Every page starts with YAML front matter containing at least `title` and `description` (one sentence), plus `type` (overview, architecture, guide, reference or concept) and `tags`.',
    '- State only what the source shows. Cite the files you used as relative Markdown links or `path:line` references. Prefer exact command names, flags, file paths and defaults over general description.',
    '- Keep links between pages relative and working; every page must be reachable from quickstart.md or an index.md.',
    ignores.length ? `- These paths are not documentation subjects: ${ignores.join(', ')}.` : '',
    '- Do not commit; Metaharness commits your changes.',
    '',
    `Repository: ${root}`,
    'Finish with a short summary of the pages you created and updated.',
  ].filter((line) => line !== '').join('\n');
}

function wikiPages(root) {
  const pages = [];
  const walk = (dir) => {
    let entries;
    try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
    for (const entry of entries) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.isFile() && entry.name.endsWith('.md')) pages.push(path.relative(root, full).split(path.sep).join('/'));
    }
  };
  walk(path.join(root, 'openwiki'));
  return pages.sort();
}

function pageSourcePaths(root, page) {
  let text;
  try { text = fs.readFileSync(path.join(root, page), 'utf8'); } catch { return []; }
  return [...new Set([...text.matchAll(/repo:\/\/([^\s"'#)\]]+)/g)].map((match) => match[1].replace(/^\/+/, '')))];
}

/** Build an immutable plan from the last accepted source revision to the captured target. */
export function buildUpdatePlan(root, { baseCommit = null, targetCommit, git = gitRun, clock = Date.now } = {}) {
  const ignores = effectiveIgnores(root);
  let changedSources = [];
  if (baseCommit && targetCommit) {
    const diff = gitOut(git, root, ['diff', '--name-only', '-z', `${baseCommit}..${targetCommit}`, '--', '.', ':!openwiki', ...ignorePathspecs(ignores)]);
    changedSources = [...new Set(diff.split('\0').map((file) => file.trim().replaceAll('\\', '/')).filter(Boolean))].sort();
  }
  const pages = wikiPages(root);
  const pageSources = new Map(pages.map((page) => [page, pageSourcePaths(root, page)]));
  let affected = pages.filter((page) => pageSources.get(page).some((source) => changedSources.some((changed) => source === changed || source.endsWith('/') && changed.startsWith(source))));
  const fallback = affected.length === 0;
  if (fallback) affected = pages;
  const batches = [];
  for (let offset = 0; offset < affected.length; offset += UPDATE_BATCH_PAGE_LIMIT) {
    const batchPages = affected.slice(offset, offset + UPDATE_BATCH_PAGE_LIMIT);
    const sources = [...new Set(batchPages.flatMap((page) => pageSources.get(page) || []).filter((source) => changedSources.some((changed) => source === changed || (source.endsWith('/') && changed.startsWith(source)))))].sort();
    batches.push({ pages: batchPages, sourcePaths: sources.length ? sources : changedSources });
  }
  return {
    version: 1,
    createdAt: new Date(clock()).toISOString(),
    baseCommit,
    targetCommit,
    changedSources,
    affectedPages: affected,
    fallback,
    batches,
    nextBatch: 0,
  };
}

/** Start one background wiki job and record it in openwiki/.refresh-started.json. */
export function startJob(project, { mode, timeoutMs = DEFAULT_JOB_TIMEOUT_MS, run = tr, git = gitRun, clock = Date.now } = {}) {
  if (!isGitRepo(project.root, { git })) return { ...project, action: 'skipped', reason: 'not a git repository' };
  const before = staleness(project.root, { git });
  if (!before.head) return { ...project, action: 'failed', reason: 'Cannot start a wiki job without a source commit' };
  const jobMode = mode || (hasWiki(project.root) ? 'update' : 'init');
  ensureDefaultIgnores(project.root);
  let plan = null;
  let batch = null;
  if (jobMode === 'update') {
    const planPath = path.join(project.root, 'openwiki', UPDATE_PLAN_FILE);
    plan = readJson(planPath);
    if (!plan || plan.version !== 1 || !Array.isArray(plan.batches) || plan.nextBatch >= plan.batches.length) {
      plan = buildUpdatePlan(project.root, { baseCommit: before.generationCommit, targetCommit: before.head, git, clock });
      if (!plan.batches.length) return { ...project, action: 'failed', reason: 'Cannot update OpenWiki because no Markdown pages are available to refresh' };
      writeMarker(project.root, UPDATE_PLAN_FILE, plan);
      // Make the plan durable before dispatch so a lost process can resume the same target and batch.
      commitWiki(project.root, [], `Plan OpenWiki update batches (${plan.batches.length})`, { git });
    }
    batch = { ...plan.batches[plan.nextBatch], index: plan.nextBatch, total: plan.batches.length };
    if (!batch.pages?.length) return { ...project, action: 'failed', reason: `OpenWiki update plan batch ${plan.nextBatch + 1} has no pages` };
  }
  const prompt = buildJobPrompt({
    name: project.name, root: project.root, mode: jobMode,
    generationCommit: jobMode === 'update' ? plan.baseCommit : before.generationCommit,
    head: jobMode === 'update' ? plan.targetCommit : before.head,
    ignores: effectiveIgnores(project.root), batch,
    sourcePaths: batch?.sourcePaths || [],
  });
  // Metaharness chooses the harness and the model; OpenWiki names neither
  // (rule metaharness-chooses-harness-and-model).
  const args = ['meta-harness', 'route', prompt, '--execute', '--background', '--cwd', project.root, '--timeout-ms', String(timeoutMs),
    ...(jobMode === 'update' ? ['--max-tokens', String(UPDATE_JOB_MAX_TOKENS)] : []), '--json'];
  const startedAt = new Date(clock()).toISOString();
  const jobBase = jobMode === 'update' ? gitOut(git, project.root, ['rev-parse', 'HEAD']).trim() : before.head;
  const launched = run(args);
  const body = parseJson(launched.stdout);
  if (launched.status !== 0 || !body?.ok || !body.job) {
    const reason = body?.error || String(launched.stderr || launched.error?.message || `exit ${launched.status}`).trim();
    return { ...project, action: 'failed', reason: `Metaharness did not start the job: ${reason}`, mode: jobMode };
  }
  const record = {
    startedAt,
    sourceCommit: jobMode === 'update' ? plan.targetCommit : before.head,
    jobBase,
    mode: jobMode,
    ...(batch ? { planTarget: plan.targetCommit, batchIndex: batch.index, batchPages: batch.pages, batchSourcePaths: batch.sourcePaths } : {}),
    job: body.job,
    log: body.log,
  };
  writeMarker(project.root, '.refresh-started.json', record);
  return { ...project, action: 'dispatched', mode: jobMode, job: body.job, log: body.log };
}

/** The recorded job of a project that has not been collected yet, or null. */
export function pendingJob(root) {
  const record = readJson(path.join(root, 'openwiki', '.refresh-started.json'));
  return record?.job && !record.collectedAt ? record : null;
}

/** running | finished (with the final result) | lost (no result and no live process). */
export function jobState(record, { exists = fs.existsSync, read = (file) => fs.readFileSync(file, 'utf8'), alive = processAlive } = {}) {
  let text = '';
  try { text = read(record.log); } catch { return { state: 'lost', reason: `job log ${record.log} is missing` }; }
  const lines = text.split('\n').map((line) => line.trim()).filter(Boolean);
  for (let index = lines.length - 1; index > 0; index -= 1) {
    const line = parseJson(lines[index]);
    if (line && typeof line.ok === 'boolean') return { state: 'finished', result: line };
  }
  const pidFile = record.log.replace(/\.log$/, '.pid');
  const pid = exists(pidFile) ? Number(read(pidFile).trim()) : Number(parseJson(lines[0])?.pid);
  return Number.isInteger(pid) && pid > 0 && alive(pid) ? { state: 'running' } : { state: 'lost', reason: 'the job stopped without a result' };
}

function processAlive(pid) {
  try { process.kill(pid, 0); return true; } catch (error) { return error.code === 'EPERM'; }
}

/**
 * How many update jobs the Metaharness circuit breaker leaves room for this hour.
 * Returns null when the breaker cannot be read; dispatch's own admission then decides.
 */
export function breakerHeadroom({ run = tr, perJobTokens = UPDATE_JOB_MAX_TOKENS } = {}) {
  const checked = run(['meta-harness', 'alerts', 'check', '--dry-run', '--json']);
  const breaker = parseJson(checked.stdout)?.breaker;
  if (checked.status !== 0 || !breaker) return null;
  if (breaker.tripped) return { tripped: true, slots: 0, reason: `Metaharness circuit breaker is open: ${(breaker.reasons || []).join('; ') || 'tripped'}` };
  const limit = Number(breaker.limits?.maxHourlyTokenBurn), used = Number(breaker.metrics?.tokens1h);
  if (!Number.isFinite(limit) || !Number.isFinite(used)) return { tripped: false, slots: Infinity, reason: null };
  const slots = Math.max(0, Math.floor((limit - used) / perJobTokens));
  return { tripped: false, slots, reason: slots ? null : `Metaharness token budget: ${used} of ${limit} background tokens used this hour; a wiki job may use ${perJobTokens}` };
}

/** Does a page start with front matter that has a title and a description? */
export function hasFrontMatter(text) {
  const match = /^---\r?\n([\s\S]*?)\r?\n---/.exec(String(text || ''));
  return Boolean(match && /^title:\s*\S/m.test(match[1]) && /^description:\s*\S/m.test(match[1]));
}

function gitOut(git, root, args) {
  const result = git('git', ['-C', root, ...args], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  if (result.error || result.status !== 0) throw new Error(`git ${args[0]} failed: ${String(result.stderr || result.error?.message || '').trim().slice(0, 300)}`);
  return String(result.stdout || '');
}

/**
 * Check a finished job's commit against the rules, and bring the accepted pages
 * into the working tree. Returns { ok, files } or { ok:false, reason }.
 */
export function acceptJobCommit(root, { commit, base, mode, allowedPages = null, git = gitRun }) {
  const changes = gitOut(git, root, ['diff', '--name-status', '--no-renames', `${base}..${commit}`]).split('\n').filter(Boolean)
    .map((line) => { const [status, file] = line.split('\t'); return { status, file }; });
  if (!changes.length) return { ok: false, reason: 'the job changed no file' };
  const outside = changes.filter(({ file }) => !file.startsWith('openwiki/'));
  if (outside.length) return { ok: false, reason: `the job changed files outside openwiki/: ${outside.slice(0, 5).map((c) => c.file).join(', ')}` };
  const relevant = changes.filter(({ file }) => !MARKER_FILES.includes(file.slice('openwiki/'.length)));
  const deletedPages = relevant.filter(({ status, file }) => status === 'D' && file.endsWith('.md'));
  if (mode === 'update' && deletedPages.length) return { ok: false, reason: `the job deleted pages: ${deletedPages.slice(0, 5).map((c) => c.file).join(', ')}` };
  const pages = relevant.filter(({ status, file }) => status !== 'D' && file.endsWith('.md'));
  if (!pages.length) return { ok: false, reason: 'the job changed no page' };
  if (Array.isArray(allowedPages)) {
    const allowed = new Set(allowedPages);
    const unexpected = pages.filter(({ file }) => !allowed.has(file));
    if (unexpected.length) return { ok: false, reason: `the job changed pages outside its batch: ${unexpected.slice(0, 5).map((page) => page.file).join(', ')}` };
  }
  const bad = pages.filter(({ file }) => !hasFrontMatter(gitOut(git, root, ['show', `${commit}:${file}`])));
  if (bad.length) return { ok: false, reason: `pages without title and description front matter: ${bad.slice(0, 5).map((c) => c.file).join(', ')}` };
  if (mode === 'init' && !pages.some(({ file }) => file === 'openwiki/quickstart.md') && !fs.existsSync(path.join(root, 'openwiki', 'quickstart.md'))) {
    return { ok: false, reason: 'a new wiki needs openwiki/quickstart.md' };
  }
  const files = relevant.map(({ file }) => file);
  const dirty = gitOut(git, root, ['status', '--porcelain', '--', ...files]).split('\n').filter(Boolean);
  const conflicting = dirty.filter((line) => {
    const file = line.slice(3);
    if (!files.includes(file)) return true;
    const currentPath = path.join(root, file);
    if (!fs.existsSync(currentPath)) return true;
    try { return fs.readFileSync(currentPath, 'utf8') !== gitOut(git, root, ['show', `${commit}:${file}`]); }
    catch { return true; }
  });
  if (conflicting.length) return { ok: false, keep: true, reason: `the checkout has uncommitted edits to ${conflicting.length} of the job's pages; commit them, then refresh again` };
  gitOut(git, root, ['restore', `--source=${commit}`, '--worktree', '--', ...files]);
  return { ok: true, files };
}

/** Commit the given openwiki/ paths plus the plugin markers, and only those. Returns the new commit, or null when nothing changed. */
export function commitWiki(root, files, message, { git = gitRun } = {}) {
  const markers = MARKER_FILES.map((name) => `openwiki/${name}`).filter((file) => {
    if (fs.existsSync(path.join(root, file))) return true;
    return git('git', ['-C', root, 'ls-files', '--error-unmatch', '--', file], { encoding: 'utf8' }).status === 0;
  });
  const paths = [...new Set([...files, ...markers])];
  gitOut(git, root, ['add', '-A', '--', ...paths]);
  if (!gitOut(git, root, ['diff', '--cached', '--name-only', '--', ...paths]).trim()) return null;
  gitOut(git, root, ['commit', '-q', '-m', message, '--only', '--', ...paths]);
  return gitOut(git, root, ['rev-parse', 'HEAD']).trim();
}

/**
 * Collect a project's finished job: accept its pages and write the markers, or
 * record why it failed. A job still running is left alone.
 */
export function collectJob(project, { run = tr, git = gitRun, clock = Date.now, state = jobState } = {}) {
  const record = pendingJob(project.root);
  if (!record) return null;
  const savedBatchMarkers = record.batchIndex === undefined ? null : {
    plan: readJson(path.join(project.root, 'openwiki', UPDATE_PLAN_FILE)),
    generation: readJson(path.join(project.root, 'openwiki', '.generation.json')),
    lastUpdate: readJson(path.join(project.root, 'openwiki', '.last-update.json')),
  };
  const status = state(record);
  if (status.state === 'running') return { ...project, action: 'running', job: record.job, mode: record.mode, reason: `job ${record.job} running since ${record.startedAt}` };
  const completedAt = new Date(clock()).toISOString();
  const result = status.result || {};
  // A route result lists its attempts; Metaharness chose the harness and the model.
  const attempts = Array.isArray(result.attempts) ? result.attempts : [];
  const last = attempts.at(-1) || {};
  const harness = result.harness || last.harness || record.agent || null;
  const model = last.observedModel || last.model || record.model || null;
  const prevented = result.launchPrevented || (attempts.length > 0 && attempts.every((a) => a.launchPrevented));
  const failureKind = result.failureKind || last.failureKind || null;
  let action, reason = null, files = [];
  if (status.state === 'lost') {
    action = 'failed'; reason = status.reason;
  } else if (!result.ok && prevented) {
    // Metaharness refused before any agent ran (circuit breaker, quota). That is not an
    // attempt: it must not hold the wiki for the retry interval.
    action = 'not-started';
    reason = `job ${record.job} not started${failureKind ? ` (${failureKind})` : ''}: ${String(result.error || 'refused at launch').slice(0, 300)}`;
    if (result.queued && result.queueId) run(['meta-harness', 'usage-cancel', String(result.queueId), '--json']);
  } else if (!result.ok) {
    action = 'failed';
    reason = `job ${record.job} failed${failureKind ? ` (${failureKind})` : ''}: ${String(result.error || result.response || 'no error reported').slice(0, 500)}`;
    // The nightly selection owns retries; a quota-queued copy would run unattended later.
    if (result.queued && result.queueId) {
      const cancelled = run(['meta-harness', 'usage-cancel', String(result.queueId), '--json']);
      reason += cancelled.status === 0 ? '; removed from the usage queue, retried on a later night' : `; could not remove queue entry ${result.queueId}`;
    }
  } else if (!result.commit) {
    // An update that finds nothing to correct is current; a creation that writes nothing failed.
    if (record.mode === 'update') action = 'refreshed';
    else { action = 'failed'; reason = `job ${record.job} finished without writing a page`; }
  } else {
    let accepted;
    try {
      accepted = acceptJobCommit(project.root, {
        commit: result.commit,
        base: record.jobBase || record.sourceCommit,
        mode: record.mode,
        allowedPages: Array.isArray(record.batchPages) ? record.batchPages : null,
        git,
      });
    }
    catch (error) { accepted = { ok: false, keep: true, reason: error.message }; }
    if (accepted.ok) {
      action = record.mode === 'init' ? 'initialized' : 'refreshed';
      files = accepted.files;
    } else {
      action = 'failed';
      reason = `${accepted.reason}; the job's pages stay on branch ${result.branch || result.commit}`;
    }
  }

  let plan = record.batchIndex === undefined ? null : readJson(path.join(project.root, 'openwiki', UPDATE_PLAN_FILE));
  let splitPlan = false;
  if (plan && action === 'refreshed') {
    if (plan.targetCommit !== record.planTarget || plan.nextBatch !== record.batchIndex) {
      action = 'failed';
      reason = `update batch ${record.batchIndex + 1} no longer matches the saved plan; accepted pages were not marked current`;
    } else {
      plan.nextBatch += 1;
      if (plan.nextBatch < plan.batches.length) {
        action = 'batch-refreshed';
        writeMarker(project.root, UPDATE_PLAN_FILE, plan);
      } else {
        fs.rmSync(path.join(project.root, 'openwiki', UPDATE_PLAN_FILE), { force: true });
      }
    }
  } else if (plan && action === 'failed') {
    const failedBatch = plan.batches[plan.nextBatch];
    const limitFailure = /token|context.{0,20}(?:limit|length)|(?:limit|length).{0,20}(?:token|context)/i
      .test(`${failureKind || ''} ${result.error || reason || ''}`);
    if (limitFailure && failedBatch?.pages?.length > 1) {
      const midpoint = Math.ceil(failedBatch.pages.length / 2);
      const halves = [failedBatch.pages.slice(0, midpoint), failedBatch.pages.slice(midpoint)].map((pages) => {
        const cited = [...new Set(pages.flatMap((page) => pageSourcePaths(project.root, page)))].filter((source) => plan.changedSources.includes(source)).sort();
        return { pages, sourcePaths: cited.length ? cited : failedBatch.sourcePaths };
      });
      plan.batches.splice(plan.nextBatch, 1, ...halves);
      writeMarker(project.root, UPDATE_PLAN_FILE, plan);
      splitPlan = true;
      reason += '; split into smaller restartable batches';
    }
  }
  const attempt = { startedAt: record.startedAt, completedAt, sourceCommit: record.sourceCommit, action, mode: record.mode, job: record.job, log: record.log, harness, model, branch: result.branch || null, commit: result.commit || null, reason, files };
  if (record.batchIndex !== undefined) {
    attempt.batch = { index: record.batchIndex, pages: record.batchPages, sourcePaths: record.batchSourcePaths || [] };
  }
  writeMarker(project.root, '.refresh-attempt.json', attempt);
  writeMarker(project.root, '.refresh-started.json', { ...record, collectedAt: completedAt, ...(action === 'not-started' ? { notStarted: true } : {}) });
  const report = { ...project, action, reason, mode: record.mode, job: record.job, files: files.length };
  if (action === 'initialized' || action === 'refreshed') {
    writeMarker(project.root, '.last-update.json', { updatedAt: completedAt, command: record.mode, gitHead: record.sourceCommit, harness, model, status: 'complete' });
    writeMarker(project.root, '.generation.json', { commit: record.sourceCommit, completedAt });
    fs.rmSync(path.join(project.root, 'openwiki', '.run.json'), { force: true });
    report.generationCommit = record.sourceCommit;
    report.generationTime = completedAt;
  } else if (action === 'batch-refreshed') {
    writeMarker(project.root, '.last-update.json', { updatedAt: completedAt, command: 'update', gitHead: record.sourceCommit, harness, model, status: 'batch-complete', nextBatch: plan.nextBatch, totalBatches: plan.batches.length });
    report.nextBatch = plan.nextBatch + 1;
    report.totalBatches = plan.batches.length;
  } else {
    // A failed job whose branch holds nothing beyond its base leaves nothing to review.
    if (result.branch && !result.commit && !result.wip) git('git', ['-C', project.root, 'branch', '-d', result.branch], { encoding: 'utf8' });
    const prior = readJson(path.join(project.root, 'openwiki', '.generation.json'));
    if (prior?.commit) { report.generationCommit = prior.commit; report.generationTime = prior.completedAt; }
  }
  if (action === 'initialized' || action === 'refreshed' || action === 'batch-refreshed') {
    // Commit exactly this batch's pages and plugin markers. Intermediate commits leave the
    // accepted source revision unchanged; the final batch advances it.
    try {
      report.commit = commitWiki(project.root, files, `Refresh OpenWiki pages (${record.mode}, ${[harness, model].filter(Boolean).join(' ') || 'Metaharness'}, job ${record.job}${record.batchIndex === undefined ? '' : `, batch ${record.batchIndex + 1}`})`, { git });
      if (result.branch) {
        git('git', ['-C', project.root, 'branch', '-D', result.branch], { encoding: 'utf8' });
        // A routed job may have pushed its branch; its pages are now on the default branch.
        git('git', ['-C', project.root, 'push', 'origin', '--delete', result.branch], { encoding: 'utf8' });
      }
    } catch (error) {
      report.commitError = error.message;
      report.reason = `pages accepted but not committed: ${error.message}`;
      if (savedBatchMarkers) {
        action = 'failed';
        report.action = action;
        writeMarker(project.root, '.refresh-attempt.json', { ...attempt, action, reason: report.reason });
        if (savedBatchMarkers.plan) writeMarker(project.root, UPDATE_PLAN_FILE, savedBatchMarkers.plan);
        else fs.rmSync(path.join(project.root, 'openwiki', UPDATE_PLAN_FILE), { force: true });
        if (savedBatchMarkers.generation) writeMarker(project.root, '.generation.json', savedBatchMarkers.generation);
        else fs.rmSync(path.join(project.root, 'openwiki', '.generation.json'), { force: true });
        if (savedBatchMarkers.lastUpdate) writeMarker(project.root, '.last-update.json', savedBatchMarkers.lastUpdate);
        else fs.rmSync(path.join(project.root, 'openwiki', '.last-update.json'), { force: true });
        if (savedBatchMarkers.generation?.commit) report.generationCommit = savedBatchMarkers.generation.commit;
      }
    }
  } else if (splitPlan) {
    try { report.commit = commitWiki(project.root, [], `Split oversized OpenWiki update batch ${record.batchIndex + 1}`, { git }); }
    catch (error) { report.commitError = error.message; report.reason = `batch split recorded but not committed: ${error.message}`; }
  }
  return report;
}
