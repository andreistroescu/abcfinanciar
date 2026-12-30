# 2026-12-30: domain and shared repo

**Who:** Andi, with Claude Code

## Done
- Built this repo from the files live on Vercel (production deployment of 10 December 2026). All 33 files match by checksum.
- Checked the domain: abcfinanciar.ro is registered and attached to the Vercel project, but has no nameservers, so it does not load yet.

## Decided
- The domain is abcfinanciar.ro. abcfinanciar.com is not registered.
- DNS will be in Decu's Cloudflare account.
- We share Claude sessions as short notes in this folder, not raw transcripts, which can contain private material.

## Next
- Decu: add abcfinanciar.ro to Cloudflare and set Cloudflare's two nameservers at the registrar.
- Decu: add these two DNS records, both "DNS only":
  - A, `@`, `216.198.79.1`
  - CNAME, `www`, `de5e1904a24939da.vercel-dns-017.com`
- Andi: add `www.abcfinanciar.ro` to the Vercel project.
- Andi: compare `site/` with the working copy on his own PC (not done before the first upload), and add `tools/build-inflation-data.mjs`.

## Open questions
- When do we launch and remove `noindex`?
