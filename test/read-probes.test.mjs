import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { staleness } from '../src/refresh.mjs';

// The nightly due check reads git on every registered repository. Those read-only
// probes must run plain git: starting `total-recall git` for each one pushed the
// scheduled run past its task timeout (ORP-08). A fake `total-recall` that fails
// loudly is placed first on PATH; the probes must still measure the repository.
test('due-check git probes do not start the total-recall CLI (ORP-08)', (t) => {
  const bin = fs.mkdtempSync(path.join(os.tmpdir(), 'openwiki-bin-'));
  const repo = fs.mkdtempSync(path.join(os.tmpdir(), 'openwiki-probe-'));
  t.after(() => {
    fs.rmSync(bin, { recursive: true, force: true });
    fs.rmSync(repo, { recursive: true, force: true });
  });
  fs.writeFileSync(path.join(bin, 'total-recall'), '#!/bin/sh\necho "total-recall must not run for read probes" >&2\nexit 99\n', { mode: 0o755 });
  const git = (...args) => execFileSync('git', ['-C', repo, ...args], { encoding: 'utf8', env: { ...process.env, GIT_AUTHOR_NAME: 't', GIT_AUTHOR_EMAIL: 't@example.invalid', GIT_COMMITTER_NAME: 't', GIT_COMMITTER_EMAIL: 't@example.invalid' } }).trim();
  git('init', '-q');
  fs.writeFileSync(path.join(repo, 'index.mjs'), 'export const x = 1;\n');
  git('add', 'index.mjs');
  git('commit', '-q', '-m', 'code');
  const head = git('rev-parse', 'HEAD');

  const previousPath = process.env.PATH;
  process.env.PATH = `${bin}${path.delimiter}${previousPath}`;
  t.after(() => { process.env.PATH = previousPath; });

  const state = staleness(repo);
  assert.equal(state.head, head);
  assert.equal(state.stale, true);
  assert.equal(state.generatedAt, null);
});
