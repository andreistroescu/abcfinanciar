# 2026-12-30: publishing by hand

**Who:** Andi, with Claude Code

## Done
- First deploy by Andi, with `npx wrangler deploy`, from `main` at `c631a08`. All 43 files checked on https://abcfinanciar.ro and on `www`.
- Cancelled the last queued deploy job on GitHub. None of its runs ever got a machine.
- Removed the job, `.github/workflows/deploy.yml`, and corrected "Going live" in `CLAUDE.md`.

## Decided
- Merging doesn't publish. We publish by hand after a merge, when Andi asks.

## Next
- Andi: delete the two Cloudflare secrets from the repo settings.
- Decu: revoke the API token behind them.
