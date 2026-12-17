// Standalone exact Möbius map checks for app/src/lib/mobius.ts.

import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { qadd, qsub, qmul, rat, qneg, ONE, ZERO, type Qa } from "../../app/src/lib/exact-rational.ts";
import { GI_ONE, giConj, giDiv, giEq, giMul, giNorm2, giRat, type Gi } from "../../app/src/lib/gaussian.ts";
import {
  WARP_PRESETS,
  isWarpId,
  mobiusArc,
  mobiusDisk,
  mobiusPoint,
  poleScale,
  poleVec,
  warpPreset,
} from "../../app/src/lib/mobius.ts";

const source = (name: string): string =>
  readFileSync(fileURLToPath(new URL(`../../app/src/lib/${name}.ts`, import.meta.url)), "utf8");
const sameQ = (a: Qa, b: Qa): boolean => a.n === b.n && a.d === b.d;
const dist2 = (a: { x: Qa; y: Qa }, b: { x: Qa; y: Qa }): Qa =>
  qadd(qmul(qsub(a.x, b.x), qsub(a.x, b.x)), qmul(qsub(a.y, b.y), qsub(a.y, b.y)));

test("mobius.ts stands alone with no vine imports", () => {
  const text = source("mobius");
  assert.ok(!/from\s+["'][^"']*vine/i.test(text), "mobius.ts imports no vine module");
  assert.ok(!/from\s+["'][^"']*(?:chaos|catastrophe|collision)/i.test(text));
});

test("Möbius presets and Gaussian-rational arithmetic stay exact", () => {
  const qunit = giRat(4, 5, 3, 5);
  assert.ok(sameQ(giNorm2(qunit), ONE));
  assert.ok(giEq(giMul(qunit, giConj(qunit)), GI_ONE));
  assert.ok(giEq(giDiv(GI_ONE, giRat(3, 1, 4, 1)), giRat(3, 25, -4, 25)));
  assert.ok(isWarpId("gentle"));
  assert.equal(warpPreset("none"), null);
  assert.ok(warpPreset("steady"));
  assert.equal(WARP_PRESETS.length, 4);
  const pole = poleVec(warpPreset("bold")!.pole);
  assert.ok(sameQ(pole.x, ZERO) && sameQ(pole.y, rat(2000)));
  assert.ok(sameQ(poleScale(pole), rat(4000000)));
});

test("mobiusPoint maps 2 to −9 with pole 3 and scale 1", () => {
  const image = mobiusPoint({ x: rat(2), y: ZERO }, { x: rat(3), y: ZERO });
  assert.ok(sameQ(image.x, rat(-9)) && sameQ(image.y, ZERO));
});

test("mobiusArc maps circles to circles and reverses ccw only inside", () => {
  const pole = { x: rat(3), y: ZERO };
  const sourceArc = {
    id: "a",
    start: { x: rat(4), y: ZERO },
    end: { x: rat(6), y: ZERO },
    center: { x: rat(5), y: ZERO },
    radius: rat(1),
    ccw: 1 as const,
  };
  const image = mobiusArc(sourceArc, pole);
  assert.equal(image.id, "a", "extra fields stay on the mapped arc");
  assert.ok(sameQ(image.center.x, rat(6)) && sameQ(image.center.y, ZERO));
  assert.ok(sameQ(image.radius, rat(3)));
  const r2 = qmul(image.radius, image.radius);
  assert.ok(sameQ(dist2(image.start, image.center), r2));
  assert.ok(sameQ(dist2(image.end, image.center), r2));
  assert.equal(image.ccw, 1);

  const inside = mobiusArc(
    {
      start: { x: rat(2), y: ZERO },
      end: { x: ZERO, y: rat(2) },
      center: { x: ZERO, y: ZERO },
      radius: rat(2),
      ccw: 1 as const,
    },
    { x: ONE, y: ZERO },
  );
  assert.equal(inside.ccw, 0, "the pole inside the circle reverses the traversal");
  assert.ok(sameQ(dist2(inside.start, inside.center), qmul(inside.radius, inside.radius)));
});

test("mobiusDisk maps a disk boundary exactly and throws on a pole on the circle", () => {
  const image = mobiusDisk({ center: { x: rat(5), y: ZERO }, radius: rat(1) }, { x: rat(3), y: ZERO });
  assert.ok(sameQ(image.center.x, rat(6)) && sameQ(image.center.y, ZERO));
  assert.ok(sameQ(image.radius, rat(3)));
  assert.equal(image.reversed, false);
  assert.throws(() =>
    mobiusArc(
      {
        start: { x: rat(1), y: ZERO },
        end: { x: ZERO, y: rat(1) },
        center: { x: ZERO, y: ZERO },
        radius: rat(1),
        ccw: 1,
      },
      { x: ONE, y: ZERO },
    ),
  );
});
