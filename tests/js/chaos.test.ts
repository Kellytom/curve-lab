// Standalone chaos and bifurcation checks for app/src/lib/chaos.ts.

import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { qadd, qsub, qmul, qdiv, rat, ONE, type Qa } from "../../app/src/lib/exact-rational.ts";
import {
  BIFURCATION_PRESETS,
  CHAOS_R_PRESETS,
  bifurcationAt,
  chaosExperiment,
  exactLogisticOrbit,
  intermittencyMap,
  logisticFixedPoints,
  logisticStep,
  rationalSkewMap,
  rationalSqrt,
  shilnikovRational,
  torusCircleMap,
  bimodalMap,
} from "../../app/src/lib/chaos.ts";

const source = (name: string): string =>
  readFileSync(fileURLToPath(new URL(`../../app/src/lib/${name}.ts`, import.meta.url)), "utf8");
const sameQ = (a: Qa, b: Qa): boolean => a.n === b.n && a.d === b.d;

test("chaos.ts stands alone with no vine imports", () => {
  const text = source("chaos");
  assert.ok(!/from\s+["'][^"']*vine/i.test(text), "chaos.ts imports no vine module");
  assert.ok(!/from\s+["'][^"']*(?:mobius|collision|catastrophe)/i.test(text));
});

test("bifurcation presets and exact roots", () => {
  for (const preset of BIFURCATION_PRESETS) {
    const readout = bifurcationAt(preset.lambda);
    for (const root of readout.roots) {
      const residual = qadd(qsub(qmul(root, root), root), preset.lambda);
      assert.equal(residual.n, 0n, `${preset.id}: fixed equation holds`);
    }
  }
  assert.equal(bifurcationAt(rat(1, 4)).branchCount, 1);
  assert.ok(sameQ(bifurcationAt(rat(1, 4)).roots[0], rat(1, 2)));
  assert.equal(bifurcationAt(rat(5, 16)).branchCount, 0);
  assert.ok(sameQ(rationalSqrt(rat(9, 16))!, rat(3, 4)));
  assert.equal(rationalSqrt(rat(2)), null);
});

test("logistic orbit stays exact and the chaos readout separates r = 2 and r = 4", () => {
  assert.ok(sameQ(logisticStep(rat(4), rat(1, 10)), rat(9, 25)));
  assert.ok(sameQ(exactLogisticOrbit(rat(4), rat(1, 10), 1)[1], rat(9, 25)));
  const calm = chaosExperiment(rat(2));
  assert.equal(calm.grew, false);
  assert.ok(calm.attractor.width < 1e-6);
  const chaotic = chaosExperiment(rat(4));
  assert.equal(chaotic.grew, true);
  const growth = qdiv(chaotic.separation, chaotic.initialSeparation);
  assert.ok(growth.n > 100n * growth.d);
  assert.match(chaotic.attractor.label, /sampled doubles/);
  for (const preset of CHAOS_R_PRESETS) assert.equal(chaosExperiment(preset.r).steps, 8);
});

test("logistic fixed points and multipliers follow the standard stability rule", () => {
  const r2 = logisticFixedPoints(rat(2));
  assert.equal(r2.length, 2);
  assert.ok(sameQ(r2[0].x, rat(0)) && sameQ(r2[0].multiplier, rat(2)) && !r2[0].stable);
  assert.ok(sameQ(r2[1].x, rat(1, 2)) && sameQ(r2[1].multiplier, rat(0)) && r2[1].stable);
  const r3 = logisticFixedPoints(rat(3));
  assert.ok(sameQ(r3[1].x, rat(2, 3)) && sameQ(r3[1].multiplier, rat(-1)) && r3[1].neutral);
  const r4 = logisticFixedPoints(rat(4));
  assert.ok(sameQ(r4[1].x, rat(3, 4)) && sameQ(r4[1].multiplier, rat(-2)) && !r4[1].stable);
});

test("the sampled Lyapunov exponent separates stable, periodic and chaotic orbits", () => {
  const calm = chaosExperiment(rat(2));
  assert.ok(calm.lyapunov < 0, `r = 2 has a negative exponent (${calm.lyapunov})`);
  const chaotic = chaosExperiment(rat(4));
  assert.ok(Math.abs(chaotic.lyapunov - Math.LN2) < 0.05, `r = 4 exponent is ln 2 (${chaotic.lyapunov})`);
  assert.match(chaotic.lyapunovLabel, /sampled doubles/);
  const window = chaosExperiment(rat(7, 2));
  assert.ok(window.lyapunov < 0, `r = 7/2 periodic window is not chaotic (${window.lyapunov})`);
});

test("rational adversarial maps are exact fractions", () => {
  // r = 4, a = 1, x = 1/2: 4·(1/2)·(1/2) / (1 + 1/2) = 1 / (3/2) = 2/3
  assert.ok(sameQ(rationalSkewMap(rat(4), rat(1), rat(1, 2)), rat(2, 3)));
  // r=4, c=1/2, d=1/4, b=1, x=1/2: 4·(1/2)·(1/2)·(1/4) / (5/4) = 1/5
  assert.ok(sameQ(bimodalMap(rat(4), rat(1, 2), rat(1, 4), rat(1), rat(1, 2)), rat(1, 5)));
  // x + eps + a x² + b x³ = 1/2 + 1/10 + 1/4 + 1/8 = 39/40
  assert.ok(sameQ(intermittencyMap(rat(1, 10), rat(1), rat(1), rat(1, 2)), rat(39, 40)));
  assert.ok(sameQ(torusCircleMap(rat(0), rat(1)), rat(1, 3)));
  assert.ok(sameQ(torusCircleMap(rat(1, 2), rat(1)), rat(5, 6)));
  // u = 1/4, K = 1: 7/12 − (3/32)/(7/4) = 7/12 − 3/56 = 89/168
  assert.ok(sameQ(torusCircleMap(rat(1, 4), rat(1)), rat(89, 168)));
  const p0 = shilnikovRational(rat(0));
  assert.ok(sameQ(p0.x, ONE) && sameQ(p0.y, rat(0)));
  const p1 = shilnikovRational(rat(1, 2));
  assert.ok(sameQ(p1.x, rat(3, 5)) && sameQ(p1.y, ONE));
});
