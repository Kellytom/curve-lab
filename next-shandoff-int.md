```text
The S mirror is the one open row (2026-11-30 14:37). Z is built, tested and in the lab's Mirror
select; S has two readings — S1 the same half turn joined at the far end, S2 the diagonal
reflection y = −x. Operator, 2026-11-30: "the Z and S mirror". Ask which, then add it beside `z`
in `MirrorKind` and pin the quadrant mapping in `tests/js/mirror-modes.test.ts`.

Proves: the operator says S1 or S2, the option is in the lab's Mirror select, and
`node --test tests/js/mirror-modes.test.ts` passes with the chosen mapping asserted.

Source: state/DESIGN-int.md §2026-11-30 14:37, Verified 2026-11-30. The septic engine
(`scripts/lib/degree-n.ts`), the two-quintics condition (`scripts/mirror-two-quintics.ts`) and the
`z` mirror are committed (`492f1233`, `fb4b4afd`). Check the pointer with
`node scripts/sc_memory_check.mjs` before trusting it.
```
