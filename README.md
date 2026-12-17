# Dev Resource Explorer

Browse and search a catalog of tools, libraries, and resources for software development.

**On this page:** [Start here](#start-here) · [Guide](#help-and-reference)

## Start here

[Open the explorer](https://seanshaffer88.github.io/dev-resource-explorer/). It uses a bundled catalog snapshot; the original catalog link is no longer available.

[Downloads](https://github.com/SeanShaffer88/dev-resource-explorer/releases)

**Find your next building block.** A fast, browser-based explorer for the bundled development resource catalog.

[Open the explorer](https://SeanShaffer88.github.io/dev-resource-explorer/) · [Releases](https://github.com/SeanShaffer88/dev-resource-explorer/releases)

![The explorer showing its searchable resource collection](docs/explorer.png)

## Help and reference

<details>
<summary>Usage and troubleshooting</summary>

## What it does

- Search names, categories, and descriptions, including quoted phrases.
- Browse 75 categories and filter by collection, platform topic, and language topic.
- Save useful resources in this browser and return to them later.
- Export saved resources to a JSON file and import them in another browser. The import previews what will change and merges without duplicates.
- Share a link with the current search and filters. Bookmarks are never included.
- Copy a direct link to one resource from its details, and report a broken link or wrong note to the source catalog from the same place.
- Open Recent changes to see what the last catalog import added, changed, or removed. The About dialog labels the import date, the source commit, and the original research dates, and links to the publish workflow.
- Open original links and inspect the full research notes for each catalog entry.
- Switch between featured, alphabetical, and research-date sorting.
- Use a responsive interface with native controls, keyboard focus indicators, a skip link, and modal detail panels. Press `/` to focus search; Escape closes a dialog.

The initial snapshot contains **664 source entries and 660 distinct resource URLs**, imported on **October 22, 2026** from catalog commit `e068d788cf3a7deb65cec129186ad9db1e665d2f`. Duplicate URLs appear as one card; their original entries and evidence remain intact. The app computes counts from its data rather than hard-coding them.

## Run locally

Install [Node.js](https://nodejs.org/) 22.12 or later (24 recommended), then:

```sh
git clone https://github.com/SeanShaffer88/dev-resource-explorer.git
cd dev-resource-explorer
npm start
```

Open the printed local URL, normally `http://127.0.0.1:4173`. Running the site requires **no package installation and no build step**. Browser tests have separate development dependencies. The site itself only requires a modern browser and a static HTTP server. Opening `index.html` with a `file:` URL is unsupported because the browser needs to fetch local JSON and JavaScript modules.

## Search from the command line

    node scripts/search.mjs windows --platform Windows --sort recent --limit 5

This reads the same local catalog and uses the same matching, filtering and
ordering as the website. It returns one JSON object, including source metadata,
original research entries, total matches and a next offset when more results
remain. It does not read browser bookmarks, make network requests, or write
files. Run with --help for search, filter and paging options. Exit 0 means
the search completed (including zero matches), 1 means the catalog could not
be read, and 2 means invalid arguments.

## Validate

```sh
npm test
npm run check

# Browser and accessibility regression tests (first install)
npm ci
npx playwright install chromium firefox webkit
npm run test:browser
```

Node’s built-in test runner checks search, composed filters, duplicate preservation, sorting, query URLs, bookmark recovery, inferred tags, and unsafe link rejection. The check script verifies the catalog SHA-256, source metadata, license, asset paths, duplicate HTML IDs, and common accidental credential/path patterns. These checks do not audit the linked resources or replace a security review.

Playwright exercises user journeys in Chromium, Firefox, and WebKit, including keyboard navigation, saved resources, failed loads, shared searches, and four layout widths. axe checks WCAG A/AA rules through 2.2 in selected states. CI runs these checks on application pushes and pull requests and retains reports for 14 days. See [browser testing and accessibility scope](docs/browser-testing.md) for setup, coverage, failure triage, and the manual checklist. Automated WebKit coverage is not a Safari or real-device test, and automated accessibility checks do not replace screen-reader review.

## Catalog updates and publishing

The original source catalog is no longer available. The explorer uses its bundled snapshot and does not check for catalog updates automatically.

**Publish GitHub Pages** tests the committed snapshot on pushes to `main` and on manual runs. It publishes only when the site changes or needs repair. A failed check leaves the current public site unchanged. See [publishing and recovery](docs/automatic-sync.md) for details.

### Import manually

```sh
# Import committed files from a reviewed local catalog checkout.
npm run sync -- --source ../useful-dev-resources

npm test
npm run check
git diff -- site/data
```

The importer copies `resources.json` and the upstream license, and writes `site/data/meta.json` with the commit, import date, counts, and SHA-256. It refuses non-HTTPS links, embedded credentials, invalid required fields, and a license differing from the approved root `LICENSE` (apart from line endings and surrounding whitespace). Empty historical HTTP-status fields remain empty in the data and display as “Not recorded.” `--date YYYY-MM-DD` can explicitly record the actual import date; the default uses America/Chicago. Unchanged files do not get a new import date.

Review the imported snapshot, then commit it with its license and metadata before you push to `main`. Pages publishes only `site/`. A publishing run does not change the committed snapshot.

## Publish your own copy

1. Fork this repository.
2. Enable GitHub Pages with **GitHub Actions** as the source in repository settings.
3. Push to `main` or manually run **Publish GitHub Pages**.

The relative asset URLs work under a project path. For your own collection, adjust the importer’s source repository, validation provenance, authorship links, and license notices before publishing. Preserve the original catalog attribution when retaining its data.

## Evidence and privacy

Research dates and review scopes belong to the original catalog. A snapshot import is **not** a new maintenance, security, licensing, or compatibility audit. Platform and language labels are heuristic discovery topics inferred from the catalog text; absence or presence of a topic does not establish actual support. “Featured” is a small selection of general starting points, not a quality ranking.

Bookmarks are local to the browser and origin. If storage is blocked, they work only for that visit. There are no analytics, accounts, cookies set by the app, external fonts, or runtime dependencies. GitHub Pages and linked websites apply their own privacy policies. Search terms placed in URLs are visible to anyone you share those URLs with.

## License

MIT, copyright 2026 Sean Shaffer. The catalog’s original MIT notice is preserved in [site/data/CATALOG-LICENSE.txt](site/data/CATALOG-LICENSE.txt). Referenced projects and websites retain their own licenses and terms.

</details>

<details>
<summary>Build, tests and automation</summary>

## Project structure

```text
site/                  Deployable static website
  app.js               UI rendering, dialogs, local bookmarks, and URL state
  catalog.js           Pure catalog normalization, search, and filtering
  exchange.js          Pure saved-resource exchange, resource links, reports, snapshot diffs, and sync status
  data/                Exact source snapshot, provenance, catalog license, and change summary
scripts/               Local server, import, and validation commands
test/                  Node built-in test suite
e2e/                   Playwright journeys and axe accessibility checks
playwright.config.js   Browser matrix, local Pages subpath, and reports
.github/workflows/     Validation and GitHub Pages publication
docs/                  Screenshot and validation record
```

</details>
