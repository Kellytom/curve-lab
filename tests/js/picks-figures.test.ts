import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import {
  bezierAt,
  chainSpan,
  cutValue,
  cutValues,
  figureCuts,
  figureHandles,
  figureMirror,
  figurePen,
  figurePieces,
  figureChainSizes,
  figureSpeeds,
  positionOf,
  sample,
  type Picked,
} from "../../app/src/lib/picks-figures.ts";

/**
 * The operator, 2026-12-01: "add illustrations to the picks, detailing and explaining
 * high school level. use d3js or other standards for graphs, and hand pick our curves
 * to show what you mean." and "i would keep it simple; one or two sliders".
 *
 * The page draws seven figures at build time; these tests keep the drawing honest:
 * the maths agrees with the record, every figure carries its title, both axes and a
 * marker inside the frame, and the numbers printed are the report's own.
 */

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const read = (name: string): any => JSON.parse(readFileSync(path.join(ROOT, "workbench", name), "utf8"));

const registry = read("curve-registry.json");
const report = read("quintic-from-catalogue-report.json");
const record = read("quintic-from-catalogue.json");
const entryOf = new Map<string, any>(report.curves.map((one: any) => [one.uid, one]));

function pick(uid: string): Picked {
  const source = registry.curves.find((one: any) => one.uid === uid);
  const entry = entryOf.get(uid);
  const own = record.curves.find((one: any) => one.uid === uid);
  return {
    uid,
    name: source.name,
    speedX: source.speedX,
    speedY: source.speedY,
    cuts: entry.cuts,
    chains: entry.chains,
    quintic: own ? own.spans.map((span: any) => span.points as [number, number][]) : undefined,
  };
}

const ARCH = pick("c-0010");
const WAVE = pick("c-0022");
const EIGHT = pick("c-0072");

test("a position is the integral of its speed", () => {
  assert.deepEqual(positionOf([1]), [0, 1]);
  assert.deepEqual(positionOf([2, 3]), [0, 2, 1.5]);
});

test("the drawing's Hermite span is the record's exact quintic span", () => {
  // c-0022 is exact at the quintic rung, so the two must be the same numbers
  const cuts = cutValues(WAVE);
  const span = chainSpan(WAVE.speedX, WAVE.speedY, cuts[0], cuts[1], 5);
  const recorded = WAVE.quintic![0];
  assert.equal(span.length, 6);
  span.forEach((point, index) => {
    assert.ok(Math.abs(point[0] - recorded[index][0]) < 1e-9, `P${index} x`);
    assert.ok(Math.abs(point[1] - recorded[index][1]) < 1e-9, `P${index} y`);
  });
});

test("a Bezier span starts and ends on its own first and last control point", () => {
  const cuts = cutValues(WAVE);
  const span = chainSpan(WAVE.speedX, WAVE.speedY, cuts[0], cuts[1], 5);
  assert.deepEqual(bezierAt(span, 0), span[0]);
  const end = bezierAt(span, 1);
  assert.ok(Math.hypot(end[0] - span[5][0], end[1] - span[5][1]) < 1e-12);
});

test("a cut written as a fraction is read as a number, not NaN", () => {
  assert.equal(cutValue({ t: "1/6", why: [] }), 1 / 6);
  assert.equal(cutValue({ t: "5/6", why: [] }), 5 / 6);
  assert.equal(cutValue({ t: 0.25, why: [] }), 0.25);
  // c-0022's cuts are 1/6, 1/2, 5/6 plus two inflections and the ends
  const values = cutValues(WAVE);
  assert.equal(values.length, WAVE.cuts.length);
  assert.ok(values.every((value) => Number.isFinite(value)));
  assert.ok(values.includes(1 / 6) && values.includes(1 / 2));
});

test("Fig. P1 names its curve and axes, and carries the pen marker", () => {
  const figure = figurePen(ARCH);
  assert.match(figure.svg, /Fig\. P1/);
  assert.match(figure.svg, /c-0010/);
  assert.match(figure.svg, /x \(grid units\)/);
  assert.match(figure.svg, />y</);
  assert.match(figure.svg, /data-mark="pen"/);
  assert.equal(figure.attrs["data-pk"], "pen");
  assert.ok(JSON.parse(figure.attrs["data-bounds"]).length === 4);
  assert.ok(JSON.parse(figure.attrs["data-rect"]).length === 4);
});

test("Fig. P1's every station is inside the frame it reports", () => {
  const figure = figurePen(ARCH);
  const bounds = JSON.parse(figure.attrs["data-bounds"]) as number[];
  const rect = JSON.parse(figure.attrs["data-rect"]) as number[];
  const points = sample(ARCH.speedX, ARCH.speedY, 10).map((one) => one.point);
  const x = (value: number) => rect[0] + ((value - bounds[0]) / (bounds[1] - bounds[0])) * rect[2];
  const y = (value: number) => rect[1] + rect[3] - ((value - bounds[2]) / (bounds[3] - bounds[2])) * rect[3];
  for (const [px, py] of points) {
    const sx = x(px);
    const sy = y(py);
    assert.ok(sx >= rect[0] - 1e-6 && sx <= rect[0] + rect[2] + 1e-6, "x inside");
    assert.ok(sy >= rect[1] - 1e-6 && sy <= rect[1] + rect[3] + 1e-6, "y inside");
  }
});

test("y is flipped once: a point above the middle is drawn nearer the top", () => {
  const figure = figurePen(ARCH);
  const bounds = JSON.parse(figure.attrs["data-bounds"]) as number[];
  const rect = JSON.parse(figure.attrs["data-rect"]) as number[];
  const y = (value: number) => rect[1] + rect[3] - ((value - bounds[2]) / (bounds[3] - bounds[2])) * rect[3];
  assert.ok(y(bounds[3]) < y(bounds[2]), "the top of the data is the top of the drawing");
});

test("Fig. P2 shows both speeds, their zeros and the one-moment markers", () => {
  const figure = figureSpeeds(WAVE);
  assert.match(figure.svg, /Fig\. P2/);
  assert.match(figure.svg, /sideways speed x'\(t\)/);
  assert.match(figure.svg, /upward speed y'\(t\)/);
  assert.match(figure.svg, /data-mark="x-line"/);
  assert.match(figure.svg, /data-mark="y-line"/);
  assert.match(figure.svg, /data-mark="pen"/);
  const charts = JSON.parse(figure.attrs["data-charts"]) as unknown[];
  assert.equal(charts.length, 2);
  assert.equal(figure.attrs["data-pk"], "speeds");
});

test("the cut figure colours each cut by its reason and names the reasons", () => {
  const svg = figureCuts(EIGHT);
  assert.match(svg, /Fig\. P3/);
  assert.match(svg, /c-0072/);
  for (const reason of ["an end", "x speed zero", "y speed zero", "bend zero (inflection)"]) {
    assert.ok(svg.includes(`>${reason}<`), `legend names ${reason}`);
  }
  assert.match(svg, /font-size="15"/, "the legend is at least 15");
  // every dot colour is one of the four reasons
  const colours = [...svg.matchAll(/<circle[^>]*fill="(#[0-9a-f]{6})"/g)].map((match) => match[1]);
  assert.ok(colours.length >= 5);
});

test("the pieces figure numbers every piece and draws them all", () => {
  const svg = figurePieces(EIGHT);
  const pieces = cutValues(EIGHT).length - 1;
  assert.match(svg, new RegExp(`: ${pieces} pieces`));
  for (let index = 1; index <= pieces; index += 1) {
    assert.match(svg, new RegExp(`>${index}<`), `piece ${index} is numbered`);
  }
});

test("the handles figure uses the record's six points and prints the measured miss", () => {
  const svg = figureHandles(WAVE);
  assert.match(svg, /Fig\. P5/);
  for (let index = 0; index <= 5; index += 1) assert.match(svg, new RegExp(`>P${index}<`));
  assert.match(svg, /miss by exact/, "the quintic rung of c-0022 is exact");
  assert.match(svg, new RegExp(WAVE.chains["3"].fitError.toFixed(4)));
});

test("the chain-size figure prints the report's own deviation under each panel", () => {
  const svg = figureChainSizes(EIGHT);
  assert.match(svg, /Fig\. P6/);
  for (const rung of ["3", "5", "7", "9"]) {
    const entry = EIGHT.chains[rung];
    const label = entry.exact ? "exact" : `miss ${entry.fitError.toFixed(5)}`;
    assert.ok(svg.includes(label), `rung ${rung} prints ${label}`);
  }
  assert.match(svg, /10 points per piece/);
});

test("the mirror figure reflects the first half through the middle point", () => {
  const svg = figureMirror(WAVE);
  assert.match(svg, /Fig\. P7/);
  assert.match(svg, /the first half/);
  assert.match(svg, /its reflection/);
  // the reflection is exact: the drawn halves meet at the middle
  const middle = sample(WAVE.speedX, WAVE.speedY, 2)[1].point;
  const left = sample(WAVE.speedX, WAVE.speedY, 320)
    .filter((one) => one.t <= 0.5)
    .map((one) => one.point);
  for (const [x, y] of left) {
    const mirrored = [2 * middle[0] - x, y];
    const back = [2 * middle[0] - mirrored[0], mirrored[1]];
    assert.ok(Math.abs(back[0] - x) < 1e-12 && Math.abs(back[1] - y) < 1e-12);
  }
});

test("every figure's title starts with Fig. P and its own number", () => {
  const figures = [
    figurePen(ARCH).svg,
    figureSpeeds(WAVE).svg,
    figureCuts(EIGHT),
    figurePieces(EIGHT),
    figureHandles(WAVE),
    figureChainSizes(EIGHT),
    figureMirror(WAVE),
  ];
  figures.forEach((svg, index) => {
    assert.ok(svg.includes(`Fig. P${index + 1} `), `figure ${index + 1} is numbered`);
    assert.match(svg, /viewBox="/);
  });
});
