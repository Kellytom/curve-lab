// The engine port: the TS chain against the integral, and against the Python
// engine on the same designs (fixtures written by scripts/engine-fixtures.py).

import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { build, report, type DesignLike } from "../../app/src/lib/engine.ts";

const fixtures = JSON.parse(
  readFileSync(new URL("./fixtures/engine-parity.json", import.meta.url), "utf8"),
) as {
  cases: {
    name: string;
    design: DesignLike & { segments: { kappa0?: number | null; kd: number; length: number; corner?: number }[] };
    length: number;
    stations: { s: number; point: [number, number]; tangent: number; kappa: number }[];
    joins: { at: number; d_kappa: number; corner: number; inherited: boolean }[];
    report: Record<string, number | boolean | [number, number, number, number]>;
  }[];
};

const near = (a: number, b: number, eps: number, what: string): void => {
  assert.ok(Math.abs(a - b) <= eps, `${what}: ${a} vs ${b} (eps ${eps})`);
};

/** Simpson, 20 000 intervals: an independent reading of the clothoid integral. */
function simpson(f: (u: number) => number, a: number, b: number, n = 20000): number {
  const h = (b - a) / n;
  let total = f(a) + f(b);
  for (let i = 1; i < n; i += 1) total += (i % 2 ? 4 : 2) * f(a + i * h);
  return (total * h) / 3;
}

test("a half turn matches the integral directly: x = ∫cos(u²/2), y = ∫sin(u²/2)", () => {
  const chain = build({ segments: [{ kappa0: 0, kd: 1, length: 2 }] });
  for (const s of [0.5, 1, 2]) {
    const [x, y] = chain.point(s);
    near(x, simpson((u) => Math.cos((u * u) / 2), 0, s), 1e-9, `x at s=${s}`);
    near(y, simpson((u) => Math.sin((u * u) / 2), 0, s), 1e-9, `y at s=${s}`);
  }
});

test("curvature is linear in arc length, and the tangent is its integral", () => {
  const chain = build({ segments: [{ kappa0: 0.004, kd: 0.002, length: 25 }] });
  for (const s of [0, 6, 25]) near(chain.kappa(s), 0.004 + 0.002 * s, 1e-12, `kappa at ${s}`);
  near(chain.tangent(25), 0.004 * 25 + (0.002 * 625) / 2, 1e-12, "tangent at the end");
});

test("a straight run is exact, including its anchor", () => {
  const chain = build({
    segments: [{ kappa0: 0, kd: 0, length: 10 }],
    anchor: { x: 2, y: 3, angle: Math.PI / 2 },
  });
  const [x, y] = chain.point(10);
  near(x, 2, 1e-12, "x");
  near(y, 13, 1e-12, "y");
});

test("a corner is kept, reported, and breaks G2", () => {
  const chain = build({
    segments: [
      { kappa0: 0, kd: 0, length: 10 },
      { kappa0: 0, kd: 0, length: 10, corner: Math.PI / 2 },
    ],
  });
  const [x, y] = chain.point(20);
  near(x, 10, 1e-12, "x");
  near(y, 10, 1e-12, "y");
  near(chain.tangent(20), Math.PI / 2, 1e-12, "tangent");
  assert.equal(chain.cornerCount, 1);
  assert.equal(chain.g2, false);
});

test("a hand-set curvature is reported as a jump, never smoothed", () => {
  const chain = build({
    segments: [
      { kappa0: 0, kd: 0.01, length: 10 },
      { kappa0: 0, kd: 0, length: 5 },
    ],
  });
  assert.equal(chain.g2, false);
  near(chain.maxJoinKappaError, 0.1, 1e-12, "the jump");
  assert.equal(chain.joins[0].inherited, false);
});

test("curvature is inherited across a join when kappa0 is null", () => {
  const chain = build({
    segments: [
      { kappa0: 0, kd: 0.01, length: 10 },
      { kappa0: null, kd: 0, length: 5 },
    ],
  });
  assert.equal(chain.g2, true);
  assert.equal(chain.joins[0].inherited, true);
  assert.equal(chain.joins[0].d_kappa, 0);
});

test("samples past the end are clamped, not extrapolated", () => {
  const chain = build({ segments: [{ kappa0: 0, kd: 0.01, length: 20 }] });
  const past = chain.length * (1 + 1e-12);
  assert.ok(past > chain.length);
  assert.deepEqual(chain.point(past), chain.point(chain.length));
  assert.equal(chain.tangent(past), chain.tangent(chain.length));
});

test("the chain matches the Python engine on every fixture, station for station", () => {
  assert.ok(fixtures.cases.length >= 6);
  for (const fixture of fixtures.cases) {
    const chain = build(fixture.design);
    near(chain.length, fixture.length, 1e-9, `${fixture.name}: length`);
    for (const station of fixture.stations) {
      const [x, y] = chain.point(station.s);
      near(x, station.point[0], 1e-6, `${fixture.name}: x at ${station.s}`);
      near(y, station.point[1], 1e-6, `${fixture.name}: y at ${station.s}`);
      near(chain.tangent(station.s), station.tangent, 1e-9, `${fixture.name}: tangent at ${station.s}`);
      near(chain.kappa(station.s), station.kappa, 1e-9, `${fixture.name}: kappa at ${station.s}`);
    }
    assert.equal(chain.joins.length, fixture.joins.length, `${fixture.name}: joins`);
    chain.joins.forEach((join, index) => {
      near(join.d_kappa, fixture.joins[index].d_kappa, 1e-12, `${fixture.name}: d_kappa`);
      near(join.corner, fixture.joins[index].corner, 1e-12, `${fixture.name}: corner`);
      assert.equal(join.inherited, fixture.joins[index].inherited, `${fixture.name}: inherited`);
    });
  }
});

test("the report agrees with the Python report, and bounds are close", () => {
  for (const fixture of fixtures.cases) {
    const chain = build(fixture.design);
    const mine = report(chain);
    const theirs = fixture.report as {
      segments: number;
      length: number;
      join_g2: boolean;
      join_kappa_error_max: number;
      corner_count: number;
      corner_max: number;
      min_radius: number;
      bounds: [number, number, number, number];
    };
    assert.equal(mine.segments, theirs.segments, `${fixture.name}: segments`);
    assert.equal(mine.join_g2, theirs.join_g2, `${fixture.name}: g2`);
    assert.equal(mine.corner_count, theirs.corner_count, `${fixture.name}: corners`);
    near(mine.join_kappa_error_max, theirs.join_kappa_error_max, 1e-12, `${fixture.name}: kappa max`);
    if (Number.isFinite(theirs.min_radius)) {
      near(mine.min_radius, theirs.min_radius, 1e-6 * Math.max(1, theirs.min_radius), `${fixture.name}: radius`);
    } else {
      assert.equal(mine.min_radius, Number.POSITIVE_INFINITY, `${fixture.name}: a straight chain has no radius`);
    }
    // bounds here are sampled, not solved: 0.01 unit is the stated precision
    theirs.bounds.forEach((value, index) => {
      near(mine.bounds[index], value, 0.01, `${fixture.name}: bounds[${index}]`);
    });
  }
});
