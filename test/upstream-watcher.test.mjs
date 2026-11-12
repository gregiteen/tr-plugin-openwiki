import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  fetchUpstreamRelease,
  readUpstreamState,
  saveUpstreamState,
  checkUpstreamStatus,
  announceNewVersion,
  propagateUpdates
} from '../src/upstream-watcher.mjs';

test('upstream-watcher: fetchUpstreamRelease parses npm registry response', async () => {
  const fakeNpmData = {
    version: '0.7.3',
    description: 'Documentation generator',
    dist: { time: '2026-11-02T08:00:00.000Z' },
    bugs: { url: 'https://github.com/langchain-ai/openwiki/issues' }
  };

  const fakeFetch = async (url) => {
    if (url.includes('registry.npmjs.org')) {
      return {
        ok: true,
        json: async () => fakeNpmData
      };
    }
    return { ok: false, status: 404 };
  };

  const result = await fetchUpstreamRelease({ fetch: fakeFetch });
  assert.equal(result.ok, true);
  assert.equal(result.version, '0.7.3');
  assert.equal(result.source, 'npm');
  assert.equal(result.releaseNotesUrl, 'https://github.com/langchain-ai/openwiki');
});

test('upstream-watcher: fetchUpstreamRelease falls back to GitHub releases API when npm fails', async () => {
  const fakeGithubData = {
    tag_name: 'v0.7.3',
    published_at: '2026-11-02T08:06:00Z',
    html_url: 'https://github.com/langchain-ai/openwiki/releases/tag/v0.7.3',
    body: 'Patch changes and fixes'
  };

  const fakeFetch = async (url) => {
    if (url.includes('registry.npmjs.org')) {
      throw new Error('npm offline');
    }
    if (url.includes('api.github.com')) {
      return {
        ok: true,
        json: async () => fakeGithubData
      };
    }
    return { ok: false, status: 404 };
  };

  const result = await fetchUpstreamRelease({ fetch: fakeFetch });
  assert.equal(result.ok, true);
  assert.equal(result.version, '0.7.3');
  assert.equal(result.source, 'github');
  assert.equal(result.releaseNotesUrl, 'https://github.com/langchain-ai/openwiki/releases/tag/v0.7.3');
});

test('upstream-watcher: state management reads default and writes atomic updates', (t) => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'openwiki-state-'));
  t.after(() => fs.rmSync(tmp, { recursive: true, force: true }));

  const statePath = path.join(tmp, 'openwiki-upstream.json');

  // Initial read when file does not exist
  const initial = readUpstreamState({ statePath });
  const build = JSON.parse(fs.readFileSync(new URL('../vendor/build.json', import.meta.url), 'utf8'));
  assert.equal(initial.currentRecordedVersion, build.version);
  assert.equal(initial.lastCheckedAt, null);

  // Write new state
  saveUpstreamState({
    currentRecordedVersion: '0.7.3',
    latestKnownVersion: '0.7.3',
    lastCheckedAt: '2026-11-02T12:00:00Z',
    announcements: [{ version: '0.7.3', announcedAt: '2026-11-02T12:00:00Z' }]
  }, { statePath });

  const updated = readUpstreamState({ statePath });
  assert.equal(updated.currentRecordedVersion, '0.7.3');
  assert.equal(updated.latestKnownVersion, '0.7.3');
  assert.equal(updated.announcements.length, 1);
});

test('upstream-watcher: checkUpstreamStatus detects version increments', async (t) => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'openwiki-check-'));
  t.after(() => fs.rmSync(tmp, { recursive: true, force: true }));

  const statePath = path.join(tmp, 'openwiki-upstream.json');
  saveUpstreamState({ currentRecordedVersion: '0.7.2' }, { statePath });

  const fakeFetch = async () => ({
    ok: true,
    json: async () => ({ version: '0.7.3', dist: { time: '2026-11-02T08:00:00Z' } })
  });

  const status = await checkUpstreamStatus({ fetch: fakeFetch, statePath });
  assert.equal(status.ok, true);
  assert.equal(status.updateAvailable, true);
  assert.equal(status.currentVersion, '0.7.2');
  assert.equal(status.latestVersion, '0.7.3');
});

test('upstream-watcher: announceNewVersion dispatches operator alerts', async (t) => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'openwiki-alert-'));
  t.after(() => fs.rmSync(tmp, { recursive: true, force: true }));

  const statePath = path.join(tmp, 'openwiki-upstream.json');
  const dispatched = [];
  const fakeDispatcher = async (alert) => {
    dispatched.push(alert);
    return [{ channel: 'webhook', event_id: alert.eventId, at: new Date().toISOString(), status: 'accepted', accepted: true }];
  };

  const announcement = await announceNewVersion({
    latestVersion: '0.7.3',
    currentVersion: '0.7.2',
    dryRun: false,
    alertDispatcher: fakeDispatcher,
    statePath
  });

  assert.equal(announcement.announced, true);
  assert.match(announcement.title, /v0\.7\.3/);
  assert.equal(dispatched.length, 1);
  assert.equal(dispatched[0].severity, 'info');

  const state = readUpstreamState({ statePath });
  assert.equal(state.announcements.length, 1);
  assert.equal(state.announcements[0].version, '0.7.3');
});

test('upstream-watcher rejects a mismatched alert receipt and keeps prior acceptance idempotent', async (t) => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'openwiki-alert-'));
  t.after(() => fs.rmSync(tmp, { recursive: true, force: true }));
  const statePath = path.join(tmp, 'openwiki-upstream.json');
  const request = { latestVersion: '0.7.3', currentVersion: '0.7.2', statePath };
  const invalid = await announceNewVersion({ ...request, alertDispatcher: async () => [
    { channel: 'webhook', event_id: 'other', status: 'accepted', accepted: true },
  ] });
  assert.equal(invalid.ok, false);
  assert.equal(fs.existsSync(statePath), false);
  const duplicate = () => [{ channel: 'webhook', event_id: 'openwiki-release-0.7.3', status: 'duplicate' }];
  for (let i = 0; i < 2; i++) {
    const result = await announceNewVersion({ ...request, alertDispatcher: duplicate });
    assert.equal(result.ok, true);
    assert.equal(result.announced, false);
  }
  assert.equal(readUpstreamState({ statePath }).announcements.length, 1);
});

test('upstream-watcher: propagateUpdates executes across registered user repos and records receipts', async (t) => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'openwiki-fleet-'));
  t.after(() => fs.rmSync(tmp, { recursive: true, force: true }));

  const statePath = path.join(tmp, 'openwiki-upstream.json');
  saveUpstreamState({ currentRecordedVersion: '0.7.2', latestKnownVersion: '0.7.3' }, { statePath });

  const repoA = path.join(tmp, 'repo-a');
  const repoB = path.join(tmp, 'repo-b');
  fs.mkdirSync(path.join(repoA, 'openwiki'), { recursive: true });
  fs.writeFileSync(path.join(repoA, 'openwiki', 'architecture.md'), '# Arch\n');
  fs.mkdirSync(repoB, { recursive: true }); // No wiki

  const fakeProjectsReader = () => [
    { name: 'repo-a', root: repoA },
    { name: 'repo-b', root: repoB }
  ];

  const refreshedCalls = [];
  const fakeRefresher = (project, opts) => {
    refreshedCalls.push({ project, opts });
    return { name: project.name, root: project.root, action: 'refreshed' };
  };

  const fakeKeyResolver = () => ({ key: 'secret-key-123', from: 'auth' });

  // 1. Dry run
  const dryRunResult = await propagateUpdates({
    dryRun: true,
    statePath,
    projectsReader: fakeProjectsReader,
    refresher: fakeRefresher,
    keyResolver: fakeKeyResolver
  });

  assert.equal(dryRunResult.ok, true);
  assert.equal(dryRunResult.dryRun, true);
  assert.equal(dryRunResult.eligibleCount, 1);
  assert.equal(refreshedCalls.length, 0);

  // 2. Real propagation
  const liveResult = await propagateUpdates({
    dryRun: false,
    statePath,
    projectsReader: fakeProjectsReader,
    refresher: fakeRefresher,
    keyResolver: fakeKeyResolver
  });

  assert.equal(liveResult.ok, true);
  assert.equal(liveResult.eligibleCount, 1);
  assert.equal(liveResult.updatedCount, 1);
  assert.equal(refreshedCalls.length, 1);
  assert.equal(refreshedCalls[0].opts.targetVersion, '0.7.3');

  // Verify updated persistent state
  const state = readUpstreamState({ statePath });
  assert.equal(state.currentRecordedVersion, '0.7.3');
  assert.ok(typeof state.lastPropagatedAt === 'string');
});
