# TakeNote Holm adapter v0.1.0

An early, optional Holm integration release of TakeNote, credited to Tania Rascia and contributors under the original MIT licence. This is published from Merin Mathew's fork, not an upstream release or maintainer endorsement.

## Install

```sh
holm @<peer> app install github.com/merinm488/takenote/holm@v0.1.0 --host <allowed-host>
```

The Git tag is `holm/v0.1.0`. The app folder is `holm/`. Choose a host permitted by your Holm Space. Installation consumes the existing compiled files; no build runs on the node. No app-specific GitHub OAuth credentials, external database, egress grant or additional server is required.

## Package

- Source baseline: `93c5af52fb6b67b3ae41d94823376807f82f9323` on `holm-adapter`.
- Separate packaging commit: this tag; generated files are not added to the source branch intended for upstream review.
- Includes `web/`, `api/main.js`, `holm.json`, `holm.symbol.svg`, `holm.generated.json`, the original MIT `LICENSE`, public `web/LICENSE.txt`, and dependency legal notices.
- Build/test environment: Node 22.23.4; isolated pinned esbuild/Sass/Playwright tooling. Identity generated with Holm CLI 0.321.0.
- Target used for prior deployment checks: Holm node 0.325.0, App Spec v1.
- No `.env`, credentials, `node_modules`, development source maps or test browser sessions are included. Test fixtures are source-only and are excluded by normal v1 deployment ingestion.

## Included functionality

Holm sign-in/account/sign-out, member-private notes/categories, debounced autosave, revision-safe serialized saves, conflict/error recovery, JSON backup/import, Markdown/ZIP export, original TakeNote name/logo and the corrected context-menu mount point. Customized welcome notes are preserved.

## Verification and limitations

Before packaging: 103 Jest tests, 42 adapter tests, the expanded fixture browser suite, Holm production build, identity generation and validation passed. The user reported successful real-account acceptance on the existing main deployment. Those tests do not establish every node/version, stress/quota boundary or mobile support.

The original production build, Docker, Cypress and GitHub-backed operation are not fully verified in a compatible legacy environment. The observed local build failures also reproduce on unchanged upstream; the user deferred that work. This release does not claim upstream CI is green or the entire assignment is complete. See COMPATIBILITY.md and README.md.

Post-publication installation observations belong in the current `holm-adapter` branch's VERIFICATION.md; do not rewrite this tag to add them. Holm checksum-pins versioned releases, so fixes must use a new version.

Existing limits remain: 512 KiB workspace, 128 KiB per note, up to 1,000 notes and 200 categories within that workspace. Preferences remain browser-local. There is no live collaboration, automatic conflict merging, offline write queue, automatic backup service or mobile redesign. Keep exported backups.
