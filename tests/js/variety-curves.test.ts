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
import { smoothBezierFromArcs, smoothBezierReadout } from "../../app/src/lib/variety-bezier-chain.ts";
import { buildVarietyStudies } from "../../app/src/lib/variety-studies.ts";
import {
  buildOutlierStudySvg,
  countBandIntersections,
  segmentIntersection,
} from "../../app/src/lib/variety-outlier-svg.ts";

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
  assert.ok(sameQ(profileSlopeExact(profile, rat(0)), p.riseSlope));
  assert.ok(sameQ(profileSlopeExact(profile, p.u1), rat(0)), "rise eases flat into the plateau");
  assert.ok(sameQ(profileSlopeExact(profile, p.u2), p.fallSlope), "crest tips into the fall");
  assert.ok(sameQ(profileSlopeExact(profile, p.u3), rat(0)), "fall eases flat at the bottom");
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
  assert.equal(arcs.main.length, 36, "the main stem weaves with 36 circle arcs");
  assert.ok(arcs.main.length >= 30 && arcs.main.length <= 48, "more arcs after doubling angles");
  assert.equal(arcs.branches.length, 5, "one arc chain per branch");
  assert.ok(arcs.branches.every((chain) => chain.length >= 2 && chain.length <= 7));
  const widthNum = num(curve.profile.params.width);
  const mainStationsExact = arcs.main.flatMap((arc) => [arc.exact!.start, arc.exact!.end]);
  assert.equal(arcs.leaves.length, 5, "one leaf decoration at each branch end");
  for (const leafDeco of arcs.leaves) {
    assert.ok(sameQ(leafDeco.radius.n, leafDeco.radius.d) || leafDeco.radius.n > 0n);
    assert.ok(leafDeco.arcs.every((arc) => arc.radius.n > 0n));
  }
  for (let b = 0; b < arcs.branches.length; b++) {
    const chain = arcs.branches[b];
    const first = chain[0];
    assert.ok(first.exact, "branch starts on an exact station");
    assert.ok(
      mainStationsExact.some(
        (station) => sameQ(station.x, first.exact!.start.x) && sameQ(station.y, first.exact!.start.y),
      ),
      "branch root is anchored to an actual main-vine station",
    );
    const leafDeco = arcs.leaves[b];
    const last = chain[chain.length - 1];
    assert.ok(
      sameQ(leafDeco.base.x, last.exact!.end.x) && sameQ(leafDeco.base.y, last.exact!.end.y),
      "leaf sits on the branch tip",
    );
    // compare first branch tangent to the forward profile tangent at its station
    const uFromX = first.start[0] / widthNum;
    const slope = profileSlopeExact(curve.profile, rat(Math.round(uFromX * 10000), 10000));
    const stemAngle = Math.atan2(num(slope), widthNum);
    const radialX = first.start[0] - first.center[0];
    const radialY = first.start[1] - first.center[1];
    const sign = first.sweep === 0 ? 1 : -1;
    const tangentX = -sign * radialY;
    const tangentY = sign * radialX;
    const tlen = Math.hypot(tangentX, tangentY) || 1;
    const sx = Math.cos(stemAngle);
    const sy = Math.sin(stemAngle);
    const dot = Math.max(-1, Math.min(1, (tangentX / tlen) * sx + (tangentY / tlen) * sy));
    const divergence = (Math.acos(dot) * 180) / Math.PI;
    assert.ok(dot > 0, "branch leaves forward, not backward");
    assert.ok(
      divergence >= 28 && divergence <= 62,
      `branch diverges forward by about 30-60° (${divergence.toFixed(1)}°)`,
    );
    // serpentine first two planned arcs turn in opposite directions
    if (chain.length >= 2) {
      assert.notEqual(chain[0].sweep, chain[1].sweep, "branch begins with an S turn");
    }
    // every point of every branch arc stays inside the frame
    for (const arc of chain) {
      for (const t of [0, 0.25, 0.5, 0.75, 1]) {
        const cx = arc.center[0];
        const cy = arc.center[1];
        const a0 = Math.atan2(arc.start[1] - cy, arc.start[0] - cx);
        const arcSign = arc.sweep === 0 ? 1 : -1;
        const a = a0 + arcSign * ((arc.angleDegrees * Math.PI) / 180) * t;
        const px = cx + arc.radius * Math.cos(a);
        const pz = cy + arc.radius * Math.sin(a);
        assert.ok(
          px >= arcs.frame.minX - 0.5 &&
            px <= arcs.frame.maxX + 0.5 &&
            pz >= arcs.frame.minZ - 0.5 &&
            pz <= arcs.frame.maxZ + 0.5,
          "branch stays inside the frame",
        );
      }
    }
  }
  assert.equal(arcs.arcCount, arcs.main.length + arcs.branches.reduce((sum, chain) => sum + chain.length, 0));
  assert.ok(
    arcs.deviationPercent > 0.5 && arcs.deviationPercent <= 4,
    `max bow ${arcs.deviationPercent.toFixed(2)}% is in the weave band`,
  );
  const chords = arcs.main.map((arc) => Math.hypot(arc.end[0] - arc.start[0], arc.end[1] - arc.start[1]));
  const chordRatio = Math.max(...chords) / Math.min(...chords);
  assert.ok(chordRatio < 1.3, `main arc spacing is regular by arc length (ratio ${chordRatio.toFixed(2)})`);
  assert.ok(arcs.minAngle >= 60, `minimum arc angle ${arcs.minAngle.toFixed(2)}° >= 60°`);
  assert.ok(
    new Set(arcs.angles.map((angle) => Math.round(angle))).size > 4,
    "arc angles vary along the chain",
  );
  assert.ok(arcs.maxAngle - arcs.minAngle > 10, "angles vary above the minimum");
  for (const arc of [...arcs.main, ...arcs.branches.flat()]) {
    const d0 = Math.hypot(arc.start[0] - arc.center[0], arc.start[1] - arc.center[1]);
    const d1 = Math.hypot(arc.end[0] - arc.center[0], arc.end[1] - arc.center[1]);
    assert.ok(Math.abs(d0 - arc.radius) < 1e-6, "start lies on its circle");
    assert.ok(Math.abs(d1 - arc.radius) < 1e-6, "end lies on its circle");
    assert.ok(arc.radius > 0);
    assert.ok(arc.exact, "arc carries its exact rational circle");
    const exact = arc.exact!;
    const r0 = qadd(
      qmul(qsub(exact.start.x, exact.center.x), qsub(exact.start.x, exact.center.x)),
      qmul(qsub(exact.start.y, exact.center.y), qsub(exact.start.y, exact.center.y)),
    );
    const r1 = qadd(
      qmul(qsub(exact.end.x, exact.center.x), qsub(exact.end.x, exact.center.x)),
      qmul(qsub(exact.end.y, exact.center.y), qsub(exact.end.y, exact.center.y)),
    );
    assert.ok(sameQ(r0, exact.radiusSquared), "exact start lies on the exact rational circle");
    assert.ok(sameQ(r1, exact.radiusSquared), "exact end lies on the exact rational circle");
  }
  for (let i = 1; i < arcs.main.length; i++) {
    const prev = arcs.main[i - 1].end;
    const next = arcs.main[i].start;
    assert.ok(Math.hypot(next[0] - prev[0], next[1] - prev[1]) < 1e-6, "arc chain shares stations");
    const prevExact = arcs.main[i - 1].exact!.end;
    const nextExact = arcs.main[i].exact!.start;
    assert.ok(
      sameQ(prevExact.x, nextExact.x) && sameQ(prevExact.y, nextExact.y),
      "exact stations are shared",
    );
  }
  const svg = varietyCurveSvg(curve, arcs);
  assert.match(svg, /Fig\. V1/);
  assert.match(svg, /data-role="guide"/);
  assert.match(svg, /stroke="none" data-role="guide"/);
  assert.match(svg, /data-role="vine-arcs"/);
  assert.match(svg, /data-role="branch-arcs"/);
  const arcPaths = [...svg.matchAll(/<path d="([^"]+)" fill="none" stroke="#[0-9a-f]{6}"/g)];
  assert.equal(arcPaths.length, arcs.arcCount, "one visible pastel path per circle arc");
  for (const match of arcPaths) {
    assert.match(match[1], / A[0-9.]+ [0-9.]+ 0 [01] [01] /, "visible paths use SVG arc commands");
    assert.ok(!/ C/.test(match[1]), "visible arc paths carry no cubic Bézier commands");
  }
  assert.equal((svg.match(/data-role="arc"/g) ?? []).length, arcs.arcCount);
  assert.equal((svg.match(/°<\/text>/g) ?? []).length, arcs.arcCount, "every arc has an angle label");
  assert.match(svg, /data-role="leaves" data-leaf-count="5"/);
  const cleanSvg = varietyCurveSvg(curve, arcs, smoothBezierFromArcs(arcs, curve.fitted.scale), {
    clean: true,
    title: "clean study",
    subtitle: "no labels",
  });
  assert.match(cleanSvg, /data-role="clean-vine"/);
  assert.match(cleanSvg, /data-role="leaves"/);
  assert.ok(!/data-role="arc"/.test(cleanSvg), "clean figure omits pastel arc sections");
  assert.ok(!/°<\/text>/.test(cleanSvg), "clean figure omits angle labels");
  assert.ok(!/data-role="frame"/.test(cleanSvg), "clean figure omits the frame");
  assert.ok(!/data-role="guide"/.test(cleanSvg), "clean figure omits the guide");
  assert.ok(/fill="#[0-9a-f]{6}"/.test(svg), "pastel colours are present");
  assert.ok(!/<ellipse|spiral|berry/i.test(svg), "only the small branch-tip leaves decorate the vine");
  assert.match(svg, /data-role="leaves" data-leaf-count="5"/);
  assert.match(varietyReadout(curve), /cubic spans/);
  assert.match(varietyReadout(curve), /monoline branches/);
  assert.match(arcVineReadout(arcs), /main circle arcs weaving the guide/);
  assert.match(arcVineReadout(arcs), /min default 60°/);

  const smooth = smoothBezierFromArcs(arcs, curve.fitted.scale);
  assert.equal(smooth.main.spans.length, arcs.main.length);
  assert.equal(smooth.branches.length, arcs.branches.length);
  assert.equal(smooth.branches.flatMap((branch) => branch.spans).length, arcs.branches.flat().length);
  assert.ok(
    smooth.errorPercent < 1,
    `smooth cubic fit error ${smooth.errorPercent.toFixed(3)}% < 1% of diagonal`,
  );
  for (const span of smooth.main.spans) {
    assert.ok(span.alpha >= 0 && span.beta >= 0);
  }
  // shared station and shared tangent line = G1 smooth join
  const tangent = (a: [number, number], b: [number, number]): [number, number] => {
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const len = Math.hypot(dx, dy) || 1;
    return [dx / len, dy / len];
  };
  for (let i = 1; i < smooth.main.spans.length; i++) {
    const prev = smooth.main.spans[i - 1];
    const next = smooth.main.spans[i];
    assert.ok(Math.hypot(next.p0[0] - prev.p3[0], next.p0[1] - prev.p3[1]) < 1e-9);
    const t1 = tangent(prev.c2, prev.p3);
    const t2 = tangent(next.p0, next.c1);
    const dot = Math.max(-1, Math.min(1, t1[0] * t2[0] + t1[1] * t2[1]));
    assert.ok(Math.acos(dot) * (180 / Math.PI) < 0.01, "smooth chain joins share a tangent");
  }
  assert.match(smoothBezierReadout(smooth), /smooth cubic Bézier spans fitted to the arcs/);
  const svgWithSmooth = varietyCurveSvg(curve, arcs, smooth);
  assert.match(svgWithSmooth, /data-role="smooth-bezier"/);
  assert.match(svgWithSmooth, /data-role="smooth-main"/);
  assert.match(svgWithSmooth, /data-role="smooth-branches"/);
  const smoothMain = svgWithSmooth.match(/<path d="([^"]+)" data-role="smooth-main"/);
  assert.ok(smoothMain, "smooth main path exists");
  assert.match(
    smoothMain[1],
    / C[0-9.]+ [0-9.]+ [0-9.]+ [0-9.]+ [0-9.]+ [0-9.]+/,
    "smooth chain uses cubic commands",
  );
  assert.ok(!/ A/.test(smoothMain[1]), "smooth chain carries no circular arc commands");
});

test("variety studies use distinct actual methods across families", () => {
  const studies = buildVarietyStudies();
  assert.equal(studies.length, 9);
  const ids = new Set(studies.map((study) => study.preset.id));
  assert.equal(ids.size, 9, "each method study is distinct");
  for (const kind of ["bifurcation", "catastrophe", "chaos"]) {
    assert.ok(
      studies.filter((study) => study.preset.kind === kind).length >= 2,
      `at least two ${kind} studies`,
    );
  }
  assert.equal(studies.filter((study) => study.preset.kind === "profile").length, 1);
  for (const study of studies) {
    const svg = study.svg;
    assert.match(svg, /<svg /);
    assert.match(svg, /fill="#ffffff"/);
    assert.ok(!/data-role="arc"/.test(svg), `${study.preset.id}: clean (no pastel arcs)`);
    assert.ok(!/°<\/text>/.test(svg), `${study.preset.id}: clean (no angle labels)`);
    assert.ok(/<path |<circle /.test(svg), `${study.preset.id}: draws actual curve geometry`);
    assert.ok(svg.length < 400000, `${study.preset.id}: figure stays lightweight`);
  }
  assert.ok(studies.some((study) => study.svg.includes("Logistic bifurcation tree")));
  assert.ok(studies.some((study) => study.svg.includes("Cusp catastrophe surface")));
  assert.ok(studies.some((study) => study.svg.includes("Shilnikov")));
});

test("all nine method studies carry a formula and a readout for the main selector", () => {
  const studies = buildVarietyStudies();
  assert.equal(studies.length, 9);
  const ids = new Set(studies.map((study) => study.preset.id));
  for (const study of studies) {
    assert.ok(study.preset.formula.trim().length > 5, `${study.preset.id} states its formula`);
    assert.ok(study.preset.readout.trim().length > 5, `${study.preset.id} states its readout`);
    assert.notEqual(
      study.preset.formula.trim(),
      study.preset.readout.trim(),
      `${study.preset.id} keeps formula and readout distinct`,
    );
  }
  for (const id of [
    "method-profile",
    "method-logistic-tree",
    "method-logistic-sweep",
    "method-cusp-pitchfork",
    "method-fold-a2",
    "method-cusp-surface",
    "method-bimodal-map",
    "method-torus-map",
    "method-shilnikov",
  ]) {
    assert.ok(ids.has(id), `the selector offers ${id}`);
  }
  const profile = studies.find((study) => study.preset.id === "method-profile");
  assert.match(profile?.preset.readout ?? "", /cubic spans/);
  assert.match(profile?.preset.readout ?? "", /circle arcs/);
  assert.match(profile?.preset.readout ?? "", /smooth cubic Bézier spans/);
});

test("every method study carries a clean vine over its hidden base guide", () => {
  const studies = buildVarietyStudies();
  assert.equal(studies.length, 9);
  for (const study of studies) {
    const svg = study.vineSvg;
    assert.match(svg, /<svg /);
    assert.match(svg, /fill="#ffffff"/);
    assert.ok(!/data-role="arc"/.test(svg), `${study.preset.id}: vine omits pastel arcs`);
    assert.ok(!/°<\/text>/.test(svg), `${study.preset.id}: vine omits angle labels`);
    assert.ok(
      /data-role="study-vine"|data-role="clean-vine"/.test(svg),
      `${study.preset.id}: vine draws a clean monoline`,
    );
    assert.ok(/data-role="leaves"/.test(svg), `${study.preset.id}: vine carries leaf decorations`);
    if (study.preset.id !== "method-profile") {
      assert.match(
        svg,
        /stroke="none" data-role="guide"/,
        `${study.preset.id}: base curve is hidden with stroke none`,
      );
    }
    assert.ok(svg.length < 600000, `${study.preset.id}: vine figure stays lightweight`);
  }
});

test("every method study draws a 2 pt main curve with 1 pt formula outlier sides and no crossings", () => {
  const studies = buildVarietyStudies();
  assert.equal(studies.length, 9);
  for (const study of studies) {
    const svg = study.outlierSvg;
    assert.match(svg, /data-role="outlier-figure"/);
    const mainCount = (svg.match(/data-role="main-curve"/g) ?? []).length;
    const sideCount = (svg.match(/data-role="outlier-curve"/g) ?? []).length;
    assert.ok(mainCount >= 1, `${study.preset.id}: draws a main curve`);
    assert.ok(sideCount >= mainCount * 2, `${study.preset.id}: draws two outlier sides per main curve`);
    assert.match(
      svg,
      /stroke-width="2"[^>]*data-role="main-curve"|data-role="main-curve"[^>]*stroke-width="2"/,
    );
    assert.match(svg, /data-role="outlier-curve"/);
    assert.ok(
      (svg.match(/stroke-width="1"[^>]*data-role="outlier-curve"/g) ?? []).length === sideCount,
      `${study.preset.id}: outlier sides are 1 pt`,
    );
    assert.ok(
      (svg.match(/stroke-width="2"[^>]*data-role="main-curve"/g) ?? []).length === mainCount,
      `${study.preset.id}: main curve is 2 pt`,
    );
    assert.match(svg, /data-intersections="0"/, `${study.preset.id}: no unflagged crossings`);
    assert.match(svg, /data-flagged="false"/, `${study.preset.id}: no intersection flags`);
    assert.ok(!/data-role="intersection"/.test(svg), `${study.preset.id}: no red marker when clear`);
    assert.ok(study.outlierDeltaPercent > 0, `${study.preset.id}: a visible variation is kept`);
    assert.match(study.plainSvg, /<svg /);
    assert.ok(
      !/data-role="vine-arcs"|data-role="clean-vine"/.test(study.plainSvg),
      `${study.preset.id}: plain image has no vine`,
    );
    assert.match(study.studyUid, /^study-variety-/, `${study.preset.id}: has a stable Study row uid`);
    assert.ok(study.outlierSvg.length < 400000, `${study.preset.id}: outlier figure stays lightweight`);
  }
});

test("outlier intersection checks flag a crossing and shrink variation to avoid one", () => {
  const a: [number, number] = [0, 0];
  const b: [number, number] = [1, 0];
  const c: [number, number] = [0.5, -1];
  const d: [number, number] = [0.5, 1];
  assert.ok(segmentIntersection(a, b, c, d), "crossing segments intersect");
  const crossingVariants = () => ({
    main: [[a, b] as [number, number][]],
    plus: [[c, d] as [number, number][]],
    minus: [
      [
        [0, -2],
        [1, -2],
      ] as [number, number][],
    ],
  });
  assert.equal(countBandIntersections(crossingVariants()).count, 1);
  const flagged = buildOutlierStudySvg(crossingVariants, {
    title: "crossing test",
    subtitle: "one flagged crossing",
    deltas: [0.05],
  });
  assert.equal(flagged.flagged, true);
  assert.equal(flagged.intersections, 1);
  assert.match(flagged.svg, /data-flagged="true"/);
  assert.match(flagged.svg, /data-role="intersection"/);

  const safeVariants = (delta: number) => {
    const y = delta >= 0.04 ? 0 : -0.1;
    return {
      main: [[a, b] as [number, number][]],
      plus: [
        [
          [0.5, y - 1],
          [0.5, y + 0.01],
        ] as [number, number][],
      ],
      minus: [
        [
          [0, -2],
          [1, -2],
        ] as [number, number][],
      ],
    };
  };
  const avoided = buildOutlierStudySvg(safeVariants, {
    title: "avoidance test",
    subtitle: "shrinks the variation",
    deltas: [0.05, 0.03],
  });
  assert.equal(avoided.flagged, false);
  assert.equal(avoided.intersections, 0);
  assert.equal(avoided.delta, 0.03);
  assert.match(avoided.svg, /data-intersections="0"/);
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
