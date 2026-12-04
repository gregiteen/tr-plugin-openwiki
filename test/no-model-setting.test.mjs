import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { setOpenWikiConfigValue } from '../src/config.mjs';

// OpenWiki keeps no model setting: Metaharness chooses the harness and model for
// every wiki job. Nothing it ships may tell a reader to set a model or an
// ai-models profile. Project history under docs/projects and generated wiki
// pages under openwiki/ are records, not instructions, and are not checked.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const stale = [/ai-models/i, /openwiki\/wiki\b/, /config set model/i, /ai-models validate/i,
  /harness and model its jobs use/i];
const allowed = /keeps no ai-models profile|no ai-models profile/i;

function shipped() {
  const files = ['cli.mjs', 'plugin.json', 'package.json', 'README.md', 'docs/QUICKSTART.md', 'skills/openwiki/SKILL.md'];
  for (const directory of ['src', 'ui/chunks', 'capability']) {
    const full = path.join(root, directory);
    if (!fs.existsSync(full)) continue;
    for (const name of fs.readdirSync(full, { recursive: true })) {
      if (/\.(mjs|js|md|json)$/.test(name)) files.push(path.join(directory, name));
    }
  }
  return files.filter(file => fs.existsSync(path.join(root, file)));
}

test('no shipped file tells a reader to set a model or an ai-models profile', () => {
  const hits = [];
  for (const file of shipped()) {
    fs.readFileSync(path.join(root, file), 'utf8').split('\n').forEach((line, index) => {
      if (allowed.test(line)) return;
      if (stale.some(pattern => pattern.test(line))) hits.push(`${file}:${index + 1}: ${line.trim()}`);
    });
  }
  assert.deepEqual(hits, []);
});

test('the unknown-key error says Metaharness chooses the harness and model', () => {
  const configPath = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'openwiki-config-')), 'openwiki.json');
  try {
    assert.throws(() => setOpenWikiConfigValue('model', 'x', { configPath }), error => {
      assert.match(error.message, /Unknown configuration key: model/);
      assert.match(error.message, /Metaharness chooses the harness and model/);
      assert.doesNotMatch(error.message, /ai-models/);
      return true;
    });
  } finally { fs.rmSync(path.dirname(configPath), { recursive: true, force: true }); }
});

test('the config and schedule commands describe no model setting', () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(root, 'plugin.json'), 'utf8'));
  const describe = name => manifest.cli.subcommands.find(command => command.name === name).description;
  assert.equal(describe('config'), 'Show or set the wiki job timeout; Metaharness chooses the harness and model');
  assert.doesNotMatch(describe('schedule'), /model|harness/i);
  assert.equal(manifest.reuse.commands.some(command => /ai-models/.test(command)), false);
});
