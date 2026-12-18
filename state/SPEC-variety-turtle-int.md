# SPEC — turtle-authored high-level curves and companion sides

**Status, 2026-12-17 — built and live at `/variety-turtle/`, with the branching
and chaos moves and the 47-card family gallery with color coding added.** The page, parser,
rational-circle geometry, companion sides, database model/API and checks exist.
The `branch`, `diverge`, `fork` and `spiral` moves are documented in §4.8 and
the gallery in §8.4; `scripts/register_turtle_gallery.mjs --write` registers the
twenty-three gallery records. Geometry uses exact rational fractions from the existing
`rationalCircleDirections` table, never `Math.sin`/`cos`/`tan`; requested degree
labels are approximate readouts. All decisions in §11 are confirmed: radius
presets `5, 10, 15, …`, translated shallow default `15°`, `gentle` keyword from
the rational `7-24-25` turn, closing arc `on x-axis`, corners as internal events,
fitted-variety-formula companion sides (left/right width variables) with show/hide side buttons; formula-side crossings are counted readouts rather than problems, and there are no serif tails at the entry or end. Database rows are in
`app/prisma/schema.prisma` `TurtleCurve`, served by `/api/turtle-curves/`.

## 1 · Purpose and the high-level curve

The main essential goal is to fit one actual catastrophe/chaos formula over the whole path for each example.

The operator wants to describe a curve in a sentence or two, then see readable
turtle code they can edit line by line to fine-tune it. That code is the
**high-level curve description** for the whole path — for example a catastrophic
profile with a sudden drop and recovery — and the renderer calculates the
companion curves on either side from that one whole-path curve.

The operator's words:

> “the reason we are doing this is so we can define one high level curve over
> the whole path (catastrophic for example) and then calculate the companion
> curves on either side... it is not just turtle graphics. 2) corners are not an
> indication of the end of the "curve". 3) i would expect that i would give you
> a sentence or two and you would translate it into turtle code i could
> understand, like "begin
> forward 1 E
> arc left to 80° radius 1
> curve left by 15° radius 2
> curve right by 15° radius 2
> arc right to 0° radius 2
> turn right to S
> forward 1
> curve left to 280° radius 4
> arc left to 0° on x-axis
> end " which would be stored in the database and available as json. then it
> could be edited with line numbers to adjust or fine tune.... lets predefine
> the radii as 5 10 15 etc. to stay on the integer lattice, and so moves NSEW
> would generally be 5 10 etc. however the movements and adjustments are more
> fluid. For example the gentle s curves N or gentle left curve south are hard
> to define ahead of time... the turtle commands can be fixed or more open to
> interpretation as long as they produce the same figure each time...” (2026-12-17)

**A high-level curve** is one object over the entire path:

- it has one start, one end, one origin and one parameterisation by arc length
  along the whole path;
- it is made of ordered primitives (straight runs, circular arcs, turns);
- a **corner** is an internal event of the high-level curve — a tangent break or
  sharp direction change — not the end of the curve and not a split into
  separate curves;
- the companion curves are generated from this whole object, so they run the
  full length from the first point to the last point, including across corners;
- a `family` label such as `catastrophic` (or `two-phase drop`, `rational`,
  `free-turtle`, …) and its parameters sit on the high-level curve object so the
  formula and the companion law can be applied over the whole path. The family
  is metadata and may supply parameters; the turtle commands remain the
  readable whole-path description.

The first build does not need to support every family; it needs the data model
and companion contract to be general. A plain turtle path has the family
`free-turtle`; a later family such as `catastrophic` can supply its own
whole-path formula and companion law without changing the editor, parser or
database shape.

## 2 · Two layers: high-level curve and companion curves

| layer                | what it is                                                                                                         | drawing                             |
| -------------------- | ------------------------------------------------------------------------------------------------------------------ | ----------------------------------- |
| **high-level curve** | one whole-path path from the line-numbered turtle code, with optional family/parameters and internal corner events | main curve, thicker (proposed 2 pt) |
| **companion curves** | the left and right side curves computed from the high-level curve by a declared companion law                      | two thinner curves (proposed 1 pt)  |

The companion law is a named object on the record, not hidden page logic. It
computes both lines from the complete high-level curve, not segment by segment:

- **`formula-variant`** (preferred when the family has a formula): evaluate the
  same family formula with a small left/right variation of its parameters, as
  in the existing variety outlier sides.
- **`variety-formula`** (built): fit one actual catastrophe/chaos formula over the
  whole path (see `state/SPEC-variety-solver-int.md`), draw the fitted formula
  in grey behind the main curve, and evaluate that same formula with parameter
  variation for the left and right sides. `leftWidth` and `rightWidth` are
  independent model-unit widths; the separation is solved so the average
  distance from the grey fit equals the width while the shape difference and
  variation along the curve come from the formula parameters.
- **`none`** draws the high-level curve alone for debugging.

Companion curves are checked against the high-level curve and against each
other for intersections. The build counts those crossings for the readout;
formula sides are not exact offsets, so crossings are not problems and draw no
red markers. Every family or companion law must be deterministic and versioned
so the same record produces the same figure.

## 3 · Directions, angles, pose and the radius vocabulary

- **Model coordinates:** x right, y up; positive y is up in the model and the
  single SVG flip happens at output. Origin `(0, 0)` is on the x-axis.
- **Heading:** degrees, signed rationals, reduced modulo 360.
  `E = 0°`, `N = 90°`, `W = 180°`, `S = 270°` (equivalently `-90°`) are
  interchangeable synonyms with numeric headings. `left` adds to the heading
  (counterclockwise); `right` subtracts.
- **Pose:** `{ x, y, heading }`. `begin` sets `(0, 0, 0° E)`, the origin on the
  x-axis. No automatic translation or rotation; a display can centre or scale
  the figure but prints the true pose.
- **Predefined radius and length vocabulary.** To keep the ordinary path on
  the integer lattice, radii are chosen from the preset series
  `5, 10, 15, 20, 25, …` and NSEW straight moves are generally multiples of `5`.
  The editor offers those presets and also accepts positive rational values for
  fluid adjustment; a non-preset value is shown as `fluid` in the readout. The
  worked example uses the preset lattice values directly (`forward 5 E`, `arc
  left to 80° radius 5`, `curve ... radius 10`, `... radius 20`); the page’s
  lattice button can scale the current script ×5 again for a larger sheet.
- **Exact turns and rational-circle turns.** `0°/90°/180°/270°` turns are exact
  cardinal turns. For gentle or shallow exact turns, the module uses rational
  circle directions from Pythagorean triples: a `3-4-5` turn is `36.87°`
  (cos `4/5`, sin `3/5`), a `7-24-25` turn is `16.26°` (cos `24/25`, sin
  `7/25`), etc. With a rational radius whose denominator divides the triple’s
  hypotenuse (or radius from the preset series when it is a multiple), the
  centre, endpoints and radial vectors remain exact rational/integer points.
  The turn table is a named, versioned table — for example
  `quarter = 90°`, `gentle = 16.26° (7-24-25)`, `mild = 36.87° (3-4-5)` — and
  the operator confirms its values in §11.
- **Open phrases become fixed records.** Words like `gentle`, `shallow`,
  `around`, `up to` are not geometry by themselves. The translator resolves
  them through the named defaults/table and writes explicit headings and
  radii into the turtle lines. The original sentence is kept beside the
  resolved code; the record is deterministic. Re-running the same sentence and
  version produces the same figure; editing a resolved line edits the record.

## 4 · Command language

One command per line, case-insensitive, `#` starts a comment, blank lines are
ignored. Every source line has a stable 1-based line number in the editor and
JSON. Lengths, radii, angles and coordinates are positive rationals or signed
rationals as appropriate; `begin` and `end` take no arguments.

### 4.1 `begin`

```text
begin
```

Sets `(0, 0, 0° E)`. Required exactly once, first. The path begins on the
x-axis with tangent east.

### 4.2 `forward` (aliases `straight`, `drop`)

```text
forward <length> [<heading>]
```

Moves straight for `<length>` units. If the optional `<heading>` differs from
the current heading, the turtle turns in place to that heading by the shortest
signed angle and then moves; the resulting corner is recorded as an internal
event of the high-level curve. `forward 1 S` or `drop 1 S` is a sharp drop from
east to south; it is still part of the same curve (§2). NSEW lengths are
generally multiples of 5, including the worked example; fluid rational
lengths are accepted.

### 4.3 `turn`

```text
turn left|right (to <heading> | by <angle>)
```

Changes the heading in place with no movement. A non-zero turn followed by
motion is a corner event on the curve; a turn before an arc sets the tangent at
the arc’s start. A `to <heading>` target must resolve to a positive turn in the
named direction; a target equal to the current heading is an error unless a
full `360°` is written. `turn` does not create a separate curve.

### 4.4 `arc` (alias `curve`)

```text
arc left|right (to <heading> | by <angle> | shallow | gentle) radius <r>
curve left|right (to <heading> | by <angle> | shallow | gentle) radius <r>
```

Draws a circular arc starting tangent to the current heading:

- `left` increases the heading; `right` decreases it.
- `to <heading>` is an absolute target: left turn
  `Δ = ((φ − θ) mod 360)` in `(0, 360)`, right turn
  `Δ = ((θ − φ) mod 360)` in `(0, 360)`. A target equal to the current heading
  is an error unless a full `360°` turn is written.
- `by <angle>` is that signed magnitude in the named direction.
- `shallow` and `gentle` are named turn-table words resolved to explicit angles
  (proposed `gentle = 16.26°` from the 7-24-25 triple, `shallow` a named alias
  of the same table entry unless the operator sets a separate value; §11).
  The resolved angle is written into the record so the same phrase always
  draws the same figure.
- `radius <r>` is the circle radius in model units. `r` must be positive; `r`
  zero or negative is refused. The preset series is `5, 10, 15, 20, 25, …`;
  rational fluid values are accepted and labelled.
- `arc` and `curve` are the same primitive; `curve` is the readable word for a
  shallow/gentle arc. The arc’s arc length is a readout
  (`r · |Δ| · π/180`), not an input.

### 4.5 Closing arc on the x-axis

The final arc before `end` may name the closing constraint:

```text
arc left|right to 0° on x-axis
```

If `on x-axis` is present, the radius is solved so the arc ends with heading
`0° E` and `y = 0`. For signed turn `s = +1` (left) or `-1` (right) from
heading `θ` to `φ = 0°`, the endpoint is

```text
p_end = p + s·r·(n(θ) − n(φ)),   n(θ) = (−sin θ, cos θ)
y_end = y + s·r·(cos θ − cos 0°)
```

so `y_end = 0` gives

```text
r = −y / (s·(cos θ − 1)).
```

The arc is accepted only when the denominator is nonzero and `r > 0`; the
solved `r` and arc length are written into the readout. The constraint is only
legal on the final arc before `end`. An explicit radius on the final arc is
also legal; then `end` validates the landing. A final arc with neither radius
nor `on x-axis` is an error. No automatic endpoint shift or snap is allowed.

### 4.6 High-level gestures / macros

To keep sentences short without making the geometry ambiguous, a line may be a
**named gesture** that expands through a deterministic table into explicit
primitives. Examples of the intended vocabulary (values to confirm in §11):

```text
gentle s curve N radius 10      # expands to a left shallow arc then a right shallow arc, net heading N
gentle left curve S radius 15   # expands to a left shallow arc turning toward S
```

The record keeps both the gesture line the operator wrote and the expanded
primitive lines produced by the resolver, with a table version. Expansion is
pure and deterministic: same phrase, same table version, same commands and same
figure every time. The page can show the operator-facing line and the expanded
lines; saving stores both. No random choice or hidden heuristic may change an
expansion; changing the table version marks the record as needing re-resolve.

### 4.7 `end`

```text
end
```

Required exactly once, last. It validates that the current heading is `0° E`
(modulo 360) and the current y-coordinate is `0` on the x-axis within the
current tier’s tolerance. It reports `closed on x-axis` with `(x_end, 0)` or
`end off x-axis: heading …, baseline gap …`. It never silently shifts the path.
Corners inside the path are irrelevant to `end`: the whole high-level curve
may have many corners and still close once at the x-axis.

### 4.8 Branching and chaos moves (`branch`, `diverge`, `fork`, `spiral`, built 2026-12-17)

These commands supply the forking, divergence and looping shapes that the
variety methods need. All use exact rational lengths, radii, ratios and
rational circle directions from the same table as `arc`/`turn`; no `sin`/`cos`
and no random numbers. The opening message's `branch`, `diverge`, `fork` and
`spiral` words are the canonical names.

```text
branch <left|right> by <angle> forward <length> [radius <r>]
diverge <both|left|right> by <angle> forward <length> [radius <r>]
fork levels <n> angle <angle> length <length> ratio <r>
spiral <left|right> turns <n> radius <r> ratio <s>
```

- **`branch`** draws one side trace from the current pose without moving the
  main turtle heading or position. With `radius <r>` it starts tangent to the
  main heading and curves by `<angle>` with radius `<r>`; with `forward` it
  continues straight for `<length>` along the final heading (or, when there is
  no radius, turns at the fork point by `<angle>` and goes straight). Both can
  be given: a curved neck then a straight run.
- **`diverge`** is the same move for one side or `both`: `both` emits a left and
  a right trace from the current pose, the cusp/pitchfork fan.
- **`fork`** builds a binary bifurcation tree of `levels` generations from the
  current pose. Every edge turns left/right by `angle` from its parent heading,
  has length halved or scaled by `ratio` at each generation, and the main pose
  stays fixed. `ratio > 1` expands (crisis burst), `0 < ratio < 1` shrinks
  (period-doubling tree); `levels` is `1..6`. Alias: `bifurcate`.
- **`spiral`** moves the main turtle through `turns × 4` quarter-turn arcs of
  radius `r`, multiplying the radius by `ratio` after each quarter: `ratio < 1`
  shrinks inward (Shilnikov spiral loop), `ratio > 1` expands outward (torus
  wave). It is a main-trace movement, not a side branch.
- Side primitives carry a stable `branch` id in `HighLevelCurve.primitives`.
  The SVG draws them in the same 2 pt main group as separate subpaths
  (`data-role="turtle-branch-path"`); the main trace, companions, solver fit and
  analysis use main primitives only. Selectable points on branch primitives are
  drawn but not movable (their reason says to edit the branch/diverge/fork
  command line); main-trace editing is unchanged. The lattice ×5 button scales
  branch `forward`, branch/spiral `radius` and fork `length`, leaving `angle`
  and `ratio` untouched.
- `branch`/`diverge`/`fork` do not move the closing pose, so `end` still checks
  the main trace on the x-axis. The `on x-axis` closing arc must remain the last
  arc before `end`, so a gallery script with a spiral closes with one solved arc
  after the spiral rather than another `on x-axis` arc mid-path.

## 5 · Worked example

The operator’s example is the reference script, written directly on the
5 / 10 / 20 preset lattice (`forward 5 E` and radii 5, 10, 20). The page’s
lattice button scales any current script ×5 again for a larger sheet.

```text
begin
forward 5 E
arc left to 80° radius 5
curve left by 15° radius 10
curve right by 15° radius 10
arc right to 0° radius 10
turn right to S
forward 5
curve left to 280° radius 20
arc left to 0° on x-axis
end
```

The high-level curve is one object with these events:

| line | command                        | role on the one high-level curve                                              |
| ---- | ------------------------------ | ----------------------------------------------------------------------------- |
| 1    | `begin`                        | pose `(0, 0, 0° E)`, on the x-axis                                            |
| 2    | `forward 5 E`                  | flat entry along the x-axis (is this a lead-in or part of the curve? see §11) |
| 3    | `arc left to 80° radius 5`     | rise; heading 0° → 80°                                                        |
| 4    | `curve left by 15° radius 10`  | S-curve first arm; heading 80° → 95°                                          |
| 5    | `curve right by 15° radius 10` | S-curve second arm; heading 95° → 80°                                         |
| 6    | `arc right to 0° radius 10`    | crest and fall; heading 80° → 0°                                              |
| 7    | `turn right to S`              | sharp direction event — internal corner, not a curve end                      |
| 8    | `forward 5`                    | vertical drop; heading 270°                                                   |
| 9    | `curve left to 280° radius 20` | gentle recovery; heading 270° → 280°                                          |
| 10   | `arc left to 0° on x-axis`     | closing arc; radius solved to land on y = 0 at 0°                             |
| 11   | `end`                          | validates heading 0° E and y = 0                                              |

The `gentle`/`shallow` table values are **CONFIRM** items in §11; the
arithmetic of the curve is independent of the chosen table entry as long as
the resolved angles/radii are written back.

Expected readout: start `(0, 0, 0°)`; one corner at the `E → S` turn; closing
heading `0° E`; baseline gap `0` when the closing solver succeeds; total path
length and solved closing radius/length printed; exact-lattice status printed
per primitive.

## 6 · Geometry, errors and exactness

### 6.1 Geometry

For a straight move `L` at heading `θ`:

```text
p' = p + L·(cos θ, sin θ)
```

For an arc with radius `r` and signed turn `Δ` degrees (positive left, negative
right):

```text
p' = p + sign(Δ)·r·(n(θ) − n(θ + Δ)),   n(θ) = (−sin θ, cos θ)
θ' = θ + Δ
arc length = r·|Δ|·π/180
```

Each primitive stores its start/end pose, radius, signed turn, arc length
readout, centre, and an `exact` or `sampled` tier flag. A corner is
`{ at, fromHeading, toHeading, turnDeg }` inside the high-level curve’s event
list and does not close or split the curve.

### 6.2 Error and refusal rules

Errors carry the 1-based line number and the offending token; an invalid script
draws nothing. Refused at minimum:

- no `begin`, duplicate `begin`, command before `begin`;
- no `end`, duplicate `end`, command after `end`;
- unknown command, direction, gesture, or missing/extra argument;
- non-positive or unreadable radius/length; a zero-angle arc;
- `on x-axis` on a non-final arc, or a closing arc with no positive-radius
  solution;
- a target heading equal to current heading without an explicit full `360°`;
- `end` with heading not `0° E` or y not on the x-axis;
- an unknown gesture/table version, or a gesture whose expansion fails.

### 6.3 Exactness tiers and the preset radii (built as rational-circle geometry)

- **All geometry is exact rational fractions.** No `Math.sin`/`cos`/`tan` is
  called for any coordinate. A requested degree value is resolved through the
  existing rational-circle direction table (`exact-sampling.ts`,
  `rationalCircleDirections`); its rational unit vector is exact and the degree
  label is marked approximate. `3-4-5` (`4/5, 3/5`) and `7-24-25` (`24/25,
  7/25`) turns are exact rational rotations; radius `5` for `3-4-5` and radius
  `25` for `7-24-25` give integer radial steps (`integer` tier). Other exact
  fractions are labelled `rational`.
- Radius steps `5, 10, 15, …` are the preset vocabulary; NSEW lengths are
  generally multiples of 5. The worked example uses `5, 10, 20` directly; the
  page's `apply lattice ×5` button scales moves and radii by 5 again.
- The page readout labels `integer` or `exact rational fractions`, and says
  `degree labels approximate` when a requested degree was resolved through the
  rational table.
- No general-angle coordinate computation uses trigonometry; path sampling for
  problem checking also draws from the rational direction table.

## 7 · Database record and JSON (built)

The turtle script and its resolved data live in the database as one record and
are available as JSON through `GET/POST/DELETE /api/turtle-curves/`. The
`TurtleCurve` model is in `app/prisma/schema.prisma` and pushed to SQLite. The
build also exposes `data-role` groups in the SVG for main curve, companion
sides, x-axis, start/end markers and (only when a real warning exists) problem
markers; the page's `show side curves` button toggles the side group without
rebuilding the script, and the problems button is hidden when there are none.

```prisma
model TurtleCurve {
  uid             String   @id
  name            String
  sourceSentence  String?  // the operator's sentence or two
  script          String   // canonical editable text, one command per line
  commands        String   // JSON: lines, parsed commands, resolved radii/angles, expanded macros
  highLevel       String   // JSON: family, parameters, phase/corners, start/end pose
  companions      String   // JSON: law, widths, left/right geometry, crossings
  status          String   @default("in-progress")
  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt
}
```

The JSON returned by the API (`/api/turtle-curves/`) has this shape; writing the
same rows to `data/turtle-curves.json` through the visible-record exporter is a
follow-up step, while the database rows and API JSON are live now.

```json
{
  "format": "curve-lab.turtle-curve/1",
  "uid": "study-variety-turtle-0001",
  "name": "S-curve with drop and recovery",
  "sourceSentence": "begin/forward 5 units E, arc up to 80 degrees ...",
  "script": "begin\nforward 5 E\n...",
  "lines": [
    {
      "line": 1,
      "text": "begin",
      "kind": "begin",
      "resolved": { "heading": "0", "x": "0", "y": "0" }
    },
    {
      "line": 10,
      "text": "arc left to 0° on x-axis",
      "kind": "arc",
      "resolved": { "turn": "80", "radius": "0.99", "tier": "sampled" }
    }
  ],
  "highLevel": {
    "family": "free-turtle",
    "parameters": {},
    "start": { "x": "0", "y": "0", "heading": "0" },
    "end": { "heading": "0", "y": "0", "closed": true },
    "corners": [{ "line": 7, "at": ["...", "..."], "turnDeg": "-90" }],
    "tier": "sampled"
  },
  "companions": {
    "law": "variety-formula",
    "familyId": "catastrophe-cliff",
    "formulaWithParams": "x = u; rise z = 1(3s² − 2s³), s = u/0.65, 0 ≤ u ≤ 0.65; crest z = 1, 0.65 ≤ u ≤ 0.65; fall x = 0.65 + 0.35t², z = 0 + 1(1 − t)², 0 ≤ t ≤ 1",
    "residual": 0.0736,
    "maxDropSlope": 105.8,
    "leftWidth": 0.5,
    "rightWidth": 0.5,
    "left": [],
    "right": [],
    "intersections": 0,
    "flagged": false
  },
  "errors": []
}
```

Line numbers are zero-based only in internal arrays; the editor and text use
1-based numbers. The canonical `script` is the editable source; parsed
`commands` and resolved geometry are derived and stored so the record is
readable without the TypeScript module. Editing a line re-parses and redraws;
the database row is updated with whole-record versioning. A line-level edit is
a replacement of that canonical line, not a change to the original sentence;
the original sentence remains attached as provenance.

## 8 · Page behaviour and inherited rules

1. **Sentence box:** the operator writes one or two sentences; a translate
   action fills the numbered turtle editor using the translator rules and
   shows the resolved table version.
2. **Numbered script editor:** line numbers visible, one command per line,
   comments allowed; inline errors point at line and column; buttons `draw`,
   `reset to example`, `apply lattice radii` (×5), `save`.
3. **Figure panel:** the high-level curve (2 pt main) and companion curves
   (1 pt sides) on white with the x-axis datum, axes, origin, start/end and
   corner marks, legend, figure number/title, and a visible `sampled` note when
   any primitive is sampled.
4. **Readout:** start/end pose, closed status and baseline gap, corner list,
   primitive count, radii/angles/tier per line, total path length and solved
   closing arc, companion law and crossing count, and any error list.
5. **Database list/JSON:** saved records listed by name/uid; open, copy JSON,
   or reload/restore line-numbered script; no silent overwrite of another
   record.

### 8.1 · Selectable curve points and element editing (built)

Four hollow points are drawn per primitive at fractions `1/4, 1/2, 3/4, 1`
(`turtle-edit.ts` `turtleEditPoints`); every point is clickable and selected
with a highlighted circle. The selected-point panel shows line, primitive,
role and coordinates, plus the elemental action inputs:

- **Arc/curve point:** radius (smaller = more curve), `more curve`/`less curve`
  buttons (×0.85 / ÷0.85), direction of travel (target heading in degrees), turn
  side left/right. Arrow keys: left/right turn target heading by ±2°, up/down
  make more/less curve.
- **Straight point:** length and direction of travel; arrow keys move the
  endpoint in x/y (1 model unit, Shift = 5; midpoint edits scale the endpoint
  delta by `1/fraction` so the selected point moves by the step).
- **Closing arc points** are shown but not movable: the `on x-axis` constraint
  solves their radius; the panel gives the reason.
- Every edit rewrites the corresponding numbered command line and re-renders;
  an edit that makes an invalid script is refused and the original script stays.
  The script text remains the editable source of truth.

### 8.2 · Reusable curve analysis (built)

The generic module `app/src/lib/path-analysis.ts` (spec
`state/SPEC-path-analysis-int.md`) takes points/polylines (Hershey strokes),
cubic/quadratic chains, mixed pieces and compound multi-stroke paths. The turtle
adapter `analyseTurtleCurve` flattens arcs by rational directions and returns
`analysis` on every valid `buildTurtle` result; the page readout and saved JSON
show method, length, chord/bend, area, crossings, turning, corners, curvature
and bounds. The module is independent of turtle/page layers and will take
Hershey tiny-line strokes directly as point arrays or compound paths.

Inherited invariants: half-inch viewport margin from the shared shell (no page
margin of its own), A− / 100% / A+ controls, positive y up with one SVG flip,
page carries no rules (parser/geometry/SVG in `app/src/lib/`, wiring in
`app/src/scripts/`), TypeScript for new code, no random-number generator, no
silent corrections, and figure labels readable at full width.

### 8.3 · Variety curve solver sides and grey fit (built)

`app/src/lib/variety-solver.ts` (spec `state/SPEC-variety-solver-int.md`) fits
one actual catastrophe/chaos formula over the whole high-level curve and returns
the grey fitted path plus left/right companion point sets. `buildTurtle` takes
`leftWidth` and `rightWidth` (default 0.5 each) and attaches `varietyFit` and
`variety-formula` companions; the SVG draws the grey fit behind the main curve
and the page has a `#turtle-fit-explanation` section directly below the figure
with the fitted formula, family, parameters, residual, steepest drop slope, a
plain-English explanation and both side formulas with parameters. The side panel
has separate left/right width inputs plus the compact fit readout. The example
fits the sharp-drop **catastrophe-cliff** family (smoothstep rise + vertical
tangent rational quadratic fall) with parameters `u₁ = u₂ = 0.65, peak = 1,
trough = 0`, residual 0.0736 and `maxDropSlope` 105.8.

### 8.4 · Archetype gallery (built 2026-12-17; corrected 2026-12-18)

`app/src/lib/turtle-gallery.ts` defines **47 cards in four family groups**
(`study-variety-turtle-0001` … `0044`, with `0023b`, `0023c`, `0023d` between):

- **Reference (`0001`)** — the worked S-curve record, full figure with companion sides and fitted formula.
- **Family 1 (`0002`–`0022`, 21 cards)** — one family. Each card shows **only the grey
  fitted variety curve** — the same kind of grey variety fit shown in 0001 — with its
  fitted formula printed below; the black turtle curve, branches, markers and companion
  sides are hidden. One shared family description appears once at the top of the group.
  `turtleSvg` accepts `showFit`, `showCompanions` and `showMain`; Family 1 uses
  `showFit: true, showCompanions: false, showMain: false`.
- **Family 2 (`0023` family, 4 cards: `0023`, `0023b`, `0023c`, `0023d`)** — the
  vertical-rise, rounded-crest, S-fall curve and three variations: `0023b` taller 10-unit
  wall with radius 10 rise, `0023c` radius 15 rise with 5-unit wall, `0023d` taller wall
  and radius 15 rise. Each card shows the **fitted grey variety curve and its
  complementary black turtle curve**, with its formula below; residuals `0.000342`,
  `0.0092`, `0.0123` and `0.0145`.
- **Edit copies (`0024`–`0044`, 21 cards)** — unchanged copies of `0002`–`0022`
  (`0002 → 0024` … `0022 → 0044`) appended at the end for later editing, with `copyOf`
  recorded and fresh `study-variety-turtle-0024..0044` uids. They preserve the full
  original view — black turtle curve, branches in the split pastel colors, grey variety
  fit and companion sides — plus the original method, caption and explanation. A binary
  branch split uses `#8ab8d9` / `#e7a977`; three or more directions cycle the five-color
  pastel palette `#8ab8d9`, `#e7a977`, `#9ccf9a`, `#c9b3df`, `#f0d58c`.

**§8.5 · Cusp geometry figures on `/variety-turtle/`.** The page carries a
`#cusp-geometry` section with three full-width figures from
`app/public/variety-turtle/cusp-3d-surface.svg`, `cusp-turning-edge-zoom.svg` and
`cusp-lower-sheet-zoom.svg`: the A3 cusp equilibrium surface, the zoom at the turning
edge (where the upper branch bends over), and the zoom at the lower-sheet landing. All
three are drawn with cubic Bézier chains (`C`), no `L`/`<line>`/`<polyline>` line
segments; auxiliary curves are at least 1 px and main curves at least 2 px.

The `convex-cliff` formula is simplified with the integer denominator
`Q(r) = 12 − 7r + 7r²` (the ×12 form of the rational conic weight `w = 17/24`): for
fitted `W = 1/3, u₁ = u₂ = 2/5, H = 1` it prints wall `x = 0, z = s/3`; rise
`x = 24τ²/Q(τ), z = (4 + 9τ − τ²)/Q(τ)`; crest point `z = 1` at `x = 2`; and
fall `x = (24 − 14t + 50t²)/Q(t), z = 12(1 − t)²/Q(t)`. This is one continuous
curve joined across three parameter ranges (wall `s`, rise `τ`, fall `t`), not a
single algebraic expression.

`/variety-turtle/` renders `#turtle-gallery` in four `<section
class="turtle-gallery-family">` groups with a shared description once per group,
pastel top border per family and a branch-color legend in the edit copies. Every card
has its formula in text below the curve, parameters/residual/drop-slope line and a
**load script** button. `scripts/register_turtle_gallery.mjs` registers all 47 cards as
`TurtleCurve` rows; rerun it with `--write` after editing.

## 9 · Proposed modules and coupling

| piece                         | proposed path                                             | role                                                                                                         |
| ----------------------------- | --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| spec                          | `state/SPEC-variety-turtle-int.md`                        | this file                                                                                                    |
| fault register                | `state/PROBLEMS-variety-turtle-int.md`                    | created with build                                                                                           |
| sentence→script translator    | `app/src/lib/turtle-translate.ts`                         | deterministic phrase rules → explicit commands with resolved table version                                   |
| parser/command table          | `app/src/lib/turtle-commands.ts`                          | line-numbered parser, NSEW/degrees, radius presets, gestures, errors                                         |
| geometry and high-level curve | `app/src/lib/turtle-path.ts`                              | pose, straight/arc/turn/branch/diverge/fork/spiral, rational-circle turn table, exact/sampled tiers, corners |
| archetype gallery             | `app/src/lib/turtle-gallery.ts`                           | 47 named method-inspired cards (0001–0044 with 0023b/c/d), captions, families and copy links                      |
| gallery registration          | `scripts/register_turtle_gallery.mjs`                     | writes all 47 gallery TurtleCurve rows and their payloads                                          |
| companions                    | `app/src/lib/turtle-companions.ts`                        | whole-path companion law(s), corner join, intersection check/flag                                            |
| JSON format/validator         | `app/src/lib/turtle-record.ts`                            | JSON serialise/validate, line numbers, table version, DB payload                                             |
| SVG/readout writer            | `app/src/lib/turtle-svg.ts`                               | datum, high-level curve and sides, labels, readout strip                                                     |
| page                          | `app/src/pages/variety-turtle.astro`                      | sentence + numbered editor + figure + readout + saved list                                                   |
| scripting                     | `app/src/scripts/variety-turtle-desk.ts`                  | wiring only; no rules                                                                                        |
| database                      | `app/prisma/schema.prisma` + migration                    | `TurtleCurve` table                                                                                          |
| export/API                    | `/api/turtle-curves/` route (data export follow-up)       | JSON save/load and list                                                                                      |
| point editor                  | `app/src/lib/turtle-edit.ts`                              | selectable curve points, arrow moves, line-rewriting radius/heading/side/length                              |
| reusable curve analysis       | `app/src/lib/path-analysis.ts`                            | generic points/cubics/mixed/compound shape analysis (`SPEC-path-analysis-int`)                               |
| tests                         | `tests/js/turtle.test.ts`, `tests/js/repo-status.test.ts` | parser, geometry, points/edit, path-analysis, companions, JSON, registry                                     |
| browser check                 | `app/scripts/check-variety-turtle.mjs`                    | edit lines, sentence translate, redraw, errors, save/load                                                    |
| page check                    | `app/scripts/check-pages.mjs /variety-turtle/`            | shell invariants                                                                                             |

**Loose coupling:** the turtle modules share `exact-rational.ts` and `svg.ts`
with the active app and do not import vine/profile page scripts. The page
links to `/variety-curves/`, `/variety-vine/`, `/vine/`, `/exp/` and `/plates/`
by URL. Saved scripts can carry a `study-variety-turtle-*` Study row like the
variety study rows, with no curve foreign key. Add the new area to
`state/repo-status.json` as active only when the page and checks exist; until
then the registry is unchanged and the route is not built.

## 10 · Checks to add with the build

- `tests/js/turtle-translate.test.ts`: the same sentence and table version
  produce identical commands; explicit phrase words (`gentle`, `around`,
  `shallow`) resolve to declared table values; ambiguous/unsupported phrases
  return a prompt instead of guessing.
- `tests/js/turtle-path.test.ts`: NSEW/degrees equivalence; `begin` pose;
  straight/arc endpoints; turn/corner events stay inside one high-level curve;
  radius preset and rational-circle exact arithmetic; sampled general degrees
  labelled; closing `on x-axis` solver formula, refusal and unique positive
  radius; all error cases with line numbers; no random calls in exact path.
- `tests/js/turtle-companions.test.ts`: both companion curves span the whole
  high-level curve including across a corner; corner join remains on one side
  curve; crossing count/flag/avoid matches the variety outlier contract;
  formula-variant law uses one family formula varied per side.
- `tests/js/turtle-record.test.ts`: JSON round-trip preserves script, line
  numbers, resolved commands, high-level curve and companion data; database
  payload validation refuses a bad uid or line; table/format version mismatch
  is reported and never silently rewrites.
- `node app/scripts/check-variety-turtle.mjs`: prefilled example draws main +
  companions, edit line 3 radius changes figure, corrupt line shows numbered
  error with no broken SVG, sentence box fills numbered code, save/load returns
  the same line text and JSON shape; page errors/resources clean.
- `node app/scripts/check-pages.mjs /variety-turtle/`: one header, one main,
  half-inch margin rendered at 3.125vw, draft mark, no self-link, A−/100%/A+
  controls.
- Branch/chaos moves and gallery guards (built): `tests/js/turtle.test.ts`
  parses and builds `branch`, `diverge`, `fork` and `spiral`; checks main trace
  unchanged, branch paths drawn, branch edit points non-movable, spiral four
  quarter arcs, lattice scaling and line-numbered parse errors; checks all 20
  gallery scripts parse/build closed with fits, distinct uids/methods, banned
  words absent and all four new moves exercised. The browser check counts 20
  gallery cards with SVGs/methods/fits, loads archetype 0007 (fork tree), sees
  branch paths and the load message, then resets to the worked example.
- Add the new spec, check and tests to `state/repo-status.json` in the build
  commit; add the turtle-curves table to the visible-record exporter when that
  follow-up is taken (the DB rows and API JSON are already live).

## 11 · Confirmed decisions (2026-12-17, "all else confirmed. go")

1. **Route/page name:** `/variety-turtle/`.
2. **Radius preset series and scale:** `5, 10, 15, 20, 25, …` for radii and
   NSEW moves; the worked example and gallery scripts are written directly on
   the 5 / 10 / 20 preset lattice (`forward 5 E`, `arc ... radius 5`), while the
   `apply lattice ×5` button can scale a script again; rational fluid values are
   allowed.
3. **Radius vs arc length:** radius is the input; arc length is a readout.
4. **Rational-circle turn table:** cardinal turns and exact rational-circle
   `3-4-5` / `7-24-25` turns; no sin/cos anywhere in the geometry.
5. **`gentle`/`shallow` defaults:** sentence translation writes `by 15°`; the
   `gentle` keyword uses the exact rational `7-24-25` turn; the resolved value
   is stored on the line and the table version is `turtle-tables/1`.
6. **Closing arc:** `arc left|right to 0° on x-axis` solves the positive radius
   and prints it; no automatic closing elsewhere.
7. **Corners:** `forward <heading>` and `turn` record internal corner events on
   the same high-level curve; the worked example's `turn right to S` is line 7.
8. **Companion law:** `variety-formula` over the whole path; grey fitted formula
   behind the main curve, sides from the same formula varied by separate
   `leftWidth` and `rightWidth` (default 0.5 each); crossings are counted in
   the readout and are not problems (no red markers).
9. **High-level families:** `free-turtle` is the first family label; the
   `family` slot is ready for `catastrophic` and others.
10. **Sentence translator and stored script:** original sentence provenance,
    canonical line-numbered script, deterministic table version; line edits
    replace the script line and re-render.
11. **Database/export scope:** `TurtleCurve` Prisma model and `/api/turtle-curves/`
    JSON record; uid namespace `study-variety-turtle-*` when no uid is supplied.
12. **Worked-example lead-in:** `forward 5 E` is kept in the high-level curve
    as the flat entry along the x-axis; the two serif-like tails at the entry
    and end were removed (operator, 2026-12-17).
13. **Show/hide controls and saved curves:** `hide side curves` / `show side
    curves`; the problems button/panel appear only when there is a real
    warning. A saved curve appears in the saved-curve dropdown and loads on
    selection so it can be modified and saved as a new record.
