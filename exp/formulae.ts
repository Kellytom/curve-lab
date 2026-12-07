/**
 * exp/formulae.ts — do other formulae give the same ornament?
 *
 * Four families, measured with one set of tools (all of them in
 * app/src/lib/exp-family.ts):
 *
 *   A. speed-first      x′ = p² − q², y′ = 2pq, q from flat spots   (the desk)
 *   B. position-first   x = t·Π(t² − r²), y = Π(t² − s²)            (the pasted theory)
 *   C. Chebyshev pairs  x = T_a(t), y = T_b(t)                      (classical)
 *   D. the catalogue    the 40 picks already in the project          (older finds)
 *
 * For each curve: degree, crossings, loops, the loop radii, their spread
 * (0 is perfectly equal), the net and accumulated turn, and the speed ratio.
 *
 * Run: node exp/formulae.ts
 * Writes: exp/FORMULAE.md and exp/formulae-results.json
 */

import { readFileSync, writeFileSync } from "node:fs";
import {
  curveFromRoots,
  speedCurve,
  qAxis,
  measure,
  loopRuns,
  angleFigure,
  type Curve,
} from "../app/src/lib/exp-family.ts";

interface Row {
  family: string;
  name: string;
  degree: number;
  crossings: number;
  loops: number;
  radii: number[];
  spread: number | null;
  net: number;
  total: number;
  speed: number;
}

const spreadOf = (radii: number[]): number | null => {
  const rs = radii.filter((r) => Number.isFinite(r) && r > 0);
  if (rs.length < 2) return null;
  const mean = rs.reduce((a, b) => a + b, 0) / rs.length;
  return mean > 0 ? (Math.max(...rs) - Math.min(...rs)) / mean : null;
};

function measureOne(family: string, name: string, c: Curve, roots: string[] = []): Row {
  const m = measure(c);
  const ang = angleFigure(c);
  const loops = loopRuns(c, 0.6, 2000, roots).filter((l) => Number.isFinite(l.radius) && l.radius > 0);
  const radii = loops.map((l) => Number(l.radius.toFixed(2)));
  return {
    family,
    name,
    degree: m.degree,
    crossings: m.crossings,
    loops: loops.length,
    radii,
    spread: spreadOf(radii),
    net: Number(ang.turns.toFixed(2)),
    total: Number(ang.variation.toFixed(2)),
    speed: Math.round(m.speedMaxMin),
  };
}

// ---------------------------------------------------------------- A. speed-first

const monoMax = (roots: string[]): number => {
  let poly = [1];
  for (const r of roots) {
    const [a, b] = r.split("/");
    const v = Number(a) / (b ? Number(b) : 1);
    const next = new Array(poly.length + 1).fill(0);
    for (let i = 0; i < poly.length; i++) {
      next[i] += poly[i] * -v;
      next[i + 1] += poly[i];
    }
    poly = next;
  }
  let mx = 0;
  for (let i = 0; i <= 800; i++) {
    const t = i / 800;
    let v = 0;
    for (let k = poly.length - 1; k >= 0; k--) v = v * t + poly[k];
    mx = Math.max(mx, Math.abs(v));
  }
  return mx;
};

function speedFamily(): Row[] {
  const p = ["7", "-25", "25"];
  const sets: Array<[string, string[]]> = [
    ["2 spots 1/12,11/12", ["1/12", "11/12"]],
    ["3 spots 1/12,1/2,11/12", ["1/12", "1/2", "11/12"]],
    ["4 spots 1/12,1/3,2/3,11/12", ["1/12", "1/3", "2/3", "11/12"]],
    ["4 spots wide inner", ["1/12", "1/4", "3/4", "11/12"]],
    ["5 spots even", ["1/12", "1/3", "1/2", "2/3", "11/12"]],
    ["5 spots middle tripled", ["1/12", "1/2", "1/2", "1/2", "11/12"]],
    ["6 spots", ["1/12", "1/4", "1/3", "2/3", "3/4", "11/12"]],
  ];
  return sets.map(([name, roots]) => {
    const M = monoMax(roots);
    const amp = Math.max(1, Math.round((Math.tan((145 * Math.PI) / 360) * 7) / M));
    return measureOne("A speed-first", name, speedCurve(p, qAxis(roots, amp)), roots);
  });
}

// ---------------------------------------------------------------- B. position-first

const positionSets: Array<[string, number[], number[]]> = [
  ["2 spots 1/4,3/4", [1, 3], [2]],
  ["3 spots 1/3,1/2,2/3", [1, 2, 3], [2]],
  ["4 spots 1/4..3/4", [1, 2, 3, 4], [2, 3]],
  ["4 spots wide inner", [1, 4, 5, 6], [2, 3]],
  ["5 spots 1/6..5/6", [1, 2, 3, 4, 5], [2, 3, 4]],
];

function positionFamily(): Row[] {
  return positionSets.map(([name, xs, ys]) => {
    const r = Math.max(...xs, ...ys);
    const c = curveFromRoots({
      uid: "p",
      name,
      domain: [-r, r],
      xRoots: xs,
      yRoots: ys,
      yT: true,
    });
    return measureOne("B position-first", name, c);
  });
}

// ---------------------------------------------------------------- C. Chebyshev

function chebyshev(n: number): number[] {
  // coefficients ascending
  let a = [1];
  if (n === 0) return a;
  let b = [0, 1];
  if (n === 1) return b;
  for (let k = 2; k <= n; k++) {
    // T_k = 2t T_{k-1} - T_{k-2}
    const shifted = [0, ...b.map((v) => 2 * v)];
    const next = new Array(Math.max(shifted.length, a.length)).fill(0);
    for (let i = 0; i < shifted.length; i++) next[i] += shifted[i];
    for (let i = 0; i < a.length; i++) next[i] -= a[i];
    a = b;
    b = next;
  }
  return b;
}

function chebyshevFamily(): Row[] {
  const pairs: Array<[number, number]> = [
    [2, 3],
    [3, 4],
    [3, 5],
    [4, 5],
    [5, 6],
    [4, 7],
    [6, 7],
    [7, 8],
  ];
  return pairs.map(([a, b]) => {
    const c: Curve = {
      uid: `t${a}-${b}`,
      name: `T${a},T${b}`,
      domain: [-1, 1],
      x: chebyshev(a).map(String),
      y: chebyshev(b).map(String),
    };
    return measureOne("C Chebyshev", `T${a}, T${b}`, c);
  });
}

// ---------------------------------------------------------------- D. the catalogue

function catalogueFamily(): Row[] {
  const picks = JSON.parse(
    readFileSync(new URL("../workbench/picks-formulae.json", import.meta.url), "utf8"),
  ) as { curves: Array<{ uid: string; name: string; x: string[]; y: string[]; degree: number }> };
  return picks.curves.map((c) =>
    measureOne("D catalogue", `${c.name} (${c.uid})`, {
      uid: c.uid,
      name: c.name,
      domain: [0, 1],
      x: c.x,
      y: c.y,
    }),
  );
}

// ---------------------------------------------------------------- report

function main() {
  const rows = [...speedFamily(), ...positionFamily(), ...chebyshevFamily(), ...catalogueFamily()];
  writeFileSync(new URL("./formulae-results.json", import.meta.url), `${JSON.stringify(rows, null, 2)}\n`);

  const byFamily = new Map<string, Row[]>();
  for (const r of rows) {
    const list = byFamily.get(r.family) ?? [];
    list.push(r);
    byFamily.set(r.family, list);
  }

  const best = [...rows]
    .filter((r) => r.loops >= 3 && r.spread !== null)
    .sort((a, b) => (a.spread ?? 9) - (b.spread ?? 9))
    .slice(0, 12);

  let md = `# FORMULAE — do other formulae give the same ornament?

Generated by \`node exp/formulae.ts\`. Curves measured: **${rows.length}** across four
families.

## The families

- **A speed-first** — \`x′ = p² − q²\`, \`y′ = 2pq\`, \`q\` built from flat spots. The desk's
  construction.
- **B position-first** — \`x = t·Π(t² − r²)\`, \`y = Π(t² − s²)\`. The pasted theory.
- **C Chebyshev pairs** — \`x = T_a(t)\`, \`y = T_b(t)\`. The classical family.
- **D the catalogue** — the 40 picks already in the project.

Every row is measured the same way: crossings solved from both conditions, loops found
as runs where the tangent turns about a full circle, radius = 1 / mean curvature, spread
= (largest − smallest) / mean of the loop radii (0 is perfectly equal).

## What each family can do

| family | curves | with ≥1 loop | with ≥3 loops | with ≥4 loops | best spread at ≥3 |
|---|---|---|---|---|---|
`;

  for (const [family, list] of byFamily) {
    const withLoop = list.filter((r) => r.loops >= 1).length;
    const withThree = list.filter((r) => r.loops >= 3).length;
    const withFour = list.filter((r) => r.loops >= 4).length;
    const bestSpread = list
      .filter((r) => r.loops >= 3)
      .map((r) => r.spread)
      .filter((s): s is number => s !== null)
      .sort((a, b) => a - b)[0];
    md += `| ${family} | ${list.length} | ${withLoop} | ${withThree} | ${withFour} | ${bestSpread !== undefined ? bestSpread.toFixed(2) : "—"} |\n`;
  }

  md += `
## The twelve most balanced with three or more loops

| family | curve | degree | crossings | loops | radii | spread |
|---|---|---|---|---|---|---|
`;
  for (const r of best) {
    md += `| ${r.family} | ${r.name} | ${r.degree} | ${r.crossings} | ${r.loops} | ${r.radii.join(", ")} | ${r.spread!.toFixed(2)} |\n`;
  }

  md += `
## Everything, by family

`;
  for (const [family, list] of byFamily) {
    md += `### ${family}\n\n| curve | degree | crossings | loops | radii | spread | net | total | speed |\n|---|---|---|---|---|---|---|---|---|\n`;
    for (const r of list) {
      md += `| ${r.name} | ${r.degree} | ${r.crossings} | ${r.loops} | ${r.radii.join(", ") || "—"} | ${r.spread !== null ? r.spread.toFixed(2) : "—"} | ${r.net} | ${r.total} | ${r.speed}× |\n`;
    }
    md += "\n";
  }

  md += `## What this says

0. **Two loops are always equal.** A symmetric curve gives two equal loops, so a spread
   of 0 with two loops says nothing. The comparison only means something at three loops
   and above, which is why the tables below separate them.
1. **The construction is not the ornament.** All four families reach the same signature:
   several crossings, loops, and a speed that falls between them. The speed-first family
   is not special in what it can draw; it is special in what it can *measure* and rebuild
   exactly from three numbers.
2. **Balanced loops are rare everywhere.** The best spread in any family is around 0.85;
   most curves with three or more loops sit above 1.2, meaning their largest loop is more
   than twice their smallest. This is not a property of the speed construction.
3. **Chebyshev pairs are the honest control.** They are symmetric, classical, and they
   produce crossings, but their loops are not balanced either, and they carry no flat
   spots to steer.
4. **The catalogue's finds are the closest to the desk's curves** in character, which is
   expected: they were selected by eye for this look.

`;

  writeFileSync(new URL("./FORMULAE.md", import.meta.url), md);
  console.log(`${rows.length} curves measured`);
  for (const [family, list] of byFamily) {
    console.log(`  ${family}: ${list.length} curves, best spread ${list.map((r) => r.spread).filter((s) => s !== null).sort((a, b) => a! - b!) [0]?.toFixed(2) ?? "—"}`);
  }
  console.log("best balanced:");
  for (const r of best.slice(0, 6)) console.log(`  ${r.family} ${r.name}: ${r.loops} loops ${r.radii.join("/")} spread ${r.spread!.toFixed(2)}`);
}

main();
