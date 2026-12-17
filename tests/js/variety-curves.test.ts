// Guards for the variety-curves desk first slice.
// The rational profile is exact; the cubic Bézier drawing is a labelled
// approximation within 1-2% of the profile diagonal; branches are exact
// rational cubics with no foliage or spirals.

import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { rat, num, qmul, qadd, qsub, qdiv, type Qa } from "../../app/src/lib/exact-rational.ts";
import {
  DEFAULT_VARIETY_PARAMS,
  VARIETY_CREST_WEIGHTS,
  VARIETY_FALL_SLOPES,
  VARIETY_RECOVERY_SLOPES,
  VARIETY_RISE_SLOPES,
  buildVarietyCurve,
  buildVarietyProfile,
  profilePointExact,
  profileSlopeExact,
  varietyReadout,
} from "../../app/src/lib/variety-curves.ts";
import { varietyCurveSvg } from "../../app/src/lib/variety-curves-svg.ts";
import { arcVineReadout, buildArcVine } from "../../app/src/lib/variety-arcs.ts";

const source = readFileSync(
  fileURLToPath(new URL("../../app/src/lib/variety-curves.ts", import.meta.url)),
  "utf8",
);
const sameQ = (a: Qa, b: Qa): boolean => a.n === b.n && a.d === b.d;

test("variety-curves library has no irrational variety constant or random numbers", () => {
  assert.ok(!/0\.6180339887498949|goldenRatio|Math\.random|splitmix|SplitMix/i.test(source));
  assert.ok(!/Math\.(?:sin|cos|tan)\b/.test(source));
});

test("profile is exact rational, C1 continuous, and hits the rational stations", () => {
  const profile = buildVarietyProfile(DEFAULT_VARIETY_PARAMS);
  const p = DEFAULT_VARIETY_PARAMS;
  assert.ok(sameQ(profilePointExact(profile, rat(0)).z, p.z0));
  assert.ok(sameQ(profilePointExact(profile, p.u1).z, p.peak));
  assert.ok(sameQ(profilePointExact(profile, p.u2).z, p.peak));
  assert.ok(sameQ(profilePointExact(profile, p.u3).z, p.trough));
  assert.ok(sameQ(profilePointExact(profile, rat(1)).z, p.final));
  assert.ok(sameQ(profilePointExact(profile, p.u1).x, qmul(p.width, p.u1)));

  for (let i = 1; i < profile.segments.length; i++) {
    assert.ok(
      sameQ(profile.segments[i - 1].mb, profile.segments[i].ma),
      "adjacent segments share the exact slope",
    );
  }
  assert.ok(sameQ(profileSlopeExact(profile, p.u1), p.riseSlope));
  assert.ok(sameQ(profileSlopeExact(profile, p.u2), p.fallSlope));
  assert.ok(sameQ(profileSlopeExact(profile, p.u3), rat(0)));
  assert.ok(sameQ(profileSlopeExact(profile, rat(1)), p.recoverySlope));

  // the exact cubic control heights follow c1 = za + ma*du/(3w1), c2 = zb - mb*du/(3w2)
  for (const seg of profile.segments) {
    const du = qsub(seg.ub, seg.ua);
    const expectedC1 = qadd(seg.za, qdiv(qmul(seg.ma, du), qmul(rat(3), seg.w1)));
    const expectedC2 = qsub(seg.zb, qdiv(qmul(seg.mb, du), qmul(rat(3), seg.w2)));
    assert.ok(sameQ(seg.c1, expectedC1), `${seg.id} c1 exact rational formula`);
    assert.ok(sameQ(seg.c2, expectedC2), `${seg.id} c2 exact rational formula`);
  }
});

test("heights change monotonically across fall and recovery and crest weight changes the lip", () => {
  const profile = buildVarietyProfile(DEFAULT_VARIETY_PARAMS);
  const p = DEFAULT_VARIETY_PARAMS;
  let previous = profilePointExact(profile, p.u2).z;
  const fallSpan = qsub(p.u3, p.u2);
  for (let i = 1; i <= 16; i++) {
    const u = qadd(p.u2, qmul(fallSpan, rat(i, 16)));
    const z = profilePointExact(profile, u).z;
    assert.ok(z.n * previous.d <= previous.n * z.d, "fall decreases");
    previous = z;
  }
  let recovery = profilePointExact(profile, p.u3).z;
  const recoverySpan = qsub(rat(1), p.u3);
  for (let i = 1; i <= 16; i++) {
    const z = profilePointExact(profile, qadd(p.u3, qmul(recoverySpan, rat(i, 16)))).z;
    assert.ok(z.n * recovery.d >= recovery.n * z.d, "recovery rises");
    recovery = z;
  }
  const light = buildVarietyProfile({ ...DEFAULT_VARIETY_PARAMS, crestWeight: rat(1, 2) });
  const heavy = buildVarietyProfile({ ...DEFAULT_VARIETY_PARAMS, crestWeight: rat(8) });
  const mid = rat(3, 8);
  const zLight = profilePointExact(light, mid).z;
  const zHeavy = profilePointExact(heavy, mid).z;
  assert.notEqual(zLight.n * zHeavy.d, zHeavy.n * zLight.d, "crest weight changes the exact lip");
});

test("default curve fits the exact profile within 2% with cubic Bézier spans and monoline branches", () => {
  const curve = buildVarietyCurve();
  assert.ok(curve.fitted.spans.length >= 4);
  assert.ok(curve.fitted.errorPercent > 0);
  assert.ok(
    curve.fitted.errorPercent <= 2,
    `fit error ${curve.fitted.errorPercent.toFixed(2)}% is within 2%`,
  );
  assert.match(curve.fitted.label, /Bézier fit/);
  assert.equal(curve.branches.length, 5);
  for (const branch of curve.branches) {
    const station = profilePointExact(curve.profile, branch.u);
    assert.ok(sameQ(branch.p0.x, station.x) && sameQ(branch.p0.z, station.z));
    assert.ok(branch.p3.x.n !== branch.p0.x.n || branch.p3.z.n !== branch.p0.z.n);
    assert.ok(branch.c1.x.d > 0n && branch.c2.z.d > 0n);
  }
  const arcs = buildArcVine(curve);
  assert.ok(arcs.main.length >= curve.fitted.spans.length, "at least one arc per guide span");
  assert.equal(arcs.branches.length, 5, "one arc chain per branch");
  assert.equal(arcs.arcCount, arcs.main.length + arcs.branches.reduce((sum, chain) => sum + chain.length, 0));
  assert.ok(arcs.deviationPercent <= 2, `guide-arc deviation ${arcs.deviationPercent.toFixed(2)}%`);
  for (const arc of [...arcs.main, ...arcs.branches.flat()]) {
    const d0 = Math.hypot(arc.start[0] - arc.center[0], arc.start[1] - arc.center[1]);
    const d1 = Math.hypot(arc.end[0] - arc.center[0], arc.end[1] - arc.center[1]);
    assert.ok(Math.abs(d0 - arc.radius) < 1e-6, "start lies on its circle");
    assert.ok(Math.abs(d1 - arc.radius) < 1e-6, "end lies on its circle");
    assert.ok(arc.radius > 0);
  }
  for (let i = 1; i < arcs.main.length; i++) {
    assert.ok(
      Math.hypot(
        arcs.main[i].start[0] - arcs.main[i - 1].end[0],
        arcs.main[i].start[1] - arcs.main[i - 1].end[1],
      ) < 1e-6,
      "arc chain shares stations",
    );
  }
  const svg = varietyCurveSvg(curve, arcs);
  assert.match(svg, /Fig\. V1/);
  assert.match(svg, /data-role="guide"/);
  assert.match(svg, /stroke="none" data-role="guide"/);
  assert.match(svg, /data-role="vine-arcs"/);
  assert.match(svg, /data-role="branch-arcs"/);
  const arcPaths = [...svg.matchAll(/<path d="([^"]+)" data-role="(?:vine-arcs|branch-arcs)"/g)];
  assert.equal(arcPaths.length, 2, "main and branch visible arc paths");
  for (const match of arcPaths) {
    assert.match(match[1], / A[0-9.]+ [0-9.]+ 0 [01] [01] /, "visible paths use SVG arc commands");
    assert.ok(!/ C/.test(match[1]), "visible arc paths carry no cubic Bézier commands");
  }
  assert.ok(!/<ellipse|<circle|spiral|leaf|berry/i.test(svg), "monoline only: no foliage or spirals");
  assert.match(varietyReadout(curve), /cubic spans/);
  assert.match(varietyReadout(curve), /monoline branches/);
  assert.match(arcVineReadout(arcs), /circle arcs following the invisible cubic guide/);
});

test("every preset combination keeps the fit within the 2% gate", () => {
  for (const riseSlope of VARIETY_RISE_SLOPES) {
    for (const crestWeight of VARIETY_CREST_WEIGHTS) {
      for (const fallSlope of VARIETY_FALL_SLOPES) {
        for (const recoverySlope of VARIETY_RECOVERY_SLOPES) {
          const curve = buildVarietyCurve({
            ...DEFAULT_VARIETY_PARAMS,
            riseSlope,
            crestWeight,
            fallSlope,
            recoverySlope,
          });
          assert.ok(
            curve.fitted.errorPercent <= 2,
            `preset error ${curve.fitted.errorPercent.toFixed(2)}% within 2%`,
          );
          assert.ok(Number.isFinite(num(qmul(riseSlope, fallSlope))));
        }
      }
    }
  }
});
