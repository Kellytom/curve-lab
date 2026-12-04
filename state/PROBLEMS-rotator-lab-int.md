# PROBLEMS — the rotator lab (`/rotator-lab/`)

Every fault this page has had, in the operator's words where there are any, with the fix and
the guard. The clean description is `state/SPEC-rotator-lab-int.md`; this file is the history
of what went wrong, so the spec does not have to carry it.

## None yet

The first slice was built 2026-12-03. No operator fault has been reported against it.

Three facts were checked while building rather than discovered later, and each has a guard:

1. **A 45° turn does not close.** Eight copies return the direction but are `16×` larger, so
   the page must say "open" and must not draw a join dot as if the ring met. Guard: the test
   checks the ratio, the readout contains "open".
2. **A placement can need a half cell.** `T = ((dx − dy)/2, (dx + dy)/2)` is whole only when
   `dx − dy` and `dx + dy` are even. The page prints the translation and whether it is whole.
   Guard: a fixture with an odd difference returns `exact: false`.
3. **The figure must fit the ring, not one curve.** Four copies of amper reach about 2,400
   units across; fitting one copy would push the other three outside the frame. Guard: the fit
   takes every copy and the origin, and the live check reads the frame against the drawn paths.
