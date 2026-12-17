# PROBLEMS — the variety-curves desk

Fault register for the new `/variety-curves/` desk. The clean spec is
`state/SPEC-variety-curves-int.md`; every fault that this desk has, with the
operator's words, what was wrong, the fix and the guard, goes here. Never put
faults in the clean spec.

## 3 — Branches were not anchored to the visible vine (2026-12-16)

**Seen:** the operator took a screenshot and saw "the branches are not anchored
to the vine." **Cause:** branch roots used exact profile stations at fixed `u`,
while the visible main vine is the arclength-spaced circular-arc weave; those
points do not match, so the dark-blue chain and pastel arcs passed beside the
branch roots. **Fix:** each branch now chooses the nearest actual main-arc
station as its root (exact shared station with the main arcs and smooth cubic
chain knot), and measures its forward 30–60° divergence from the stem tangent
at that station. **Guard:** `tests/js/variety-curves.test.ts` checks every
branch's exact first point equals an actual main-arc station; the smooth chain
and SVG share the same knots.

## 2 — Arc sweep flags drew the long way round (2026-12-16)

**Seen:** the operator asked "did you check the result of your new code in variety
curves?" The existing check passed because it only tested that the path changed
and contained `A` commands. A screenshot showed the main arc path had a bounding
box 10,762 px wide, far outside the 648 px figure, because `arcFlags` compared
the positive-angle sweep only even when the arc ran in the decreasing-angle
direction; selected arcs took the long way round (or the wrong circle branch).
**Fix:** `arcFlags` now checks whether the middle sample lies on the
increasing-angle arc, and otherwise takes the decreasing-angle arc with its own
large-arc flag; the visible vine now sits inside the figure and matches the
guide. **Guard:** `app/scripts/check-variety-curves.mjs` checks both visible arc
paths stay inside the SVG figure box; tests and screenshot re-checked after the
fix.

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
