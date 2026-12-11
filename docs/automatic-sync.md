# Catalog publishing and recovery

The original catalog is unavailable. The explorer continues to publish the bundled snapshot, including its original source URL, commit, import date, and license. The snapshot date is not the last successful workflow check or a new review of the resources.

## Publish

1. Push to `main`, or open [Publish GitHub Pages](https://github.com/SeanShaffer88/dev-resource-explorer/actions/workflows/pages.yml), choose **Run workflow**, and select `main`.
2. The build runs `npm test` and `npm run check` before it compares the validated site with the published build manifest. The build neither downloads the old catalog nor commits to the repository.
3. If the published content already matches, the workflow skips deployment. Otherwise it publishes only `site/`, including a manifest with the content hash and app and catalog commits.

## Recover

- If validation fails, the current public site remains unchanged. Fix the reported error before you run the workflow again.
- If deployment fails, run the workflow again. A missing or old published manifest makes the workflow retry deployment.
- Compare the workflow summary with the published [catalog metadata](https://seanshaffer88.github.io/dev-resource-explorer/data/meta.json) and [build manifest](https://seanshaffer88.github.io/dev-resource-explorer/build.json).
- If you have a reviewed local checkout of the original catalog, follow [Import manually](../README.md#import-manually). The import verifies the data and license and keeps their exact bytes. Review changes before you commit them. Do not treat an import as a fresh audit.

The Pages build has read-only access to repository contents. Only the main-branch deployment job has Pages-write and OIDC permissions. Pull-request checks cannot deploy.
