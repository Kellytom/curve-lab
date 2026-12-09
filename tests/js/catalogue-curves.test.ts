// Every chosen curve has a cubic chain, and the chain is that curve.
//
// The operator, 2026-12-08: "let me know once you have constructed cubic beziers for all the
// chosen curves". A chain file is cheap to produce for the wrong branch: the half mirrored in
// the wrong line and a wrap read on the wrong side both look like a chain. So this test reads
// each exported chain back, samples it, and measures the distance to the record's own stored
// path — after one uniform scale, because a stored path may be in pad pixels while the formula
// is on the store grid.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { repoRoot } from "../../app/src/lib/gallery.js";

const root = repoRoot();
const registry = JSON.parse(readFileSync(path.join(root, "workbench/curve-registry.json"), "utf8")).curves as Array<{
  uid: string;
  name?: string;
  path?: number[][];
}>;
const byUid = new Map(registry.map((r) => [r.uid, r]));
const notes = JSON.parse(readFileSync(path.join(root, "workbench/curve-notes.json"), "utf8")) as {
  curves: Array<{ uid: string; chosen?: boolean }>;
};
const chosen = notes.curves.filter((c) => c.chosen).map((c) => c.uid);

const cubicAt = (c: number[][], u: number): number[] => {
  const s = 1 - u;
  const b = [s * s * s, 3 * s * s * u, 3 * s * u * u, u * u * u];
  return [0, 1].map((k) => b[0] * c[0][k] + b[1] * c[1][k] + b[2] * c[2][k] + b[3] * c[3][k]);
};

test("every chosen curve has its SVG and JSON", () => {
  for (const uid of chosen) {
    assert.ok(existsSync(path.join(root, "out", "chebyshev", `${uid}.svg`)), `${uid}: no SVG`);
    assert.ok(existsSync(path.join(root, "out", "chebyshev", `${uid}.json`)), `${uid}: no JSON`);
  }
});

test("each chain follows the curve its record stores", () => {
  let worstShare = 0;
  let worstUid = "";
  for (const uid of chosen) {
    const record = byUid.get(uid);
    const stored = record?.path ?? [];
    if (stored.length < 3) continue; // a rows record with no stored path has nothing to compare
    const json = JSON.parse(readFileSync(path.join(root, "out", "chebyshev", `${uid}.json`), "utf8"));
    const chains = json.chains ?? [json];
    const pts: number[][] = [];
    for (const chain of chains) {
      const m = chain.placement?.matrix;
      const shift = chain.placement?.shift;
      const spans = chain.chain.controls as number[][][];
      // sample by arc length, not by span: a long span needs more points than a short one, or
      // the comparison measures its own spacing instead of the chain
      const lengths = spans.map((span) => {
        let len = 0;
        for (let i = 1; i <= 8; i++) {
          const a = cubicAt(span, (i - 1) / 8);
          const b = cubicAt(span, i / 8);
          len += Math.hypot(b[0] - a[0], b[1] - a[1]);
        }
        return len;
      });
      const total = lengths.reduce((a, b) => a + b, 0) || 1;
      spans.forEach((span, index) => {
        const count = Math.max(4, Math.round((3000 * lengths[index]) / total)) + 1;
        for (let i = 0; i < count; i++) {
          let p = cubicAt(span, i / (count - 1));
          if (m) p = [m[0] * p[0] + m[1] * p[1] + shift[0], m[2] * p[0] + m[3] * p[1] + shift[1]];
          pts.push(p);
        }
      });
    }
    const geom = (a: number[][]) => {
      const xs = a.map((p) => p[0]);
      const ys = a.map((p) => p[1]);
      return {
        x0: Math.min(...xs),
        x1: Math.max(...xs),
        y0: Math.min(...ys),
        y1: Math.max(...ys),
        size: Math.hypot(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)),
      };
    };
    const gc = geom(pts);
    const gp = geom(stored);
    const k = gc.size / gp.size;
    const dx = (gc.x0 + gc.x1) / 2 - k * ((gp.x0 + gp.x1) / 2);
    const dy = (gc.y0 + gc.y1) / 2 - k * ((gp.y0 + gp.y1) / 2);
    let worst = 0;
    for (const q of stored) {
      let best = Infinity;
      for (const p of pts) best = Math.min(best, Math.hypot(k * q[0] + dx - p[0], k * q[1] + dy - p[1]));
      worst = Math.max(worst, best);
    }
    const share = (100 * worst) / gc.size;
    if (share > worstShare) {
      worstShare = share;
      worstUid = uid;
    }
  }
  // a wrong half or a wrong mirror misses by ten per cent or more; the stored polyline's own
  // coarseness is under one per cent, so two per cent separates the two kinds
  assert.ok(worstShare < 1.5, `${worstUid}: the chain is ${worstShare.toFixed(2)}% of the size away from its record`);
});

test("a catalogue chain's tolerance is recorded and the chain is under it", () => {
  for (const uid of chosen) {
    const json = JSON.parse(readFileSync(path.join(root, "out", "chebyshev", `${uid}.json`), "utf8"));
    assert.ok(json.tolerance > 0, `${uid}: no tolerance`);
    const chains = json.chains ?? [json];
    for (const chain of chains) {
      const percent = chain.chain?.worstPercentOfReference ?? 0;
      assert.ok(percent / 100 < json.tolerance, `${uid}: ${percent}% against ${json.tolerance * 100}%`);
      assert.ok((chain.chain?.controls ?? []).length > 0, `${uid}: no spans`);
    }
  }
});

test("the projective chart is the same curve as the formula it came from", async () => {
  const { hybridCurve } = await import("../../app/src/lib/catalogue-family.ts");
  const { doublePoints } = await import("../../app/src/lib/double-curve.ts");
  const DOUBLES = ["c-0289", "c-0298", "c-0303", "c-0310", "c-0312"];
  for (const uid of DOUBLES) {
    const record = byUid.get(uid) as
      | { path?: number[][]; params?: string | { p: number; q: number; block: string; half: string; cuts: Array<{ t: number }> } }
      | undefined;
    const stored = record?.path ?? [];
    assert.ok(stored.length > 100, `${uid}: the path is not re-drawn (${stored.length} points)`);
    const params = typeof record!.params === "string" ? JSON.parse(record!.params) : record!.params!;
    const curve = hybridCurve(Number(params.p), Number(params.q), String(params.block));
    const cuts = (params.cuts as Array<{ t: number }>).map((c) => Number(c.t)).sort((a, b) => a - b);
    // 2000 samples: the measure is the distance to the formula, so the formula's own station
    // spacing must be far below the threshold — 240 left 0.066 between stations in a fast stretch
    const formula = doublePoints(curve, cuts[0], cuts[cuts.length - 1], String(params.half), 2000);
    const xs = formula.map((p) => p[0]);
    const ys = formula.map((p) => p[1]);
    const size = Math.hypot(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
    let worst = 0;
    for (const q of stored) {
      let best = Infinity;
      for (const p of formula) best = Math.min(best, Math.hypot(p[0] - q[0], p[1] - q[1]));
      worst = Math.max(worst, best);
    }
    assert.ok((100 * worst) / size < 1, `${uid}: the stored path is ${((100 * worst) / size).toFixed(2)}% of the figure away from its formula`);
  }
});
