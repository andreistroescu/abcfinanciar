# 2026-12-30: "Îmi permit?" and the inflation script

**Who:** Andi, with Claude Code

## Done
- New page, `site/imi-permit/`: what is left free after fixed costs and savings, when it buys what you want, what it costs each month afterwards, and what instalments do to it. Linked from the other six pages.
- Added `tools/build-inflation-data.mjs`, rewritten from its public sources. With `--check`, every figure matches `data.js`. Only the World Bank's "updated" date is newer there.

## Decided
- The page says "banii tăi liberi" for this money. "Venit disponibil" is kept for income after tax, which is what it means in statistics.
- "Nu încă" also appears when the thing can be bought but its monthly cost is more than the free money.
- The prices in the examples are rounded starting points, not researched figures.

## Next
- Andi: read the Romanian text, then merge. Publish by hand after that (see "Going live" in `CLAUDE.md`).
