import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'plugin.json'), 'utf8'));
const declared = manifest.cli.subcommands.map((operation) => operation.name);

/** Read one inline YAML list (`key: [a, "b"]`) from a block's front matter. */
function list(frontMatter, key) {
  const match = frontMatter.match(new RegExp(`^${key}:\\s*\\[(.*)\\]\\s*$`, 'm'));
  if (!match) return [];
  return match[1].split(',').map((item) => item.trim().replace(/^["']|["']$/g, '')).filter(Boolean);
}

const blocks = fs.readdirSync(path.join(root, 'ui', 'chunks')).filter((file) => file.endsWith('.md')).map((file) => {
  const source = fs.readFileSync(path.join(root, 'ui', 'chunks', file), 'utf8');
  const frontMatter = source.match(/^---\n([\s\S]*?)\n---\n/)?.[1];
  assert.ok(frontMatter, `${file} has no front matter`);
  return {
    file,
    id: frontMatter.match(/^id:\s*(.+)$/m)?.[1].trim(),
    plugin: frontMatter.match(/^plugin:\s*(.+)$/m)?.[1].trim(),
    surfaces: list(frontMatter, 'surfaces'),
    operations: list(frontMatter, 'operations'),
    data: list(frontMatter, 'data'),
  };
});

test('every declared operation has a page block', () => {
  const covered = new Set(blocks.filter((block) => block.surfaces.includes('page')).flatMap((block) => block.operations));
  assert.deepEqual(declared.filter((name) => !covered.has(name)), []);
});

test('every block belongs to this plugin and binds only declared operations', () => {
  for (const block of blocks) {
    assert.equal(block.plugin, manifest.id, block.file);
    assert.equal(`${block.id}.md`, block.file);
    assert.ok(block.operations.length, `${block.file} binds no operation`);
    for (const operation of block.operations) assert.ok(declared.includes(operation), `${block.file} binds undeclared operation ${operation}`);
    for (const pointer of block.data) {
      const [operation, field] = pointer.split(':');
      assert.ok(block.operations.includes(operation), `${block.file} data pointer ${pointer} names an operation the block does not bind`);
      assert.match(field || '', /^\/.+/, `${block.file} data pointer ${pointer} is not a JSON pointer`);
    }
  }
});

test('the schedule and exclude blocks bind fields their commands return', async () => {
  const { scheduleCommand, excludeCommand } = await import('../cli.mjs');
  const output = [];
  const log = console.log;
  console.log = (text) => output.push(text);
  try {
    await scheduleCommand(['--json'], {
      core: {
        getPlugin: () => ({ valid: true, manifest }),
        readPluginRecord: () => ({ task_nodes: { 'auto-refresh': 'node.test' } }),
        patchPluginRecord: async () => { throw new Error('a read must not write'); },
        getMeshSelf: () => null,
      },
      runner: () => ({ agent: 'agent', model: 'model' }),
    });
    await excludeCommand(['--json'], { read: () => [], load: () => ({ exclude: [] }), save: () => { throw new Error('a read must not write'); } });
  } finally {
    console.log = log;
  }
  const results = { schedule: JSON.parse(output[0]), exclude: JSON.parse(output[1]) };
  for (const block of blocks.filter((entry) => ['nightly-node', 'excluded-repositories'].includes(entry.id))) {
    for (const pointer of block.data) {
      const [operation, field] = pointer.split(':');
      assert.ok(Object.hasOwn(results[operation], field.slice(1)), `${pointer} is absent from the ${operation} result`);
    }
  }
});
