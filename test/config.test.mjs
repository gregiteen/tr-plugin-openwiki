import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  DEFAULT_OPENWIKI_CONFIG,
  loadOpenWikiConfig,
  saveOpenWikiConfig,
  setOpenWikiConfigValue,
  resetOpenWikiConfig,
  setExcludedRoots,
  ALLOWED_CONFIG_KEYS,
} from '../src/config.mjs';
import { run } from '../cli.mjs';

function tempConfig(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'openwiki-config-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return { dir, configPath: path.join(dir, 'openwiki.json') };
}

test('configuration holds no model, provider or token setting', () => {
  assert.deepEqual(Object.keys(DEFAULT_OPENWIKI_CONFIG).sort(), ['exclude', 'timeout_ms']);
  assert.equal(DEFAULT_OPENWIKI_CONFIG.timeout_ms, 1800000);
  assert.deepEqual(ALLOWED_CONFIG_KEYS, ['timeout_ms']);
});

test('loads default config when file does not exist or is malformed', (t) => {
  const { configPath } = tempConfig(t);
  assert.deepEqual(loadOpenWikiConfig({ configPath }), DEFAULT_OPENWIKI_CONFIG);
  fs.writeFileSync(configPath, 'NOT_VALID_JSON{', 'utf8');
  assert.deepEqual(loadOpenWikiConfig({ configPath }), DEFAULT_OPENWIKI_CONFIG);
});

test('an existing config with the old provider keys loads without them', (t) => {
  const { configPath } = tempConfig(t);
  fs.writeFileSync(configPath, JSON.stringify({ provider: 'claude-plan', model: 'sonnet', fallback_model: null, max_tokens: 4096, timeout_ms: 900000, exclude: ['/tmp/clone'] }));
  assert.deepEqual(loadOpenWikiConfig({ configPath }), { timeout_ms: 900000, exclude: ['/tmp/clone'] });
});

test('saves and loads configuration atomically', (t) => {
  const { configPath } = tempConfig(t);
  saveOpenWikiConfig({ timeout_ms: 2400000, exclude: ['/tmp/upstream-clone'] }, { configPath });
  assert.deepEqual(loadOpenWikiConfig({ configPath }), { timeout_ms: 2400000, exclude: ['/tmp/upstream-clone'] });
});

test('timeout_ms is the only settable key and stays within the Metaharness background limit', (t) => {
  const { configPath } = tempConfig(t);
  assert.equal(setOpenWikiConfigValue('timeout_ms', 3600000, { configPath }).timeout_ms, 3600000);
  assert.throws(() => setOpenWikiConfigValue('timeout_ms', 5400001, { configPath }), /timeout_ms must be an integer/);
  assert.throws(() => setOpenWikiConfigValue('timeout_ms', 'soon', { configPath }), /timeout_ms must be an integer/);
  assert.throws(() => setOpenWikiConfigValue('model', 'any', { configPath }), /Unknown configuration key: model\. Allowed: timeout_ms\. Metaharness chooses the harness and model/);
});

test('reset restores defaults and keeps the exclude list', (t) => {
  const { configPath } = tempConfig(t);
  setOpenWikiConfigValue('timeout_ms', 600000, { configPath });
  setExcludedRoots(['/tmp/fork'], { configPath });
  assert.deepEqual(resetOpenWikiConfig({ configPath }), { timeout_ms: 1800000, exclude: ['/tmp/fork'] });
});

test('CLI config command outputs JSON properly', async (t) => {
  const { configPath } = tempConfig(t);
  const previousConfigPath = process.env.OPENWIKI_CONFIG_PATH;
  process.env.OPENWIKI_CONFIG_PATH = configPath;
  t.after(() => {
    if (previousConfigPath === undefined) delete process.env.OPENWIKI_CONFIG_PATH;
    else process.env.OPENWIKI_CONFIG_PATH = previousConfigPath;
  });
  const logs = [];
  const originalLog = console.log;
  console.log = (msg) => logs.push(msg);
  try {
    await run(['config', 'show', '--json']);
    const output = JSON.parse(logs[logs.length - 1]);
    assert.equal(output.ok, true);
    assert.deepEqual(output.config, DEFAULT_OPENWIKI_CONFIG);
  } finally {
    console.log = originalLog;
  }
});
