import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import {
  validateWikiUpdatePath,
  validateRefreshUpdates,
  runAiModelsRefresh,
} from '../src/ai-models-refresh.mjs';

function makeRepo() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'openwiki-aimodels-'));
  execFileSync('git', ['init', '-q'], { cwd: dir });
  execFileSync('git', ['config', 'user.email', 'test@example.com'], { cwd: dir });
  execFileSync('git', ['config', 'user.name', 'Test'], { cwd: dir });
  fs.mkdirSync(path.join(dir, 'openwiki'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'app.js'), 'export const v = 1;\n', 'utf8');
  fs.writeFileSync(path.join(dir, 'openwiki', 'quickstart.md'), '---\ntitle: Quickstart\ndescription: Initial quickstart.\n---\nOld text.\n', 'utf8');
  execFileSync('git', ['add', '.'], { cwd: dir });
  execFileSync('git', ['commit', '-qm', 'init'], { cwd: dir });
  const baseCommit = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: dir, encoding: 'utf8' }).trim();
  fs.writeFileSync(path.join(dir, 'openwiki', '.generation.json'), JSON.stringify({
    status: 'completed',
    mode: 'init',
    commit: baseCommit,
    generatedAt: '2026-12-01T00:00:00.000Z',
    completedAt: '2026-12-01T00:00:00.000Z',
  }), 'utf8');
  fs.writeFileSync(path.join(dir, 'app.js'), 'export const v = 2;\n', 'utf8');
  execFileSync('git', ['add', 'app.js'], { cwd: dir });
  execFileSync('git', ['commit', '-qm', 'bump v2'], { cwd: dir });
  return dir;
}

test('validateWikiUpdatePath enforces strict openwiki/*.md scope', () => {
  assert.equal(validateWikiUpdatePath('openwiki/quickstart.md').ok, true);
  assert.equal(validateWikiUpdatePath('openwiki/arch/overview.md').ok, true);
  assert.equal(validateWikiUpdatePath('src/index.js').ok, false);
  assert.equal(validateWikiUpdatePath('openwiki/../secret.md').ok, false);
  assert.equal(validateWikiUpdatePath('openwiki/.generation.json').ok, false);
  assert.equal(validateWikiUpdatePath('openwiki/readme.txt').ok, false);
});

test('validateRefreshUpdates rejects missing YAML front matter', () => {
  const bad = validateRefreshUpdates([{ path: 'openwiki/a.md', content: '# No front matter\n' }]);
  assert.equal(bad.ok, false);
  const good = validateRefreshUpdates([{
    path: 'openwiki/a.md',
    content: '---\ntitle: Page A\ndescription: One sentence.\n---\nBody.\n',
  }]);
  assert.equal(good.ok, true);
});

test('runAiModelsRefresh applies validated diff updates and advances markers', () => {
  const dir = makeRepo();
  try {
    let seenReq = null;
    const res = runAiModelsRefresh({ name: 'demo', root: dir }, {
      run: (args) => {
        assert.equal(args[0], 'ai-models');
        assert.equal(args[1], 'infer');
        const idx = args.indexOf('--input');
        seenReq = JSON.parse(fs.readFileSync(args[idx + 1], 'utf8'));
        return {
          status: 0,
          stdout: JSON.stringify({
            ok: true,
            text: JSON.stringify({
              summary: 'Updated quickstart for v2.',
              updates: [{
                path: 'openwiki/quickstart.md',
                content: '---\ntitle: Quickstart\ndescription: Updated quickstart.\n---\nNew text for v2.\n',
              }],
            }),
            receipt: { app: 'openwiki', use: 'refresh', provider: 'codex', model: 'gpt-5-codex', mode: 'direct-cli' },
          }),
        };
      },
    });
    assert.equal(res.action, 'refreshed');
    assert.deepEqual(res.updatedPages, ['openwiki/quickstart.md']);
    assert.equal(seenReq.app, 'openwiki');
    assert.equal(seenReq.use, 'refresh');
    assert.match(seenReq.messages[1].content, /export const v = 2;/);
    assert.match(fs.readFileSync(path.join(dir, 'openwiki', 'quickstart.md'), 'utf8'), /New text for v2/);
    const gen = JSON.parse(fs.readFileSync(path.join(dir, 'openwiki', '.generation.json'), 'utf8'));
    assert.equal(gen.engine, 'ai-models');
    assert.equal(gen.provider, 'codex');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('runAiModelsRefresh fails closed on infer error without modifying files', () => {
  const dir = makeRepo();
  try {
    const before = fs.readFileSync(path.join(dir, 'openwiki', 'quickstart.md'), 'utf8');
    const res = runAiModelsRefresh({ name: 'demo', root: dir }, {
      run: () => ({ status: 1, stdout: JSON.stringify({ ok: false, error: { code: 'profile_missing', message: 'No profile' } }) }),
    });
    assert.equal(res.action, 'failed');
    assert.match(res.reason, /ai-models infer failed/);
    assert.equal(fs.readFileSync(path.join(dir, 'openwiki', 'quickstart.md'), 'utf8'), before);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
