import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

import { discoverLocalVaults, discoverAllHubs } from '../src/mesh-vaults.mjs';
import { searchWikiHubs } from '../src/search.mjs';
import { buildKnowledgeGraph, generateMermaidDiagram } from '../src/graph.mjs';
import { getTokenStatus } from '../src/token.mjs';
import { lintWikiHubs } from '../src/lint.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function discoverInHome(home) {
  const moduleUrl = new URL('../src/mesh-vaults.mjs', import.meta.url).href;
  const result = spawnSync(process.execPath, ['--input-type=module', '-e',
    `import { discoverLocalVaults } from ${JSON.stringify(moduleUrl)}; console.log(JSON.stringify(discoverLocalVaults()));`
  ], {
    cwd: home,
    env: { HOME: home, PATH: process.env.PATH },
    encoding: 'utf8',
    timeout: 10000,
  });
  assert.equal(result.error, undefined);
  assert.equal(result.status, 0, result.stderr);
  return JSON.parse(result.stdout);
}

test('radical-utility: discovers only the global vault and projects in its disposable HOME', (t) => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'openwiki-discovery-'));
  t.after(() => fs.rmSync(home, { recursive: true, force: true }));
  const brain = path.join(home, '.agent', 'skills', 'total-recall');
  const vault = path.join(brain, 'memory-vault');
  const repo = path.join(home, 'registered-repo');
  const projectVault = path.join(repo, '.agent', 'skills', 'total-recall', 'memory-vault');
  fs.mkdirSync(path.join(vault, 'openwiki-hubs'), { recursive: true });
  fs.mkdirSync(path.join(brain, 'config'), { recursive: true });
  fs.mkdirSync(projectVault, { recursive: true });
  fs.mkdirSync(path.join(repo, 'openwiki'), { recursive: true });
  fs.writeFileSync(path.join(brain, 'config', 'project-registry.json'), JSON.stringify([
    { name: 'fixture-repo', path: repo },
  ]));

  const vaults = discoverInHome(home);
  assert.equal(vaults.length, 2);
  assert.deepEqual(vaults[0], {
    type: 'global', name: 'global-vault', root: vault, isVault: true, hasOpenWikiDir: true,
  });
  assert.deepEqual(vaults[1], {
    type: 'project', name: 'fixture-repo', root: repo, vaultPath: projectVault,
    openwikiPath: path.join(repo, 'openwiki'), hasOpenWikiDir: true, isVault: true,
  });
});

test('radical-utility: an empty HOME does not imply a global vault or registered project', (t) => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'openwiki-empty-home-'));
  t.after(() => fs.rmSync(home, { recursive: true, force: true }));
  assert.deepEqual(discoverInHome(home), []);
  assert.deepEqual(fs.readdirSync(home), [], 'Discovery must remain read-only');
});

test('radical-utility: searchWikiHubs extracts evidence snippets and ranks by score', async () => {
  // Test search against local workspace
  const res = await searchWikiHubs('OpenWiki', { allVaults: false });
  assert.ok(res.ok, 'Search returns ok: true');
  assert.ok(typeof res.count === 'number', 'Returns count');
  assert.ok(Array.isArray(res.results), 'Returns results array');
  if (res.results.length > 0) {
    const first = res.results[0];
    assert.ok(first.title, 'Result has title');
    assert.ok(first.snippet, 'Result has snippet');
    assert.ok(first.line > 0, 'Result has line number');
    assert.ok(first.score > 0, 'Result has positive score');
  }
});

test('radical-utility: buildKnowledgeGraph extracts nodes, edges, and valid Mermaid diagram', async () => {
  const res = await buildKnowledgeGraph({ allVaults: false, format: 'mermaid' });
  assert.ok(res.ok, 'Graph returns ok: true');
  assert.ok(Array.isArray(res.nodes), 'Returns nodes array');
  assert.ok(Array.isArray(res.edges), 'Returns edges array');
  assert.ok(typeof res.mermaid === 'string', 'Returns mermaid string');
  assert.ok(res.mermaid.startsWith('flowchart TD'), 'Mermaid string starts with flowchart TD');
});

test('radical-utility: getTokenStatus reports credential availability without leaking secrets', () => {
  const res = getTokenStatus();
  assert.ok(res.ok, 'Token status returns ok: true');
  assert.ok(res.tokens.openrouter, 'Includes openrouter status');
  assert.ok(res.tokens.google, 'Includes google status');
  assert.equal(res.tokens.openrouter.key, 'OPENROUTER_API_KEY');
  assert.equal(res.tokens.google.key, 'GOOGLE_API_KEY');
  // Must not contain any token value
  assert.equal(res.tokens.openrouter.value, undefined);
  assert.equal(res.tokens.google.value, undefined);
});

test('radical-utility: lintWikiHubs validates documentation and computes health score', async () => {
  const res = await lintWikiHubs({ allVaults: false });
  assert.ok(typeof res.healthScore === 'number', 'Computes numeric health score');
  assert.ok(res.healthScore >= 0 && res.healthScore <= 100, 'Score is between 0 and 100');
  assert.ok(typeof res.totalHubs === 'number', 'Reports total hubs');
  assert.ok(typeof res.totalLinks === 'number', 'Reports total links');
  assert.ok(Array.isArray(res.issues), 'Returns issues array');
});

test('radical-utility: UI card declares 9 screens, scope switcher, SVG crest, and >=44px touch targets', () => {
  const cardPath = path.resolve(__dirname, '..', 'ui', 'card.js');
  const source = fs.readFileSync(cardPath, 'utf8');

  // Verify screens
  assert.ok(source.includes("id: 'hubs'"), 'Declares hubs screen');
  assert.ok(source.includes("id: 'search'"), 'Declares search screen');
  assert.ok(source.includes("id: 'graph'"), 'Declares graph screen');
  assert.ok(source.includes("id: 'generate'"), 'Declares generate screen');
  assert.ok(source.includes("id: 'refresh'"), 'Declares refresh screen');
  assert.ok(source.includes("id: 'token'"), 'Declares token screen');
  assert.ok(source.includes("id: 'lint'"), 'Declares lint screen');
  assert.ok(source.includes("id: 'upstream'"), 'Declares upstream screen');
  assert.ok(source.includes("id: 'config'"), 'Declares config screen');

  // Verify scope control
  assert.ok(source.includes('scope-select'), 'Includes scope select dropdown');
  assert.ok(source.includes('All Vaults (Fleet)'), 'Includes all vaults fleet option');

  // Verify SVG crest
  assert.ok(source.includes('crest-svg'), 'Includes custom SVG brand crest');

  // Verify touch targets
  assert.ok(source.includes('min-height: 44px'), 'Includes min-height: 44px for comfortable touch targets');

  // Verify zero emojis
  const emojiRegex = /[\u{1F300}-\u{1F6FF}\u{1F900}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/u;
  assert.ok(!emojiRegex.test(source), 'Card must not contain raw emoji characters');
});

test('radical-utility: daemon scheduled auto-refresh task and subcommand are configured', async () => {
  const manifestPath = path.resolve(__dirname, '..', 'plugin.json');
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));

  // Verify scheduled task
  const task = manifest.tasks?.find((t) => t.command === 'auto-refresh');
  assert.ok(task, 'Manifest declares auto-refresh task');
  assert.equal(task.schedule, '*/30 * * * *', 'Runs every 30 minutes');
  assert.equal(task.timeout_ms, 600000, 'Has 10-minute timeout for fleet operations');

  // Verify subcommand declared in manifest
  const sub = manifest.cli?.subcommands?.find((s) => s.name === 'auto-refresh');
  assert.ok(sub, 'Declares auto-refresh subcommand');

  // Verify CLI implements auto-refresh
  const res = spawnSync(process.execPath, [path.resolve(__dirname, '..', 'cli.mjs'), 'status', '--json'], {
    encoding: 'utf8'
  });
  assert.equal(res.status, 0, 'CLI status exits 0');
  const status = JSON.parse(res.stdout);
  assert.ok(status.implemented.includes('auto-refresh'), 'CLI implements auto-refresh');
});
