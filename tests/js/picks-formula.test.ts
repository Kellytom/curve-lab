// The curve's own picture: put t in, get a point. The high-school arithmetic.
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
  figureFormula,
  figureHalf,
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
