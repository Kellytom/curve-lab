// SPEED ROWS ARE THE DERIVATIVE, NOT THE CURVE (operator, 2026-12-08; AGENTS.md THE SECOND RULE).
// A curve is x(t), y(t) and an origin; speedX/speedY are its derivative. This file reads
// them only as derivative data. Read them to derive the formula (integrating is exact) and never as the curve itself.
import { readFileSync } from "node:fs";
import { toFraction, curvePolynomials } from "../src/lib/measure.ts";
import { reduceCurve } from "../src/lib/reduction/reduce.ts";
const reg = JSON.parse(readFileSync(new URL("../../workbench/curve-registry.json", import.meta.url), "utf8"));
const c = reg.curves.find((r) => r.uid === "c-0260");
const u = c.speedX.map((v) => toFraction(v));
const v = c.speedY.map((v) => toFraction(v));
const { x: xPoly } = curvePolynomials(u, v);
const exact = xPoly.map((f) => ({ n: f.n, d: f.d }));
const result = reduceCurve(exact, 20.0, 11, 0.0005, 64);
console.log('pieces', result.piecesCount, 'splits', result.splits, 'met', result.met, 'boundShare', result.boundShare.toExponential(3));
