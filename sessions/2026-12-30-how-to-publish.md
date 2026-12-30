# 2026-12-30: how to publish

**Who:** Decu, with Claude

## Done
- All six pages and both budget templates are live on https://abcfinanciar.ro, from `main` at `c631a08`. They all load, and all pages carry `noindex`.

## Decided
- Andi publishes new versions himself. For now, merging to `main` does not publish anything, although `CLAUDE.md` still says it does.

## How to publish
Only when Andi says so. Needs Node.js, and Andi's own Cloudflare access: he accepts the invitation first.

1. Once per computer: `npx wrangler login`. A browser opens, and Andi signs in and approves it himself.
2. For each version, after the merge, from the repo root: `git checkout main`, `git pull`, then `npx wrangler deploy`.
3. Open https://abcfinanciar.ro and check the pages that changed.

`wrangler deploy` publishes `site/` as it is on the computer, merged or not, so check that `git status` is clean first. The settings are in `wrangler.jsonc`.

## Next
- Andi: accept the invitation and try one deploy.
- After that works: correct "Going live" in `CLAUDE.md`, and turn off the automatic deploy job.
