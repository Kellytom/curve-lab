/**
 * exp/survey.ts — generate the root-built curves by rule, measure them, keep the
 * ones that have the stem-and-bud signature, and rank them.
 *
 * The construction (the position-first route):
 *
 *     x = lead · t^a · Π (t² − r²)      a ∈ {0,1}
 *     y =        t^b · Π (t² − s²)      b ∈ {0,1},  a + b ≥ 1
 *
 * The parameter range is [−R, R] with R the largest root, so neither coordinate
 * runs past its own last turn and dominated the drawing (the fault that made the
 * table's (6,7) curve a spike).
 *
 * A curve is kept when it has the signature: several real crossings, a speed
 * that collapses at the middle (the pen crawls there), and an aspect close
 * enough to square that the eye reads the shape rather than a stretch.
 *
 * Run: node exp/survey.ts
 * Writes: exp/survey-candidates.json, exp/SURVEY.md
 */

import { writeFileSync } from "node:fs";
import {
  curveFromRoots,
  measure,
  crossings,
  numericCurve,
  polyAtD,
  type RootCurve,
  type Curve,
} from "../app/src/lib/exp-family.ts";

interface Row extends RootCurve {
  lobes: number;
  crossings: number;
  axial: number;
  offAxis: number;
  aspect: number;
  speedRatio: number;
  midShare: number;
}

const MAX_ROOT = 6;
const MIN_CROSS = 3;
const MAX_CROSS = 20;
const MIN_SPEED_RATIO = 8;
const MAX_MID_SHARE = 18;
const ASPECT_LO = 0.45;
const ASPECT_HI = 2.2;

/** every subset of `size` roots drawn from 1..MAX_ROOT */
function subsets(size: number): number[][] {
  const out: number[][] = [];
  const walk = (start: number, acc: number[]): void => {
    if (acc.length === size) {
      out.push([...acc]);
      return;
    }
    for (let r = start; r <= MAX_ROOT; r++) {
      acc.push(r);
      walk(r + 1, acc);
      acc.pop();
    }
  };
  walk(1, []);
  return out;
}

function shape(c: Curve) {
  const m = measure(c);
  const nc = numericCurve(c);
  const [lo, hi] = c.domain;
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (let i = 0; i <= 700; i++) {
    const t = lo + ((hi - lo) * i) / 700;
    const px = polyAtD(nc.x, t);
    const py = polyAtD(nc.y, t);
    x0 = Math.min(x0, px); x1 = Math.max(x1, px);
    y0 = Math.min(y0, py); y1 = Math.max(y1, py);
  }
  const w = x1 - x0;
  const h = y1 - y0;
  return {
    crossings: m.crossings,
    axial: m.axial,
    offAxis: m.offAxis,
    aspect: h > 0 ? w / h : Infinity,
    speedRatio: m.speedMaxMin,
    midShare: m.arc.core,
  };
}

/** how many times the curve pushes out from its own centre: a clover has 3 */
function lobeCount(c: Curve): number {
  const nc = numericCurve(c);
  const [lo, hi] = c.domain!;
  const N = 900;
  const pts: Array<[number, number]> = [];
  for (let i = 0; i <= N; i++) {
    const t = lo + ((hi - lo) * i) / N;
    pts.push([polyAtD(nc.x, t), polyAtD(nc.y, t)]);
  }
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
  const cy = (Math.min(...ys) + Math.max(...ys)) / 2;
  const r = pts.map((p) => Math.hypot(p[0] - cx, p[1] - cy));
  const loR = Math.min(...r);
  const hiR = Math.max(...r);
  const threshold = loR + 0.35 * (hiR - loR);
  let n = 0;
  for (let i = 1; i < r.length - 1; i++) {
    if (r[i] > r[i - 1] && r[i] >= r[i + 1] && r[i] > threshold) n += 1;
  }
  return n;
}

function nameFor(xr: number[], yr: number[], xT: boolean, yT: boolean, cross: number, lobes: number): string {
  const px = `${xT ? "t·" : ""}${xr.map((r) => `(t²−${r * r})`).join("")}`;
  const py = `${yT ? "t·" : ""}${yr.map((r) => `(t²−${r * r})`).join("")}`;
  return `${cross} crossings, ${lobes} lobes — x ${px} / y ${py}`;
}

function main() {
  const xs = [...subsets(2), ...subsets(3)];
  const ys = [...subsets(2), ...subsets(3)];
  const parities: Array<[boolean, boolean]> = [
    [true, false],
    [false, true],
    [true, true],
  ];

  const kept: Row[] = [];
  let tested = 0;

  for (const xr of xs) {
    for (const yr of ys) {
      const R = Math.max(...xr, ...yr);
      for (const [xT, yT] of parities) {
        tested += 1;
        const spec: RootCurve = {
          uid: `s-x${xr.join("-")}-y${yr.join("-")}-${xT ? 1 : 0}${yT ? 1 : 0}`,
          name: "",
          domain: [-R, R],
          xRoots: xr,
          yRoots: yr,
          xT,
          yT,
        };
        const s = shape(curveFromRoots(spec));
        if (s.crossings < MIN_CROSS || s.crossings > MAX_CROSS) continue;
        if (s.speedRatio < MIN_SPEED_RATIO) continue;
        if (s.midShare > MAX_MID_SHARE) continue;
        if (s.aspect < ASPECT_LO || s.aspect > ASPECT_HI) continue;
        const lobes = lobeCount(curveFromRoots(spec));
        kept.push({
          ...spec,
          ...s,
          lobes,
          name: nameFor(xr, yr, xT, yT, s.crossings, lobes),
        });
      }
    }
  }

  kept.sort(
    (a, b) =>
      b.crossings - a.crossings ||
      Math.abs(Math.log(a.aspect)) - Math.abs(Math.log(b.aspect)) ||
      b.speedRatio - a.speedRatio,
  );

  // keep the list short enough to scan, and spread across crossing counts
  const byCount = new Map<number, number>();
  const top: Row[] = [];
  for (const row of kept) {
    const n = byCount.get(row.crossings) ?? 0;
    if (n >= 6) continue;
    byCount.set(row.crossings, n + 1);
    top.push(row);
    if (top.length >= 36) break;
  }

  writeFileSync(
    new URL("./survey-candidates.json", import.meta.url),
    `${JSON.stringify(
      top.map((r) => ({
        uid: r.uid,
        name: r.name,
        domain: r.domain,
        xRoots: r.xRoots,
        yRoots: r.yRoots,
        xT: r.xT,
        yT: r.yT,
        xLead: r.xLead,
        lobes: r.lobes,
        crossings: r.crossings,
        axial: r.axial,
        offAxis: r.offAxis,
        aspect: Number(r.aspect.toFixed(2)),
        speedRatio: Number(r.speedRatio.toFixed(0)),
        midShare: Number(r.midShare.toFixed(1)),
      })),
      null,
      2,
    )}\n`,
  );

  let md = `# SURVEY — the root-built curves, measured

Generated by \`node exp/survey.ts\`. Curves tested: **${tested}**; kept: **${kept.length}**;
listed: **${top.length}**.

## The rule

    x = lead · t^a · Π (t² − r²)      a, b ∈ {0,1}, a + b ≥ 1
    y =        t^b · Π (t² − s²)

Roots drawn from 1..${MAX_ROOT}, two or three per coordinate. The range is [−R, R] with R the
largest root, so no coordinate runs past its own last turn.

Kept when: ${MIN_CROSS}–${MAX_CROSS} crossings, speed max/min ≥ ${MIN_SPEED_RATIO},
middle-fifth arc share ≤ ${MAX_MID_SHARE}%, aspect between ${ASPECT_LO} and ${ASPECT_HI}.

## What was kept

| # | lobes | crossings | axial / off | aspect | speed max/min | mid fifth | roots |
|---|---|---|---|---|---|---|
`;

  top.forEach((r, i) => {
    md += `| ${i + 1} | ${r.lobes} | ${r.crossings} | ${r.axial} / ${r.offAxis} | ${r.aspect.toFixed(2)} | ${r.speedRatio.toFixed(0)}× | ${r.midShare.toFixed(1)}% | x ${r.xRoots.join("·")}${r.xT ? " (t)" : ""} / y ${r.yRoots.join("·")}${r.yT ? " (t)" : ""} |\n`;
  });

  md += `
## What the filters mean

- **Crossings** is the number of distinct points the curve reaches twice. Every
  crossing is found by solving both coordinate conditions, not by reading roots.
- **Axial / off** splits them: on the curve's own mirror line, or off it.
- **Aspect** is width / height. Far from 1 and the eye sees a stretch, not a shape.
- **Speed max/min** is how much faster the pen travels at its ends than in its
  slowest place. A high number is the stem-and-bud signature.
- **Mid fifth** is the share of length inside the middle fifth of the parameter.
  A small number is a dense core.

## What is not here

No symmetry classification and no topological knot type. The ranking is by
crossing count, balance and collapse, which is what the eye reads first. A curve
with many crossings can thread in several different ways that this table cannot
tell apart.
`;

  writeFileSync(new URL("./SURVEY.md", import.meta.url), md);
  console.log(`${tested} tested, ${kept.length} kept, ${top.length} listed`);
  for (const r of top.slice(0, 8)) {
    console.log(`  ${r.crossings} crossings  aspect ${r.aspect.toFixed(2)}  speed ${r.speedRatio.toFixed(0)}×  x ${r.xRoots.join("·")}${r.xT ? "(t)" : ""} / y ${r.yRoots.join("·")}${r.yT ? "(t)" : ""}`);
  }
}

main();
