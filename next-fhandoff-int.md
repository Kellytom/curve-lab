```text
Read state/HANDOFF-int.md. Read state/CHEBYSHEV-int.md §3 and §3d for the family and the Bézier form.
You are making the Inkscape export take a figure id, so that Fig. 14's siblings (14b–14d) and the
G3-joined pair on /chebyshev-search/ each export to out/chebyshev/ with the same span chain, the exact
Bézier controls and the measured deviation.
Proves: `node scripts/export_chebyshev_fig14.ts --all` writes one SVG and one JSON per figure; each
JSON names its formula and a deviation under 0.1% of its size; each SVG opens at 100 mm with +y up in
one flip group; `node app/scripts/check-pages.mjs /chebyshev-search/` and `npx astro check` pass.
```
Source: state/HANDOFF-int.md · 2026-12-08 · commit 97d39ee1
