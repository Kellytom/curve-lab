# PROBLEMS — the vine desk (`/vine/`)

Faults met while building the first vine, the cause, the fix and the guard.

## 1 — A leaf drew as one thin arc, not a closed lens (2026-12-14)

**Seen:** the first leaf outline showed a single upper arc with no lower arc and no closed
shape. **Cause:** `leafPath` drew the second arc from tip back to base but reused the
base-to-tip sweep flag; on a circular arc the return direction must reverse the sweep flag.
**Fix:** the return arc uses the opposite sweep flag (`leafPath` / `leafOutline`).
**Guard:** `vine.test.ts` checks both arcs of every leaf are circular arcs joining base
and tip; the browser check reads the rendered leaf path.

## 2 — Early branches crossed the stem or each other (2026-12-14)

**Seen:** the first composition's middle branch curled through the stem; a tangent branch
and a leaf overlapped the stem near the node. **Cause:** branch curl radii and headings
were chosen without measuring separation; the leaf axes were chosen by eye and pointed
back along the incoming curve. **Fix:** each branch was moved into an open region; the
left-middle branch turns down-left and arcs back up-left before curling; leaves were
placed only where the computed gap cleared the floor. **Guard:** `clearanceReport` in
`vine-clearance.ts`; `vine.test.ts` requires zero collisions in the default vine at floor
8 and flags the same vine at floor 20.

## 3 — Recovering a clear composition after widening the vine (2026-12-14)

**Seen:** widening the lower-right branch put its curl within 1.2 units of the stem's
next arc. **Cause:** the branch left the node at the stem's own tangent, so the two
curves separated only quadratically. **Fix:** the branch fans away by the 36.87° rational
turn before its own arc. **Guard:** clearance report names the pair and the point
(`stem b-right-low @ 171,323` in the earlier build); the current default has no pair
below the floor.

## 4 — Leaves on the tight left-middle branch had no clear direction (2026-12-14)

**Seen:** any leaf attached to the left-middle branch's curl start collided with the
branch within a few units, because the branch turns through a tight S at that station.
**Fix:** no leaf is attached there; the leaf that had been planned there hangs from the
upper-right stem fork instead (direction −143°, exact rational direction). **Guard:** the
clearance test would flag a leaf attached at that branch if one is added back without
re-checking.

## 5 — A warped leaf outline assumed one radius for both arcs (2026-12-15)

**Seen:** after adding the Gaussian-rational Möbius warp, a leaf drawn with one SVG `A`
radius per path would not follow the transformed arcs: Möbius keeps each arc circular but
does not keep the two mirrored leaf arcs at the same radius. **Cause:** `leafOutline` in
`vine-svg.ts` used the single stored leaf radius for both arcs. **Fix:** each arc of the
leaf now prints its own radius (`arcs[0].radius`, `arcs[1].radius`). **Guard:**
`vine.test.ts` checks every warped leaf arc lies on its own exact circle, and the browser
check draws the warped figure with leaves present.

## 6 — Raw inversion shrank the model units under the clearance floor (2026-12-15)

**Seen:** applying `w = 1/(z − p)` literally made the image about 1/|p| as wide, so all
unrelated gaps fell below the absolute 8-unit floor even though the Möbius map creates no
new intersections. **Cause:** inversion has a length scale of its own; the floor is in
model units. **Fix:** the warp uses `w = |p|²/(z − p)` (a real uniform scale |p|², the same
shape up to scale/rotation/translation); all three presets then clear the 8-unit floor.
**Guard:** `vine.test.ts` runs `clearanceReport` on every preset and requires zero pairs
below the floor.

## 7 — Side poles made the vine lopsided and reversed its growth direction (2026-12-15)

**Seen:** the first Möbius presets used poles left and right of the vine. Those warps
compressed one side and enlarged the other, and could put the foot and top in reversed
places — the operator asked that the vine "is not reversed ... starts in the same place"
and that "the expansion begins at the beginning of the vine and expands as it grows ...
if it is growing upward, the expansion occurs at the top ... no sense in having the vine
lopsided or smaller as it grows." **Cause:** a side pole makes the pull depend on
horizontal position, not on the plant's growth from foot to tip. **Fix:** every growth
preset now puts the pole on the upward axis ahead of the topmost tip (`0 + Yi`,
`Y = 5000, 3000, 2000`), subtracts the image of the foot so the foot is anchored at
`(0, 0)` exactly, and keeps the growth heading (up-right from the foot). With `Y` above
the vine, `|z − p|` shrinks toward the tip, so the local stretch grows from foot to top;
no mirror is needed because the pole is on the growth axis. The presets scale by `5/4`
and use clearance exclusion 14 so the enlarged top still clears the floor.
**Guard:** `vine.test.ts` (`each growth warp anchors the foot, keeps the growth direction,
and expands toward the tip`) and the preset clearance loop; `app/scripts/check-vine.mjs`
uses the new preset ids and poles.

## 8 — Berries vanished when the vine turned black-and-white, and foliage sizes drifted (2026-12-16)

**Seen:** the operator asked "what happened to the berries?" and "keep the leaves and
berries the same size, for now." The black-and-white conversion had set `berries: []`,
so the volute-end berries disappeared; the leaf plate used six different sizes, and the
growth warp enlarged whichever leaves and berries sat near the top. **Cause:** berries
were treated as colour decoration in the first version, and leaves inherited the Möbius
stretch. **Fix:** every leaf is now one uniform 54×18 shape (radius 90) and every berry is
a fixed radius-8 2 pt circle at a volute end; the warp maps the stroke arcs and the leaf
base, but rebuilds each leaf at its fixed size along the exact conformal rotation of its
local tangent, and keeps the berry radius fixed. A separate `berries` option/checkbox
restores them to the desk, independent of the leaves toggle. Counts still follow the
number of volutes/branches. **Guard:** `vine.test.ts` (`leaves and berries keep one fixed
size everywhere, including after the warp`); `app/scripts/check-vine.mjs` checks six
berries at default, the berry toggle, and the reset.

## 9 — The desk had no explanation of harmony, variety or the branch choices (2026-12-16)

**Seen:** the operator asked for text and diagrams explaining harmony/variety and the
algorithm of directions and branches, and for an expression of quantum-style math.
**Fix:** `/vine/` now carries the `VineHarmony.astro` section (plain English first:
harmony alphabet, variety choices, algorithm flow diagram H1, exact Born-weight diagram
Q1, and the full branch recipe table) plus four high-school teaching diagrams in
`VineTeaching.astro`. `branchChoices()` in `vine.ts` derives the exact Gaussian-rational
amplitudes `ψ = 1 + q` and Born shares (18/175, 9/35, 32/175, 8/35, 8/35) that sum to 1.
**Guard:** the page table/figures and browser/page checks; `tests/js/vine.test.ts` covers
the underlying amplitudes and shared rules.

## 10 — Broad rational choices made every deterministic variant collide (2026-12-16)

**Seen:** the first Halton variant generator drew branch turns, branch arcs and leaf
axes from wide tables; all 20–28 candidates were rejected by the clearance filter, so
the gallery held only the original vine. **Cause:** the rational tables were centered
on arbitrary alternatives rather than on the measured clear base geometry, and changing
branch/leaf directions caused crossings at the stem. **Fix:** the deterministic
sequence now selects exact whole-number offsets for the branch arc and volute radii
around the original hand-set choices, keeping the rational turn skeleton fixed; the
gallery uses a 3×2 MAP-Elites grid on measured harmony and variety and keeps one clear
representative per cell. **Guard:** `vine.test.ts` checks every gallery entry is clear
at the default floor with fixed counts, and `check-vine.mjs` clicks Next/Previous.

## 11 — Cusp glide path touched zero and counted as a cliff (2026-12-16)

**Seen:** the "glide only" cusp path had `a` from −1 to 0, so the crossing detector
reported an S-cliff at the endpoint. **Cause:** `a = 0` lies on the switch boundary, so
a path ending there still crosses it. **Fix:** the glide preset ends at `a = −1/4`,
strictly below zero; the crossing detector remains exact. **Guard:** `vine.test.ts`
(`pre-solved rational cusp manifold`) asserts the glide never crosses and stays `a ≤ 0`.

## 12 — Stale dev server hid the new component and variant buttons (2026-12-16)

**Seen:** `/vine/` returned 500 (`FailedToLoadModuleSSR`) for the new `VineTheory.astro`
even after the file existed, and a browser check saw the old page with no variant
button. **Cause:** an old Astro daemon was still holding `:4321` (the `astro dev stop`
instruction did not reach it); it kept a stale module graph from before the component
existed. **Fix:** stop the pid on `:4321`, start a fresh Node 24 dev server, and check
`/api/health` for `node v24` and `astro 7`. **Guard:** `check-vine.mjs` and
`check-pages.mjs /vine/` both pass on the fresh server; the old daemon trap is recorded
in `TODO.md` §Deferred — `astro dev stop` cannot see the `--json` daemon.

## 13 — Marker groups rendered as escaped text in the theory SVGs (2026-12-16)

**Seen:** the theory diagrams showed escaped `<g ...>` text instead of the preset
markers, and `check-vine.mjs` timed out waiting for `[data-bif-preset="above"]`.
**Cause:** marker strings built in the frontmatter were interpolated as `{bifMarkers}`,
so Astro escaped them. **Fix:** insert the marker strings with `set:html` inside an SVG
group (`<g set:html={...}></g>`). **Guard:** `check-vine.mjs` reads the active marker
attributes and the rendered page carries four bifurcation markers.

## 16 — The variety shift used the irrational golden ratio (2026-12-16)

**Seen:** the operator said "the golden ratio is irrational. can we avoid
irrationals?" and asked to place the extra variants at the bottom after a line so
they can be seen. **Cause:** `variantFor` shifted each Halton decision coordinate
by a multiple of `0.6180339887498949`, and `/vine/` only showed the single desk
figure and a text table of the gallery, not the extra variants visually. **Fix:**
the shift is now a rational phase on a 24-step circle (15° per step) strided by
7 steps, so every decision uses a whole fraction `k/24` and no irrational
constant is present; the extra clear gallery variants (all entries except the
original) are drawn in a grid at the bottom of `/vine/` below a horizontal rule.
**Guard:** `tests/js/vine.test.ts` reads `vine-variety.ts` and fails if a
golden-ratio constant returns, and checks that the 24 rational steps are all
distinct; the gallery variety checks stay at 10 regular clear entries and 9 extra
clear candidates.

## 15 — The bottom branches and the central spine looked the same from frame to frame (2026-12-16)

**Seen:** the operator said "the bottom two branches always are basically the same
and in the same orientation and position. the top branches are also monotonously
the same from frame to frame. and the spine or central vine doesnt change." **Cause:**
(1) the six stem presets were near-proportional scalings of one shape, which the
fitting frame cancels out; (2) the branch generator only varied one node shift,
one side flip and one curl flip, so the bottom two branches kept their base pose;
(3) using a different high Halton prime per decision made early iterations move
through the choice space in tiny steps, so neighbouring frames picked the same
option; (4) the 3×2 gallery had only five entries. **Fix:** `STEM_PRESETS` now has
nine contrasting-ratio 4-arc presets and five 5-arc presets; `BRANCH_TABLES`
gives every branch (including both bottom branches and the top branch) safe node
and orientation choices with fallbacks; Halton decisions cycle the small bases;
the MAP-Elites grid is 4×3 with 18 candidates plus the original, giving 10 regular
clear entries and 9 extra clear candidates; leaves search
outward/rational placements when branches move. **Guard:** `tests/js/vine.test.ts`
requires at least 10 gallery entries, at least 8 distinct spines, a 5-arc spine,
the first variant after the original changing the spine, and the lower-left,
lower-right and top-left branches leaving their original poses; every gallery
entry stays clear at the default sampled clearance.

## 14 — Coarse clearance passed leaves that were 6 units from a branch (2026-12-16)

**Seen:** after adding varied leaf locations and branch curl flips, a coarse clearance
check (spacing 12–14) accepted variants whose default `clearanceReport` found leaf
pairs 5.4–6.8 units from a branch (below the 8-unit floor). **Cause:** sparse arc
sampling misses the closest point of a small leaf arc against a branch arc; the
default check samples every 2.5 units. **Fix:** `clearVariantFor` now runs a dense
final pass (`spacing = 4`) and repairs a colliding leaf from its exact option list or
resets that berry to its volute end; `LEAF_OPTIONS` was trimmed to options that clear
the base vine, with the other exact options kept only as repair fallbacks. Gallery
entries are checked with the default clearance before they are kept. **Guard:**
`tests/js/vine.test.ts` checks every gallery entry with default `clearanceReport` has
zero collisions, and `check-vine.mjs` requires the cycled variant status to be clear.
