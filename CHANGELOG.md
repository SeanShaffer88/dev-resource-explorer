# Changelog

## Unreleased

- Export saved resources to a versioned JSON file and import the file in another browser. The import shows a preview first, merges without duplicates, and names the resources that this catalog does not contain.
- Copy a direct link to one resource from its details. The link uses the resource URL, so it survives catalog reordering. An unknown resource link shows a plain message and keeps browsing open.
- Report a broken link or a wrong note from the resource details. The report opens a prefilled draft in the source catalog. A copyable text version serves visitors who cannot use the form.
- See recent catalog changes in a new view. The sync writes a bounded change summary only when resource content changes. Order-only updates change nothing.
- Read the catalog sync status in the About dialog. It labels the import date, the source commit, and the original research dates. It links to the publish workflow and states plainly that this page holds no workflow health value.
- Search the same catalog from a terminal or local AI without launching a browser. Results include the original research notes.

## Unreleased

- Add browser regression coverage in Chromium, Firefox, and WebKit, with axe accessibility checks, responsive layouts, keyboard flows, storage/clipboard failures, and real-catalog loading under the Pages subpath.
- Run browser checks in CI with downloadable reports, screenshots, and traces; keep all testing dependencies out of the deployed site.
- Improve muted text contrast, match accessible names to visible branding and sharing text, and give named control groups explicit semantics.
- Include visible search-chip text in its accessible name and wrap dialog keyboard focus consistently across browser engines.
- Automatically check the source catalog every 15 minutes on GitHub, validate changes, commit snapshots, and republish changed content.
- Preserve import dates for unchanged data and retry missing or stale deployments using a public content fingerprint.
- Retain the last good snapshot on failed validation or license changes; keep quiet repositories active with maintenance commits after 45 days.
- Add integration tests for imports, provenance, failure preservation, and deployment decisions.

## 1.0.0 — 2026-10-22

- Searchable catalog with category, collection, and inferred platform/language topic filters.
- Consolidated resource cards with complete per-entry provenance in detail dialogs.
- Browser-local bookmarks, shareable search links, three sort modes, and incremental loading.
- Responsive layout, keyboard navigation, visible focus, dialog semantics, and data-load/no-results states.
- Reviewed catalog snapshot with an exact source commit, checksum, and upstream MIT notice.
- Dependency-free import, development server, automated checks, and GitHub Pages workflows.
