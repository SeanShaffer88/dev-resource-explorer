// Pure operations for saved-resource exchange, resource links, problem
// reports, snapshot diffs, and sync status. No DOM or storage access here;
// callers own every side effect so each rule stays testable in Node.
export const SAVED_FORMAT = 'dev-resource-explorer-saved';
export const SAVED_VERSION = 1;
export const MAX_IMPORT_BYTES = 1_000_000;
export const MAX_IMPORT_URLS = 10_000;
export const CHANGE_LIMIT = 100;
export const SOURCE_REPOSITORY = 'https://github.com/SeanShaffer88/useful-dev-resources';
export const PUBLISH_WORKFLOW_URL = 'https://github.com/SeanShaffer88/dev-resource-explorer/actions/workflows/pages.yml';

const utf8 = new TextEncoder();
export function canonicalUrl(value) {
  if (typeof value !== 'string' || !value.trim()) return null;
  let url;
  try { url = new URL(value.trim()); } catch { return null; }
  if (url.protocol !== 'https:' || url.username || url.password) return null;
  return url.href;
}

// --- Saved resources: export, import preview, merge (issue #9) ---

export function buildSavedExport(ids, exportedOn) {
  const resources = [...new Set([...ids].map(canonicalUrl).filter(Boolean))].sort();
  return { format: SAVED_FORMAT, version: SAVED_VERSION, exported_on: exportedOn, resources };
}
export function serializeSavedExport(ids, exportedOn) {
  return JSON.stringify(buildSavedExport(ids, exportedOn), null, 2) + '\n';
}
export function parseSavedImport(text, knownIds) {
  if (typeof text !== 'string') throw new Error('Import file must be text.');
  if (utf8.encode(text).length > MAX_IMPORT_BYTES) throw new Error('Import file is too large. The limit is 1 MB.');
  let data;
  try { data = JSON.parse(text.replace(/^\uFEFF/, '')); } catch { throw new Error('Import file is not valid JSON.'); }
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('Import file has an unexpected shape.');
  if (data.format !== SAVED_FORMAT) throw new Error('Import file was not exported from Dev Resource Explorer.');
  if (data.version !== SAVED_VERSION) throw new Error(`Unsupported saved-resources version: ${String(data.version)}.`);
  if (!Array.isArray(data.resources)) throw new Error('Import file has no resource list.');
  if (data.resources.length > MAX_IMPORT_URLS) throw new Error('Import file lists too many resources.');
  const urls = [];
  for (const item of data.resources) {
    const url = canonicalUrl(item);
    if (!url) throw new Error('Import file contains an unsafe or invalid resource URL.');
    urls.push(url);
  }
  const unique = [...new Set(urls)];
  const known = unique.filter(url => knownIds.has(url));
  const unknown = unique.filter(url => !knownIds.has(url));
  return { urls: unique, known, unknown, duplicates: urls.length - unique.length };
}
export function previewImport(savedIds, parsed) {
  const known = parsed.known;
  return {
    total: parsed.urls.length,
    add: known.filter(url => !savedIds.has(url)),
    alreadySaved: known.filter(url => savedIds.has(url)),
    unknown: parsed.unknown,
    duplicates: parsed.duplicates,
  };
}
export function mergeSaved(savedIds, parsed) {
  const preview = previewImport(savedIds, parsed);
  return { saved: new Set([...savedIds, ...preview.add]), preview };
}

// --- Shareable resource links (issue #10) ---

// The identifier is the canonical resource URL itself, so it survives
// catalog reordering, renaming, and re-sorting.
export function resourceParam(search) {
  const value = new URLSearchParams(search).get('resource');
  return value ? canonicalUrl(value) : null;
}
export function buildResourceUrl(base, search, resourceUrl) {
  const params = new URLSearchParams(search);
  params.delete('saved');
  params.set('resource', resourceUrl);
  const query = params.toString();
  return `${base}${query ? `?${query}` : ''}`;
}

// --- Report a problem (issue #12) ---

export function reportText(resource, meta) {
  const lines = [
    `Resource: ${resource.name}`,
    `Canonical URL: ${resource.url}`,
    `Snapshot commit: ${meta?.source_commit || 'unknown'}`,
    'Source entries:',
  ];
  for (const entry of resource.entries) {
    lines.push(`- ${entry.name} | ${entry.category} | collection: ${entry.source} | research date: ${entry.checked_on}`);
  }
  lines.push('', 'What is wrong, and what should it say instead?', '', 'Evidence (link or quote that supports the correction):', '');
  return lines.join('\n');
}
export function buildReportUrl(resource, meta) {
  const title = `Catalog correction: ${resource.name}`;
  const url = new URL(`${SOURCE_REPOSITORY}/issues/new`);
  url.searchParams.set('title', title);
  url.searchParams.set('body', reportText(resource, meta));
  return url.href;
}

// --- Snapshot diffs (issue #11) ---

// Stable per-entry fingerprint: original content only, key order fixed by
// construction, entry order inside one URL ignored.
function entryFingerprint(entry) {
  return JSON.stringify([entry.name, entry.url, entry.category, entry.purpose, entry.source, entry.checked_on, entry.review, entry.http_status ?? '']);
}
export function groupEntries(entries) {
  const groups = new Map();
  for (const entry of entries) {
    if (!groups.has(entry.url)) groups.set(entry.url, []);
    groups.get(entry.url).push(entry);
  }
  for (const list of groups.values()) list.sort((a, b) => entryFingerprint(a).localeCompare(entryFingerprint(b)));
  return groups;
}
export function diffSnapshots(previousEntries, nextEntries) {
  const previous = groupEntries(previousEntries), next = groupEntries(nextEntries);
  const added = [], removed = [], changed = [];
  let unchanged = 0;
  for (const [url, entries] of next) {
    if (!previous.has(url)) added.push(url);
    else if (JSON.stringify(previous.get(url).map(entryFingerprint)) !== JSON.stringify(entries.map(entryFingerprint))) {
      changed.push({ url, before: previous.get(url), after: entries });
    } else unchanged++;
  }
  for (const url of previous.keys()) if (!next.has(url)) removed.push(url);
  added.sort(); removed.sort();
  changed.sort((a, b) => a.url.localeCompare(b.url));
  return { added, removed, changed, unchanged, changedTotal: added.length + removed.length + changed.length };
}
export function buildChangeSummary({ previousMeta, nextMeta, previousEntries, nextEntries }) {
  const base = {
    schema: 1,
    imported_on: nextMeta.imported_on,
    source_commit: nextMeta.source_commit,
    previous_imported_on: previousMeta?.imported_on || null,
    previous_source_commit: previousMeta?.source_commit || null,
  };
  if (!previousMeta || !previousEntries) return { ...base, first_snapshot: true, added: [], removed: [], changed: [], totals: { added: 0, removed: 0, changed: 0 } };
  const diff = diffSnapshots(previousEntries, nextEntries);
  const nameOf = (groups, url) => groups.get(url)?.[0]?.name || url;
  const nextGroups = groupEntries(nextEntries), previousGroups = groupEntries(previousEntries);
  return {
    ...base,
    first_snapshot: false,
    added: diff.added.slice(0, CHANGE_LIMIT).map(url => ({ url, name: nameOf(nextGroups, url) })),
    removed: diff.removed.slice(0, CHANGE_LIMIT).map(url => ({ url, name: nameOf(previousGroups, url) })),
    changed: diff.changed.slice(0, CHANGE_LIMIT).map(({ url }) => ({ url, name: nameOf(nextGroups, url) })),
    totals: { added: diff.added.length, removed: diff.removed.length, changed: diff.changed.length },
    truncated: diff.changedTotal > CHANGE_LIMIT * 3 || diff.added.length > CHANGE_LIMIT || diff.removed.length > CHANGE_LIMIT || diff.changed.length > CHANGE_LIMIT,
  };
}
export function commitUrl(commit) {
  return /^[a-f0-9]{40}$/.test(commit || '') ? `${SOURCE_REPOSITORY}/commit/${commit}` : null;
}

// --- Sync status (issue #13) ---

// The static site holds no workflow run evidence, so health is always
// reported as unknown here. A value appears only when a caller passes real
// workflow evidence in `health`; age alone never implies failure.
export function syncStatus(meta, entries, health = null) {
  const dates = (entries || []).map(entry => entry.checked_on).filter(date => /^\d{4}-\d{2}-\d{2}$/.test(date)).sort();
  return {
    importedOn: meta?.imported_on || null,
    sourceCommit: meta?.source_commit || null,
    sourceCommitUrl: commitUrl(meta?.source_commit),
    sourceRepository: meta?.source_repository || SOURCE_REPOSITORY,
    researchFrom: dates[0] || null,
    researchTo: dates.at(-1) || null,
    workflowUrl: PUBLISH_WORKFLOW_URL,
    health: health && typeof health.state === 'string' ? health : { state: 'unknown', label: 'Not available on this page' },
  };
}
