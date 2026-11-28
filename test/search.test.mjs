import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { DEFAULT_STATE, filterResources, prepareCatalog } from '../site/catalog.js';

const script = fileURLToPath(new URL('../scripts/search.mjs', import.meta.url));
const raw = JSON.parse(await readFile(new URL('../site/data/resources.json', import.meta.url), 'utf8'));
const meta = JSON.parse(await readFile(new URL('../site/data/meta.json', import.meta.url), 'utf8'));
const run = (...args) => spawnSync(process.execPath, [script, ...args], { encoding: 'utf8' });

test('CLI searches the same catalog as the browser and preserves original review entries', () => {
  const q = '"windows"';
  const expected = filterResources(prepareCatalog(raw), { ...DEFAULT_STATE, q, platform: 'Windows', sort: 'recent' });
  assert.ok(expected.length > 2);
  const proc = run(q, '--platform', 'Windows', '--sort', 'recent', '--limit', '1', '--offset', '1');
  assert.equal(proc.status, 0, proc.stderr);
  assert.equal(proc.stderr, '');
  const result = JSON.parse(proc.stdout);
  assert.equal(result.version, 1);
  assert.deepEqual(result.catalog, meta);
  assert.equal(result.total, expected.length);
  assert.equal(result.nextOffset, 2);
  assert.equal(result.results[0].url, expected[1].url);
  assert.deepEqual(result.results[0].entries, expected[1].entries);
});

test('CLI treats no results as a successful empty page', () => {
  const proc = run('no-resource-should-match-this-invented-term');
  assert.equal(proc.status, 0, proc.stderr);
  const result = JSON.parse(proc.stdout);
  assert.deepEqual(result.results, []);
  assert.equal(result.total, 0);
  assert.equal(result.nextOffset, null);
});

test('CLI rejects invalid ordering, pagination and unknown arguments', () => {
  for (const args of [['--sort', 'unknown'], ['--limit', '101'], ['--offset', '9007199254740992'], ['--typo']]) {
    const proc = run(...args);
    assert.equal(proc.status, 2);
    assert.equal(proc.stdout, '');
    assert.match(proc.stderr, /Error:/);
  }
  assert.match(run('--help').stdout, /without network access/);
});
