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
import { getTokenStatus, setTokenValue } from '../src/token.mjs';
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

test('Mesh forwarding preserves literal arguments, limits, and generation preview', t => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'openwiki-mesh-arguments-'));
  t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
  const transport = `#!${process.execPath}
const { spawnSync } = require('node:child_process');
const args = process.argv.slice(2);
if (args[0] === 'openwiki') console.log(JSON.stringify({ ok: true, args }));
else if (args[1] === 'status') console.log(JSON.stringify({ nodes: [] }));
else if (args[1] === 'exec') {
  const shell = spawnSync('/bin/sh', ['-c', args[3]], { encoding: 'utf8' });
  process.stdout.write(shell.stdout);
  process.exitCode = shell.status ?? 1;
} else process.exitCode = 1;
`;
  fs.writeFileSync(path.join(directory, 'total-recall'), transport, { mode: 0o700 });

  const search = new URL('../src/search.mjs', import.meta.url).href;
  const graph = new URL('../src/graph.mjs', import.meta.url).href;
  const generate = new URL('../src/generate.mjs', import.meta.url).href;
  const literal = "a 'quoted' phrase " + '$' + '(printf expanded)';
  const result = spawnSync(process.execPath, ['--input-type=module', '-e', `
    import { searchWikiHubs } from ${JSON.stringify(search)};
    import { buildKnowledgeGraph } from ${JSON.stringify(graph)};
    import { generateWiki } from ${JSON.stringify(generate)};
    const literal = process.argv[1];
    const peer = { node: 'test-peer' };
    console.log(JSON.stringify(await Promise.all([
      searchWikiHubs(literal, { ...peer, limit: 3 }),
      buildKnowledgeGraph({ ...peer, format: literal }),
      generateWiki({ ...peer, repo: literal, dryRun: true }),
    ])));
  `, literal], {
    encoding: 'utf8',
    env: { ...process.env, PATH: directory + path.delimiter + process.env.PATH },
    timeout: 5000,
  });
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(JSON.parse(result.stdout).map(receipt => receipt.args), [
    ['openwiki', 'search', literal, '--limit', '3', '--json'],
    ['openwiki', 'graph', '--format', literal, '--json'],
    ['openwiki', 'generate', '--repo=' + literal, '--dry-run', '--json'],
  ]);
});

test('token status uses saved Auth metadata and fails closed when it is unavailable', () => {
  const result = getTokenStatus({ run(binary, args) {
    assert.equal(binary, 'total-recall');
    assert.deepEqual(args, ['auth', 'secret', 'list', '--json']);
    return { status: 0, stdout: JSON.stringify({ keys: [
      { key: 'OPENROUTER_API_KEY' }, { key: 'GOOGLE_API_KEY', set: false },
    ] }) };
  } });
  assert.deepEqual(result.tokens.openrouter, { key: 'OPENROUTER_API_KEY', configured: true, status: 'configured' });
  assert.deepEqual(result.tokens.google, { key: 'GOOGLE_API_KEY', configured: false, status: 'missing' });
  assert.throws(() => getTokenStatus({ run: () => ({ status: 1 }) }), /metadata is unavailable/);
  assert.throws(() => getTokenStatus({ run: () => ({ status: 0, stdout: '{}' }) }), /metadata is invalid/);
});

test('token writes accept only declared providers and pass the value on Auth stdin', () => {
  const fixture = 'test-only-credential';
  const result = setTokenValue('openrouter', fixture, { run(binary, args, options) {
    assert.equal(binary, 'total-recall');
    assert.deepEqual(args, ['auth', 'secret', 'set', 'OPENROUTER_API_KEY', '--stdin']);
    assert.equal(options.input, fixture);
    return { status: 0 };
  } });
  assert.equal(result.ok, true);
  assert.equal(JSON.stringify(result).includes(fixture), false);
  assert.throws(() => setTokenValue('other-key', fixture, { run() { assert.fail('Auth must not run'); } }), /Supported token providers/);
});

test('radical-utility: lintWikiHubs validates documentation and computes health score', async () => {
  const res = await lintWikiHubs({ allVaults: false });
  assert.ok(typeof res.healthScore === 'number', 'Computes numeric health score');
  assert.ok(res.healthScore >= 0 && res.healthScore <= 100, 'Score is between 0 and 100');
  assert.ok(typeof res.totalHubs === 'number', 'Reports total hubs');
  assert.ok(typeof res.totalLinks === 'number', 'Reports total links');
  assert.ok(Array.isArray(res.issues), 'Returns issues array');
});

test('radical-utility: daemon scheduled auto-refresh task and subcommand are configured', async () => {
  const manifestPath = path.resolve(__dirname, '..', 'plugin.json');
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));

  // Verify scheduled task
  const task = manifest.tasks?.find((t) => t.command === 'auto-refresh');
  assert.ok(task, 'Manifest declares auto-refresh task');
  assert.equal(task.schedule, '20 1-5 * * *', 'Runs overnight; each repository is attempted at most once a night');
  assert.equal(task.placement, 'selected-node', 'Runs only on the node selected with openwiki schedule');
  assert.equal(task.timeout_ms, 600000, 'The plugin contract caps task timeouts at 10 minutes');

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
