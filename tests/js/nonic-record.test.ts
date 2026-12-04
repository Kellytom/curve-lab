// The nonic desk's record rules, without a server and without a database.
//
// To the standard in state/DESK-STANDARD-int.md. Each test is one of the rules the
// save depends on: a name is a key, a uid is minted, the formula is exact in both
// forms, and a nonic is ten points and no fewer.

import test from "node:test";
import assert from "node:assert/strict";
import {
  DEGREE,
  formulaOf,
  middle,
  monomial,
  nextUid,
  planNonic,
  safeName,
  samplePath,
  toStore,
  wholeNumber,
  type Point,
} from "../../app/src/lib/nonic-record.ts";

// a plain nonic on the pad: ten whole pixels, y up
const POINTS: Point[] = [
  [662, 465],
  [212, 215],
  [812, 265],
  [312, 415],
  [262, 515],
  [762, 515],
  [712, 415],
  [212, 265],
  [812, 215],
  [362, 465],
];

/** A power-basis row at the rational t = p/q, exact: returns [numerator, denominator]. */
const at = (row: number[], p: number, q: number): [number, number] => {
  let n = 0;
  let d = 1;
  for (let k = row.length - 1; k >= 0; k -= 1) {
    n = n * p + row[k] * d * q;
    d *= q;
  }
  return [n, d];
};

/** The constant term of "x(t) = c …" as an exact fraction. */
const constantOf = (text: string): [number, number] => {
  const match = /x\(t\) =\s*([-−]?\d+(?:\/\d+)?)/.exec(text);
  assert.ok(match, `no constant term in ${text}`);
  const [n, d] = match[1].replace("−", "-").split("/");
  return [Number(n), Number(d || 1)];
};

test("a nonic is ten points and no fewer", () => {
  const plan = planNonic({
    points: POINTS.slice(0, 9),
    name: "x",
    baseUid: "c-0022",
    taken: new Map(),
    uids: new Set(),
  });
  assert.equal(plan.ok, false);
  assert.match((plan as { error: string }).error, /ten points/);
});

test("a point outside the pad is accepted, because a handle can be off it", () => {
  const points = POINTS.map((p) => [...p] as Point);
  points[3] = [1200, -40];
  const plan = planNonic({ points, name: "x", baseUid: "c-0022", taken: new Map(), uids: new Set() });
  assert.equal(plan.ok, true, "a handle past the pad edge is still a point");
});

test("a missing or absurd point is refused", () => {
  const points = POINTS.map((p) => [...p] as Point);
  points[3] = [Number.NaN, 415];
  const bad = planNonic({ points, name: "x", baseUid: "c-0022", taken: new Map(), uids: new Set() });
  assert.equal(bad.ok, false);
  assert.equal((bad as { status: number }).status, 400);
  const huge = POINTS.map((p, i) => (i === 3 ? [1e6, 415] as Point : p));
  const plan = planNonic({ points: huge, name: "x", baseUid: "c-0022", taken: new Map(), uids: new Set() });
  assert.equal(plan.ok, false);
});

test("a taken name is refused and names its owner", () => {
  const taken = new Map([["wave3", { uid: "c-0022", name: "wave3" }]]);
  const plan = planNonic({
    points: POINTS,
    name: "wave3",
    baseUid: "c-0022",
    taken,
    uids: new Set(["c-0022"]),
  });
  assert.equal(plan.ok, false);
  assert.equal((plan as { status: number }).status, 409);
  assert.match((plan as { error: string }).error, /c-0022 \(wave3\)/);
});

test("a name may not be a curve id", () => {
  const plan = planNonic({
    points: POINTS,
    name: "c-0022",
    baseUid: "c-0022",
    taken: new Map(),
    uids: new Set(["c-0022"]),
  });
  assert.equal(plan.ok, false);
  assert.match((plan as { error: string }).error, /is a curve id/);
});

test("a free uid is minted beside the parent", () => {
  assert.equal(nextUid("c-0022", new Set(["c-0022"])), "c-0022a");
  assert.equal(nextUid("c-0022", new Set(["c-0022", "c-0022a"])), "c-0022b");
  const plan = planNonic({
    points: POINTS,
    name: "wave3-lab",
    baseUid: "c-0022",
    baseName: "wave3",
    taken: new Map(),
    uids: new Set(["c-0022"]),
  });
  assert.equal(plan.ok, true);
  assert.equal((plan as { uid: string }).uid, "c-0022a");
  assert.equal((plan as { name: string }).name, "wave3-lab");
});

test("the monomial form is the same curve as the ten points", () => {
  const store = toStore(POINTS);
  const { x, y } = monomial(store);
  assert.equal(x.length, DEGREE + 1);
  // t = 0 is the first point, t = 1 the last
  assert.equal(x[0], store[0][0]);
  assert.equal(y[0], store[0][1]);
  assert.equal(
    x.reduce((a, b) => a + b, 0),
    store[9][0],
  );
  assert.equal(
    y.reduce((a, b) => a + b, 0),
    store[9][1],
  );
  // t = 1/2 agrees with the Bernstein middle, computed the other way
  const [mx, my] = middle(store);
  const [nx, dx] = at(x, 1, 2);
  const [ny, dy] = at(y, 1, 2);
  assert.equal(nx * mx.d, mx.n * dx, "x(1/2) agrees with B(1/2)");
  assert.equal(ny * my.d, my.n * dy, "y(1/2) agrees with B(1/2)");
});

test("centred plus offset is plain, exactly", () => {
  const store = toStore(POINTS);
  const formula = formulaOf(store);
  const [pn, pd] = constantOf(formula.plain);
  const [cn, cd] = constantOf(formula.centred);
  const [on, od] = constantOf(`x(t) = ${formula.offset[0]}`);
  // centred + offset = plain
  assert.equal(cn * od * pd + on * cd * pd, pn * cd * od, "centred + offset = plain");
  // and the middle is the offset, negated
  const [mx] = middle(store);
  assert.equal(mx.n * cd * od, on * mx.d * cd, "the offset is the middle, x(1/2)");
});

test("the whole-number points are the same ten, divided by their common divisor", () => {
  const store = toStore(POINTS);
  const { grid, points } = wholeNumber(store);
  assert.equal(grid, 72_900, "the store grid is the coarsest form of whole pixels");
  assert.deepEqual(points[0], [662, 465]);
  assert.deepEqual(points[9], [362, 465]);
});

test("the sampled path starts and ends on the first and last points", () => {
  const path = samplePath(POINTS, 90);
  assert.equal(path.length, 91);
  assert.ok(Math.abs(path[0][0] - POINTS[0][0]) < 1e-9);
  assert.ok(Math.abs(path[90][1] - POINTS[9][1]) < 1e-9);
});

test("a saved record keeps both point sets and a path for every reader", () => {
  const plan = planNonic({ points: POINTS, name: "wave3-lab", baseUid: "c-0022", taken: new Map(), uids: new Set(["c-0022"]) });
  assert.equal(plan.ok, true);
  const record = (plan as { record: Record<string, unknown> }).record;
  const library = record.library as Record<string, unknown>;
  assert.equal(library.kind, "path", "the library row is a path, which every reader draws");
  assert.ok(Array.isArray(library.path) && (library.path as unknown[]).length > 300);
  const nonic = (library.params as { nonic: { points: Point[]; grid: number; whole: Point[] } }).nonic;
  assert.equal(nonic.points.length, 10);
  assert.equal(nonic.grid, 72_900);
  assert.deepEqual(nonic.whole[0], [662, 465]);
  assert.equal(library.speedX, undefined, "the rows are not kept: they would be read as a PH pair");
});

test("a name is sanitised the way every desk sanitises it", () => {
  assert.equal(safeName("Wave 3 / 4"), "wave-3of4");
  assert.equal(safeName("  Amper__thin  "), "amper-thin");
});

test("a triangular tile keeps (a, b) points and stores the projected path", () => {
  const tri: Point[] = [
    [-250, 0], [-170, 60], [-90, 120], [-10, 180], [60, 220],
    [160, 220], [190, 180], [210, 120], [230, 60], [250, 0],
  ];
  const plan = planNonic({
    points: tri,
    name: "tri-test",
    baseUid: "c-0001",
    baseName: "amper",
    lattice: "triangle",
    taken: new Map(),
    uids: new Set(),
  });
  assert.equal(plan.ok, true);
  if (!plan.ok) return;
  const library = plan.record.library as {
    path: Point[];
    params: { nonic: { lattice: string; points: Point[] } };
  };
  assert.equal(library.params.nonic.lattice, "triangle");
  assert.deepEqual(library.params.nonic.points, toStore(tri));
  const mid = library.path[Math.floor(library.path.length / 2)];
  // the projection sends (a, b) to (a - b/2, sqrt3/2 b), so the symmetric arch is at x = 0
  assert.ok(Math.abs(mid[0]) < 1e-6, `mid x ${mid[0]}`);
  assert.ok(Math.abs(mid[1] - (Math.sqrt(3) / 2) * 220) < 30, `mid y ${mid[1]}`);
});
