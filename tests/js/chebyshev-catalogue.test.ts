// The catalogue test behind /chebyshev/ Part II, and the report that carries it.
//
// The operator, 2026-12-07: "we are investigating how modified cheb curves might be the
// basis for all the curves we have found". The question is only worth an answer if the
// test can say yes: the controls here are Chebyshev coordinates (must be affine) and
// composed curves of /exp/ (must be bent). With those passing, the catalogue's zero is a
// real zero, and these tests pin it so a data change re-opens the question instead of
// leaving a stale claim on the page.
//
// The last test runs the report generator in --check mode: the markdown and its html
// twin must still agree with the data (the build stamp is the one line it ignores,
// register 18).

import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import path from "node:path";
import {
  analyse,
  bentFit,
  chebyshevExpansion,
  coefficientTest,
  controls,
  fromSpeedRows,
  parseFormula,
  affineFit,
  type CatalogueInput,
} from "../../app/src/lib/chebyshev-catalogue.ts";
import { chebyshevRows, polyAtD } from "../../app/src/lib/exp-family.ts";
import { evalChebFloat, substitute } from "../../app/src/lib/reduction/chebyshev.ts";

const root = fileURLToPath(new URL("../../", import.meta.url));

function loadCatalogue(): CatalogueInput[] {
  const curves = JSON.parse(readFileSync(path.join(root, "data/curves.json"), "utf8")).rows as Array<{
    uid: string;
    name?: string;
    formula?: { plain?: string };
  }>;
  const reg = JSON.parse(readFileSync(path.join(root, "workbench/curve-registry.json"), "utf8")).curves as Array<{
    uid: string;
    speedX?: number[];
    speedY?: number[];
  }>;
  const byUid = new Map(reg.map((r) => [r.uid, r] as const));
  return curves.map((r) => ({
    uid: r.uid,
    name: r.name,
    formula: r.formula,
    speedX: byUid.get(r.uid)?.speedX,
    speedY: byUid.get(r.uid)?.speedY,
  }));
}

const report = analyse(loadCatalogue());

test("the printed formula parser reads a known row exactly", () => {
  const plain =
    "x(t) = −12t + 78t² − 611/3t³ + 232t⁴ − 546/5t⁵ + 50/3t⁶ − 3/7t⁷;  y(t) = 16t − 64t² + 356/3t³ − 121t⁴ + 48t⁵ + 10/3t⁶ − 4/7t⁷";
  const p = parseFormula(plain);
  assert.ok(p);
  const text = (rows: Array<{ n: bigint; d: bigint }>) => rows.map((v) => (v.d === 1n ? String(v.n) : `${v.n}/${v.d}`));
  assert.deepEqual(text(p!.x), ["0", "-12", "78", "-611/3", "232", "-546/5", "50/3", "-3/7"]);
  assert.deepEqual(text(p!.y), ["0", "16", "-64", "356/3", "-121", "48", "10/3", "-4/7"]);
  // a polyline is not a polynomial and must be refused, not guessed at
  assert.equal(parseFormula("polyline through 361 stations, (-150, -170.81) to (450, 0)"), null);
});

test("the test can say yes: every control passes at residual 0", () => {
  const cs = controls();
  assert.ok(cs.length >= 9);
  let affineOk = 0;
  let bentOk = 0;
  for (const c of cs) {
    if (c.expected === "affine") {
      assert.equal(c.affine.kind, "affine", `${c.label} must be affine`);
      assert.equal(c.affine.residual, 0, `${c.label} residual`);
      affineOk += 1;
    } else {
      assert.equal(c.bent.kind, "bent", `${c.label} must be bent`);
      assert.equal(c.bent.residual, 0, `${c.label} residual`);
      bentOk += 1;
    }
  }
  assert.ok(affineOk >= 6 && bentOk >= 3);
});

test("the catalogue answer: 0 affine, 0 bent, out of 419 coordinates of degree 4+", () => {
  assert.equal(report.formulaPairs, 213);
  assert.equal(report.polylineRows, 228);
  assert.equal(report.coordinates.length, 419);
  assert.equal(report.smallCoordinates, 7);
  assert.equal(report.affineHits, 0);
  assert.equal(report.bentHits, 0);
  // the other object (the stored speed rows) agrees
  assert.equal(report.rowPairs, 220);
  assert.equal(report.rowAffineHits, 0);
  assert.equal(report.rowBentHits, 0);
  // the closest miss is a real miss, not a rounding of a hit
  const closest = Math.min(...report.coordinates.map((c) => Math.min(c.affine.residual, c.bent.residual)));
  assert.ok(closest > 1e-7 && closest < 1e-5, `closest residual ${closest}`);
});

test("a degree-3 coordinate is not evidence, and a degree-4 one is tested", () => {
  // T3 is an affine T3 by construction, so it is reported "small"
  assert.equal(affineFit(["0", "-3", "0", "4"]).kind, "small");
  // a quartic that is not a Chebyshev is reported neither
  assert.equal(affineFit(["0", "1", "0", "0", "1"]).kind, "neither");
  // T4 is an affine T4
  assert.equal(affineFit(["1", "0", "-8", "0", "8"]).kind, "affine");
  // and no genuine polynomial of degree 4+ is bent unless it is built from the bend
  assert.equal(bentFit(["1", "0", "-8", "0", "8"]).kind, "neither");
});

test("the row-built object is the integral of the speed pair", () => {
  // u = 1, v = 0: x = ∫u² = t, y = 0
  const p = fromSpeedRows([1, 0], [0, 0]);
  const text = (rows: Array<{ n: bigint; d: bigint }>) => rows.map((v) => (v.d === 1n ? String(v.n) : `${v.n}/${v.d}`));
  assert.deepEqual(text(p.x), ["0", "1"]);
  assert.deepEqual(text(p.y), ["0"]);
});

test("the md report and its html twin still agree with the data", () => {
  const out = execFileSync(process.execPath, [path.join(root, "scripts/chebyshev_analysis.ts"), "--check"], {
    cwd: root,
    encoding: "utf8",
  });
  assert.match(out, /ok — the report and its twin agree/);
});

test("the algebraic difference: T_n passes its own coefficient test, the catalogue does not", () => {
  // the coefficient of t^(n−2) is fixed by the degree; T_n must satisfy it exactly
  for (let n = 4; n <= 13; n++) {
    const t = coefficientTest(chebyshevRows(n));
    assert.ok(t, `T${n}`);
    assert.equal(t!.same, true, `T${n} ratio ${t!.ratio} must be ${t!.required}`);
    assert.equal(t!.ratio, String(-n));
    assert.equal(t!.difference, "0");
  }
  // c-0001's x is a septic: the exact fraction, not a rounded score
  const x = coefficientTest(["0", "-12", "78", "-611/3", "232", "-546/5", "50/3", "-3/7"]);
  assert.ok(x);
  assert.equal(x!.n, 7);
  assert.equal(x!.ratio, "-212408/135");
  assert.equal(x!.difference, "-211463/135");
  assert.equal(x!.same, false);
  // a cubic is not evidence: the test refuses to judge it
  assert.equal(coefficientTest(["0", "-3", "0", "4"]), null);
});

test("the report carries the algebraic view over the degree 7–13 base polynomials", () => {
  assert.equal(report.algebraicCount, 316);
  assert.equal(report.algebraicSame, 0);
  for (const a of report.algebraic) {
    assert.ok(a.test.n >= 7 && a.test.n <= 13);
    assert.equal(a.test.same, false);
  }
});

test("in the Chebyshev basis a Chebyshev curve is one term and ours are full sums", () => {
  // the control: T7(2t − 1) on the catalogue's box is c7 = 1 and nothing else
  const q = (x: string) => { const [a, b] = x.split("/"); return { n: BigInt(a), d: BigInt(b ?? "1") }; };
  const control = substitute(chebyshevRows(7).map(q), { n: -1n, d: 1n }, { n: 2n, d: 1n });
  const c7 = chebyshevExpansion(control.map((v) => (v.d === 1n ? String(v.n) : `${v.n}/${v.d}`)));
  assert.ok(c7);
  assert.equal(c7!.count, 1);
  assert.deepEqual(c7!.top, { k: 7, c: "1" });

  // c-0001's x: every term present, the largest only 5262/4345 times the next
  const x = chebyshevExpansion(["0", "-12", "78", "-611/3", "232", "-546/5", "50/3", "-3/7"]);
  assert.ok(x);
  assert.equal(x!.count, 8);
  assert.deepEqual(x!.top, { k: 2, c: "2631/4096" });
  assert.deepEqual(x!.second, { k: 1, c: "4345/8192" });
  assert.equal(x!.ratio, "5262/4345");
  assert.equal(x!.tailKeep4, "54983/430080");

  // the expansion is the same polynomial: both forms agree at a station
  const rows = ["0", "-12", "78", "-611/3", "232", "-546/5", "50/3", "-3/7"];
  const coeffs = rows.map((r) => { const [a, b] = r.split("/"); return { n: BigInt(a), d: BigInt(b ?? "1") }; });
  const terms = x!.terms.map((t) => { const [a, b] = t.c.split("/"); return { n: BigInt(a), d: BigInt(b ?? "1") }; });
  for (const t of [0.1, 0.35, 0.8]) {
    const asNum = (r: string) => { const [a, b] = r.split("/"); return Number(a) / Number(b ?? 1); };
    const want = polyAtD(rows.map(asNum), t);
    const got = evalChebFloat(terms, 2 * t - 1);
    assert.ok(Math.abs(got - want) < 1e-9, `t=${t}: ${got} vs ${want}`);
  }
});
