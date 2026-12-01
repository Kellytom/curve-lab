// The curve's own picture: put t in, get a point.
//
// The operator, 2026-12-01: "how about the picture of the curve? how is anyone
// supposed to understand without that to start?" and "graphically explain
// carefully since i dont believe you actually are using math theorems and
// algorithms like solve y=x^2 when x=0".

import assert from "node:assert/strict";
import test from "node:test";

import {
  coefficient,
  coefficients,
  evaluate,
  figureChains,
  figureDivide,
  frame,
  sample,
  figureFormula,
  figureHalf,
  figureLeaves,
  hermitePiece,
  subPolynomial,
} from "../../app/src/lib/picks-formula-figure.ts";

// c-0022 wave3, from the formula printed for it.
const X = ["0", "-24", "230", "-3196/3", "2664", "-18288/5", "2592", "-5184/7"];
const Y = ["0", "-10", "46", "-72", "36"];

const curve = { uid: "c-0022", name: "wave3", x: X, y: Y, axis: "-79/105" };

test("a fraction in the printed formula is read as its value", () => {
  assert.equal(coefficient("−3196/3"), -3196 / 3);
  assert.equal(coefficient("-79/105"), -79 / 105);
  assert.equal(coefficient("2664"), 2664);
});

test("t = 0 gives the origin, because every term has a t in it", () => {
  assert.equal(evaluate(coefficients(X), 0), 0);
  assert.equal(evaluate(coefficients(Y), 0), 0);
});

test("t = 1/2 gives the point the table prints, to the fraction", () => {
  assert.ok(Math.abs(evaluate(coefficients(X), 0.5) - -79 / 105) < 1e-12);
  assert.ok(Math.abs(evaluate(coefficients(Y), 0.5) - -1 / 4) < 1e-12);
});

test("the two ends are mirrors of each other about the axis", () => {
  const axis = coefficient("-79/105");
  const start = evaluate(coefficients(X), 0);
  const end = evaluate(coefficients(X), 1);
  assert.ok(Math.abs(2 * axis - start - end) < 1e-12);
  assert.ok(Math.abs(evaluate(coefficients(Y), 1)) < 1e-12);
});

test("the figure is drawn, and names the mirror line it cannot be read without", () => {
  const figure = figureFormula(curve);
  assert.match(figure.svg, /<svg /);
  assert.match(figure.svg, /the mirror line/);
  assert.match(figure.svg, /Fig\. P0/);
  const half = figureHalf(curve);
  assert.match(half.svg, /its reflection/);
});

test("a curve with no mirror line gets no half figure", () => {
  const none = figureHalf({ ...curve, axis: null });
  assert.equal(none.svg, "");
});

test("a piece is re-based onto its own parameter exactly", () => {
  // p(s) = s + 2s² at s = 1/2 + v/4 is 1 + 3v/4 + v²/8
  const moved = subPolynomial([0, 1, 2], 0.5, 0.25);
  assert.ok(Math.abs(moved[0] - 1) < 1e-12);
  assert.ok(Math.abs(moved[1] - 0.75) < 1e-12);
  assert.ok(Math.abs(moved[2] - 0.125) < 1e-12);
});

test("a septic piece reproduces a degree-7 curve exactly", () => {
  const septic = hermitePiece(coefficients(X), 7);
  const given = coefficients(X);
  for (let k = 0; k < given.length; k += 1) {
    assert.ok(Math.abs(septic[k] - given[k]) < 1e-9, `coefficient ${k}`);
  }
});

test("the four-degree figure says which descriptions are exact", () => {
  const figure = figureChains(curve);
  assert.match(figure.svg, /degree 9<\/tspan> · 10 spans of 10 points · exact/);
  assert.match(figure.svg, /degree 7<\/tspan> · 8 spans of 8 points · exact/);
  assert.match(figure.svg, /degree 5<\/tspan> · 6 spans of 6 points · worst error 0\.000/);
  assert.match(figure.svg, /degree 3<\/tspan> · 4 spans of 4 points · worst error 0\.2/);
});

test("divide and conquer names the error at each step", () => {
  const figure = figureDivide(curve);
  assert.match(figure.svg, /A as one septic, 8 points — exact/);
  assert.match(figure.svg, /C \(first quarter\) as one quintic, 6 points — worst error 0\.007/);
  assert.match(figure.svg, /C in four cubics, 4 points each — worst error 0\.002/);
});

test("a square stays a square: both axes use one scale", () => {
  const px = coefficients(X);
  const py = coefficients(Y);
  const f = frame(sample(px, py, 240), 340, 300);
  const origin = f.draw([0, 0]);
  const halfX = f.draw([0.5, 0]);
  const halfY = f.draw([0, 0.5]);
  const dx = Math.hypot(origin[0] - halfX[0], origin[1] - halfX[1]);
  const dy = Math.hypot(origin[0] - halfY[0], origin[1] - halfY[1]);
  assert.ok(Math.abs(dx - dy) < 1e-9, `x scale ${dx} and y scale ${dy} differ`);
});

test("the curve is finished in numbered cubic spans", () => {
  const figure = figureLeaves(curve);
  const spans = Number(figure.attrs["data-spans"]);
  const error = Number(figure.attrs["data-error"]);
  assert.ok(spans >= 32, `only ${spans} spans`);
  assert.ok(error <= 3e-5, `error ${error} above the tolerance`);
  assert.match(figure.svg, new RegExp(`Fig\\. P0f · ${spans} cubic spans`));
  assert.match(figure.svg, />48</);
});
