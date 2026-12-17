# SPEC — reusable path and curve-shape analysis

**Built 2026-12-17.** A single pure module, `app/src/lib/path-analysis.ts`, measures
any 2D path the same way: Hershey-style strokes made of tiny lines, cubic or
quadratic Bézier chains, mixed ordered segments, and compound glyphs with
several separate strokes. It is independent of the turtle, variety and page
layers and has no DOM or SVG code.

## 1 · Inputs

```ts
type Point = [number, number]; // model coordinates, +y up
type CubicSpan = { p0: Point; c1: Point; c2: Point; p3: Point };

type PathPiece =
  | { kind: "points"; points: Point[] } // tiny lines / polyline
  | { kind: "line"; start: Point; end: Point }
  | { kind: "quadratic"; p0: Point; control: Point; p1: Point }
  | { kind: "cubic"; span: CubicSpan };

interface PathInput {
  label?: string;
  pieces?: PathPiece[]; // mixed ordered path
  points?: Point[]; // polyline shorthand (Hershey stroke)
  cubics?: CubicSpan[]; // cubic chain shorthand
  closed?: boolean; // explicit closure; equal ends also close
  sampled?: boolean; // caller already sampled arcs/curves
}
```

Convenience entry points:

- `analysePolyline(points, options)` — points/tiny lines, `method: "polyline"`.
- `analyseCubicChain(spans, options)` — cubic chain flattened at
  `samplesPerCurve` (default 24), `method: "sampled"`.
- `analyseSegments(pieces, options)` — ordered mixed lines/quadratics/cubics/
  point lists.
- `analysePath(input, options)` — one path from any of the above.
- `analyseCompound(paths, options)` — multiple paths/strokes (a Hershey glyph or
  a multi-stroke figure); analyses each path and aggregates.

Options: `samplesPerCurve` (default 24), `cornerThresholdDeg` (default 25),
`closed`, `label`, `sampled`.

## 2 · Measures returned per path

| field                                                          | meaning                                                                                                                               |
| -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `sourceKind`, `method`                                         | `polyline` \| `cubic-chain` \| `mixed`; `polyline` when the input is only straight samples, `sampled` once curves/arcs are flattened  |
| `pieceCount`, `pointCount`                                     | input pieces and flattened point count                                                                                                |
| `closed`, `closureGap`                                         | actual closure; gap between first and last point                                                                                      |
| `length`, `chord`, `bend`                                      | polyline length, end-to-end chord, length/chord (1 is straight)                                                                       |
| `bounds`                                                       | `minX, minY, maxX, maxY, width, height, diagonal`                                                                                     |
| `signedArea`, `area`, `areaIsClosed`                           | shoelace signed area (CCW positive), abs area, whether path actually closes; an open path's area uses the closing chord and is marked |
| `centroid`                                                     | polygon centroid (point average when area is zero)                                                                                    |
| `selfIntersections`, `selfIntersectionPoints`, `meetingPoints` | crossing **pairs** (the project's crossing definition), their points, distinct meeting places                                         |
| `totalTurningDeg`, `netTurningDeg`, `maxTurnDeg`, `corners`    | absolute and signed turning sums, largest single turn, count of vertices at or over the corner threshold                              |
| `curvatureMax`, `curvatureMedian`                              | dimensionless curvature × bounds diagonal; max is `null` past 1e6 (cusp guard)                                                        |
| `discontinuities`, `warnings`                                  | gaps between pieces; empty path and similar notes                                                                                     |

Compound result: `paths`, `pathCount`, `pieceCount`, `pointCount`, `closedPaths`,
overall `bounds`, `totalLength`, `totalArea` (sum of path areas),
`selfIntersections` (sum), `totalTurningDeg`, `method`, `warnings`.

## 3 · Method choices and invariants

- **One definition.** Crossings come from `crossings.ts` (`crossingHits`, crossing
  pairs, not places). Cubic evaluation uses `bezier.ts` (`cubicAt`). No second
  crossing counter or Bézier evaluator is created.
- **Flatten, then measure.** Curves are sampled into a polyline at a declared
  sample count and labelled `sampled`; polylines are `polyline`. The sample count
  is part of the request and lengths/areas are numeric approximations for curves.
- **Points are path vertices, not draws.** A Hershey font's tiny lines are just a
  points list; the analysis reports segment/piece counts and geometry without
  needing curves.
- **Closed paths.** Equal endpoints close automatically; an explicit `closed`
  appends the first point when needed so area, turning and self-crossings see the
  closing segment. A closure gap is still reported.
- **No random numbers, no page coupling.** The module takes numbers and returns
  numbers; it does not import turtle, variety, DOM or SVG modules.

## 4 · Turtle and Hershey coupling

- **Turtle curves:** `turtle-path.ts` provides `turtleCurvePieces(curve)` and
  `analyseTurtleCurve(curve, options)`; it converts lines to line pieces and arcs
  to rational-direction sampled point pieces, then calls `analyseSegments`.
  Every valid `buildTurtle` result carries `analysis`, shown in the page readout
  and saved in the JSON record. Arcs make the turtle analysis method `sampled`;
  a lines-only turtle curve is `polyline`.
- **Hershey fonts:** pass each glyph stroke as `{ points: strokePoints }` and all
  strokes of a glyph to `analyseCompound`. Each stroke is a `PathAnalysis`;
  bounds, total length, closed-stroke count and turning are aggregated. Future
  font code needs no curve format for tiny lines: a points array is the native
  input. No Hershey font data is added to the repo by this module.

## 5 · Guards

`tests/js/turtle.test.ts` covers:

- a square polyline (closed, length 8, area 4, 360° turning, 4 corners);
- a figure eight polyline (one crossing pair);
- a compound Hershey-like H glyph of three tiny-line strokes (3 paths, open
  strokes, bounds 6×10, total length 26, no crossings);
- four cubic spans forming a circle (sampled, area near π, length near 2π,
  turning near 360°);
- a mixed line + cubic path;
- the worked turtle example through `buildTurtle` returning `analysis` with
  finite length/area/bounds and the JSON record carrying it.

Web pages and the turtle spec reference the new module; `turtle-edit.ts` edits
selectable turtle points and rewrites numbered lines, and the Turtle page shows
the analysis readout.
