/**
 * scripts/fig50c_graph.ts — the fourth-power page rule (page Fig. 50c) on a graph.
 *
 * Drawn for one decision: where to cut the curve for Fig. 19b so its chain is about
 * seven spans. The whole curve is the top panel; the window the page zooms (x −1200…400,
 * y −1500…100) is the bottom panel at a larger scale. Axes, grid and labels are in model
 * units, +y up; the screen flip happens once per panel.
 *
 *   node scripts/fig50c_graph.ts     # writes app/public/fig50c-graph.svg
 */
import { readFileSync, writeFileSync } from "node:fs";

type Pt = [number, number];
const q = (s: unknown): number => {
  const t = String(s);
  return t.includes("/") ? Number(t.split("/")[0]) / Number(t.split("/")[1]) : Number(t);
};
const j = JSON.parse(readFileSync("out/chebyshev-simple/fig50c.json", "utf8"));
const bx = (j.bezierControls.x as unknown[]).map(q);
const by = (j.bezierControls.y as unknown[]).map(q);

const evalB = (c: number[], u: number): number => {
  let w = c.slice();
  const n = w.length - 1;
  for (let level = 1; level <= n; level++) {
    const next: number[] = [];
    for (let i = 0; i < n - level + 1; i++) next.push(w[i] * (1 - u) + w[i + 1] * u);
    w = next;
  }
  return w[0];
};
const N = 4000;
const pts: Pt[] = Array.from({ length: N + 1 }, (_, i) => {
  const t = -1 + (2 * i) / N;
  const u = (t + 1) / 2;
  return [evalB(bx, u), evalB(by, u)] as Pt;
});

const WINDOW = { x0: -1200, x1: 400, y0: -1500, y1: 100 };
const KNOT: Pt = [-438, -288];

const niceStep = (span: number): number => {
  const raw = span / 8;
  const pow = Math.pow(10, Math.floor(Math.log10(raw)));
  for (const m of [1, 2, 2.5, 5, 10]) if (m * pow >= raw) return m * pow;
  return 10 * pow;
};

interface Panel {
  x0: number; x1: number; y0: number; y1: number;
  left: number; top: number; width: number; height: number;
}
interface Geom {
  ox: number; oy: number; w: number; h: number; scale: number;
}
const f = (v: number): string => Number(v.toFixed(2)).toString();
const geom = (p: Panel): Geom => {
  const scale = Math.min(p.width / (p.x1 - p.x0), p.height / (p.y1 - p.y0));
  const w = (p.x1 - p.x0) * scale;
  const h = (p.y1 - p.y0) * scale;
  return { ox: p.left + (p.width - w) / 2, oy: p.top + (p.height - h) / 2, w, h, scale };
};

function panel(p: Panel, g: Geom, clipId: string, title: string): string {
  const sx = (x: number) => g.ox + (x - p.x0) * g.scale;
  const sy = (y: number) => g.oy + g.h - (y - p.y0) * g.scale;
  const step = niceStep(Math.max(p.x1 - p.x0, p.y1 - p.y0));
  let out = `<g><text x="${f(p.left)}" y="${f(p.top - 12)}" class="panel-title">${title}</text>`;
  out += `<rect x="${f(g.ox)}" y="${f(g.oy)}" width="${f(g.w)}" height="${f(g.h)}" fill="#fffdf7" stroke="#c9bda8"/>`;
  for (let x = Math.ceil(p.x0 / step) * step; x <= p.x1; x += step) {
    out += `<line x1="${f(sx(x))}" y1="${f(g.oy)}" x2="${f(sx(x))}" y2="${f(g.oy + g.h)}" stroke="#ece4d5"/>`;
    out += `<text x="${f(sx(x))}" y="${f(g.oy + g.h + 18)}" class="tick" text-anchor="middle">${x.toLocaleString("en-US")}</text>`;
  }
  for (let y = Math.ceil(p.y0 / step) * step; y <= p.y1; y += step) {
    out += `<line x1="${f(g.ox)}" y1="${f(sy(y))}" x2="${f(g.ox + g.w)}" y2="${f(sy(y))}" stroke="#ece4d5"/>`;
    out += `<text x="${f(g.ox - 8)}" y="${f(sy(y) + 5)}" class="tick" text-anchor="end">${y.toLocaleString("en-US")}</text>`;
  }
  if (title.startsWith("the whole curve")) {
    out += `<rect x="${f(sx(WINDOW.x0))}" y="${f(sy(WINDOW.y1))}" width="${f((WINDOW.x1 - WINDOW.x0) * g.scale)}" height="${f((WINDOW.y1 - WINDOW.y0) * g.scale)}" fill="none" stroke="#0000ff" stroke-width="1.5" stroke-dasharray="6 5"/>`;
    out += `<text x="${f(sx(WINDOW.x0))}" y="${f(sy(WINDOW.y1) - 6)}" class="note" fill="#0000ff">the page's window (bottom panel)</text>`;
  }
  if (p.y0 < 0 && p.y1 > 0) {
    out += `<line x1="${f(g.ox)}" y1="${f(sy(0))}" x2="${f(g.ox + g.w)}" y2="${f(sy(0))}" stroke="#7a2f1f" stroke-width="1" stroke-dasharray="4 4"/>`;
    out += `<text x="${f(g.ox + g.w - 4)}" y="${f(sy(0) - 6)}" class="note" text-anchor="end" fill="#7a2f1f">y = 0</text>`;
  }
  if (p.x0 <= KNOT[0] && p.x1 >= KNOT[0] && p.y0 <= KNOT[1] && p.y1 >= KNOT[1]) {
    out += `<circle cx="${f(sx(KNOT[0]))}" cy="${f(sy(KNOT[1]))}" r="4" fill="#b03a2e"/>`;
    out += `<text x="${f(sx(KNOT[0]) + 8)}" y="${f(sy(KNOT[1]) - 8)}" class="note" fill="#b03a2e">the knot (−438, −288)</text>`;
  }
  const d = pts
    .filter(([x, y]) => Number.isFinite(x) && Number.isFinite(y))
    .map(([x, y], i) => `${i ? "L" : "M"} ${f(sx(x))} ${f(sy(y))}`)
    .join(" ");
  out += `<g clip-path="url(#${clipId})"><path d="${d}" fill="none" stroke="#2a2118" stroke-width="2" stroke-linejoin="round"/></g>`;
  out += `<text x="${f(g.ox + g.w / 2)}" y="${f(g.oy + g.h + 38)}" class="axis" text-anchor="middle">x</text>`;
  out += `<text x="${f(g.ox - 44)}" y="${f(g.oy + g.h / 2)}" class="axis" text-anchor="middle" transform="rotate(-90 ${f(g.ox - 44)} ${f(g.oy + g.h / 2)})">y</text>`;
  return out + "</g>";
}

const whole: Panel = { x0: -7900, x1: 7900, y0: -1400, y1: 17250, left: 110, top: 110, width: 1040, height: 560 };
const win: Panel = { ...WINDOW, left: 150, top: 790, width: 960, height: 400 };
const gWhole = geom(whole);
const gWin = geom(win);

const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1320" viewBox="0 0 1200 1320">
  <defs>
    <clipPath id="clip-whole"><rect x="${f(gWhole.ox)}" y="${f(gWhole.oy)}" width="${f(gWhole.w)}" height="${f(gWhole.h)}"/></clipPath>
    <clipPath id="clip-window"><rect x="${f(gWin.ox)}" y="${f(gWin.oy)}" width="${f(gWin.w)}" height="${f(gWin.h)}"/></clipPath>
  </defs>
  <style>
    text { font-family: Georgia, serif; fill: #2a2118; }
    .title { font-size: 22px; font-weight: 600; }
    .panel-title { font-size: 17px; font-weight: 600; }
    .tick { font-size: 13px; fill: #4c4132; }
    .axis { font-size: 15px; font-weight: 600; }
    .note { font-size: 14px; }
  </style>
  <rect width="1200" height="1320" fill="#fffdf7"/>
  <text x="40" y="44" class="title">Fig. 19b — the fourth-power page rule (page Fig. 50c): where to cut</text>
  <text x="40" y="70" class="note">The whole curve; its top spike reaches y = 17,015. The blue box is the page's window, enlarged below. Tell me a cut line (y = c or x = c) or a t range.</text>
  ${panel(whole, gWhole, "clip-whole", "the whole curve")}
  ${panel(win, gWin, "clip-window", "the window: x −1200…400, y −1500…100")}
  <text x="40" y="1290" class="note">t = −1 and t = 1 are the top spike; t = 0 is the centre (0, 0); the knot at t ≈ 0.6 is (−438, −288); the lower arms leave the window at t ≈ 0.94.</text>
</svg>
`;
writeFileSync("app/public/fig50c-graph.svg", svg);
console.log(`app/public/fig50c-graph.svg — ${svg.length} bytes`);
