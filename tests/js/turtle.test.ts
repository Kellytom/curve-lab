// Guards for the turtle high-level curve: deterministic sentence translation,
// line-numbered parsing, exact rational-circle geometry (no sin/cos/tan),
// whole-path high-level curve with internal corners, companion sides and
// problem reporting.

import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import {
  TURTLE_EXAMPLE_SCRIPT,
  TURTLE_EXAMPLE_SENTENCE,
  parseTurtleScript,
  scaleTurtleScript,
  translateTurtleSentence,
} from "../../app/src/lib/turtle-commands.ts";
import {
  buildTurtle,
  headingDegrees,
  nearestRationalDirection,
  turtleRecordPayload,
} from "../../app/src/lib/turtle-path.ts";
import { turtleSvg, TURTLE_BRANCH_COLORS } from "../../app/src/lib/turtle-svg.ts";
import { TURTLE_GALLERY } from "../../app/src/lib/turtle-gallery.ts";
import { solveVarietyCurve, varietyFitExplanation } from "../../app/src/lib/variety-solver.ts";
import {
  analyseCompound,
  analyseCubicChain,
  analysePath,
  analysePolyline,
  type CubicSpan,
  type Point,
} from "../../app/src/lib/path-analysis.ts";
import {
  moveTurtleEditPoint,
  nudgeTurtleCurve,
  setTurtlePointHeading,
  setTurtlePointRadius,
  setTurtlePointSide,
  turtleEditPoints,
} from "../../app/src/lib/turtle-edit.ts";

const sources = [
  "../../app/src/lib/turtle-commands.ts",
  "../../app/src/lib/turtle-path.ts",
  "../../app/src/lib/turtle-svg.ts",
  "../../app/src/lib/turtle-edit.ts",
  "../../app/src/lib/turtle-gallery.ts",
  "../../app/src/lib/path-analysis.ts",
].map((path) => readFileSync(fileURLToPath(new URL(path, import.meta.url)), "utf8"));

test("turtle geometry uses rational circle points, not sin/cos/tan or random numbers", () => {
  for (const source of sources) {
    assert.ok(!/Math\.(?:sin|cos|tan)\b/.test(source), "no Math.sin/cos/tan in turtle code");
    assert.ok(!/Math\.random|SplitMix64|splitmix|xoshiro|PCG/.test(source), "no RNG in turtle code");
  }
});

test("the example sentence translates deterministically to the numbered example script", () => {
  const first = translateTurtleSentence(TURTLE_EXAMPLE_SENTENCE);
  const second = translateTurtleSentence(TURTLE_EXAMPLE_SENTENCE);
  assert.equal(first.ok, true);
  assert.equal(first.script, TURTLE_EXAMPLE_SCRIPT);
  assert.equal(first.script, second.script);
  assert.equal(first.tableVersion, second.tableVersion);
  assert.equal(first.lines.length, 11);
});

test("the worked example uses the 5 / 10 / 20 preset lattice and scales ×5 without changing headings", () => {
  assert.match(TURTLE_EXAMPLE_SCRIPT, /^forward 5 E$/m);
  assert.match(TURTLE_EXAMPLE_SCRIPT, /^arc left to 80° radius 5$/m);
  assert.match(TURTLE_EXAMPLE_SCRIPT, /^curve left by 15° radius 10$/m);
  assert.match(TURTLE_EXAMPLE_SCRIPT, /^forward 5$/m);
  const scaled = scaleTurtleScript(TURTLE_EXAMPLE_SCRIPT, 5);
  assert.match(scaled, /^forward 25 E$/m);
  assert.match(scaled, /^arc left to 80° radius 25$/m);
  assert.match(scaled, /^curve left by 15° radius 50$/m);
  assert.match(scaled, /^forward 25$/m);
  assert.match(scaled, /^end$/m);
});

test("the worked example is one high-level curve with internal corners and closed on the x-axis", () => {
  const result = buildTurtle(TURTLE_EXAMPLE_SCRIPT);
  assert.equal(result.ok, true, JSON.stringify(result.errors));
  assert.ok(result.curve && result.companions);
  assert.equal(result.curve.primitives.length, 8);
  assert.equal(result.curve.corners.length, 1, "the sharp direction change is an internal corner");
  assert.equal(result.curve.corners[0].line, 7);
  assert.equal(result.curve.corners[0].side, "right");
  assert.equal(result.curve.closed, true);
  assert.equal(result.curve.end.y.n, 0n);
  assert.equal(headingDegrees(result.curve.end.dir), 0);
  assert.equal(result.curve.tier, "rational");
  assert.ok(result.curve.approxAngles, "80° / 280° / 15° are rational-table approximations of degrees");
  assert.ok(result.companions.left.length > 0 && result.companions.right.length > 0);
  assert.equal(result.companions.law, "variety-formula");
  assert.ok(result.varietyFit, "a real variety formula is fitted over the whole path");
  assert.equal(result.companions.familyId, result.varietyFit?.familyId);
  assert.equal(result.varietyFit?.familyId, "catastrophe-cliff", "the sharp-drop variety family wins");
  assert.ok((result.varietyFit?.residual ?? 1) < 0.15, "the rough fit has a measured residual");
  assert.ok(
    (result.varietyFit?.maxDropSlope ?? 0) > 20,
    `the fitted grey shape has a measured sharp drop (slope ${result.varietyFit?.maxDropSlope})`,
  );
  assert.match(result.varietyFit!.formulaWithParams, /3s² − 2s³/);
  assert.match(result.varietyFit!.leftFormulaWithParams, /x = u/);
  assert.notEqual(result.varietyFit!.leftFormulaWithParams, result.varietyFit!.rightFormulaWithParams);
  assert.match(varietyFitExplanation(result.varietyFit), /rough fit/);
  assert.match(varietyFitExplanation(result.varietyFit), /sharp drop/);
  assert.equal(result.companions.leftWidth, 0.5);
  assert.equal(result.companions.rightWidth, 0.5);
  assert.notDeepEqual(result.companions.leftParams, result.varietyFit?.params);
  assert.notDeepEqual(result.companions.rightParams, result.varietyFit?.params);
  assert.ok(result.varietyFit!.greyPoints.length > 2);
  assert.equal(result.problems.length, 0, "formula-side crossings are readouts, not problems");
  assert.ok(result.companions.intersections >= 1, "crossings are counted, not hidden");
});

test("branch, diverge and fork add deterministic side traces without moving the main turtle", () => {
  const script = [
    "begin",
    "forward 1 E",
    "arc left to 80° radius 1",
    "branch left by 30 radius 1 forward 1",
    "branch right by 30 forward 1",
    "diverge both by 45 radius 1",
    "fork levels 2 angle 25 length 1 ratio 1/2",
    "curve left by 15° radius 2",
    "curve right by 15° radius 2",
    "turn right to S",
    "forward 1",
    "curve left to 280° radius 4",
    "arc left to 0° on x-axis",
    "end",
  ].join("\n");
  const parsed = parseTurtleScript(script);
  assert.equal(parsed.ok, true, JSON.stringify(parsed.errors));
  const kinds = new Set(parsed.commands.map((command) => command.kind));
  for (const kind of ["branch", "diverge", "fork"]) assert.ok(kinds.has(kind), `${kind} parses`);
  const built = buildTurtle(script);
  assert.equal(built.ok, true, JSON.stringify(built.errors));
  assert.ok(built.curve);
  assert.equal(built.curve.closed, true);
  const branches = built.curve.primitives.filter((primitive) => primitive.branch);
  assert.ok(branches.length >= 10, `branch primitives exist (${branches.length})`);
  assert.ok(branches.some((primitive) => primitive.branch?.startsWith("fork-")));
  assert.ok(branches.some((primitive) => primitive.branch?.startsWith("diverge-")));
  const mainPrimitives = built.curve.primitives.filter((primitive) => !primitive.branch);
  assert.equal(mainPrimitives.length, 7, "branching does not alter the main trace");
  const svg = turtleSvg(built);
  assert.match(svg, /data-role="turtle-main-path"/);
  assert.match(svg, /data-role="turtle-branch-path"/);
  const branchPoint = turtleEditPoints(built.curve).find((point) =>
    branches.some((primitive) => primitive.line === point.line),
  );
  assert.ok(branchPoint && !branchPoint.movable && /branch/i.test(branchPoint.reason ?? ""));

  const spiralScript = [
    "begin",
    "forward 1 E",
    "spiral left turns 1 radius 1 ratio 3/4",
    "branch left by 40 radius 2 forward 1",
    "curve right by 15° radius 1",
    "arc left to 0° on x-axis",
    "end",
  ].join("\n");
  const spiral = buildTurtle(spiralScript);
  assert.equal(spiral.ok, true, JSON.stringify(spiral.errors));
  assert.ok(spiral.curve && spiral.curve.closed);
  const spiralArcs = spiral.curve.primitives.filter((primitive) => primitive.text.startsWith("spiral "));
  assert.equal(spiralArcs.length, 4, "one spiral turn is four quarter arcs");
  assert.ok(spiralArcs.every((primitive) => primitive.arc?.turnDeg === 90));
  assert.ok(
    spiralArcs.every((primitive) => primitive.branch === undefined),
    "spiral moves the main trace",
  );
  const scaledSpiral = scaleTurtleScript(spiralScript, 5);
  assert.match(scaledSpiral, /spiral left turns 1 radius 5 ratio 3\/4/);
  assert.match(scaledSpiral, /branch left by 40 radius 10 forward 5/);

  const bad = parseTurtleScript(
    [
      "begin",
      "branch middle by 30 forward 1",
      "diverge both by 30",
      "fork levels 0 angle 30 length 1 ratio 1/2",
      "end",
    ].join("\n"),
  );
  assert.equal(bad.ok, false);
  assert.deepEqual(
    bad.errors.map((error) => error.line),
    [2, 3, 4],
  );
});

test("the gallery has forty-seven cards in four families, with edit copies 0024–0044 and four 0023 variations", () => {
  assert.equal(TURTLE_GALLERY.length, 47);
  assert.equal(new Set(TURTLE_GALLERY.map((example) => example.uid)).size, 47);
  const byId = new Map(TURTLE_GALLERY.map((example) => [example.id, example]));
  assert.equal(byId.get("0001")?.family, "reference");
  assert.equal(byId.get("0001")?.script, TURTLE_EXAMPLE_SCRIPT);
  const familyCount = (family: string) =>
    TURTLE_GALLERY.filter((example) => example.family === family).length;
  assert.equal(familyCount("reference"), 1);
  assert.equal(familyCount("family-1"), 21);
  assert.equal(familyCount("family-2"), 4);
  assert.equal(familyCount("edits"), 21);
  for (let index = 0; index < 21; index += 1) {
    const copyId = String(24 + index).padStart(4, "0");
    const originalId = String(2 + index).padStart(4, "0");
    const copy = byId.get(copyId);
    const original = byId.get(originalId);
    assert.ok(copy && original, `${copyId} copies ${originalId}`);
    assert.equal(copy.family, "edits");
    assert.equal(copy.copyOf, originalId);
    assert.equal(copy.uid, `study-variety-turtle-${copyId}`);
    assert.equal(copy.script, original.script, `${copyId} keeps the ${originalId} script`);
  }
  const family2 = ["0023", "0023b", "0023c", "0023d"].map((id) => byId.get(id));
  for (const variant of family2) {
    assert.ok(variant && variant.family === "family-2", `${variant?.id} is in family 2`);
    assert.equal(variant.copyOf, undefined);
    const built = buildTurtle(variant.script, { excludeFitFamilies: variant.excludeFitFamilies });
    assert.equal(
      built.varietyFit?.familyId,
      "convex-cliff",
      `${variant.id} uses the 0023 convexity-rule curve`,
    );
    assert.ok((built.varietyFit?.residual ?? 1) < 0.05, `${variant.id} is a close fit`);
  }
  assert.equal(
    new Set(family2.map((variant) => variant!.script)).size,
    4,
    "the four 0023 cards vary the curve",
  );
  assert.ok(new Set(TURTLE_GALLERY.map((example) => example.method)).size >= 8);
  const commandKinds = new Set<string>();
  let examplesWithBranches = 0;
  const builtCache = new Map<string, ReturnType<typeof buildTurtle>>();
  for (const example of TURTLE_GALLERY) {
    assert.ok(
      !/\b(ladder|descent|fold)\b/i.test(example.name + example.method + example.caption),
      `${example.id} names no banned word`,
    );
    const parsed = parseTurtleScript(example.script);
    assert.equal(parsed.ok, true, `${example.id} parses: ${JSON.stringify(parsed.errors)}`);
    for (const command of parsed.commands) commandKinds.add(command.kind);
    const key = `${example.script}\u0000${(example.excludeFitFamilies ?? []).join(",")}`;
    let built = builtCache.get(key);
    if (!built) {
      built = buildTurtle(example.script, { excludeFitFamilies: example.excludeFitFamilies });
      builtCache.set(key, built);
    }
    assert.equal(built.ok, true, `${example.id} builds: ${JSON.stringify(built.errors)}`);
    assert.ok(built.curve, `${example.id} has a curve`);
    assert.equal(built.curve.closed, true, `${example.id} closes on the x-axis`);
    assert.equal(headingDegrees(built.curve.end.dir), 0, `${example.id} ends heading E`);
    assert.ok(built.varietyFit, `${example.id} has a fitted variety formula`);
    assert.ok(built.curve.primitives.length > 1, `${example.id} has primitives`);
    const isFamily1 = example.family === "family-1";
    const isCopy = example.family === "edits";
    const svg = turtleSvg(built, {
      title: `${example.id} test`,
      showFit: true,
      showCompanions: example.family === "reference" || isCopy,
      showMain: !isFamily1,
    });
    assert.match(
      svg,
      /data-role="turtle-variety-fit-path"/,
      `${example.id} draws the fitted grey variety curve`,
    );
    assert.match(
      svg,
      /data-role="turtle-variety-fit-path"[^>]*vector-effect="non-scaling-stroke"/,
      `${example.id} keeps its grey curve at display width`,
    );
    if (example.family === "family-1") {
      assert.ok(!/data-role="turtle-main-path"/.test(svg), `${example.id} shows only the grey variety curve`);
      assert.ok(!/data-role="turtle-main"/.test(svg), `${example.id} hides the black turtle curve`);
      assert.ok(!/data-role="turtle-branch-path"/.test(svg), `${example.id} hides branches`);
      assert.ok(!/data-role="turtle-companions"/.test(svg), `${example.id} hides companion sides`);
      assert.ok(!/data-role="turtle-markers"/.test(svg), `${example.id} hides markers`);
    } else {
      assert.match(svg, /data-role="turtle-main-path"/, `${example.id} draws its main path`);
    }
    if (built.curve.primitives.some((primitive) => primitive.branch)) {
      examplesWithBranches += 1;
      if (!isFamily1)
        assert.match(svg, /data-role="turtle-branch-path"/, `${example.id} draws branch traces`);
    }
    if (example.family === "family-2") {
      assert.match(svg, /data-role="turtle-variety-fit"/, `${example.id} shows the variety curve`);
      assert.ok(
        !/data-role="turtle-companions"/.test(svg),
        `${example.id} shows the turtle curve without side clutter`,
      );
    }
    if (isCopy) {
      assert.match(
        svg,
        /data-role="turtle-main-path"/,
        `${example.id} preserves the copy's black turtle curve`,
      );
      assert.match(svg, /data-role="turtle-variety-fit"/, `${example.id} preserves the copy's grey fit`);
      assert.match(
        svg,
        /data-role="turtle-companions"/,
        `${example.id} preserves the copy's companion sides`,
      );
      const original = byId.get(example.copyOf!);
      assert.ok(original && original.script === example.script, `${example.id} matches its original script`);
    }
  }
  assert.ok(examplesWithBranches >= 30, `most archetypes use branches (${examplesWithBranches})`);
  for (const kind of ["branch", "diverge", "fork", "spiral"]) {
    assert.ok(commandKinds.has(kind), `gallery exercises ${kind}`);
  }

  const binary = turtleSvg(buildTurtle(byId.get("0007")!.script), { title: "binary split" });
  const binaryColors = [...binary.matchAll(/data-role="turtle-branch-path"[^>]*stroke="([^"]+)"/g)].map(
    (match) => match[1],
  );
  assert.equal(binaryColors.length, 2, "the fork has two top-level branches");
  assert.deepEqual(
    new Set(binaryColors),
    new Set(TURTLE_BRANCH_COLORS.pair),
    "a binary split uses two complementary pastels",
  );
  const multiScript =
    "begin\nforward 5 E\nbranch left by 30 forward 5\nbranch right by 30 forward 5\nbranch left by 60 radius 5\nend";
  const multi = buildTurtle(multiScript);
  assert.equal(multi.ok, true, JSON.stringify(multi.errors));
  const multiSvg = turtleSvg(multi, { title: "three branch groups" });
  const multiColors = [...multiSvg.matchAll(/data-role="turtle-branch-path"[^>]*stroke="([^"]+)"/g)].map(
    (match) => match[1],
  );
  assert.ok(new Set(multiColors).size >= 3, "three or more branch groups use the pastel palette");
  assert.ok(multiColors.every((color) => TURTLE_BRANCH_COLORS.palette.includes(color)));
});

test("the convexity-rule cliff matches the same 0022 turtle curve far closer than the smoothstep cliff", () => {
  const baseExample = TURTLE_GALLERY[21];
  const solvedExample = TURTLE_GALLERY[22];
  assert.equal(solvedExample.script, baseExample.script, "both cards use the same turtle curve");
  const base = buildTurtle(baseExample.script, { excludeFitFamilies: baseExample.excludeFitFamilies });
  assert.equal(base.ok, true, JSON.stringify(base.errors));
  assert.ok(base.curve?.closed);
  const baseFit = base.varietyFit;
  assert.ok(baseFit);
  assert.equal(baseFit.familyId, "catastrophe-cliff", "0022 keeps the aligned smoothstep cliff solve");
  assert.ok(baseFit.residual < 0.06, `0022 aligned cliff fit is closer than before (${baseFit.residual})`);
  assert.ok(baseFit.params.u2 < 0.5, "0022 crest is recognized early");
  assert.ok(baseFit.maxDropSlope > 20);

  const solved = buildTurtle(solvedExample.script, { excludeFitFamilies: solvedExample.excludeFitFamilies });
  assert.equal(solved.ok, true, JSON.stringify(solved.errors));
  const fit = solved.varietyFit;
  assert.ok(fit);
  assert.equal(fit.familyId, "convex-cliff", "0023 uses the convex conic cliff solve");
  assert.ok(fit.residual < 0.001, `convex solve is near exact (${fit.residual})`);
  assert.ok(fit.residual < baseFit.residual, "convex solve is closer than the 0022 cliff solve");
  assert.ok(Math.abs((fit.params.wall ?? 0) - 1 / 3) < 1e-9, "wall height matches the 5-of-15 climb");
  assert.equal(fit.params.u1, 0.4);
  assert.equal(fit.params.u2, 0.4);
  assert.match(fit.formulaWithParams, /Q\(r\) = 12 − 7r \+ 7r²/);
  assert.match(fit.formulaWithParams, /x = 24τ²\/Q\(τ\)/);
  assert.match(fit.formulaWithParams, /x = \[24 − 14t \+ 50t²\]\/Q\(t\)/);
  assert.match(fit.formulaWithParams, /single crest point x = 2/);
  assert.match(varietyFitExplanation(fit), /convexity rule/);
  assert.match(varietyFitExplanation(fit), /continuous curve/);
  assert.ok(fit.maxDropSlope > 100, `convex crest fall is a steep cliff (${fit.maxDropSlope})`);
});

test("the variety solver fits actual catastrophe/chaos formulas and drives both side widths", () => {
  const cuspTarget = Array.from({ length: 80 }, (_, i) => {
    const u = -1 + (2 * i) / 79;
    return [u, u ** 4 / 4 - (u * u) / 2] as [number, number];
  });
  const cusp = solveVarietyCurve(cuspTarget, { leftWidth: 0.25, rightWidth: 0.75 });
  assert.ok(cusp);
  assert.equal(cusp.familyId, "cusp-potential");
  assert.ok(cusp.residual < 1e-3, `exact cusp potential has residual ${cusp.residual}`);
  assert.ok(cusp.maxDropSlope < 10, "the exact smooth cusp potential has no cliff");
  assert.equal(cusp.params.a, -1);
  assert.equal(cusp.params.b, 0);

  const logisticTarget = Array.from({ length: 80 }, (_, i) => {
    const x = i / 79;
    return [x, 3.5 * x * (1 - x)] as [number, number];
  });
  const logistic = solveVarietyCurve(logisticTarget);
  assert.ok(logistic);
  assert.equal(logistic.familyId, "logistic-graph");
  assert.ok(logistic.residual < 1e-3, `exact logistic graph has residual ${logistic.residual}`);
  assert.ok(logistic.maxDropSlope >= 0);

  const example = buildTurtle(TURTLE_EXAMPLE_SCRIPT);
  assert.ok(example.varietyFit);
  const wide = buildTurtle(TURTLE_EXAMPLE_SCRIPT, { leftWidth: 0.25, rightWidth: 0.75 });
  assert.ok(wide.varietyFit);
  assert.notDeepEqual(wide.varietyFit!.leftPoints, example.varietyFit!.leftPoints);
  assert.notDeepEqual(wide.varietyFit!.rightPoints, example.varietyFit!.rightPoints);
  assert.notDeepEqual(wide.varietyFit!.leftPoints, wide.varietyFit!.rightPoints);
  assert.equal(wide.varietyFit!.leftWidth, 0.25);
  assert.equal(wide.varietyFit!.rightWidth, 0.75);
  assert.equal(wide.varietyFit!.formula, example.varietyFit!.formula, "sides use the same fitted formula");
  assert.notEqual(
    wide.varietyFit!.leftFormulaWithParams,
    example.varietyFit!.leftFormulaWithParams,
    "changing a width changes that side's parameters in the formula",
  );
  assert.match(wide.varietyFit!.leftFormulaWithParams, /fall x = 0\./);
});

test("cardinal straight moves and rational 3-4-5 turns stay on the integer lattice", () => {
  const dir = nearestRationalDirection(36.87);
  assert.deepEqual(nearestRationalDirection(0), {
    x: { n: 1n, d: 1n },
    y: { n: 0n, d: 1n },
    degrees: 0,
    exactAngle: true,
  });
  // the nearest 3-4-5 direction ends on (3, 1) for radius 5 from (0, 0) heading E
  const rational = buildTurtle(
    ["begin", "arc left to 36.87° radius 5", "arc left to 0° on x-axis", "end"].join("\n"),
  );
  assert.equal(rational.ok, true, JSON.stringify(rational.errors));
  assert.ok(rational.curve);
  assert.equal(rational.curve.tier, "integer");
  assert.deepEqual([rational.curve.primitives[0].end.x.n, rational.curve.primitives[0].end.x.d], [3n, 1n]);
  assert.deepEqual([rational.curve.primitives[0].end.y.n, rational.curve.primitives[0].end.y.d], [1n, 1n]);
  assert.ok(dir.x.n !== 0n || dir.x.d !== 1n);
  assert.ok(
    (dir.x.n === 4n && dir.x.d === 5n) || (dir.x.n < dir.x.d && dir.x.d <= 65n),
    "nearest rational direction is an exact fraction",
  );

  const square = buildTurtle(
    [
      "begin",
      "forward 5 N",
      "turn right to E",
      "forward 5 E",
      "turn right to S",
      "forward 5 S",
      "turn right to W",
      "forward 5 W",
      "turn right to E",
      "end",
    ].join("\n"),
  );
  assert.equal(square.ok, true, JSON.stringify(square.errors));
  assert.ok(square.curve);
  assert.equal(square.curve.tier, "integer");
  assert.equal(square.curve.corners.length, 5);
  assert.equal(square.curve.end.y.n, 0n);
});

test("closing on x-axis uses the rational solver and refuses an impossible closing arc", () => {
  const result = buildTurtle(TURTLE_EXAMPLE_SCRIPT);
  const closing = result.curve?.primitives[result.curve.primitives.length - 1];
  assert.ok(closing?.arc);
  assert.ok(closing.arc.radius.n > 0n);
  assert.equal(closing.end.y.n, 0n);
  assert.equal(closing.endDir.x.n, 1n);
  assert.equal(closing.endDir.y.n, 0n);

  const refused = buildTurtle(["begin", "forward 1 S", "arc left to 0° on x-axis", "end"].join("\n"));
  assert.equal(refused.ok, false);
  assert.ok(refused.errors.some((error) => error.message.includes("positive radius")));
});

test("parser and builder report line-numbered errors for bad scripts", () => {
  const parsed = parseTurtleScript(
    ["begin", "forward 0 E", "arc left to 90° radius 0", "bogus 1", "end"].join("\n"),
  );
  assert.equal(parsed.ok, false);
  assert.equal(
    parsed.errors.some((error) => error.line === 2),
    true,
  );
  assert.equal(
    parsed.errors.some((error) => error.line === 3),
    true,
  );
  assert.equal(
    parsed.errors.some((error) => error.line === 4),
    true,
  );

  const missing = buildTurtle("begin\nforward 1 E");
  assert.equal(missing.ok, false);
  assert.equal(
    missing.errors.some((error) => error.message.includes("missing end")),
    true,
  );

  const offAxis = buildTurtle("begin\nforward 1 N\nturn right to E\nend");
  assert.equal(offAxis.ok, false);
  assert.ok(offAxis.errors.some((error) => error.message.includes("baseline gap")));
});

test("curve analysis works on points, tiny-line strokes, cubic chains and turtle curves", () => {
  // Polyline square (Hershey-style tiny lines)
  const square: Point[] = [
    [0, 0],
    [2, 0],
    [2, 2],
    [0, 2],
    [0, 0],
  ];
  const squareAnalysis = analysePolyline(square);
  assert.equal(squareAnalysis.method, "polyline");
  assert.equal(squareAnalysis.closed, true);
  assert.equal(squareAnalysis.length, 8);
  assert.equal(squareAnalysis.area, 4);
  assert.equal(squareAnalysis.selfIntersections, 0);
  assert.ok(Math.abs(squareAnalysis.totalTurningDeg - 360) < 1e-6);
  assert.ok(Math.abs(squareAnalysis.netTurningDeg - 360) < 1e-6);
  assert.equal(squareAnalysis.corners, 4);

  // A figure eight has one crossing pair
  const eight: Point[] = [
    [-1, -1],
    [1, 1],
    [1, -1],
    [-1, 1],
    [-1, -1],
  ];
  assert.equal(analysePolyline(eight).selfIntersections, 1);

  // Hershey-like font glyph: multiple strokes of tiny lines, open paths
  const glyph = analyseCompound([
    {
      label: "H-left",
      points: [
        [0, 10],
        [0, 8],
        [0, 6],
        [0, 4],
        [0, 2],
        [0, 0],
      ],
    },
    {
      label: "H-right",
      points: [
        [6, 10],
        [6, 8],
        [6, 6],
        [6, 4],
        [6, 2],
        [6, 0],
      ],
    },
    {
      label: "H-bar",
      points: [
        [0, 5],
        [2, 5],
        [4, 5],
        [6, 5],
      ],
    },
  ]);
  assert.equal(glyph.pathCount, 3);
  assert.equal(glyph.closedPaths, 0);
  assert.equal(glyph.method, "polyline");
  assert.equal(glyph.bounds.width, 6);
  assert.equal(glyph.bounds.height, 10);
  assert.equal(glyph.totalLength, 26);
  assert.equal(glyph.selfIntersections, 0);

  // Cubic Bézier closed circle approximation: sampled; area positive; length about circumference
  const k = 0.5522847498;
  const circle: CubicSpan[] = [
    { p0: [1, 0], c1: [1, k], c2: [k, 1], p3: [0, 1] },
    { p0: [0, 1], c1: [-k, 1], c2: [-1, k], p3: [-1, 0] },
    { p0: [-1, 0], c1: [-1, -k], c2: [-k, -1], p3: [0, -1] },
    { p0: [0, -1], c1: [k, -1], c2: [1, -k], p3: [1, 0] },
  ];
  const cubicCircle = analyseCubicChain(circle, { closed: true });
  assert.equal(cubicCircle.method, "sampled");
  assert.equal(cubicCircle.sourceKind, "cubic-chain");
  assert.ok(Math.abs(cubicCircle.area - Math.PI) < 0.05);
  assert.ok(Math.abs(cubicCircle.length - 2 * Math.PI) < 0.1);
  assert.equal(cubicCircle.selfIntersections, 0);
  assert.ok(Math.abs(cubicCircle.totalTurningDeg - 360) < 5);

  // mixed pieces (a line and a cubic)
  const mixed = analysePath({
    pieces: [
      { kind: "line", start: [0, 0], end: [1, 0] },
      { kind: "cubic", span: { p0: [1, 0], c1: [1.5, 0], c2: [1.5, 1], p3: [1, 1] } },
    ],
  });
  assert.equal(mixed.sourceKind, "mixed");
  assert.equal(mixed.method, "sampled");
  assert.ok(mixed.length > 2);

  // Turtle high-level curve uses the same module
  const turtle = buildTurtle(TURTLE_EXAMPLE_SCRIPT);
  assert.ok(turtle.analysis);
  assert.equal(turtle.analysis?.method, "sampled");
  assert.ok((turtle.analysis?.length ?? 0) > 0);
  assert.ok((turtle.analysis?.bounds.width ?? 0) > 0);
  assert.ok(Number.isFinite(turtle.analysis?.area));
});

test("turtle points are selectable and edits rewrite the numbered script", () => {
  const result = buildTurtle(TURTLE_EXAMPLE_SCRIPT);
  assert.ok(result.curve);
  const points = turtleEditPoints(result.curve);
  assert.equal(points.length, result.curve.primitives.length * 4);

  const linePoint = points.find((point) => point.line === 2 && point.role === "end");
  assert.ok(linePoint, "the forward 5 E endpoint is selectable");
  const moved = moveTurtleEditPoint(TURTLE_EXAMPLE_SCRIPT, linePoint.id, 1, 0);
  assert.equal(moved.ok, true, moved.message);
  assert.equal(moved.script.split("\n")[1], "forward 6 E");
  assert.equal(buildTurtle(moved.script).ok, true);

  const arcPoint = points.find((point) => point.line === 4 && point.fraction === 0.5);
  assert.ok(arcPoint && arcPoint.kind === "arc");
  const more = nudgeTurtleCurve(TURTLE_EXAMPLE_SCRIPT, arcPoint.id, "more");
  assert.equal(more.ok, true, more.message);
  assert.notEqual(more.script.split("\n")[3], TURTLE_EXAMPLE_SCRIPT.split("\n")[3]);
  const radius = setTurtlePointRadius(TURTLE_EXAMPLE_SCRIPT, arcPoint.id, 5);
  assert.equal(radius.ok, true, radius.message);
  assert.match(radius.script.split("\n")[3], /curve left to .* radius 5/);
  const heading = setTurtlePointHeading(TURTLE_EXAMPLE_SCRIPT, arcPoint.id, 90);
  assert.equal(heading.ok, true, heading.message);
  assert.match(heading.script.split("\n")[3], /to (90°|N) radius 10/);
  const flipped = setTurtlePointSide(TURTLE_EXAMPLE_SCRIPT, arcPoint.id, "right");
  assert.equal(flipped.ok, true, flipped.message);
  assert.match(flipped.script.split("\n")[3], /curve right to/);

  const closingPoint = points.find((point) => point.line === 10 && point.role === "end");
  assert.ok(closingPoint);
  assert.equal(closingPoint.movable, false);
  const refused = moveTurtleEditPoint(TURTLE_EXAMPLE_SCRIPT, closingPoint.id, 1, 0);
  assert.equal(refused.ok, false);
});

test("the SVG and JSON record expose the high-level curve, companion controls hooks and problems", () => {
  const result = buildTurtle(TURTLE_EXAMPLE_SCRIPT);
  const svg = turtleSvg(result);
  assert.match(svg, /data-role="turtle-main-path"/);
  assert.match(svg, /data-role="turtle-companions"/);
  assert.match(svg, /data-role="turtle-companion-left"/);
  assert.match(svg, /data-role="turtle-companion-right"/);
  assert.match(svg, /<g data-role="turtle-main"[^>]*stroke-width="2"/);
  assert.match(svg, /<path d="[^"]+" data-role="turtle-main-path"[^>]*vector-effect="non-scaling-stroke"/);
  assert.match(svg, /data-role="turtle-companions"[^>]*stroke-width="1"/);
  assert.match(svg, /data-role="turtle-companion-left"[^>]*vector-effect="non-scaling-stroke"/);
  assert.match(svg, /data-role="turtle-variety-fit"[^>]*stroke-width="2"/);
  assert.match(svg, /data-role="turtle-variety-fit-path"/);
  assert.match(svg, /data-role="turtle-x-axis"/);
  assert.ok(!/data-role="turtle-lead-in-flourish"/.test(svg), "no entry serif tail");
  assert.ok(!/data-role="turtle-end-flourish"/.test(svg), "no exit serif tail");
  assert.ok(!/data-role="turtle-problem"/.test(svg), "the clean example has no problem markers");
  assert.equal(result.problems.length, 0, "the clean example has no problems");
  assert.match(svg, /data-role="turtle-edit-points"/);
  assert.match(svg, /data-role="turtle-point"/);

  const record = turtleRecordPayload(result, { script: TURTLE_EXAMPLE_SCRIPT });
  assert.equal(record.format, "curve-lab.turtle-curve/1");
  assert.equal(record.tableVersion, "turtle-tables/1");
  assert.equal(record.lines.length, 11);
  assert.equal(record.lines[2].line, 3);
  assert.ok(record.highLevel?.corners);
  assert.equal(record.highLevel?.end.closed, true);
  assert.ok(record.companions && record.companions.intersections >= 1);
  assert.equal(record.companions?.law, "variety-formula");
  assert.equal(record.companions?.familyId, record.varietyFit?.familyId);
  assert.ok(record.varietyFit && record.varietyFit.residual >= 0);
  assert.equal(record.analysis?.method, "sampled");
  assert.ok(Number(record.analysis?.length) > 0);
});
