// Standalone cusp and catastrophe checks for app/src/lib/catastrophe.ts.

import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { qadd, qsub, qmul, rat, type Qa } from "../../app/src/lib/exact-rational.ts";
import {
  CATASTROPHE_PRESETS,
  CUSP_PATH_PRESETS,
  catastropheAt,
  cuspCrossing,
  cuspDiscriminant,
  cuspPoint,
  cuspSamples,
  cubicValue,
  mobiusStep,
  potentialSvg,
} from "../../app/src/lib/catastrophe.ts";

const source = (name: string): string =>
  readFileSync(fileURLToPath(new URL(`../../app/src/lib/${name}.ts`, import.meta.url)), "utf8");
const sameQ = (a: Qa, b: Qa): boolean => a.n === b.n && a.d === b.d;

test("catastrophe.ts stands alone with no vine imports", () => {
  const text = source("catastrophe");
  assert.ok(!/from\s+["'][^"']*vine/i.test(text), "catastrophe.ts imports no vine module");
  assert.ok(!/from\s+["'][^"']*(?:chaos|mobius|collision)/i.test(text));
});

test("pre-solved cusp manifold: y = z³ − a z, endpoints, crossing at a = 0", () => {
  for (const preset of CUSP_PATH_PRESETS) {
    assert.ok(sameQ(mobiusStep(preset.k, rat(0)), rat(0)));
    assert.ok(sameQ(mobiusStep(preset.k, rat(1)), rat(1)));
    for (const u of [rat(0), rat(1, 2), rat(1)]) {
      const pt = cuspPoint(preset, u);
      assert.ok(sameQ(pt.y, qsub(qmul(qmul(pt.z, pt.z), pt.z), qmul(pt.a, pt.z))));
      assert.ok(sameQ(pt.x, pt.a));
    }
    for (const pt of cuspSamples(preset, 12)) {
      assert.ok(sameQ(pt.y, qsub(qmul(qmul(pt.z, pt.z), pt.z), qmul(pt.a, pt.z))));
    }
  }
  const cross = CUSP_PATH_PRESETS.find((p) => p.id === "cross")!;
  const swift = CUSP_PATH_PRESETS.find((p) => p.id === "swift")!;
  const glide = CUSP_PATH_PRESETS.find((p) => p.id === "glide")!;
  assert.ok(sameQ(cuspCrossing(cross).sCross!, rat(1, 2)));
  assert.ok(sameQ(cuspCrossing(cross).uCross!, rat(1, 2)));
  assert.ok(sameQ(cuspCrossing(swift).uCross!, rat(1, 5)));
  assert.equal(cuspCrossing(glide).crosses, false);
  for (const pt of cuspSamples(glide, 12)) assert.ok(pt.a.n <= 0n);
});

test("cusp discriminant and regime switch separate branch and curl", () => {
  const curl = CATASTROPHE_PRESETS.find((p) => p.id === "curl")!;
  const branch = CATASTROPHE_PRESETS.find((p) => p.id === "branch")!;
  const boundary = CATASTROPHE_PRESETS.find((p) => p.id === "boundary")!;
  assert.equal(catastropheAt(curl.a, curl.b).regime, "curl");
  assert.equal(catastropheAt(curl.a, curl.b).stableStates, 2);
  assert.ok(sameQ(cuspDiscriminant(curl.a, curl.b), rat(25, 4)));
  assert.equal(catastropheAt(branch.a, branch.b).regime, "branch");
  assert.equal(catastropheAt(branch.a, branch.b).stableStates, 1);
  assert.equal(catastropheAt(boundary.a, boundary.b).regime, "boundary");
  assert.equal(cuspDiscriminant(boundary.a, boundary.b).n, 0n);
  for (const preset of CATASTROPHE_PRESETS) {
    for (const root of preset.roots) {
      assert.equal(cubicValue(preset.a, preset.b, root).n, 0n);
    }
  }
  const svg = potentialSvg(curl.a, curl.b, curl.roots);
  assert.match(svg, /Fig\. K2/);
  assert.match(svg, /exact roots/);
  assert.ok(svg.includes("sampled"));
});
