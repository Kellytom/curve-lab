# PROBLEMS — the variety-curves desk

Fault register for the new `/variety-curves/` desk. The clean spec is
`state/SPEC-variety-curves-int.md`; every fault that this desk has, with the
operator's words, what was wrong, the fix and the guard, goes here. Never put
faults in the clean spec.

## 1 — Dropdown slopes barely changed the drawing; visible line was cubic, not arcs (2026-12-16)

**Seen:** the operator said "use the 'cubic Bézier fit of the exact rational profile '
as an invisible guide for a vine based on arcs of the circle, similar to the vine desk...
and none of the dropdown choices do anything except change some text." **Cause:** (1)
the first slice's slope presets (1/2 … 3/2) were tiny against the 600-unit width and
the `dz/du` control-height term `m·Δu/(3w)`, so changing a slope moved the curve by
well under a unit; (2) the visible line was the fitted cubic Bézier chain itself, not
a circular-arc vine. **Fix:** slopes now use model-height units per unit `u`
(defaults rise 1200, fall −1200, recovery 400; presets 600–1500, −400…−1600,
200–800) so every select changes the profile visibly; new `variety-arcs.ts` treats
the fitted cubic chain and branch cubics only as an invisible guide (`stroke="none"`)
and draws visible circular arcs (`A` commands) through start/middle/end samples.
**Guard:** `tests/js/variety-curves.test.ts` checks guide invisibility, arc commands,
circle incidence, chain continuity and arc deviation; new
`app/scripts/check-variety-curves.mjs` selects each dropdown in Chrome and asserts
the visible main and branch paths redraw, and reset restores the default.
