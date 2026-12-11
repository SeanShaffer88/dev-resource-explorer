# Contributing

Keep the explorer small, accessible, and usable as a static site. Prefer browser APIs and Node’s standard library to new dependencies unless a concrete requirement justifies them.

The original catalog is unavailable. Keep its [source URL](https://github.com/SeanShaffer88/useful-dev-resources) as provenance. If you have a reviewed local checkout of that catalog, use the import command instead of editing the snapshot by hand. Preserve research caveats. A license change requires manual review before adjusting the approved LICENSE.

For interface changes, run `npm test`, `npm run check`, and `npm run test:browser`, then visually check the affected interface. See [browser testing](docs/browser-testing.md) for the one-time browser installation and manual accessibility checklist. Keep browser assertions about user-visible behavior, use the deterministic catalog for edge cases, and retain the real-snapshot smoke test. Do not silence accessibility rules or accept retries as a fix for unexplained failures. For catalog logic, add tests for meaningful edge cases rather than mirroring implementation details.

Do not commit credentials, private details, local machine paths, dependency directories, or personal bookmarks. Keep GitHub Actions pinned to reviewed commits, and preserve the restricted workflow permissions. Workflow changes should not allow pull requests to deploy.

Sync and deployment changes must cover unchanged imports, failed input validation, exact source bytes/provenance, and retrying a stale deployment. Keep the Pages build read-only for repository contents. It must publish from the committed snapshot without contacting the original catalog or pushing commits.
