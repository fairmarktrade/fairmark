# FairMark Public Repository Rules

This repository (`fairmarktrade/fairmark`) is **PUBLIC**. Every file, doc, script, and commit message is visible to judges, users, and competitors.

## Never commit here

Put all operational, infrastructure, marketing, and internal strategy material in the **private** companion repo `fairmarktrade/fairmark-ops` instead:

- Server IPs, SSH aliases/ports, host filesystem paths (`/opt/...`), Coolify service IDs, or Cloudflare Tunnel UUIDs / ruleset IDs.
- Local developer machine paths (`/Users/<name>/...`) or `.plist`/launchd configs.
- Physical device serials (`adb -s ...`), private Telegram/Discord invite URLs, or personal contact details not intended for public legal pages.
- Internal marketing playbooks, outreach/sniper lists naming accounts, PostHeat bundles, unit-economics/pricing strategy docs, or hackathon EV analyses.
- Large binary renders (`.mp4`, `.mov`, `.apk`, `.zip`) — host demo videos on YouTube/Loom/X and APKs on GitHub Releases.
- Real API keys, `.env` files, keystores, or signing material.

## Before pushing

1. Run `npm --prefix apps/api run lint && npm --prefix apps/api run typecheck && npm --prefix apps/api test && npm --prefix apps/api run build`.
2. Run `node --test scripts/generate-order-post.test.mjs`.
3. Verify zero sensitive strings or unintended binaries in `git diff --cached` and `git status`.
