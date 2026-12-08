---
date: 2026-12-09
type: workflow
status: validated
related_specs:
  - ../specs/01a24d3159a07603-fairmark-vs-jupiter-positioning.md
evidence_links:
  - ../../README.md
  - ../../apps/api/src/lib/public-pages.ts
  - ../../launch-kit/video/judges-cut/build.py
  - ./01a2529e74af71f4-fairmark-trade-domain-cutover.md
---

# Repository Moved to the `fairmarktrade` GitHub Organization

## Context

The source repository lived under the personal account `chainsona` while the product moved to its own identity (`fairmark.trade`, org `fairmarktrade` created 2026-12-07 with blog `https://fairmark.trade`). The owner asked on 2026-12-09 to migrate the repository to the org.

## What Was Done

1. Transferred `chainsona/fairmark` to `fairmarktrade/fairmark` with the GitHub transfer API. Visibility (`PUBLIC`), homepage, history, and the `v1.0.0` release with its APK asset moved with it.
2. Switched the local remote to `git@github.com-chainsona:fairmarktrade/fairmark.git` (same SSH identity; `chainsona` is an org admin).
3. Replaced `github.com/chainsona/fairmark` with `github.com/fairmarktrade/fairmark` in the README, privacy policy, API landing and legal pages, launch-kit post copy, and the judge's cut end card (`823e61d`). Dated records that describe the state on 2026-12-07 (positioning spec, production-hardening story) keep the old URL.
4. Re-rendered the judge's cut so its end card shows `github.com/fairmarktrade/fairmark`.

## Evidence

- `gh repo view fairmarktrade/fairmark`: `PUBLIC`, latest release `v1.0.0`, homepage `https://fairmark.trade`.
- `https://github.com/chainsona/fairmark` answers `301` to `https://github.com/fairmarktrade/fairmark`; the old `v1.0.0` APK download URL still serves the file.
- `git push --dry-run` to the new remote succeeds; `origin/main` on GitHub matches the local `main`.
- API tests on the committed tree: `27/27`, TypeScript clean.

## Limits

- The API running on `mkr` still links to `github.com/chainsona/fairmark` (GitHub redirects it). Rebuilding it was blocked by the session's permission check, and the server copy also carries uncommitted landing-page changes from another session, so it must not be overwritten from `main` blindly.
- GitHub keeps the old-URL redirect only while no new repository named `fairmark` is created under `chainsona`.

## Follow-ups

| Action | Owner | Status |
| --- | --- | --- |
| Rebuild `fairmark-api` on `mkr` with the new GitHub URL (swap the URL in `/opt/fairmark/api/src`, keep the other session's changes) | Soona | open |
| Never create `chainsona/fairmark` again, so the redirect keeps working | Soona | standing rule |
