import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { hasWiki, isDue, readProjects, staleness } from '../src/refresh.mjs';

// Pages rot while every command involved reports success. These pin how a wiki is
// measured against its repository; writing pages is covered in jobs.test.mjs.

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

test('a project with an uncollected wiki job is running, not due', t => {
  const p = project(t);
  fs.writeFileSync(path.join(p.root, 'openwiki', '.refresh-started.json'), JSON.stringify({ startedAt: '2026-11-29T01:20:00.000Z', job: 'job-1', log: '/tmp/job-1.log' }));
  const state = isDue(p, { git: gitStub({ commits: 5 }), now: Date.parse('2026-12-01T00:00:00Z'), force: true });
  assert.equal(state.due, false);
  assert.equal(state.running, true);
  assert.equal(state.job, 'job-1');

  fs.writeFileSync(path.join(p.root, 'openwiki', '.refresh-started.json'), JSON.stringify({ startedAt: '2026-11-29T01:20:00.000Z', job: 'job-1', log: '/tmp/job-1.log', collectedAt: '2026-11-29T02:20:00.000Z' }));
  assert.equal(isDue(p, { git: gitStub({ commits: 5 }), now: Date.parse('2026-12-01T00:00:00Z') }).due, true);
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
