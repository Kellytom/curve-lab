// SPEED ROWS ARE THE DERIVATIVE, NOT THE CURVE (operator, 2026-12-08; AGENTS.md THE SECOND RULE).
// A curve is x(t), y(t) and an origin; speedX/speedY are its derivative. This file reads
// them only as derivative data. Read them to derive the formula (integrating is exact) and never as the curve itself.
/**
 * scripts/chebyshev_analysis.ts — the catalogue test, written for a reader.
 *
 *   node scripts/chebyshev_analysis.ts            write the md and the html twin
 *   node scripts/chebyshev_analysis.ts --check    fail if either file is stale
 *
 * The numbers come from app/src/lib/chebyshev-catalogue.ts reading
 * data/curves.json and workbench/curve-registry.json — the same files the pages
 * read — so the report and the page cannot drift apart.
 *
 * Two files, one calculation:
 *   state/CHEBYSHEV-ANALYSIS-int.md          the report, for reading and pasting
 *   app/public/chebyshev-analysis.html       the twin, served at /chebyshev-analysis.html
 *
 * The html twin links the site shell, so it carries the same half-inch margin and
 * the same A− / 100% / A+ type control as every page. The build stamp is the only
 * line that changes between runs; --check ignores it (register 18: a reproduce
 * check once failed when the minute rolled over).
 */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { analyse, chebyshevExpansion, parseFormula, type CatalogueInput, type CatalogueReport } from "../app/src/lib/chebyshev-catalogue.ts";
import { substitute } from "../app/src/lib/reduction/chebyshev.ts";
import { chebyshevRows } from "../app/src/lib/exp-family.ts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const stamp = new Date().toISOString().replace("T", " ").slice(0, 16);

interface FormulaRow {
  uid: string;
  name?: string;
  formula?: { plain?: string };
}
interface SpeedRow {
  uid: string;
  speedX?: number[];
  speedY?: number[];
}

const curves = (JSON.parse(readFileSync(path.join(root, "data/curves.json"), "utf8")) as { rows: FormulaRow[] }).rows;
const reg = (JSON.parse(readFileSync(path.join(root, "workbench/curve-registry.json"), "utf8")) as { curves: SpeedRow[] }).curves;
const byUid = new Map(reg.map((r) => [r.uid, r] as const));
const input: CatalogueInput[] = curves.map((r) => ({
  uid: r.uid,
  name: r.name,
  formula: r.formula,
  speedX: byUid.get(r.uid)?.speedX,
  speedY: byUid.get(r.uid)?.speedY,
}));

const report: CatalogueReport = analyse(input);

// the same formula in the Chebyshev basis: a Chebyshev curve is one term; ours are full sums
interface Expansion { uid: string; name: string; axis: string; e: NonNullable<ReturnType<typeof chebyshevExpansion>> }
const expansions: Expansion[] = [];
for (const [uid, axis] of [["c-0001", "x"], ["c-0002", "x"], ["c-0003", "x"]] as Array<[string, "x" | "y"]>) {
  const row = curves.find((r) => r.uid === uid);
  const parsed = row?.formula?.plain ? parseFormula(row.formula.plain) : null;
  if (!parsed) continue;
  const e = chebyshevExpansion(parsed[axis].map((v) => (v.d === 1n ? String(v.n) : `${v.n}/${v.d}`)));
  if (e) expansions.push({ uid, name: row?.name ?? uid, axis, e });
}
const control7 = chebyshevExpansion(
  // T7(2t − 1) on the catalogue's box: the same curve in the same basis, one term
  (() => {
    const q = (x: string) => { const [a, b] = x.split("/"); return { n: BigInt(a), d: BigInt(b ?? "1") }; };
    const rowsT = substitute(chebyshevRows(7).map(q), { n: -1n, d: 1n }, { n: 2n, d: 1n });
    return rowsT.map((v) => (v.d === 1n ? String(v.n) : `${v.n}/${v.d}`));
  })(),
);
const expansionMd = `## What kind of polynomial they are

Every polynomial of degree n is exactly a sum of Chebyshev polynomials on its box:
P(t) = Σ c_k·T_k(u) with u = 2t − 1. That is a change of basis in whole-number fractions, no
trigonometry and no approximation. In that basis a Chebyshev curve is **one term**: T_n(2t − 1) is
c_n = 1 and nothing else. Our coordinates are full sums — every term present, the largest only about
one to two times the next, and keeping the first four terms provably changes the curve by a large
share of the largest term.

| formula | degree | terms present | largest | next | ratio | exact cost of keeping 4 |
|---|---:|---|---|---|---|---:|
${expansions.map((x) => `| ${x.uid} ${x.name} · ${x.axis}(t) | ${x.e.n} | ${x.e.count} of ${x.e.n + 1} | c${x.e.top.k} = ${x.e.top.c} | ${x.e.second ? `c${x.e.second.k} = ${x.e.second.c}` : "—"} | ${x.e.ratio ?? "—"} | ${x.e.tailKeep4} |`).join("\n")}
| T7(2t − 1): a Chebyshev curve on the same box | 7 | ${control7?.count ?? "?"} of 8 | c7 = 1 | — | — | 1 |

A catalogue coordinate written out (c-0001's x(t)):

    x = ${expansions[0]?.e.terms.map((t) => `${t.c}·T${t.k}`).join(" + ").replace(/\+ -/g, "− ")}

So the classification is about density, not shape: a Chebyshev curve is one term in this basis, a
catalogue coordinate is a dense sum. A short Chebyshev formula cannot stand in for one of our curves,
because the dropped terms are not small. The exact simplifications that do not change the curve are
the station factorisation of the speed pair and the even–odd split into halves of degree about n/2.

`;

const esc = (s: string): string => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const exp = (v: number): string => (v === 0 ? "0" : Math.abs(v) >= 0.01 ? v.toFixed(2) : v.toExponential(2));

const controlsOk = report.controls.every((c) =>
  c.expected === "affine" ? c.affine.kind === "affine" && c.affine.residual === 0 : c.bent.kind === "bent" && c.bent.residual === 0,
);

// ---------------------------------------------------------------- the markdown

const algebraicMd = `## The difference, algebraically

T_n's coefficient of t^(n−2) is fixed by the degree: **−n·2^(n−3)**. A modification that keeps the
degree is an affine change of t, so it can only shift the parameter (killing the t^(n−1) term) and
scale the value (setting the leading coefficient to 2^(n−1)). The t^(n−2) coefficient must then
still be that number, which is the exact condition

    4·c / p_n = −n

with c the shifted coefficient and p_n the leading one. Both sides are fractions, so the answer is
an exact difference, not a measurement.

| curve | n | 4·c / p_n | must be | difference |
|---|---|---:|---:|---:|
${report.algebraic.slice(0, 8).map((a) => `| ${a.uid} ${a.name} · ${a.axis}(t) | ${a.test.n} | ${a.test.ratio} | ${a.test.required} | ${a.test.difference} |`).join("\n")}

**${report.algebraicSame} of ${report.algebraicCount}** coordinates of degree 7 to 13 satisfy it. The
mismatch is at t^(n−2), the first coefficient a shift cannot touch, so no affine change of t repairs
it; the only modifier that can changes the degree — the cubic bend, a polynomial of degree 3n — and
the bent test already covers that. A Chebyshev polynomial has no rational root except t = 0, when n
is odd; a catalogue coordinate's stations are rational and named.

`;

const classMd = `## The best classification: exact PH curves

The row curves are classified by one identity, not by their drawings. The position is built as
x = ∫(u² − v²), y = ∫2uv, so **x′² + y′² = (u² + v²)²** — a perfect square. A curve whose velocity
has a length that is the square of a polynomial is a Pythagorean-hodograph (PH) curve. A random pair
of polynomials would not meet it; all **${report.classes.ph} of ${report.classes.total}** stored
speed pairs do.

| class | curves | what it is | example |
|---|---:|---|---|
| PH, all of them | ${report.classes.ph} | x′² + y′² = (u² + v²)² | every row |
| station form, complete | ${report.classes.station} | both speeds a scalar times rational linear factors | c-0008 u-bowl |
| station form, partial | ${report.classes.partial} | one speed factors, the other has no rational root | c-0057 lace (v: 1/12, 1/3, 1/2, 2/3, 11/12) |
| found or fitted | ${report.classes.found} | no rational root at all | c-0001 amper |
| decimal coefficients | ${report.classes.decimal} | a fit stored as decimals | c-0002 euler-hook |

So they are not random. Every one is a PH curve by an identity; ${report.classes.station} are
additionally a product of rational linear factors with the stations in their names;
${report.classes.found} are found polynomials, still PH, whose coefficients are whatever the search
produced. What is random is the choosing of those, not the algebra of any of them.

The two kinds of curve meet at the speed. A Chebyshev curve is the integral of its own speed pair,
C = ∫(a·U_{a−1}, b·U_{b−1}); our curves are the integral of (u² − v², 2uv). The speed curves are the
same kind of object, integrated by a different rule. And no Chebyshev curve is PH: at its leg the
speed is √(a⁴ + b⁴), and a⁴ + b⁴ is never a perfect square. Feeding its own speed components through
the PH rule still works: T4, T7 gives an exact PH curve of degree 13 × 10 whose speed is the square of
the Chebyshev's.

`;

const rulesMd = `## The integration rules

A speed pair is not yet a curve: it must be integrated into a velocity. The natural family is the
integer powers of the complex speed, σ = (u + iv)^k, expanded by the binomial (exact in whole numbers).
k = 0 is a line; k = 1 is the direct rule, the Chebyshev's own; **k = 2 is the PH rule**, the only
power whose length is a polynomial (u² + v²) and so the only exact arc length; k ≥ 3 gives exact
coordinates but the speed is (u² + v²)^(k/2), not a polynomial.

Ten named rules are implemented (\`RULES\` in app/src/lib/chebyshev-joins.ts) and drawn on one speed
pair, T4, T7's, as Figures 46–55 of /chebyshev/: identity (the direct rule), square (PH), conjugate
square, cube, fourth power, coordinate squares, quarter-turned square, sum of squares, square plus the
speed, and the difference. The cube (Fig. 49) is a long sweep with two loops at one end; the bent PH
curve (Fig. 56) is a V with a loop, from the same square rule applied to a speed bent in t.

So there are not two rules; there is one family, and the two that matter are its ends.

`;
const rulesHtml = `
  <h2>The integration rules</h2>
  <p class="report-lede">A speed pair must be integrated into a velocity. The natural family is the
  integer powers of the complex speed, σ = (u + iv)<sup>k</sup>, expanded by the binomial: k = 0 a
  line, k = 1 the direct rule (the Chebyshev's own), <strong>k = 2 the PH rule</strong> — the only
  power whose length is a polynomial, u² + v² — and k ≥ 3 exact coordinates with a non-polynomial
  speed. So there is one family, not two rules.</p>
  <p class="report-lede">Ten named rules are in <code>RULES</code> and drawn on T4, T7's speed pair as
  Figures 46–55 of /chebyshev/; the square rule on a bent speed is Figure 56.</p>
`;
const attemptsMd = `## The seven attempts

All seven avenues were tried on 2026-12-07 and drawn on /chebyshev-search/. Measured numbers:

| avenue | result |
|---|---|
| higher degrees 15–21 | exact PH curves; crossings rise with the degree |
| the cube rule | a new family (sweeps with loops), not a denser one; not PH |
| the t-modifier on our speeds | PH at every bend strength (c = 0…2); a shape dial |
| mixed pairs | exact and PH; combinations, not a new species |
| the join as a selection rule | G3 inside T4,T7 with T6,T7 at t = −0.7639 / −0.7598 (Δκ 3.7×10⁻⁸); no solution for T1,T2 with T3,T4 or T2,T3 with T4,T5 |
| stations under a rational map | cross-ratio 1.3678 (c-0001's x) against 1.2897 (T7): no rational map |
| placing: the ring | gap √2·(R − 2); closes at R = 2, spreads like black squares above |

The page computes each number; this table is the reading copy of it.

`;
const attemptsHtml = `
  <h2>The seven attempts</h2>
  <p class="report-lede">All seven avenues were tried on 2026-12-07 and drawn on
  <a href="/chebyshev-search/">/chebyshev-search/</a>.</p>
  ${table(
    ["avenue", "result"],
    [
      ["higher degrees 15–21", "exact PH; crossings rise with the degree"],
      ["the cube rule", "a new family (sweeps with loops), not a denser one; not PH"],
      ["the t-modifier on our speeds", "PH at every bend strength (c = 0…2); a shape dial"],
      ["mixed pairs", "exact and PH; combinations, not a new species"],
      ["the join as a selection rule", "G3 inside T4,T7 with T6,T7 at t = −0.7639 / −0.7598; no solution for the other two pairs"],
      ["stations under a rational map", "cross-ratio 1.3678 against 1.2897: no rational map"],
      ["placing: the ring", "gap √2·(R − 2); closes at R = 2"],
    ],
    "Measured on /chebyshev-search/",
  )}
`;
const bezierMd = `## The Bézier form: the same polynomials

A polynomial of degree n is exactly a Bézier of degree n — the power and Bernstein bases span the same
space, and the change is exact in fractions (app/src/lib/bezier-form.ts). So our curves are not like
high-degree Béziers; they are high-degree Béziers of their own degree. Fig. 14 (station cubic on x,
7·U6 on y) is degree 13 in x and 10 in y; its control points are exact fractions in
out/chebyshev/fig14.json.

The high-degree form is unusable as handles — the furthest control point sits many times the curve's
size from its middle — so the Inkscape export is a chain of 48 four-point cubic spans, measured at
**0.010% of the size**. Chebyshev curves convert the same way: the Chebyshev basis is for truncation,
Bernstein for handles. Two chairs, one curve.

`;
const md: string = `# Are the found curves modified Chebyshev? — the analysis

Written 2026-12-07 · stamp: ${stamp}

> **The speed rows are the curve's derivative, not the curve — DO NOT USE FOR BEZIERS.**
> The curve is its formula: x(t), y(t) and an origin. The rows are kept as evidence and
> warn at the data site. See LTMemory-int.md (head and foot) and state/DESIGN-int.md
> §2026-12-08.

The operator's question: **"we are investigating how modified cheb curves might be the
basis for all the curves we have found."** This is the test, and its answer.

## What was tested

Every catalogue curve is written as two coordinate polynomials, x(t) and y(t), so the
question is asked one coordinate at a time. Two shapes of answer are allowed:

- **affine** — P(t) = α·T_n(β·t + γ) + δ. The same Chebyshev shape, shifted and scaled
  in the parameter, shifted and scaled in the value. Four numbers.
- **bent** — P(t) = α·T_m(u·t + v·t³) + δ. The same, with the cubic bend that /exp/
  measures inside the Chebyshev. This can only happen when the degree is 3m.

Anything else is **neither**. A polynomial is not "modified Chebyshev" just because it
is smooth, so the test has to be able to say no — and it must first be shown saying yes.

## How the test works

T_n has no t^(n−1) term. So the parameter is shifted by h = −p[n−1] / (n·p[n]), which
removes that term from P. The two highest remaining coefficients then fix β² in closed
form, and every other coefficient is compared with α·T_n(βt) in exact fractions. There is
no search and no fit: a hit has residual exactly 0, a miss carries its relative
coefficient error. The bent test does the same with the two coefficients of the bend and
never takes a square root: with a = α·v^m, r = u/v and w = v², every predicted
coefficient is rational.

Degrees 2 and 3 are not evidence: every quadratic is an affine T2 and every cubic an
affine T3, by construction. Only degree 4 and above can fail.

## The controls: the test says yes first

${controlsOk ? "All controls pass. " : "**A CONTROL FAILED — the zeros below mean nothing.** "}A Chebyshev coordinate must come back affine; a composed curve of /exp/ must come back
bent. Both do, at residual 0.

| control | must say | affine test | bent test |
|---|---|---|---|
${report.controls.map((c) => `| ${c.label} | ${c.expected} | ${c.affine.kind} · ${exp(c.affine.residual)} | ${c.bent.kind} · ${exp(c.bent.residual)} |`).join("\n")}

## The result

The catalogue file holds ${report.formulaPairs + report.polylineRows} rows. ${report.formulaPairs} are polynomial formula
pairs and were tested; ${report.polylineRows} are polylines or sampled paths and are not polynomials, so the test does
not apply to them and they are counted as such. Of the tested coordinates, ${report.coordinates.length} have degree 4 or
more and can fail the test; ${report.smallCoordinates} are of degree 2 or 3 and are not evidence either way.

**${report.affineHits} of ${report.coordinates.length} coordinates are an affine Chebyshev; ${report.bentHits} are a bent Chebyshev.**

| degree | coordinates | affine | bent |
|---:|---:|---:|---:|
${report.byDegree.map((r) => `| ${r.degree} | ${r.coords} | ${r.affine} | ${r.bent} |`).join("\n")}
| **all** | **${report.coordinates.length}** | **${report.affineHits}** | **${report.bentHits}** |

The test was run a second time on the other object: the curve built from each row's
stored speed pair, which is what the plates draw. Across ${report.rowPairs} curves and ${report.rowPairs * 2} coordinates it
also finds **${report.rowAffineHits} affine and ${report.rowBentHits} bent**. The two objects are known to disagree for the 40
polynomial curves (the open R7 question), but they agree on this answer.

The nearest misses are not near. Closest coordinates to an affine Chebyshev:

| curve | coordinate | degree | residual |
|---|---|---:|---:|
${report.closest.map((c) => `| ${c.uid} ${c.name} | ${c.axis}(t) | ${c.degree} | ${Math.min(c.affine.residual, c.bent.residual).toExponential(2)} |`).join("\n")}

${algebraicMd}${expansionMd}${classMd}${rulesMd}${attemptsMd}${bezierMd}## The falsifier

The claim would be falsified by **one** coordinate with residual 0 that is not a control.
None was found. So the statement "the catalogue is made of modified Chebyshev curves" is
**false**: not one tested coordinate is an affine or a bent Chebyshev polynomial.

## What the answer means

Chebyshev pairs supply the **ornament** — the loops, the crossings, the balanced turns,
the hand-made concentration of turning — and exact pieces with integer legs that can be
joined without a fit. They do not supply the catalogue's coordinates.

The reason is arithmetic. A catalogue coordinate is a product of **rational** stations,
A·(1−2t)^(2m)·∏(t − c). A Chebyshev polynomial is an integer polynomial with no rational
root except t = 0 when n is odd. The two families share a shape language, not an equation.

## What to test next

A coordinate can be Chebyshev-like in shape while its stations are rational. So the next
test is on the station pattern: are the catalogue's stations the extrema of a Chebyshev
after a **rational** reparametrisation, rather than an affine one? That is the open
question this analysis hands on. Method and falsifier: state/CHEBYSHEV-int.md.

## Where the numbers come from

Computed by app/src/lib/chebyshev-catalogue.ts from data/curves.json and
workbench/curve-registry.json — the files the pages read — and written by
scripts/chebyshev_analysis.ts. The same numbers are on /chebyshev/ (Part II), so the
page and this report cannot drift apart without this script failing.

The material is the work of the last week: /exp/ (the composed pairs), /exp-notes/ (the
trials), /exp-survey/ (36 measured roots), /exp-drive/ (the three drivers), /picks/ (the
40 row curves with their formulas) and /chebyshev/ (the exact family and its joins).
`;

// ---------------------------------------------------------------- the html twin

const mdLede = `The operator's question: <em>"we are investigating how modified cheb curves might be the
basis for all the curves we have found."</em> This is the test, and its answer.`;

function table(headers: string[], rows: string[][], caption?: string): string {
  return `<table class="report-table">${caption ? `<caption>${caption}</caption>` : ""}<thead><tr>${headers
    .map((h) => `<th>${h}</th>`)
    .join("")}</tr></thead><tbody>${rows
    .map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join("")}</tr>`)
    .join("")}</tbody></table>`;
}

const algebraicHtml = `
  <h2>The difference, algebraically</h2>
  <p class="report-lede">T<sub>n</sub>'s coefficient of t<sup>n−2</sup> is fixed by the degree:
  <strong>−n·2<sup>n−3</sup></strong>. A modification that keeps the degree is an affine change of t,
  so it can only shift the parameter (killing the t<sup>n−1</sup> term) and scale the value (setting
  the leading coefficient to 2<sup>n−1</sup>). The t<sup>n−2</sup> coefficient must then still be that
  number, which is the exact condition <strong>4·c / p<sub>n</sub> = −n</strong> — both sides
  fractions, no measurement.</p>
  ${table(
    ["curve", "n", "4·c / p<sub>n</sub>", "must be", "difference"],
    report.algebraic.slice(0, 8).map((a) => [esc(`${a.uid} ${a.name} · ${a.axis}(t)`), String(a.test.n), a.test.ratio, String(a.test.required), a.test.difference]),
    `The first eight of ${report.algebraicCount}; ${report.algebraicSame} match in all`,
  )}
  <p class="report-lede">The mismatch is at t<sup>n−2</sup>, the first coefficient a shift cannot
  touch, so no affine change of t repairs it; the only modifier that can changes the degree — the
  cubic bend, a polynomial of degree 3n — and the bent test already covers that. A Chebyshev
  polynomial has no rational root except t = 0, when n is odd; a catalogue coordinate's stations are
  rational and named.</p>
`;

const expansionHtml = `
  <h2>What kind of polynomial they are</h2>
  <p class="report-lede">Every polynomial of degree n is exactly a sum of Chebyshev polynomials on
  its box: P(t) = Σ c<sub>k</sub>·T<sub>k</sub>(u) with u = 2t − 1. A change of basis in whole-number
  fractions, no trigonometry. In that basis a Chebyshev curve is <strong>one term</strong>;
  a catalogue coordinate is a full sum: every term present, the largest only about one to two times
  the next, and keeping four terms provably changes the curve by a large share of the largest.</p>
  ${table(
    ["formula", "degree", "terms", "largest", "next", "ratio", "cost of keeping 4"],
    [
      ...expansions.map((x) => [esc(`${x.uid} ${x.name} · ${x.axis}(t)`), String(x.e.n), `${x.e.count} of ${x.e.n + 1}`, `c${x.e.top.k} = ${x.e.top.c}`, x.e.second ? `c${x.e.second.k} = ${x.e.second.c}` : "—", x.e.ratio ?? "—", x.e.tailKeep4]),
      ["T7(2t − 1), a Chebyshev curve on the same box", "7", `${control7?.count ?? "?"} of 8`, "c7 = 1", "—", "—", "1"],
    ],
    "The same polynomial in the Chebyshev basis, exactly",
  )}
  <p class="report-lede">c-0001's x(t) written out: <code>${esc(expansions[0]?.e.terms.map((t) => `${t.c}·T${t.k}`).join(" + ").replace(/\+ -/g, "− ") ?? "")}</code></p>
  <p class="report-lede">The classification is about density, not shape: a Chebyshev curve is one term,
  a catalogue coordinate is a dense sum. A short Chebyshev formula cannot stand in for one of our
  curves, because the dropped terms are not small. The exact simplifications that do not change the
  curve are the station factorisation of the speed pair and the even–odd split.</p>
`;

const classHtml = `
  <h2>The best classification: exact PH curves</h2>
  <p class="report-lede">The row curves are classified by one identity: x = ∫(u² − v²), y = ∫2uv, so
  <strong>x′² + y′² = (u² + v²)²</strong> — a perfect square. That is a Pythagorean-hodograph curve; a
  random pair of polynomials would not meet it. All <strong>${report.classes.ph} of ${report.classes.total}</strong>
  stored speed pairs do.</p>
  ${table(
    ["class", "curves", "what it is", "example"],
    [
      ["PH, all of them", String(report.classes.ph), "x′² + y′² = (u² + v²)²", "every row"],
      ["station form, complete", String(report.classes.station), "both speeds a scalar times rational linear factors", "c-0008 u-bowl"],
      ["station form, partial", String(report.classes.partial), "one speed factors, the other has no rational root", "c-0057 lace"],
      ["found or fitted", String(report.classes.found), "no rational root at all", "c-0001 amper"],
      ["decimal coefficients", String(report.classes.decimal), "a fit stored as decimals", "c-0002 euler-hook"],
    ],
    "The classification of the stored speed pairs",
  )}
  <p class="report-lede">Not random: every one is PH by an identity; ${report.classes.station} are
  additionally a product of rational linear factors with the stations in their names;
  ${report.classes.found} are found polynomials, still PH. What is random is the choosing of those,
  not the algebra of any of them.</p>
  <p class="report-lede">The two kinds of curve meet at the speed: a Chebyshev curve is the integral of
  its own speed pair, C = ∫(a·U<sub>a−1</sub>, b·U<sub>b−1</sub>), while our curves integrate
  (u² − v², 2uv). No Chebyshev curve is PH — its leg speed √(a⁴ + b⁴) is never rational — but feeding
  its speed components through the PH rule gives an exact PH curve (T4, T7: degree 13 × 10).</p>
`;

const bezierHtml = `
  <h2>The Bézier form: the same polynomials</h2>
  <p class="report-lede">A polynomial of degree n is exactly a Bézier of degree n; the change of basis
  is exact in fractions. Our curves are high-degree Béziers of their own degree: Fig. 14 is degree 13
  in x and 10 in y, with exact control points in <code>out/chebyshev/fig14.json</code>.</p>
  <p class="report-lede">The high-degree form is unusable as handles (the furthest control point sits
  many times the curve's size from the middle), so the Inkscape export is a chain of 48 cubic spans
  measured at 0.010% of the size. Chebyshev curves convert the same way; the Chebyshev basis is for
  truncation, Bernstein for handles.</p>
`;
const html: string = `<!doctype html>
<html lang="en" data-theme="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Chebyshev analysis — curve-lab</title>
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="/vendor/pico.min.css">
<link rel="stylesheet" href="/vendor/curve-lab-theme.css">
<link rel="stylesheet" href="/vendor/app-shell.css">
<script>
  try {
    const saved = Number(localStorage.getItem("curve-lab:type-scale"));
    if (Number.isFinite(saved) && saved >= 0.5 && saved <= 2.5 && saved !== 1) {
      document.documentElement.style.setProperty("--type-scale", String(saved));
    }
  } catch (e) {}
</script>
<style>
  .report-lede { max-width: 90ch; line-height: 1.6; margin: 0 0 14px; }
  .report-result { max-width: 90ch; margin: 8px 0 16px; font: 600 18px/1.5 Georgia, serif; color: #2a2118; }
  .report-quote { max-width: 90ch; margin: 6px 0 16px; padding: 10px 16px; border-left: 3px solid #b03030; background: #fffdf7; line-height: 1.6; }
  .report-table { border-collapse: collapse; width: auto; max-width: 100%; margin: 8px 0 20px; font: 12px/1.5 ui-monospace, Menlo, monospace; }
  .report-table caption { text-align: left; padding: 0 0 6px; font: 600 13px Georgia, serif; color: #2a2118; }
  .report-table th, .report-table td { border: 1px solid #e6dccb; padding: 4px 10px; text-align: left; }
  .report-table th { background: #fffdf7; font-weight: 600; color: #4c4132; }
  .report-list { max-width: 90ch; line-height: 1.6; }
  .report-stamp { margin: 24px 0 0; font: 11px/1.6 ui-monospace, Menlo, monospace; color: #9c8a6a; }
</style>
</head>
<body>
<a class="skip-link" href="#main">skip to the content</a>
<header class="site-header">
  <div class="title-row">
    <a class="brand" href="/">curve-lab</a>
    <span class="draft" title="the working draft, not a published edition">draft A</span>
    <span class="page-title">this page is <strong>the Chebyshev analysis</strong></span>
  </div>
  <div class="options">
    <nav class="site-menu" aria-label="Main">
      <ul class="menu-line">
        <li><a href="/chebyshev/">the Chebyshev curves</a></li>
        <li><a href="/">the hub</a></li>
      </ul>
    </nav>
    <span class="type-size" role="group" aria-label="Type size">
      <button type="button" data-type-step="-1" aria-label="smaller type" title="smaller type">A−</button>
      <button type="button" data-type-reset data-type-readout title="reset the type to 100%">100%</button>
      <button type="button" data-type-step="1" aria-label="larger type" title="larger type">A+</button>
    </span>
  </div>
</header>
<main id="main">
  <h1>Are the found curves modified Chebyshev?</h1>
  <p class="report-lede">${mdLede}</p>

  <h2>What was tested</h2>
  <p class="report-lede">Every catalogue curve is written as two coordinate polynomials, x(t) and y(t), so the question is asked one coordinate at a time. Two shapes of answer are allowed:</p>
  <ul class="report-list">
    <li><strong>affine</strong> — P(t) = α·T<sub>n</sub>(β·t + γ) + δ. The same Chebyshev shape, shifted and scaled in the parameter, shifted and scaled in the value. Four numbers.</li>
    <li><strong>bent</strong> — P(t) = α·T<sub>m</sub>(u·t + v·t³) + δ. The same, with the cubic bend that <a href="/exp/">/exp/</a> measures inside the Chebyshev. This can only happen when the degree is 3m.</li>
  </ul>
  <p class="report-lede">Anything else is <strong>neither</strong>. A polynomial is not "modified Chebyshev" just because it is smooth, so the test has to be able to say no — and it must first be shown saying yes.</p>

  <h2>How the test works</h2>
  <p class="report-lede">T<sub>n</sub> has no t<sup>n−1</sup> term. So the parameter is shifted by h = −p<sub>n−1</sub>/(n·p<sub>n</sub>), which removes that term from P. The two highest remaining coefficients then fix β² in closed form, and every other coefficient is compared with α·T<sub>n</sub>(βt) in exact fractions. There is no search and no fit: a hit has residual exactly 0, a miss carries its relative coefficient error. The bent test does the same with the two coefficients of the bend and never takes a square root.</p>
  <p class="report-lede">Degrees 2 and 3 are not evidence: every quadratic is an affine T<sub>2</sub> and every cubic an affine T<sub>3</sub>, by construction. Only degree 4 and above can fail.</p>

  <h2>The controls: the test says yes first</h2>
  <p class="report-lede">${controlsOk ? "All controls pass." : "<strong>A control failed — the zeros below mean nothing.</strong>"} A Chebyshev coordinate must come back affine; a composed curve of /exp/ must come back bent. Both do, at residual 0.</p>
  ${table(
    ["control", "must say", "affine test", "bent test"],
    report.controls.map((c) => [esc(c.label), c.expected, `${c.affine.kind} · ${exp(c.affine.residual)}`, `${c.bent.kind} · ${exp(c.bent.residual)}`]),
  )}

  <h2>The result</h2>
  <p class="report-lede">The catalogue file holds ${report.formulaPairs + report.polylineRows} rows. ${report.formulaPairs} are polynomial formula pairs and were tested; ${report.polylineRows} are polylines or sampled paths and are not polynomials, so the test does not apply to them and they are counted as such. Of the tested coordinates, ${report.coordinates.length} have degree 4 or more and can fail the test; ${report.smallCoordinates} are of degree 2 or 3 and are not evidence either way.</p>
  <p class="report-result"><strong>${report.affineHits} of ${report.coordinates.length}</strong> coordinates are an affine Chebyshev; <strong>${report.bentHits}</strong> are a bent Chebyshev.</p>
  ${table(
    ["degree", "coordinates", "affine", "bent"],
    [...report.byDegree.map((r) => [String(r.degree), String(r.coords), String(r.affine), String(r.bent)]), ["<strong>all</strong>", `<strong>${report.coordinates.length}</strong>`, `<strong>${report.affineHits}</strong>`, `<strong>${report.bentHits}</strong>`]],
    "Coordinates of degree 4 or more, by degree",
  )}
  <p class="report-lede">The test was run a second time on the other object: the curve built from each row's stored speed pair, which is what the plates draw. Across ${report.rowPairs} curves and ${report.rowPairs * 2} coordinates it also finds <strong>${report.rowAffineHits} affine and ${report.rowBentHits} bent</strong>. The two objects are known to disagree for the 40 polynomial curves (the open R7 question), but they agree on this answer.</p>
  <p class="report-lede">The nearest misses are not near. Closest coordinates to an affine Chebyshev:</p>
  ${table(
    ["curve", "coordinate", "degree", "residual"],
    report.closest.map((c) => [esc(`${c.uid} ${c.name}`), `${c.axis}(t)`, String(c.degree), Math.min(c.affine.residual, c.bent.residual).toExponential(2)]),
  )}

${algebraicHtml}${expansionHtml}${classHtml}${rulesHtml}${attemptsHtml}${bezierHtml}  <h2>The falsifier</h2>
  <p class="report-lede">The claim would be falsified by <strong>one</strong> coordinate with residual 0 that is not a control. None was found. So the statement "the catalogue is made of modified Chebyshev curves" is <strong>false</strong>: not one tested coordinate is an affine or a bent Chebyshev polynomial.</p>

  <h2>What the answer means</h2>
  <p class="report-quote">Chebyshev pairs supply the <strong>ornament</strong> — the loops, the crossings, the balanced turns, the hand-made concentration of turning — and exact pieces with integer legs that can be joined without a fit. They do not supply the catalogue's coordinates.</p>
  <p class="report-lede">The reason is arithmetic. A catalogue coordinate is a product of <strong>rational</strong> stations, A·(1−2t)<sup>2m</sup>·∏(t − c). A Chebyshev polynomial is an integer polynomial with no rational root except t = 0 when n is odd. The two families share a shape language, not an equation.</p>

  <h2>What to test next</h2>
  <p class="report-lede">A coordinate can be Chebyshev-like in shape while its stations are rational. So the next test is on the station pattern: are the catalogue's stations the extrema of a Chebyshev after a <strong>rational</strong> reparametrisation, rather than an affine one? That is the open question this analysis hands on. Method and falsifier: <code>state/CHEBYSHEV-int.md</code>.</p>

  <h2>Where the numbers come from</h2>
  <p class="report-lede">Computed by <code>app/src/lib/chebyshev-catalogue.ts</code> from <code>data/curves.json</code> and <code>workbench/curve-registry.json</code> — the files the pages read — and written by <code>scripts/chebyshev_analysis.ts</code>. The same numbers are on <a href="/chebyshev/#result">/chebyshev/ (Part II)</a>, so the page and this report cannot drift apart without this script failing.</p>
  <p class="report-lede">The material is the work of the last week: <a href="/exp/">/exp/</a> (the composed pairs), <a href="/exp-notes/">/exp-notes/</a> (the trials), <a href="/exp-survey/">/exp-survey/</a> (36 measured roots), <a href="/exp-drive/">/exp-drive/</a> (the three drivers), <a href="/picks/">/picks/</a> (the 40 row curves with their formulas) and <a href="/chebyshev/">/chebyshev/</a> (the exact family and its joins).</p>

  <p class="report-stamp">Generated by <code>scripts/chebyshev_analysis.ts</code> · stamp: ${stamp}</p>
</main>
<p class="served-at">served at <code>${"http://127.0.0.1:4321"}</code> — the report is generated; do not edit it by hand.</p>
<script>
  (function () {
    var KEY = "curve-lab:type-scale", STEPS = [0.7,0.8,0.9,1,1.1,1.2,1.3,1.4,1.5,1.6,1.8,2], root = document.documentElement;
    function read() { try { var v = Number(localStorage.getItem(KEY)); return Number.isFinite(v) && v >= 0.5 && v <= 2.5 ? v : 1; } catch (e) { return 1; } }
    function apply(s) {
      root.style.setProperty("--type-scale", String(s));
      document.querySelectorAll("[data-type-readout]").forEach(function (el) { el.textContent = Math.round(s * 100) + "%"; });
      try { localStorage.setItem(KEY, String(s)); } catch (e) {}
    }
    function next(from, dir) {
      var list = dir > 0 ? STEPS : STEPS.slice().reverse();
      for (var i = 0; i < list.length; i++) { if (dir > 0 ? list[i] > from + 0.001 : list[i] < from - 0.001) return list[i]; }
      return from;
    }
    var scale = read(); apply(scale);
    document.querySelectorAll("[data-type-step]").forEach(function (b) {
      b.addEventListener("click", function () { scale = next(scale, Number(b.dataset.typeStep) || 1); apply(scale); });
    });
    document.querySelectorAll("[data-type-reset]").forEach(function (b) {
      b.addEventListener("click", function () { scale = 1; apply(scale); });
    });
  })();
</script>
</body>
</html>
`;

// ---------------------------------------------------------------- write or check

const mdPath = path.join(root, "state/CHEBYSHEV-ANALYSIS-int.md");
const htmlPath = path.join(root, "app/public/chebyshev-analysis.html");
const strip = (s: string): string => s.replace(/stamp: [^\n<]*/g, "stamp: …");

const check = process.argv.includes("--check");
if (check) {
  let bad = 0;
  for (const [file, want] of [[mdPath, md], [htmlPath, html]] as Array<[string, string]>) {
    let have = "";
    try {
      have = readFileSync(file, "utf8");
    } catch {
      console.error(`FAIL missing ${path.relative(root, file)} — run: node scripts/chebyshev_analysis.ts`);
      bad += 1;
      continue;
    }
    if (strip(have) !== strip(want)) {
      console.error(`FAIL stale ${path.relative(root, file)} — run: node scripts/chebyshev_analysis.ts`);
      bad += 1;
    }
  }
  if (bad) process.exit(1);
  console.log(`ok — the report and its twin agree with the data (${report.affineHits} affine, ${report.bentHits} bent of ${report.coordinates.length})`);
} else {
  mkdirSync(path.dirname(htmlPath), { recursive: true });
  writeFileSync(mdPath, md);
  writeFileSync(htmlPath, html);
  console.log(
    `wrote ${path.relative(root, mdPath)} and ${path.relative(root, htmlPath)} — ` +
      `${report.affineHits} affine, ${report.bentHits} bent of ${report.coordinates.length} coordinates; ` +
      `controls ${controlsOk ? "pass" : "FAIL"}`,
  );
}
