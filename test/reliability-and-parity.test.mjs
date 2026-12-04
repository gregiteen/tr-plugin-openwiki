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

test('lint and graph share unambiguous cross-repository link resolution', async t => {
  const home = makeTempWorkspace();
  t.after(() => fs.rmSync(home, { recursive: true, force: true }));
  t.mock.method(os, 'homedir', () => home);
  const workspace = path.join(home, 'workspace');
  const first = path.join(home, 'first');
  const second = path.join(home, 'second');
  const config = path.join(home, '.agent', 'skills', 'total-recall', 'config');
  fs.mkdirSync(config, { recursive: true });
  fs.writeFileSync(path.join(config, 'project-registry.json'), JSON.stringify([
    { name: 'first', path: first }, { name: 'second', path: second },
  ]));
  for (const root of [workspace, first, second]) {
    fs.mkdirSync(path.join(root, 'openwiki'), { recursive: true });
    fs.writeFileSync(path.join(root, 'openwiki', 'overview.md'), '# Overview\n');
  }
  for (const root of [first, second]) fs.writeFileSync(path.join(root, 'openwiki', 'guide.md'), '# Guide\n');
  fs.writeFileSync(path.join(second, 'openwiki', 'reference.md'), '# Reference\n');
  fs.writeFileSync(path.join(workspace, 'openwiki', 'index.md'), '# Index\n\n[Guide](guide.md) [[Guide]] [[Overview]] [[Reference]]\n');

  const options = { cwd: workspace, allVaults: true };
  const lint = await lintWikiHubs(options);
  assert.deepEqual(lint.issues.map(({ type, target }) => ({ type, target })), [
    { type: 'broken_link', target: 'guide.md' },
    { type: 'broken_wikilink', target: 'Guide' },
  ]);
  const graph = await buildKnowledgeGraph(options);
  assert.deepEqual(graph.edges.filter(({ from }) => from === 'workspace:index').map(({ to }) => to), [
    'workspace:overview', 'second:reference',
  ]);
});

test('ui/panel.js has valid syntax and exposes link health (lint) operation', () => {
  const panelPath = path.join(PLUGIN_ROOT, 'ui', 'panel.js');
  execFileSync(process.execPath, ['--check', panelPath], { encoding: 'utf8' });
  const source = fs.readFileSync(panelPath, 'utf8');
  assert.match(source, /id="lint"/);
  assert.match(source, /this\.host\.run\('lint'/);
});
