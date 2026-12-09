// SPEED ROWS ARE THE DERIVATIVE, NOT THE CURVE (operator, 2026-12-08; AGENTS.md THE SECOND RULE).
// A curve is x(t), y(t) and an origin; speedX/speedY are its derivative. This file reads
// them only as derivative data. Read them to derive the formula (integrating is exact) and never as the curve itself.
// GET /api/nonic-points/<uid> — the ten control points a registry curve makes.
//
// The operator, 2026-12-03: "can you make this url work? /nonic-lab/?uid=c-0022". Until
// now only a curve saved from the lab could open by uid, because only that record carries
// its ten points. Every other curve carries its curve another way, so this route reads it
// and writes the ten points the pad wants:
//
//   1. `params.nonic.points` — the lab's own record, already ten points;
//   2. `speedX` / `speedY` — the store's rows are a PH pair: x' = u² − v², y' = 2uv.
//      Integrate, add the origin, and the position is a polynomial; lift it to degree 9.
//   3. `path` — a sampled outline with no equation: refused with the reason.
//
// A curve whose position degree is above 9 cannot be a nonic exactly; the route says so
// in `degree` and returns its own points, so the page can refuse it openly.

import { readFileSync } from "node:fs";
import path from "node:path";
import { repoRoot } from "../../../lib/gallery.js";

const UID = /^[a-z0-9-]{1,40}$/;

const choose = (n, k) => {
  if (k < 0 || k > n) return 0;
  let c = 1;
  for (let i = 0; i < k; i += 1) c = (c * (n - i)) / (i + 1);
  return Math.round(c);
};

/** a + b, both low to high. */
const add = (a, b) => {
  const out = new Array(Math.max(a.length, b.length)).fill(0);
  for (let i = 0; i < out.length; i += 1) out[i] = (a[i] || 0) + (b[i] || 0);
  return out;
};

const mul = (a, b) => {
  const out = new Array(a.length + b.length - 1).fill(0);
  a.forEach((x, i) => b.forEach((y, j) => { out[i + j] += x * y; }));
  return out;
};

/** Drop the zero terms at the top: a row padded to the store's length is not that degree. */
const trim = (p) => {
  const out = [...p];
  while (out.length > 1 && Math.abs(out[out.length - 1]) < 1e-12) out.pop();
  return out;
};

/** The integral with zero constant term, or the given constant. */
const integrate = (p, constant = 0) => [constant, ...p.map((c, i) => c / (i + 1))];

/** Power coefficients to Bernstein points at degree m. */
const bernstein = (poly) => {
  const m = poly.length - 1;
  const out = [];
  for (let i = 0; i <= m; i += 1) {
    let s = 0;
    for (let k = 0; k <= i; k += 1) s += (choose(i, k) / choose(m, k)) * poly[k];
    out.push(s);
  }
  return out;
};

/** Degree elevation from m to n, exactly the formula the generator uses. */
const elevate = (pts, n) => {
  const m = pts.length - 1;
  if (m >= n) return pts;
  const out = [];
  for (let i = 0; i <= n; i += 1) {
    let v = 0;
    for (let j = Math.max(0, i - (n - m)); j <= Math.min(m, i); j += 1) {
      v += (choose(m, j) * choose(n - m, i - j) / choose(n, i)) * pts[j];
    }
    out.push(v);
  }
  return out;
};

export const GET = async ({ params }) => {
  const uid = String(params.uid || "");
  if (!UID.test(uid)) return new Response("bad uid\n", { status: 400 });
  const registry = JSON.parse(readFileSync(path.join(repoRoot(), "workbench", "curve-registry.json"), "utf8"));
  const record = (registry.curves || []).find((row) => row.uid === uid);
  if (!record) return new Response("no such curve\n", { status: 404 });

  const json = (body, status = 200) =>
    new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

  // 1 · the lab's own record
  const own = record.params?.nonic?.points;
  if (Array.isArray(own) && own.length === 10) {
    return json({
      uid, name: record.name, source: "record", degree: 9,
      // the store grid is 72,900 to the pad pixel
      points: own.map(([x, y]) => [x / 72_900, y / 72_900]),
    });
  }

  // 2 · the PH rows
  const u = record.speedX;
  const v = record.speedY;
  if (Array.isArray(u) && Array.isArray(v) && (u.length || v.length)) {
    const uu = trim(u);
    const vv = trim(v);
    const xp = add(mul(uu, uu), mul(vv, vv).map((c) => -c));
    const yp = mul(uu, vv).map((c) => 2 * c);
    const origin = record.origin || [0, 0];
    const x = trim(integrate(xp, origin[0] ?? 0));
    const y = trim(integrate(yp, origin[1] ?? 0));
    const degree = Math.max(x.length, y.length) - 1;
    const bx = elevate(bernstein(x), 9);
    const by = elevate(bernstein(y), 9);
    return json({
      uid,
      name: record.name,
      source: "rows",
      degree,
      points: bx.map((value, i) => [value, by[i]]),
    });
  }

  // 3 · a sampled outline: no equation to give
  if (Array.isArray(record.path)) {
    return json({ error: `${uid} is a stored outline with no formula: it has no ten control points` }, 422);
  }
  return json({ error: `${uid} carries no rows, no ten points and no outline` }, 422);
};
