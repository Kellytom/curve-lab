```text
Read state/HANDOFF-int.md. Read state/CHEBYSHEV-int.md §3 and §3d for the family and the Bézier form.
You are running `scripts/export_cubic_chain.ts` over the figures the operator picks (14b–14d and the
G3-joined pair first), with the tolerance a per-figure argument, so each writes an SVG and a JSON with
its exact Bézier controls, its cubic chain and its measured error.
Proves: each chosen figure writes one SVG and one JSON; every JSON names its formula, a chain of at
most 40 spans and an error under 0.1% of its size; each SVG opens at 100 mm with +y up in one flip
group; `node --test tests/js/bezier-form.test.ts` and `npx astro check` pass.
```
Source: state/HANDOFF-int.md · 2026-12-08 · commit 97d39ee1
