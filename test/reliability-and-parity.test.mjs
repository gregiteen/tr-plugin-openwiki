import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

import { extractMarkdownLinks, stripMarkdownCode } from '../src/markdown-links.mjs';
import { lintWikiHubs } from '../src/lint.mjs';
import { buildKnowledgeGraph } from '../src/graph.mjs';
import { searchWikiHubs } from '../src/search.mjs';
import { propagateUpdates } from '../src/upstream-watcher.mjs';
import { buildGeneratorInvocation, redact } from '../src/refresh.mjs';

const PLUGIN_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function makeTempWorkspace() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'openwiki-parity-'));
  return dir;
}

test('stripMarkdownCode ignores fenced blocks and inline code while preserving prose links', () => {
  const md = [
    '# Title',
    '',
    'See [Architecture](architecture/runtime.md) and [[Overview]].',
    '',
    '```markdown',
    '[FakeLink](does-not-exist.md)',
    '[[FakeWiki]]',
    '```',
    '',
    'Inline `[InlineFake](missing.md)` and `[[InlineWiki]]` should be ignored.',
  ].join('\n');

  const stripped = stripMarkdownCode(md);
  assert.ok(!stripped.includes('does-not-exist.md'));
  assert.ok(!stripped.includes('missing.md'));

  const { markdownLinks, wikilinks } = extractMarkdownLinks(md);
  assert.deepEqual(markdownLinks, [{ text: 'Architecture', target: 'architecture/runtime.md' }]);
  assert.deepEqual(wikilinks, [{ target: 'Overview', anchor: 'Overview' }]);
});

test('lintWikiHubs, buildKnowledgeGraph, and searchWikiHubs handle nested hubs without code-block false positives', async () => {
  const ws = makeTempWorkspace();
  try {
    const wikiDir = path.join(ws, 'openwiki');
    const archDir = path.join(wikiDir, 'architecture');
    fs.mkdirSync(archDir, { recursive: true });

    fs.writeFileSync(path.join(wikiDir, 'README.md'), [
      '# Workspace Hub',
      '',
      'Read [Runtime](architecture/runtime.md).',
      '',
      '```md',
      '[ExampleBroken](not-real.md)',
      '```',
    ].join('\n'), 'utf8');

    fs.writeFileSync(path.join(archDir, 'runtime.md'), [
      '# Runtime Architecture',
      '',
      'Back to [Workspace Hub](../README.md).',
      'Special nested keyword: quantum-lattice-engine.',
    ].join('\n'), 'utf8');

    const lintRes = await lintWikiHubs({ cwd: ws });
    assert.equal(lintRes.ok, true, `Expected clean lint, got: ${JSON.stringify(lintRes.issues)}`);
    assert.equal(lintRes.totalHubs, 2);
    assert.equal(lintRes.brokenLinksCount, 0);
    assert.equal(lintRes.healthScore, 100);

    const graphRes = await buildKnowledgeGraph({ cwd: ws, format: 'json' });
    assert.equal(graphRes.counts.nodes, 2);
    assert.equal(graphRes.counts.edges, 2);
    assert.equal(graphRes.counts.orphans, 0);

    const searchRes = await searchWikiHubs('quantum-lattice-engine', { cwd: ws });
    assert.equal(searchRes.ok, true);
    assert.equal(searchRes.count, 1);
    assert.match(searchRes.results[0].fileName, /runtime\.md$/);
  } finally {
    fs.rmSync(ws, { recursive: true, force: true });
  }
});

test('propagateUpdates halts and defers remaining repositories after a 402 credit refusal', async () => {
  const ws = makeTempWorkspace();
  try {
    const repoA = path.join(ws, 'repo-a');
    const repoB = path.join(ws, 'repo-b');
    for (const r of [repoA, repoB]) {
      fs.mkdirSync(path.join(r, 'openwiki'), { recursive: true });
      fs.writeFileSync(path.join(r, 'openwiki', 'README.md'), '# Repo\n', 'utf8');
    }
    const statePath = path.join(ws, 'upstream.json');
    let calls = 0;

    const result = await propagateUpdates({
      statePath,
      projectsReader: () => [
        { name: 'repo-a', root: repoA },
        { name: 'repo-b', root: repoB },
      ],
      keyResolver: () => ({ key: 'sk-or-test-key', from: 'auth secret get OPENROUTER_API_KEY' }),
      refresher: async () => {
        calls++;
        return { action: 'failed', reason: 'Provider returned error: 402 Insufficient credits' };
      },
    });

    assert.equal(calls, 1, 'Should not invoke refresher for repo-b after 402 credit refusal');
    assert.equal(result.ok, false);
    assert.equal(result.reports[0].action, 'failed');
    assert.equal(result.reports[1].action, 'deferred');
    assert.match(result.reports[1].reason, /credit/i);
  } finally {
    fs.rmSync(ws, { recursive: true, force: true });
  }
});

test('buildGeneratorInvocation and redact enforce headless flags, routing, and key redaction', () => {
  const { cmdArgs, childEnv } = buildGeneratorInvocation({
    baseArgs: ['vendor/openwiki.mjs'],
    mode: 'init',
    config: { provider: 'openrouter', model: 'deepseek/deepseek-chat', max_tokens: 4096, timeout_ms: 120000 },
    key: 'sk-or-secret-12345',
  });

  assert.deepEqual(cmdArgs, ['vendor/openwiki.mjs', '--init', '-p', '--modelId', 'deepseek/deepseek-chat']);
  assert.equal(childEnv.OPENROUTER_API_KEY, 'sk-or-secret-12345');
  assert.equal(childEnv.OPENWIKI_PROVIDER, 'openrouter');
  assert.equal(childEnv.OPENWIKI_OPENROUTER_MAX_TOKENS, '4096');
  assert.equal(childEnv.OPENWIKI_TIMEOUT, '120000');

  const redacted = redact('Failed with key sk-or-secret-12345 and Bearer abc.def', 'sk-or-secret-12345');
  assert.ok(!redacted.includes('sk-or-secret-12345'));
  assert.ok(!redacted.includes('abc.def'));
});

test('ui/panel.js has valid syntax and exposes link health (lint) operation', () => {
  const panelPath = path.join(PLUGIN_ROOT, 'ui', 'panel.js');
  execFileSync(process.execPath, ['--check', panelPath], { encoding: 'utf8' });
  const source = fs.readFileSync(panelPath, 'utf8');
  assert.match(source, /id="lint"/);
  assert.match(source, /this\.host\.run\('lint'/);
});
