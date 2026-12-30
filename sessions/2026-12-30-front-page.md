# 2026-12-30: front page

**Who:** Andi, with Claude Code

## Done
- `site/index.html` is now a front page instead of a redirect. You type one salary and it runs through all seven pages, in four steps: "Vin", "Pleacă", "Mai vrei ceva", "Rămân". New files: `site/home.js` and `site/home.css`.
- Every page links back to it, from the site name at the top and from "De la început" at the bottom.
- Updated `CLAUDE.md` and `README.md` to match.

## Decided
- The front page uses the pages' own `calc.js` files and starting examples, so its figures match theirs.
- "De ce cumperi" has no figure there, because it doesn't use a salary.

## Next
- Andi: read the Romanian text, then merge. Publish by hand after that (see "Going live" in `CLAUDE.md`).

## Open questions
- The salary typed on the front page doesn't carry over to the other pages. Should it?
