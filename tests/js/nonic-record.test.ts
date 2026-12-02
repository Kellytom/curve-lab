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
  toStore,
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

test("a point off the pad is refused", () => {
  const points = POINTS.map((p) => [...p] as Point);
  points[3] = [1200, 415];
  const plan = planNonic({ points, name: "x", baseUid: "c-0022", taken: new Map(), uids: new Set() });
  assert.equal(plan.ok, false);
  assert.equal((plan as { status: number }).status, 400);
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

test("a name is sanitised the way every desk sanitises it", () => {
  assert.equal(safeName("Wave 3 / 4"), "wave-3of4");
  assert.equal(safeName("  Amper__thin  "), "amper-thin");
});
