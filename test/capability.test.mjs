import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  discoverWikiHubs,
  parseWikiHub,
  inspectWikiStaleness,
  bootstrapWikiPages,
  compareSemanticVersions,
  createPropagationPlan,
  formatPropagationReceipt
} from '../capability/index.mjs';

test('capability: discoverWikiHubs discovers and sorts markdown hubs with line counts', (t) => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'openwiki-cap-'));
  t.after(() => fs.rmSync(tmp, { recursive: true, force: true }));

  const wikiDir = path.join(tmp, 'openwiki');
  fs.mkdirSync(wikiDir, { recursive: true });

  fs.writeFileSync(path.join(wikiDir, 'arch.md'), '# Architecture Overview\nLine 2\nLine 3\n');
  fs.writeFileSync(path.join(wikiDir, 'secrets.md'), '# Secrets Management\nLine 2\n');
  fs.writeFileSync(path.join(wikiDir, 'notes.txt'), 'Not markdown');

  const hubs = discoverWikiHubs({ root: tmp });
  assert.equal(hubs.length, 2);
  assert.equal(hubs[0].name, 'arch.md');
  assert.equal(hubs[0].title, 'Architecture Overview');
  assert.equal(hubs[0].lines, 4);
  assert.equal(hubs[1].name, 'secrets.md');
  assert.equal(hubs[1].title, 'Secrets Management');
});

test('capability: parseWikiHub extracts title, headings, links, and line statistics', () => {
  const markdown = '# System Design\n\nIntro text.\n\n## Data Flow\nSee [Architecture](arch.md) for details.\n\n### Subsystem\nAnother section.';
  const parsed = parseWikiHub(markdown);

  assert.equal(parsed.title, 'System Design');
  assert.deepEqual(parsed.headings, ['System Design', 'Data Flow', 'Subsystem']);
  assert.equal(parsed.links.length, 1);
  assert.equal(parsed.links[0].text, 'Architecture');
  assert.equal(parsed.links[0].href, 'arch.md');
  assert.equal(parsed.lineCount, 9);
  assert.ok(parsed.wordCount > 5);
});

test('capability: inspectWikiStaleness detects missing, stale, and fresh markers', (t) => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'openwiki-stale-'));
  t.after(() => fs.rmSync(tmp, { recursive: true, force: true }));

  // Missing wiki dir
  const missing = inspectWikiStaleness({ root: tmp });
  assert.equal(missing.hasWiki, false);
  assert.equal(missing.isStale, true);

  // Present wiki dir without marker
  const wikiDir = path.join(tmp, 'openwiki');
  fs.mkdirSync(wikiDir, { recursive: true });
  fs.writeFileSync(path.join(wikiDir, 'README.md'), '# Wiki\n');

  const unindexed = inspectWikiStaleness({ root: tmp });
  assert.equal(unindexed.hasWiki, true);
  assert.equal(unindexed.isStale, true);

  // Present marker
  fs.writeFileSync(path.join(wikiDir, '.last-update.json'), JSON.stringify({
    updatedAt: new Date().toISOString(),
    status: 'complete'
  }));

  const fresh = inspectWikiStaleness({ root: tmp });
  assert.equal(fresh.hasWiki, true);
  assert.equal(fresh.isStale, false);
  assert.equal(fresh.fileCount, 1);
});

test('capability: bootstrapWikiPages creates missing pages and preserves existing files', (t) => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'openwiki-boot-'));
  t.after(() => fs.rmSync(tmp, { recursive: true, force: true }));

  const target = path.join(tmp, 'docs');
  fs.mkdirSync(target, { recursive: true });
  fs.writeFileSync(path.join(target, 'README.md'), '# Existing Authored Content\n');

  const templates = {
    'README.md': '# Template Content\n',
    'architecture.md': '# Architecture Skeleton\n'
  };

  const result = bootstrapWikiPages({ targetDirectory: target, templates, dryRun: false });
  assert.deepEqual(result.preserved, ['README.md']);
  assert.deepEqual(result.created, ['architecture.md']);

  // Ensure authored content was untouched
  const readmeContent = fs.readFileSync(path.join(target, 'README.md'), 'utf8');
  assert.equal(readmeContent, '# Existing Authored Content\n');

  const archContent = fs.readFileSync(path.join(target, 'architecture.md'), 'utf8');
  assert.equal(archContent, '# Architecture Skeleton\n');
});

test('capability: compareSemanticVersions correctly ranks version numbers', () => {
  assert.equal(compareSemanticVersions('0.7.3', '0.7.2'), 1);
  assert.equal(compareSemanticVersions('0.7.2', '0.7.3'), -1);
  assert.equal(compareSemanticVersions('v0.7.3', '0.7.3'), 0);
  assert.equal(compareSemanticVersions('1.0.0', '0.9.9'), 1);
  assert.equal(compareSemanticVersions('0.8.0', '0.7.99'), 1);
  assert.equal(compareSemanticVersions('0.7.3-beta.1', '0.7.3'), 0);
});

test('capability: createPropagationPlan targets only projects with openwiki hubs', (t) => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'openwiki-prop-'));
  t.after(() => fs.rmSync(tmp, { recursive: true, force: true }));

  const repoWithWiki = path.join(tmp, 'repo-a');
  const repoWithoutWiki = path.join(tmp, 'repo-b');
  fs.mkdirSync(path.join(repoWithWiki, 'openwiki'), { recursive: true });
  fs.mkdirSync(repoWithoutWiki, { recursive: true });

  const projects = [
    { name: 'repo-a', root: repoWithWiki },
    { name: 'repo-b', root: repoWithoutWiki }
  ];

  const plan = createPropagationPlan({
    projects,
    latestVersion: '0.7.3',
    currentVersion: '0.7.2'
  });

  assert.equal(plan.updateRequired, true);
  assert.equal(plan.eligibleCount, 1);
  assert.equal(plan.plannedActions.length, 1);
  assert.equal(plan.plannedActions[0].name, 'repo-a');
  assert.equal(plan.plannedActions[0].action, 'regenerate');
  assert.equal(plan.plannedActions[0].generatorVersion, '0.7.3');
});

test('capability: formatPropagationReceipt produces valid standardized audit receipts', () => {
  const receipt = formatPropagationReceipt({
    previousVersion: '0.7.2',
    newVersion: '0.7.3',
    totalProjects: 17,
    updatedProjects: 17,
    failedProjects: 0
  });

  assert.equal(receipt.previousVersion, '0.7.2');
  assert.equal(receipt.newVersion, '0.7.3');
  assert.equal(receipt.totalProjects, 17);
  assert.equal(receipt.updatedProjects, 17);
  assert.equal(receipt.failedProjects, 0);
  assert.equal(receipt.ok, true);
  assert.ok(typeof receipt.timestamp === 'string');
});
