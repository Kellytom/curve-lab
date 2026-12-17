# SPEC — turtle graphics as a variety-curve language

**Status, 2026-12-17 — proposed spec, not built.** This describes a turtle
language for writing variety curves as a short list of moves: straight runs,
circular arcs, shallow curves, sharp direction changes, and a required return
to the x-axis. The first design example is the operator's S-curve script with a
drop and recovery. The syntax and the worked example are here so the page,
parser, geometry and checks can be built against one description.

The operator's words:

> “make a new spec for a turtle graphics implementation of variety curves. so for
> example, interchangeable directions NSEW and E=0 degrees, N=90 degrees, so curve
> begins and ends on x axis... "begin/forward 1 unit E, arc up to 80 degrees 1
> unit, continue shallow curve left 2 units for s curve, continue 2 units shallow
> curve right, arc right to 0 degrees 2 units, sharp drop S 1 unit, continue
> shallow curve to around 280 degrees left 4 units, end with left arc to 0
> degrees"” (2026-12-17)

## 1 · Purpose

Let a curve be written as a readable turtle script rather than as a pair of
formula rows. The turtle carries a position and a heading. Each command moves
the turtle, turns it, or draws an arc; the resulting path is the curve. A path
always starts on the x-axis at the origin facing east (0°) and must finish on
the x-axis facing east (0°), so scripts describe curves that begin and end on a
common baseline.

The language is deterministic: the same script always makes the same path.
There is no random-number generator and no hidden snapping. The page will show
the script, the drawn path with its x-axis datum, a readout of the path and any
error, and a worked-example script.

## 2 · Directions, angles and pose

- **Model coordinates:** x right, y up, origin `(0, 0)`. Positive y is up in
  the model; the single y-flip happens at SVG output.
- **Heading** `θ` is an angle in degrees, reduced modulo 360. Degrees are signed
  rational numbers; negative turns are allowed but resolve to the same heading
  modulo 360.
- **Compass names and degrees are interchangeable synonyms:**

  | direction | degrees            | note                            |
  | --------- | ------------------ | ------------------------------- |
  | `E`       | `0°`               | east, along the positive x-axis |
  | `N`       | `90°`              | north, positive y               |
  | `W`       | `180°`             | west, negative x                |
  | `S`       | `270°` (or `-90°`) | south, negative y               |

  `forward 1 E` and `forward 1 0°` are the same move; `arc left to N 1` and
  `arc left to 90° 1` are the same arc. Case is ignored for keywords and
  compass names.
- **Turning:** `left` adds to the heading (counterclockwise in +y-up); `right`
  subtracts from it. Turning in place is allowed only at a declared corner or
  a sharp direction change; a turn with no movement marks the next segment as
  having a corner.
- **Turtle pose:** `{ x, y, heading }`. `begin` sets the default pose
  `(0, 0, 0° E)`, which is the origin on the x-axis. There is no automatic
  translation or rotation of a script at draw time.

## 3 · Command language

A script is one command per line, case-insensitive, with `#` starting a
comment and trailing whitespace ignored. A blank line is ignored. Numbers use
the same decimal-or-fraction reader as the other variety pages; lengths must be
positive.

### 3.1 `begin`

```text
begin
```

Starts a path at `(0, 0)` with heading `0° E`. No other command may appear
before `begin`. `begin` takes no arguments; a curve that needs a different
starting x position can be translated for display only, never by silently
moving the recorded pose.

### 3.2 `forward` (aliases `straight`, `drop`)

```text
forward <length> [<heading>]
```

Moves in a straight line for `<length>` units. If the optional `<heading>` is
given and differs from the current heading, the turtle turns in place by the
shortest signed angle to that heading (a crisp direction change) and then
moves; the corner angle is recorded in the readout. `<heading>` is any N/S/E/W
name or degree value. The phrase “sharp drop S 1 unit” is written
`forward 1 S` (or `drop 1 S`): from heading `0° E` the turtle turns right to
`S` (`270°`) and goes straight down 1 unit.

Examples:

```text
forward 1 E          # straight 1 unit east
forward 2 90°        # turn to north (if needed), then straight 2 units
drop 1 S             # alias: turn to south, straight 1 unit
```

### 3.3 `arc` (alias `curve`)

```text
arc left|right (to <heading> | by <angle> | shallow) <length>
curve left|right (to <heading> | by <angle> | shallow) <length>
```

Draws a circular arc starting tangent to the current heading:

- `left` means the heading increases (counterclockwise); `right` means it decreases.
- `to <heading>` is an absolute target heading. The turn is the positive angle in
  the named direction from the current heading to the target:
  - left turn `Δ = ((φ − θ) mod 360)` in `(0, 360)`;
  - right turn `Δ = ((θ − φ) mod 360)` in `(0, 360)`.
    A target equal to the current heading is an error unless a full 360° turn is
    explicitly written.
- `by <angle>` is that many degrees in the named direction.
- `shallow` is a named small-step shorthand: it turns by the configured shallow
  angle in the named direction. Proposed default is `15°`; this is a **CONFIRM**
  value in §10, not an invisible constant. The same word may describe the
  intended look in prose, but the parser only accepts the keyword form.
- `<length>` is the arc length along the curve in model units. It must be
  positive. The radius is derived from the turn and the length:
  `r = 180·L / (π·|Δ|)`. A zero-angle arc has no finite radius and is refused.
- The heading after the command is `θ + Δ` for left and `θ − Δ` for right,
  reduced modulo 360.

`arc` and `curve` are the same primitive; `curve` is the readable word for a
shallow or gently bending arc.

### 3.4 Closing arc: omitted length

The last arc before `end` may omit `<length>`:

```text
arc left to 0°
```

This is the **closing arc**. Its length (and radius) is solved so the arc ends
on the x-axis (`y = 0`) with the requested heading `0°`. For a signed turn
`s = +1` (left) or `-1` (right) from heading `θ` to target `φ`, the endpoint is

```text
p_end = p + s·r·(n(θ) − n(φ)),    where n(θ) = (−sin θ, cos θ)
```

so its y-coordinate is `y_end = y + s·r·(cos θ − cos φ)`. Setting `y_end = 0`
gives

```text
r = −y / (s·(cos θ − cos φ)).
```

The solver accepts the arc only when the denominator is nonzero and `r > 0`;
otherwise it reports that the closing arc cannot land on the x-axis from this
pose. The derived length is `L = r·|Δ|·π/180`. Omitting `<length>` is legal only
on the last arc before `end`; elsewhere it is an error. If an explicit length
is supplied on the final arc, the script author is responsible for landing on
the x-axis and `end` will check it.

### 3.5 `end`

```text
end
```

Ends the script and validates the closing condition:

- the current heading must be `0° E` (modulo 360);
- the current y-coordinate must be `0` (on the x-axis) within the current
  exact/sampled tolerance;
- `end` is required exactly once and must be the last command.

If both hold, the readout says `closed on x-axis` and gives the endpoint
`(x_end, 0)`. If not, the page does not silently translate or snap the path: it
reports `end off x-axis: heading …, baseline gap …` and marks the path unclosed.
`begin` and `end` are therefore the two ends of every valid variety-curve turtle
script.

## 4 · Worked example — the S-curve with a drop and return

The operator's example, normalised to the grammar. The shallow angle is the
proposed default `15°` (see §10); changing it changes the closing radius, and
the solver still finds the final arc.

```text
begin                                # (0, 0), heading 0° E
forward 1 E                          # straight 1 unit east along the x-axis
arc left to 80° 1                    # arc length 1, heading 80°
curve left shallow 2                 # S-curve first half: left 15° over length 2
curve right shallow 2                # S-curve second half: right 15° back to 80°
arc right to 0° 2                    # arc length 2, heading back to 0° E
forward 1 S                          # sharp drop: corner to S (270°), straight 1 down
curve left to 280° 4                 # shallow left from S to 280°, length 4
arc left to 0°                       # closing arc: length solved so endpoint y = 0
end                                  # requires heading 0° E and y = 0
```

Expected structural readout for this script:

- starts at `(0, 0)` heading `0° E`, starts on the x-axis;
- straight runs: `forward 1 E` and the `forward 1 S` drop;
- arcs/curves: the 80° arc, two 15° S-curve halves, the 80° return arc, the
  10° shallow recovery to 280°, and the closing 80° left arc;
- one sharp corner at the drop (`E → S`, a right 90° turn);
- final heading `0° E` and **closed on the x-axis** at `(x_end, 0)` when the
  closing arc solver succeeds;
- total path length is the sum of the straight lengths and arc lengths, with
  the solved closing length named separately in the readout.

The figure is drawn with the x-axis datum as a labelled horizontal line, the
origin marked, the start and end points marked, and the curve as a smooth
monoline path. Rules for figure labels, half-inch margins and one output y-flip
are inherited from the page rules in §6.

## 5 · Geometry, errors and exactness

### 5.1 Geometry

For a straight move of length `L` at heading `θ`:

```text
p' = p + L·(cos θ, sin θ)
```

For an arc with signed turn `Δ` degrees (positive left, negative right) and
arc length `L`:

```text
r = 180·L / (π·|Δ|)
center = p + sign(Δ)·r·n(θ),   n(θ) = (−sin θ, cos θ)
p' = p + sign(Δ)·r·(n(θ) − n(θ + Δ))
θ' = θ + Δ
```

Every primitive records its start pose, end pose, signed turn and length; an
arc also records its centre and radius, and a corner records its signed turn
angle. The total path is the ordered list of primitives.

### 5.2 Errors and refusals

Errors are reported with the line number and the offending token. The path
is not drawn from a partially invalid script. At minimum these are refused:

- no `begin`, duplicate `begin`, or any command before `begin`;
- unknown command, direction, or missing/extra argument;
- a heading value that cannot be read as a rational number of degrees or a
  compass name;
- zero or negative length;
- an arc with zero turn (for example `arc left to 0°` while already at `0°`);
- an omitted length on any arc that is not the last arc before `end`;
- a closing arc with no positive-radius solution to the x-axis;
- no `end`, duplicate `end`, or a command after `end`;
- `end` with heading not `0° E` or y not on the x-axis.

A closing failure is an error, not a tiny shift: the page shows the gap and
leaves the path unclosed.

### 5.3 Exact and sampled tiers

The project rule is to say what is exact. The turtle language has two tiers:

- **Exact tier (cardinal arithmetic):** compass headings `E/N/S/W`, straight
  runs with rational lengths, and cardinal headings carry exact rational
  coordinates using the table `(cos 0, sin 0) = (1, 0)`,
  `(cos 90, sin 90) = (0, 1)`, etc. No `sin`/`cos` call is used for these.
- **Sampled tier (general degrees and arc lengths):** a non-cardinal heading
  (for example `80°`, `280°`, `15°`) or a circular arc specified by an arc
  length `L` uses `π` in its radius and trigonometric evaluation of its
  coordinates. Even a 90° arc with arc length `L` has radius `2L/π`, so an arc
  of given length is **sampled**, not an exact lattice curve. Such a figure is
  labelled `sampled` in the readout and on the figure; no exact grid or
  lattice claim is made.

If an exact arc mode is wanted later, it should add a `radius <r>` form with a
rational radius and a rational-circle turn (a quarter turn or a p-triple turn)
so the centres and endpoints stay exact rationals; its arc length is then an
approximate π readout. That extra mode is an open decision (§10), not part of
the first build.

No `cos`/`sin` of a general angle may enter an exact path. The parser and unit
tests must keep the cardinal table separate from the sampled evaluator.

## 6 · Inherited page invariants

When the page is built it inherits the active project rules:

- **Half-inch margin** from `app/public/vendor/app-shell.css` on every side at
  every type size; the page declares no margin of its own. The header carries
  the A− / 100% / A+ controls and the page check waits for them.
- **Positive y up** in model space; one SVG flip at output; directions and
  headings follow the main-coordinate convention.
- **Page carries no rules:** the parser, geometry and SVG writer live in
  `app/src/lib/`, the page wiring in `app/src/scripts/`; the page imports one
  script. New code is TypeScript.
- **Figures label themselves:** number/title inside the figure, x and y axis
  labels with units, the baseline datum named, start/end marks in a legend,
  key coordinates printed, and a clear `sampled` note when the sampled tier is
  used.
- **One output flip:** model points are computed with +y up; the SVG writer
  flips y once.
- **No random number generator:** any variety comes from commands, deterministic
  choices or rational parameters.
- **No silent corrections:** a failed close, unknown command or impossible arc
  is reported with its line number; no automatic snapping or invisible shift.

## 7 · Proposed modules and coupling

Working names for the first build (route name is a **CONFIRM** decision in §10):

| piece              | proposed path                                  | role                                                                                                  |
| ------------------ | ---------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| clean spec         | `state/SPEC-variety-turtle-int.md`             | this file                                                                                             |
| fault register     | `state/PROBLEMS-variety-turtle-int.md`         | created with the build                                                                                |
| grammar and parser | `app/src/lib/turtle-commands.ts`               | tokenise lines, parse commands, line-number errors, normalise NSEW/degrees                            |
| geometry           | `app/src/lib/turtle-path.ts`                   | pose state, straight/arc/closing-arc primitives, exact cardinal tier and sampled evaluator, end check |
| SVG writer         | `app/src/lib/turtle-svg.ts`                    | draw x-axis datum, path, start/end marks, labels, readout strip                                       |
| page               | `app/src/pages/variety-turtle.astro`           | script editor, example preset, figure, readout, error list                                            |
| desk wiring        | `app/src/scripts/variety-turtle-desk.ts`       | input change → parse/build/SVG, no rules in the page                                                  |
| unit test          | `tests/js/turtle-path.test.ts`                 | grammar, NSEW equivalence, geometry, closing solver, refusals, exact/sampled labels                   |
| browser check      | `app/scripts/check-variety-turtle.mjs`         | edit the example script, redraw, readout, error display                                               |
| page check         | `app/scripts/check-pages.mjs /variety-turtle/` | shell invariants                                                                                      |

**Loose couplings.** The turtle modules share `exact-rational.ts` for rational
lengths/angles and `svg.ts` for path writing, and do not import the vine or
outlier page modules. The page links loosely to `/variety-curves/`,
`/variety-vine/`, `/vine/`, `/exp/`, `/plates/` and does not share page state
with them. If turtle scripts later become saved studies, they will follow the
same loose database rule as variety studies: a `study-variety-turtle-*` row in
the `Study` table with page `/variety-turtle/` and a matching `data-study-uid`;
no curve foreign key is needed. When implemented, add the new spec, check and
test paths to `state/repo-status.json` as an active area; until then the route
does not exist and the activity registry is unchanged.

## 8 · What the page will show

1. **Header:** title “Variety turtle” and the shared shell/nav.
2. **Script panel:** a multiline text script (the worked example prefilled),
   a button `draw script`, a `reset to example` button, and a short command
   legend showing `N=90°`, `S=270°`, `E=0°`, `W=180°`, `left`/`right`,
   `forward`/`drop`, `arc`/`curve`, `begin`, `end`.
3. **Figure panel:** the path on a white ground with the x-axis datum, labelled
   axes, origin, start/end marks and figure title; sampled tier carries a
   visible “sampled” note.
4. **Readout:** final pose, `closed on x-axis` or the baseline gap, counts of
   straights/arcs/corners, total length (with solved closing arc named), bounds,
   exact/sampled tier, and any error lines with line numbers.
5. **Worked-example note:** the operator's example wording with the normalised
   script and the proposed `15°` shallow default marked as a decision.

## 9 · Checks to add with the build

- `tests/js/turtle-path.test.ts`:
  - `E = 0°`, `N = 90°`, `W = 180°`, `S = 270°` parse to one heading set;
  - `begin` gives `(0, 0, 0°)`; `forward 1 E` ends at `(1, 0)` heading `0°`;
  - a cardinal quarter-turn arc uses the cardinal exact table when tested in
    cardinal mode, while a non-cardinal degrees/arc-length path is labelled
    `sampled`;
  - left/right arcs meet the stated endpoint heading and preserve length;
  - the closing-arc formula solves `y_end = 0` for the worked example, refuses
    a pose with no positive-radius solution, and is allowed only on the final
    arc;
  - `end` accepts only heading `0° E` and y on the x-axis, and reports the
    baseline gap otherwise; unknown commands, zero/negative lengths, zero-turn
    arcs, duplicate `begin`/`end` and trailing commands are refused with line
    numbers;
  - no `Math.random`, no non-cardinal `sin`/`cos` on the exact cardinal path.
- `node app/scripts/check-variety-turtle.mjs`: loads the page, draws the example,
  checks the x-axis datum, start/end marks, readout text, edits a command and
  sees the figure change, enters a bad command and sees a line-numbered error
  with no broken SVG; checks the resource has no page errors.
- `node app/scripts/check-pages.mjs /variety-turtle/`: half-inch margin, one
  header, one main, draft mark, no self-link, A−/100%/A+ controls.
- `node --test tests/js/turtle-path.test.ts` and `node
  app/scripts/check-variety-turtle.mjs` are the finish-line checks for the
  build; add `state/SPEC-variety-turtle-int.md`/its check to
  `state/repo-status.json` in that commit.

## 10 · Open decisions and CONFIRM list

1. **Route/page name:** working name `/variety-turtle/` — confirm or choose a
   shorter name.
2. **Shallow default angle:** the spec uses `15°` for the word `shallow` in the
   worked example. Confirm the default (and whether it is a page control).
3. **Arc length versus radius:** the first build treats `<length>` as arc length
   in model units (hence sampled for arcs). Should an exact `radius <r>` form be
   added in the same build, or kept as a later exact tier?
4. **Closing arc form:** the spec lets the last `arc ... to 0°` omit its length
   and solves it to hit y=0. Confirm whether the operator prefers that automatic
   solver or always gives the final length and lets `end` validate it.
5. **Strictness of `end`:** confirm that a path that misses the x-axis or ends
   at another heading is an error with a reported gap, never silently shifted.
6. **Sharp corners:** the spec treats `forward <length> <heading>` (and `drop`)
   as an in-place corner followed by a straight run, recorded and shown in the
   readout. Confirm that a sharp drop is allowed this way, or whether the drop
   should be its own primitive with a declared corner mark.
7. **Command aliases:** confirm the names `forward`/`straight`/`drop`,
   `arc`/`curve`, `left`/`right`, `to`/`by`/`shallow`, `begin`, `end`, and that
   comments use `#`.
8. **Input shape:** one command per line in a text box (with optional saved
   JSON later) versus structured controls per primitive. The spec assumes the
   text script first, because the operator's example is a sentence sequence.
9. **Outlier sides:** should a turtle path automatically get the 2 pt main /
   1 pt outlier-side treatment by varying one command's length or angle ± a
   small step, or stay a plain 2 pt monoline until a later spec?
10. **Storage and coupling:** whether scripts are typed only on the page or
    saved as `Study` rows `study-variety-turtle-*` under `/variety-turtle/`.
    Until built there is no database change and no row in the active registry;
    when built the page joins `state/repo-status.json` as active.
