```text
Read state/HANDOFF-int.md. Read app/src/content/docs/docs/handover.md only for durable detail.
The previous run did not land the per-figure export, so you are running `scripts/export_cubic_chain.ts` over the operator's chosen figures (14b–14d and the G3-joined pair first), with the tolerance as a per-figure argument.
Proves: each chosen figure writes one SVG and one JSON; every JSON names its formula, a chain of at most 40 spans and an error under 0.1% of its short side or local feature; each SVG opens at 100 mm with +y up in one flip group; `node --test tests/js/bezier-form.test.ts` and `npx astro check` pass.
```
Source: state/HANDOFF-int.md · 2026-12-08 · commit e58ede50
