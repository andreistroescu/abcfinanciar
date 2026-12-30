# 2026-12-30: domain and shared repo

**Who:** Andi, with Claude Code

## Done
- Built this repo from the files live on Vercel (production deployment of 10 December 2026). All 33 files match by checksum.
- Decu connected abcfinanciar.ro to Cloudflare. The main address and `www` resolve, and the main address shows a placeholder page over HTTPS.
- Decu opened pull request 1, which publishes `site/` to Cloudflare whenever `main` changes. We read it and found nothing that blocks merging.

## Decided
- The domain is abcfinanciar.ro. abcfinanciar.com is not registered.
- Hosting moves from Vercel to Cloudflare. The two Vercel DNS records from an earlier version of this note are not needed.
- We share Claude sessions as short notes in this folder, not raw transcripts, which can contain private material.

## Next
- Decu: add the repo secrets listed in pull request 1.
- Andi: merge pull request 1 once the secrets are in. That puts the four pages on abcfinanciar.ro.
- Andi, from 4 January: compare `site/` with the working copy on his own PC, and add `tools/build-inflation-data.mjs`.

## Open questions
- Does pull request 1 wait for Andi's comparison, or do we merge now and fix any differences later?
- Cloudflare adds a small script and a hidden link to the placeholder page. Do we want those on the real pages, which promise that nothing typed leaves the browser?
- When do we launch and remove `noindex`?
