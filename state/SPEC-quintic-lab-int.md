# SPEC — quintic-lab (the sandbox page)

**What it is for.** A drawing pad in the browser where a stroke becomes six points
and a quintic, and the curve gets a width that thins at the ends and swells in the
middle. It is the Inkscape extension's maths without the install, so a shape can be
felt before anything is drawn in Inkscape. It is not a record: nothing is saved, and
the page claims no exactness for the drawn stroke.

**Words it owns.** Stroke (the hand), guide (the six points as taken), spine (the
quintic), rails (a constant width for comparison), modulated offset (the filled
shape, each side pushed along the normal by the width at that `t`). "Miss" is always
measured between the quintic and the cubic chain, in px.

**Layout.** Title and lede; then the desk grid every sandbox uses — the pad on the
left in a white bordered figure (`minmax(0, 1fr)`) and the controls in a 360 px
column beside it, with the slider fields in two columns, stacking under the figure
below 940 px. At 1200 × 900 the whole desk is 591 px tall, so the curve and every
control sit above the fold. The pad (`0 0 1000 540`)
holds a grid, the filled outline, dashed rails, the dashed stroke, the spine, the
drawn chain, the six marks, a legend line naming them, and the axis note. Its size is
**1024 × 729** — chosen because 1024 × 729 = 746,496, the save grid, so one px is
exactly 729 units. The readout is a
panel line under the controls (legible at small widths); one note explains the
offset and the crossing count.

**Rules, each with a check that can fail.**

1. The page carries no rules: its `<script>` is one import of
   `app/src/scripts/quintic-lab.ts`, and the maths lives in
   `app/src/lib/quintic-lab.ts` / `scripts/lib/quintic-geometry.ts`.
   Check: `grep -c '<script' app/src/pages/quintic-lab.astro` is 1 and the tag is an
   import.
2. Coordinates are y up in the model, flipped once at drawing. Check: the axis note
   is inside the SVG (`x right, y up`); the lib's header states the flip.
3. The maths is the extension's: six even points or a best fit, the fullness blend
   `Pi = (1−α)Li + αGi`, the C2 cubic chain. Check:
   `node --test tests/js/quintic-lab.test.ts` (10 tests).
4. Every control changes the drawing, and the readout reports the measured cubic
   miss and the crossing count rather than hiding a crossing. Check:
   `node app/scripts/check-quintic-lab.mjs` (script loaded, drag drew, controls
   change the drawing).
5. Controls carry their unit or their symbol (`px`, `α`, `t`) so a number cannot be
   read in the wrong unit. Check: every `label.ql-field` text contains `px`, `α`, or
   a named position.
6. The figure labels itself inside the frame: axis note, readout at the top left,
   dashed guide and rails with the note saying what they are. Check: the SVG holds
   the axis text and the `ql-readout` element.

7. **The base list is generated from the sheet, one curve per family.** The table is
   written by `scripts/quintic_bases.py` into `app/src/lib/quintic-bases.ts`; the
   dropdown is built from it. Check: `scripts/quintic_bases.py --check`, and
   `tests/js/quintic-lab.test.ts` ("the base table matches the sheet: one per family,
   six points each").
8. **A chosen base is drawn from its own six points, not refitted.** Choosing one fits
   the sheet's control points to the pad with `fitControl` (aspect kept, 70 px
   margin), draws that quintic directly, and samples it as the dashed stroke; the
   readout names the uid and reports stroke→quintic 0.00 px. The mode and span
   controls are disabled while a base is shown (they would be dead); fullness stays
   live, because it *reshapes* the base: at α = 1 it is the sheet's curve, below 1 it
   is a new curve blended with the chord, and the readout says
   `from <uid> · α 0.50`.
   Fullness is **two sliders and a fraction box**: a numerator in twelfths (0…12) and
   a whole **multiplier** (−12…12, which steps over 0 — a zero fullness is not a useful
   stop). α = numerator × multiplier / 12, so it is always an exact number of twelfths:
   `6/12 × 3 = 3/2`, `4/12 × −3 = −1`. The reduced fraction is shown in a read-only box
   (`3/2`, `−1`) and is what the save file stores, never a decimal. α < 0 mirrors
   through the chord; α > 1 goes past the guide; the ends never move. A change to
   either slider **refits the pad's view** to the control points with a 40 px margin,
   and the fitted inset follows. On a base the mode and span rows are **hidden**, not
   greyed. The stroke/demo/clear paths re-enable the two. Check: the
   browser check ("a base can be chosen", "a chosen base draws its curve", "fullness
   stays live on a base curve", "fullness reshapes a base curve"). The first version refitted the samples with best fit and drew 1.96 px
   away from the classic curve — a base must be the curve, not a fit of it.
9. **Drawing replaces the base.** Starting a stroke, Demo or Clear empties the base
   select, so the control never claims a curve that is not on the pad. Check: read
   the handler; the select is emptied in all three paths.

10. **The width's widest point is named, not a number to guess.** A select offers
    *at the middle*, *at the beginning* and *at the end* (peak 0.5, 0.08, 0.92), and
    changing it changes the outline. Check: the browser check ("the width position
    changes the outline").
11. **The drawn chain is shown, and its joins are reported.** The teal path is the
    cubic chain itself, built with the Hermite construction so every join is G1; the
    readout prints the worst turn, `Δκ` and `Δκ′`, and says `joins G3 (exact)` only
    when both are zero (a quintic that is a degree-elevated cubic). A two-cubic G3
    solve is *not* used: `node scripts/g3_two_cubics.ts` measures it 0.0–3.6 million px
    off the sheet's bases. Check: the browser check ("the cubic chain is drawn as
    beziers", "the readout reports the join continuity") and the unit tests
    ("the drawn chain's joins are G1", "a cubic stored as a quintic is exact and G3").

12. **The join is a choice, and G3 is opt-in with its cost shown.** A select offers
    *G1 — tangents meet (stays on the curve)* and *G3 — curvature rate too (shows its
    cost)*. G3 selects the two-cubic pair from `g3JoinPair`, whatever the tolerance
    says, and the readout prints `joins G3 (moved N px)`; when the solve fails or moves
    the pair past 1000 px it falls back to the G1 pair and says
    `joins G1 (G3 not solvable here)`. Check: the browser check ("the G3 join reports
    its cost", "the G3 join redraws the chain"), and the table
    `node scripts/g3_two_cubics.ts`.

13. **The pad pans and zooms, and the drawing keeps its own units.** The wheel zooms
    between 0.4× and 8× about the pointer, shift-drag pans, and Fit returns to 1× at
    the origin; a `translate scale` on the drawing group is the only transform, and the
    pointer is mapped back through it before a stroke point is taken. Panning and
    zooming never change saved coordinates: those are model units, not screen pixels.
    Check: the browser check ("the wheel zooms in", "shift-drag pans", "Fit resets the
    view"), and drawing still works after a zoom.

14. **A second display shows the curve and its six points, fitted.** Below the pad —
    which keeps its own view and is what you pan and zoom — an inset (1024 × 260) draws
    the spine, the chain and the six rings, with a transform computed on every render
    from the bounding box of the control points plus an 18-unit margin. It zooms out as
    the drawing grows, so a point outside the pad's view is still visible there; the
    pad's pan and zoom never affect it. Check: the browser check ("the lower display
    fits the points", "marks all six points", "draws the curve").

15. **A third display shows the distilled curve — the simplest algorithm within half a
    pixel.** `simplifyCurve` fits Béziers of degree 1…4 by least squares, snaps them to
    whole px, and measures the worst **nearest-point** distance; the first within 0.5 px
    wins, and degree 5 (the curve itself) when none does. The panel draws the winner in
    the pad's own frame and view, so it is the same size and place as the original, and
    writes one plain-English sentence **below** the panel: "Distilled: a degree-2 curve —
    (70,166) (512,829) (954,166) — worst 0.47 px from the original. The same kind of
    shape, not a photo copy." Check: the browser check ("the distilled display
    measures its cost", "names its degree", "the parabola is read as a degree-2 curve")
    and the unit tests (quadratic → 2, line → 1, trefoil → 5, volute → 3 at 0.47 px).

16. **The distilled curve also prints a portable formula in small numbers.** Notation
    standard, everywhere on the page: a fraction is written `(numerator)/denominator`
    with the numerator in parentheses — `(x^2)/8`, `(3x)/2` — a whole coefficient is bare
    (`3x`), powers are ASCII (`x^2`, never a superscript), terms run from the highest
    power down, and the range is `0 <= x <= N` where N is the frame's width (12 for a
    wide shape, less for a tall one: the larger side is 12). Its control
    points are scaled so the larger side is 12 (the smaller follows the aspect), and when
    x always increases, y(x) is fitted as a polynomial of the same degree with
    coefficients as fractions — searched to a denominator of 1000 within 1e-4, then
    substituted and re-measured; `y = -(x^2)/8 + (3x)/2, 0 <= x <= 12`, then "control points, middle is a handle: (0,0) (6,9) (12,0)", then where that
    frame sits (`73.7 px per unit, from (70,166)`), then the formula's own worst error in
    units. The placement line is what lets another program rebuild the curve in the same
    place, not just the same shape. The polynomial is fitted to the **rounded points on
    the line**, not to the pixel curve, so a reader can check (6,8) — or (6,9) — against
    the formula and get the same number; the distance to the original stays in the
    distilled sentence. A curve that turns back
    in x prints both readings, on three lines: `B(t)` with the control points, then
    `x(t) = …` and `y(t) = …`, because the plot is in xy and t is only the parameter; the
    frame placement follows. A plain-English note at the foot of the page explains why two
    kinds of formula exist (a function where x increases, a parameter where it turns back).
    Check: the unit tests ("a parabola becomes y = -x^2/8 + 3x/2 on a 12-unit frame",
    "eleven twelfths reads as (4x)/3 - (x^2)/9", and the parametric test) and the browser check ("a portable
    formula is printed", "the formula carries its 12-unit points").

17. **The formula block is its own full-width box, below the desk, in smaller type.**
    `Distilled:` sentence, then the KaTeX rendering, then the plain ASCII in a `<pre>`
    for copying. The box spans the page's content width (the desk's width), the KaTeX
    font is 0.78em, the ASCII 0.72rem, and nothing overflows (`overflow-x: auto` on the
    KaTeX block, `pre-wrap` on the text). The rendered line must show `≤`, never the TeX
    source: `\quad` and `\le` survive the template literal as commands. Check: the
    browser check ("the formula is also drawn as HTML", "the rendered formula shows ≤,
    not TeX source") and the unit test asserting `\quad` in the LaTeX string.

18. **A curve can be re-expressed on the twelfths lattice of 1024.** `simplifyControl`
    snaps the six points to p/12 (no eighths, no tenths) and reports the worst distance;
    `scripts/simplify-quintic.ts "x,y …"` prints it, and the formula box prints the
    same line for the curve on the page (`in 1/12s of 1024: … · worst 20.23 px`). The operator's wild example reads
    `(10/12,7/12) …` at 23.43 px — simple numbers cost that much. Check: the unit test
    ("pad fractions … no eighths").

19. **The page is a desk like the others, and it is complete in its own right.** Four
    buttons under the controls — Demo stroke, Clear, Fit, Reset; Reset restores every
    control (12/12 fullness, times 1, widths 1 and 14, middle peak, G1, tolerance 0.050,
    rails and marks on) and refits. The JSON box offers Copy and **Download**
    (`q6-lab-draft.quintic.json`). The lede links the explainer, and the sandboxes hub
    links this page. Check: the browser check (Reset restores the three readouts; the
    download offers the draft file; the explainer link), and `check-pages /quintic-lab
    /sandbox`.

20. **The lab loads its own file back.** Load… reads a `curve-lab.quintic-lab/1` wrapper
    (or a bare `curve-lab.quintic/1` record), takes the first curve's one span, converts
    its six store-grid points back to pad px, and restores the view: widths, peak
    position, join, and the fullness fraction split back into twelfths × times. The
    curve's guide is recovered from the stored points by inverting the fullness blend
    (`G = (P − (1−α)L)/α`), so a loaded curve is editable exactly like a base. A file
    with more than one span is refused with a plain message in the status line, and the
    uid and name travel from the file into the next save. Check: the browser check
    ("the file loads", "restores the middle width", "restores the fullness") and the unit
    test for `splitFullness`.

21. **A drawing can be mirrored.** Seven kinds, in one **Mirror** select, each named by
    what it does to a point in quadrant 1 (operator, 2026-11-30: "a typical x axis mirror
    will put Quadrant 1 mirrored in Quadrant 2, and Quad 4 mirrored in Quadrant 3. The Z
    button would flip quad 1 to quad 3, and quad 4 to quad 2"):

    | mode | rule about the pivot | quadrant 1 goes to |
    | --- | --- | --- |
    | `right`, `left` | negate x | 2 |
    | `top`, `bottom` | negate y | 4 |
    | `z` | negate both (half turn) | 3 |
    | `s` | negate both, about the **other** end | 3 |
    | `diagonal` | flip across `y = −x` | 3; 2 and 4 stay put |

    **At the middle** pivots on the first point of the stroke, **at an end** on the last;
    `s` takes the end the method does not name, so `z` and `s` are the same turn about
    opposite pivots and the figure joins the other way round. The second half is drawn as
    part of the same stroke, so the reducer still makes **one** curve, and the copy's place
    in the polygon follows from whether the pivot is the stroke's first point (copy first)
    or not (copy last) — one rule, no per-mode branch.

    A mode change **recomposes the stroke at once**, so trying `z` on a drawing already on
    the pad shows the new figure without drawing again. A turn or a diagonal draws no axis
    line; the four edge mirrors draw theirs, and `diagonal` draws the 45° line.

    Only an **edge** mirror builds one whole quintic by inverting a half (`invertHalfToQuintic`
    assumes an edge), so the turns and the diagonal go through the ordinary reduction.
    Consequently the "halves are forced identical" average (`P_i ← (P_i + mirror(P_{5−i}))/2`)
    applies to the edge mirrors only; a turn is exact by construction instead. Reset returns
    the mirror to none but keeps the drawing. Check: `app/scripts/check-quintic-lab.mjs`
    (axis drawn for the edges, a 45° line for the diagonal, none for `z`/`s`; `z` reaches
    left of the first point and `s` right of the last on the same stroke; the shadow becomes
    the second half) and `tests/js/mirror-modes.test.ts` (the quadrant table, `mirrorAxis`
    at both ends, the diagonal flip is its own inverse and keeps lengths).
