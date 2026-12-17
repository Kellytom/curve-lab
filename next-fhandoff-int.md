```text
Read state/HANDOFF-int.md. Read state/SPEC-vine-int.md and state/PROBLEMS-vine-int.md. Read app/src/content/docs/docs/handover.md only for durable detail.
You are, after the operator has reviewed and approved state/SPEC-vine-int.md §4, extracting the standalone chaos, catastrophe, Möbius and collision modules from the vine desk without changing /vine/ behaviour.
Proves: app/src/lib/chaos.ts, catastrophe.ts, mobius.ts and collision.ts have no vine imports; tests/js/chaos.test.ts, catastrophe.test.ts, mobius.test.ts, collision.test.ts and tests/js/vine.test.ts pass; node app/scripts/check-vine.mjs and node app/scripts/check-pages.mjs /vine/ pass.
```

Source: state/PLAN-int.md (2026-12-16 — vine desk: standalone modules) · 2026-12-16 · commit e28f9fb6
