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
  resolveConfigPath,
  ALLOWED_CONFIG_KEYS,
  ALLOWED_PROVIDERS
} from '../src/config.mjs';
import { run } from '../cli.mjs';

function tempConfig(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'openwiki-config-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const configPath = path.join(dir, 'openwiki.json');
  return { dir, configPath };
}

test('default configuration names no model: the operator chooses one', () => {
  assert.equal(DEFAULT_OPENWIKI_CONFIG.provider, 'openrouter');
  assert.equal(DEFAULT_OPENWIKI_CONFIG.model, null);
  assert.equal(DEFAULT_OPENWIKI_CONFIG.fallback_model, null);
  assert.equal(DEFAULT_OPENWIKI_CONFIG.max_tokens, 4096);
  assert.equal(DEFAULT_OPENWIKI_CONFIG.timeout_ms, 300000);
});

test('loads default config when file does not exist or is malformed', (t) => {
  const { configPath } = tempConfig(t);
  const config = loadOpenWikiConfig({ configPath });
  assert.deepEqual(config, DEFAULT_OPENWIKI_CONFIG);

  fs.writeFileSync(configPath, 'NOT_VALID_JSON{', 'utf8');
  const malformedConfig = loadOpenWikiConfig({ configPath });
  assert.deepEqual(malformedConfig, DEFAULT_OPENWIKI_CONFIG);
});

test('saves and loads configuration atomically', (t) => {
  const { configPath } = tempConfig(t);
  const custom = {
    provider: 'google',
    model: 'gemini-2.5-flash-lite',
    fallback_model: 'gemini-2.5-flash',
    max_tokens: 8192,
    timeout_ms: 180000,
    exclude: ['/tmp/upstream-clone']
  };
  saveOpenWikiConfig(custom, { configPath });
  const loaded = loadOpenWikiConfig({ configPath });
  assert.deepEqual(loaded, custom);
});

test('setOpenWikiConfigValue updates individual keys with schema validation', (t) => {
  const { configPath } = tempConfig(t);
  setOpenWikiConfigValue('model', 'deepseek/deepseek-v4.1-flash', { configPath });
  let loaded = loadOpenWikiConfig({ configPath });
  assert.equal(loaded.model, 'deepseek/deepseek-v4.1-flash');

  setOpenWikiConfigValue('max_tokens', 2048, { configPath });
  loaded = loadOpenWikiConfig({ configPath });
  assert.equal(loaded.max_tokens, 2048);

  assert.throws(() => {
    setOpenWikiConfigValue('unknown_key', 'val', { configPath });
  }, /Unknown configuration key/);

  assert.throws(() => {
    setOpenWikiConfigValue('provider', 'invalid_provider', { configPath });
  }, /Invalid provider/);

  assert.throws(() => {
    setOpenWikiConfigValue('max_tokens', 'not_a_number', { configPath });
  }, /max_tokens must be an integer/);
});

test('resetOpenWikiConfig restores original defaults', (t) => {
  const { configPath } = tempConfig(t);
  setOpenWikiConfigValue('model', 'custom-model', { configPath });
  assert.equal(loadOpenWikiConfig({ configPath }).model, 'custom-model');

  resetOpenWikiConfig({ configPath });
  assert.deepEqual(loadOpenWikiConfig({ configPath }), DEFAULT_OPENWIKI_CONFIG);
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
    assert.ok(output.config);
    assert.equal(output.config.provider, 'openrouter');
  } finally {
    console.log = originalLog;
  }
});
