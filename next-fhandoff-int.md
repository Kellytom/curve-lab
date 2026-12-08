```text
Read state/HANDOFF-int.md. Read app/src/content/docs/docs/handover.md only for durable detail.
You are reconstructing the 49 remaining chosen curves from their parents' formulae: read the parent wonk's formula in workbench/wonkies.json (formula.plain/internal/middle), apply the stored p/q cut, half and block exactly, mirror across y = x for a double, and export each to a cubic chain.
Proves: each of the 49 chosen uids writes one SVG and one JSON that names its source formula and its cut interval, with an error under 0.1% of its short side; `node --test tests/js/cubic-exports.test.ts` passes and `node app/scripts/check-pages.mjs /cubic-chains/` is ok.
```
Source: state/HANDOFF-int.md · 2026-12-08 · commit d3e720e9
