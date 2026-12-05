```text
Read state/HANDOFF-int.md. Read app/src/content/docs/docs/handover.md only for durable detail.
You are making the live end-to-end 60°/30°/15° border printable at a stated text width: add a print-size control and an SVG/PNG export, with the joins continuous.
Proves: the page writes an SVG/PNG border at the stated width; the joins printed are 120° (60°), 150° (30°) and 135°/150° (15°); `node app/scripts/check-rotator-mixed.mjs` and `node app/scripts/check-pages.mjs /rotator-mixed/` pass.
```
Source: state/HANDOFF-int.md · 2026-12-04 · commit ef6d82b3
