import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const generator = fileURLToPath(new URL('../vendor/openwiki.mjs', import.meta.url));

function nativeChild(t, args) {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'openwiki-native-'));
  t.after(() => fs.rmSync(home, { recursive: true, force: true }));
  const result = spawnSync(process.execPath, [generator, ...args], {
    cwd: home, encoding: 'utf8', timeout: 15000,
    env: { HOME: home, TMPDIR: home, PATH: '', CI: '1', DO_NOT_TRACK: '1', NO_COLOR: '1' },
  });
  assert.equal(result.error, undefined);
  assert.equal(result.signal, null);
  return { ...result, home };
}

for (const flag of ['--help', '-h']) {
  test(`native generator ${flag} returns full help without a TTY, provider or host CLI`, (t) => {
    const result = nativeChild(t, [flag]);
    assert.equal(result.status, 0, result.stderr);
    for (const section of ['Usage', 'Commands', 'Options', 'Examples', '--init', '--update', '--print', '--modelId']) {
      assert.ok(result.stdout.includes(section), `Missing native help content: ${section}`);
    }
    assert.ok(result.stdout.length > 1000);
    assert.match(result.stdout, /Use Total Recall for recurrence/);
    assert.doesNotMatch(result.stdout, /GitHub Actions/i);
    assert.doesNotMatch(result.stdout, /raw mode/i);
    assert.doesNotMatch(result.stderr, /raw mode|\bERROR\b|not supported|Error:/i);
    assert.deepEqual(fs.readdirSync(result.home), [], 'Help must not initialize user state');
  });
}

test('native generator reports an invalid argument as a nonzero textual error', (t) => {
  const result = nativeChild(t, ['--openwiki-invalid-option']);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /Unknown option.*--openwiki-invalid-option/);
  assert.doesNotMatch(result.stdout + result.stderr, /raw mode/i);
});

test('native generator artifact cannot create the upstream recurrence workflow', () => {
  assert.doesNotMatch(fs.readFileSync(generator, 'utf8'), /openwiki-update\.yml/);
});
