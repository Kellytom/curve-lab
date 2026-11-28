/**
 * Properties, not examples — the geometry tested the way maths is tested.
 *
 *   node --test tests/js/geometry-properties.test.ts
 *
 * `fast-check` generates hundreds of random curves and checks the invariants that
 * must hold for *every* one. Example-based tests pin the cases we thought of; these
 * pin the ones we did not.
 */
import { describe, test } from "node:test";
import assert from "node:assert/strict";
import fc from "fast-check";
import {
  chainError,
  cubicThrough,
  quinticAt,
  splitQuintic,
  type Point,
} from "../../scripts/lib/quintic-geometry.ts";

const curve = fc
  .array(fc.integer({ min: -500, max: 500 }), { minLength: 2, maxLength: 2 })
  .map((p) => p as Point);
const curveOf6 = fc.array(curve, { minLength: 6, maxLength: 6 }).filter((pts) => {
  // A degenerate control polygon has no meaningful tangent; skip the all-identical case.
  const [p0] = pts;
  return pts.some((p) => p[0] !== p0[0] || p[1] !== p0[1]);
});

describe("quintic geometry properties", () => {
  test("a split never moves an endpoint", () => {
    fc.assert(
      fc.property(curveOf6, fc.double({ min: 0.01, max: 0.99, noNaN: true }), (points, t) => {
        const [left, right] = splitQuintic(points, t);
        const near = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-9;
        assert.ok(near(left[0], points[0]), "left piece starts at P0");
        assert.ok(near(left[5], right[0]), "the two pieces meet");
        assert.ok(near(right[5], points[5]), "right piece ends at P5");
      }),
      { numRuns: 200 },
    );
  });

  test("a split evaluates to the same curve", () => {
    fc.assert(
      fc.property(
        curveOf6,
        fc.double({ min: 0.01, max: 0.99, noNaN: true }),
        fc.double({ min: 0, max: 1, noNaN: true }),
        (points, t, u) => {
          const [left] = splitQuintic(points, t);
          const viaPiece = quinticAt(left, u);
          const direct = quinticAt(points, u * t);
          assert.ok(Math.hypot(viaPiece[0] - direct[0], viaPiece[1] - direct[1]) < 1e-7);
        },
      ),
      { numRuns: 200 },
    );
  });

  test("a cubic is reproduced exactly by the four-station cubic", () => {
    fc.assert(
      fc.property(fc.array(curve, { minLength: 4, maxLength: 4 }), (c) => {
        // evaluate a cubic in Bernstein form, then rebuild it with the same rule
        const at = (t: number): Point => {
          const u = 1 - t;
          const w = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
          return [c.reduce((n, p, i) => n + w[i] * p[0], 0), c.reduce((n, p, i) => n + w[i] * p[1], 0)];
        };
        const built = cubicThrough(at);
        for (const t of [0, 0.25, 0.5, 0.75, 1]) {
          const a = at(t);
          const u = 1 - t;
          const w = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
          const b: Point = [
            built.reduce((n, p, i) => n + w[i] * p[0], 0),
            built.reduce((n, p, i) => n + w[i] * p[1], 0),
          ];
          assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-6, `cubic at ${t}`);
        }
      }),
      { numRuns: 100 },
    );
  });

  test("more spans never fit worse", () => {
    fc.assert(
      fc.property(curveOf6, (points) => {
        const six = chainError(points, 6);
        const twelve = chainError(points, 12);
        assert.ok(twelve <= six + 1e-9, `12 spans (${twelve}) beat 6 (${six})`);
      }),
      { numRuns: 100 },
    );
  });

  test("evaluating at the ends gives the control points", () => {
    fc.assert(
      fc.property(curveOf6, (points) => {
        const a = quinticAt(points, 0);
        const b = quinticAt(points, 1);
        const near = (p: Point, q: Point) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 1e-9;
        assert.ok(near(a, points[0]));
        assert.ok(near(b, points[5]));
      }),
      { numRuns: 200 },
    );
  });
});
