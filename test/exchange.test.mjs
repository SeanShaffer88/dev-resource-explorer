import test from 'node:test';
import assert from 'node:assert/strict';
import { buildSavedExport, serializeSavedExport, parseSavedImport, previewImport, mergeSaved, resourceParam, buildResourceUrl, buildReportUrl, reportText, diffSnapshots, buildChangeSummary, syncStatus, MAX_IMPORT_BYTES } from '../site/exchange.js';

const known = new Set(['https://example.com/a', 'https://example.com/b', 'https://example.com/c']);
const entry = (name, url, extra = {}) => ({ name, url, category: 'Tools', purpose: 'A tool', source: 'general', checked_on: '2026-10-21', review: 'Discovery only', http_status: '', ...extra });

test('saved export uses canonical URLs, sorts, dedupes, and carries a version', () => {
  const data = buildSavedExport(new Set(['https://example.com/b', 'https://example.com/a', 'https://example.com/a']), '2026-12-16');
  assert.equal(data.format, 'dev-resource-explorer-saved');
  assert.equal(data.version, 1);
  assert.deepEqual(data.resources, ['https://example.com/a', 'https://example.com/b']);
});

test('import round-trips an export and merges without duplicates', () => {
  const saved = new Set(['https://example.com/a']);
  const text = serializeSavedExport(new Set(['https://example.com/a', 'https://example.com/b', 'https://example.com/gone']), '2026-12-16');
  const parsed = parseSavedImport(text, known);
  const preview = previewImport(saved, parsed);
  assert.deepEqual(preview.add, ['https://example.com/b']);
  assert.deepEqual(preview.alreadySaved, ['https://example.com/a']);
  assert.deepEqual(preview.unknown, ['https://example.com/gone']);
  const merged = mergeSaved(saved, parsed);
  assert.deepEqual([...merged.saved].sort(), ['https://example.com/a', 'https://example.com/b']);
  assert.deepEqual([...saved], ['https://example.com/a'], 'merge must not mutate the old set');
  const again = mergeSaved(merged.saved, parsed);
  assert.equal(again.preview.add.length, 0);
});

test('duplicate URLs inside one import file are counted once', () => {
  const parsed = parseSavedImport(JSON.stringify({ format: 'dev-resource-explorer-saved', version: 1, resources: ['https://example.com/a', 'https://example.com/a'] }), known);
  assert.equal(parsed.duplicates, 1);
  assert.deepEqual(parsed.known, ['https://example.com/a']);
});

test('malformed, oversized, and unsafe imports are rejected before any merge', () => {
  for (const bad of ['{', '[]', '"text"', JSON.stringify({ format: 'other', version: 1, resources: [] }),
    JSON.stringify({ format: 'dev-resource-explorer-saved', version: 99, resources: [] }),
    JSON.stringify({ format: 'dev-resource-explorer-saved', version: 1, resources: 'nope' }),
    JSON.stringify({ format: 'dev-resource-explorer-saved', version: 1, resources: ['javascript:alert(1)'] }),
    JSON.stringify({ format: 'dev-resource-explorer-saved', version: 1, resources: ['http://example.com/a'] }),
    JSON.stringify({ format: 'dev-resource-explorer-saved', version: 1, resources: ['https://user:pass@example.com/a'] }),
    JSON.stringify({ format: 'dev-resource-explorer-saved', version: 1, resources: [42] })]) {
    assert.throws(() => parseSavedImport(bad, known));
  }
  assert.throws(() => parseSavedImport(' '.repeat(MAX_IMPORT_BYTES + 1), known), /too large/);
});

test('resource links use the canonical URL and survive reordering and encoding', () => {
  const url = buildResourceUrl('/dev-resource-explorer/', 'q=C%2B%2B&sort=name', 'https://example.com/a?x=1&y=2');
  assert.equal(resourceParam(new URL(url, 'https://host.invalid').search), 'https://example.com/a?x=1&y=2');
  assert.ok(url.startsWith('/dev-resource-explorer/?'));
  assert.ok(url.includes('q=C%2B%2B'));
  assert.equal(resourceParam('?saved=1'), null);
  assert.equal(resourceParam('?resource=javascript%3Aalert(1)'), null);
  const shared = buildResourceUrl('/dev-resource-explorer/', 'saved=1&q=x', 'https://example.com/a');
  assert.ok(!shared.includes('saved'), 'bookmarks stay out of shared resource links');
});

test('report links target the source catalog with encoded, private-data-free content', () => {
  const resource = { name: 'A & B "Tool"', url: 'https://example.com/a', entries: [entry('A & B', 'https://example.com/a')] };
  const meta = { source_commit: 'a'.repeat(40) };
  const url = new URL(buildReportUrl(resource, meta));
  assert.equal(url.origin + url.pathname, 'https://github.com/SeanShaffer88/useful-dev-resources/issues/new');
  assert.equal(url.searchParams.get('title'), 'Catalog correction: A & B "Tool"');
  const body = url.searchParams.get('body');
  assert.ok(body.includes('Canonical URL: https://example.com/a'));
  assert.ok(body.includes(`Snapshot commit: ${'a'.repeat(40)}`));
  assert.ok(body.includes('research date: 2026-10-21'));
  assert.ok(body.includes('Evidence'));
  assert.ok(!body.includes('saved') && !body.toLowerCase().includes('bookmark'));
  assert.equal(reportText(resource, meta), body);
});

test('snapshot diff finds additions, edits, and removals and ignores order', () => {
  const before = [entry('A', 'https://example.com/a'), entry('B', 'https://example.com/b'), entry('C', 'https://example.com/c')];
  const after = [entry('C', 'https://example.com/c'), entry('B edited', 'https://example.com/b'), entry('D', 'https://example.com/d')];
  const diff = diffSnapshots(before, after);
  assert.deepEqual(diff.added, ['https://example.com/d']);
  assert.deepEqual(diff.removed, ['https://example.com/a']);
  assert.deepEqual(diff.changed.map(c => c.url), ['https://example.com/b']);
  assert.equal(diff.unchanged, 1);
  assert.equal(diffSnapshots(before, [...before].reverse()).changedTotal, 0);
  assert.equal(diffSnapshots(before, before).changedTotal, 0);
});

test('duplicate entries for one URL keep their provenance in diffs', () => {
  const before = [entry('A', 'https://example.com/a'), entry('A alias', 'https://example.com/a', { source: 'windows' })];
  const after = [entry('A', 'https://example.com/a')];
  const diff = diffSnapshots(before, after);
  assert.equal(diff.changed.length, 1);
  assert.equal(diff.changed[0].before.length, 2);
  assert.equal(diff.changed[0].after.length, 1);
});

test('change summary is bounded, deterministic, and marks the first snapshot', () => {
  const meta = { imported_on: '2026-11-10', source_commit: 'b'.repeat(40) };
  const first = buildChangeSummary({ previousMeta: null, nextMeta: meta, previousEntries: null, nextEntries: [entry('A', 'https://example.com/a')] });
  assert.equal(first.first_snapshot, true);
  const many = Array.from({ length: 250 }, (_, i) => entry(`T${i}`, `https://example.com/t${i}`));
  const summary = buildChangeSummary({ previousMeta: { imported_on: '2026-11-01', source_commit: 'a'.repeat(40) }, nextMeta: meta, previousEntries: [], nextEntries: many });
  assert.equal(summary.totals.added, 250);
  assert.equal(summary.added.length, 100);
  assert.equal(summary.truncated, true);
  assert.deepEqual(summary.added.map(x => x.url), [...summary.added.map(x => x.url)].sort());
});

test('sync status separates import, research, and workflow health', () => {
  const status = syncStatus({ imported_on: '2026-11-10', source_commit: 'c'.repeat(40), source_repository: 'https://github.com/SeanShaffer88/useful-dev-resources' },
    [entry('A', 'https://example.com/a', { checked_on: '2026-10-01' }), entry('B', 'https://example.com/b', { checked_on: '2026-09-01' })]);
  assert.equal(status.importedOn, '2026-11-10');
  assert.equal(status.researchFrom, '2026-09-01');
  assert.equal(status.researchTo, '2026-10-01');
  assert.equal(status.health.state, 'unknown');
  assert.ok(status.sourceCommitUrl.endsWith(`/commit/${'c'.repeat(40)}`));
  assert.ok(status.workflowUrl.includes('/actions/workflows/pages.yml'));
  const withEvidence = syncStatus({}, [], { state: 'ok', label: 'Last run passed' });
  assert.equal(withEvidence.health.state, 'ok');
});
