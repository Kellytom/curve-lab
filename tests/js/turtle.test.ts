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
import { turtleSvg } from "../../app/src/lib/turtle-svg.ts";

const sources = [
  "../../app/src/lib/turtle-commands.ts",
  "../../app/src/lib/turtle-path.ts",
  "../../app/src/lib/turtle-svg.ts",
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

test("the lattice button scales moves and radii by 5 without changing headings", () => {
  const scaled = scaleTurtleScript(TURTLE_EXAMPLE_SCRIPT, 5);
  assert.match(scaled, /^forward 5 E$/m);
  assert.match(scaled, /^arc left to 80° radius 5$/m);
  assert.match(scaled, /^curve left by 15° radius 10$/m);
  assert.match(scaled, /^forward 5$/m);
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
  assert.ok(result.companions.joins.some((join) => join.kind === "round"));
  assert.ok(result.companions.joins.some((join) => join.kind === "bevel"));
  assert.ok(result.problems.some((problem) => problem.kind === "companion-arc-collapse"));
  assert.ok(result.companions.intersections >= 1, "crossings are reported, not hidden");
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

test("the SVG and JSON record expose the high-level curve, companion controls hooks and problems", () => {
  const result = buildTurtle(TURTLE_EXAMPLE_SCRIPT);
  const svg = turtleSvg(result);
  assert.match(svg, /data-role="turtle-main-path"/);
  assert.match(svg, /data-role="turtle-companions"/);
  assert.match(svg, /data-role="turtle-companion-left"/);
  assert.match(svg, /data-role="turtle-companion-right"/);
  assert.match(svg, /<g data-role="turtle-main"[^>]*stroke-width="2"/);
  assert.match(svg, /<path d="[^"]+" data-role="turtle-main-path"/);
  assert.match(svg, /<g data-role="turtle-companions"[^>]*stroke-width="1"/);
  assert.match(svg, /data-role="turtle-x-axis"/);
  assert.match(svg, /data-role="turtle-lead-in-flourish"/);
  assert.match(svg, /data-role="turtle-end-flourish"/);
  assert.match(svg, /data-role="turtle-problems"/);
  assert.match(svg, /data-role="turtle-problem"/);

  const record = turtleRecordPayload(result, { script: TURTLE_EXAMPLE_SCRIPT });
  assert.equal(record.format, "curve-lab.turtle-curve/1");
  assert.equal(record.tableVersion, "turtle-tables/1");
  assert.equal(record.lines.length, 11);
  assert.equal(record.lines[2].line, 3);
  assert.ok(record.highLevel?.corners);
  assert.equal(record.highLevel?.end.closed, true);
  assert.ok(record.companions && record.companions.intersections >= 1);
});
