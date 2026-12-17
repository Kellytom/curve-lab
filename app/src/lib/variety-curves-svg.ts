/**
 * app/src/lib/variety-curves-svg.ts — SVG writer for the monoline variety curve.
 *
 * The fitted cubic Bézier chain for the exact rational profile and the rational
 * monoline branches are drawn as black 2 pt lines on white in the wide format
 * (9 × 6 in = 648 × 432 pt). Model +z points up; the single y-flip happens at
 * output. Every figure label sits inside the figure.
 */

import { num } from "./exact-rational.ts";
import type { VarietyCurve } from "./variety-curves.ts";

const W = 648;
const H = 432;
const INK = "#111111";
const MUTED = "#555555";
const AXIS = "#9b8a6b";

const fmt = (value: number, places = 2): string => {
  const s = value.toFixed(places);
  return s.replace(/\.?0+$/, "") || "0";
};

export function varietyCurveSvg(curve: VarietyCurve): string {
  const { bounds, fitted, branches } = curve;
  const margin = { left: 58, right: 28, top: 78, bottom: 62 };
  const plotW = W - margin.left - margin.right;
  const plotH = H - margin.top - margin.bottom;
  const spanX = bounds.maxX - bounds.minX || 1;
  const spanZ = bounds.maxZ - bounds.minZ || 1;
  const scale = Math.min(plotW / spanX, plotH / spanZ);
  const offsetX = margin.left + (plotW - spanX * scale) / 2;
  const offsetY = margin.top + (plotH - spanZ * scale) / 2;
  const px = (x: number): number => offsetX + (x - bounds.minX) * scale;
  const py = (z: number): number => offsetY + (bounds.maxZ - z) * scale;
  const pt = (x: number, z: number): string => `${fmt(px(x))} ${fmt(py(z))}`;

  // Draw each fitted cubic span explicitly; shared endpoints join at the stations.
  const mainSpans = fitted.spans
    .map((span) => {
      const p0 = pt(span.p0[0], span.p0[1]);
      const c1 = pt(span.c1[0], span.c1[1]);
      const c2 = pt(span.c2[0], span.c2[1]);
      const p3 = pt(span.p3[0], span.p3[1]);
      return `M${p0} C${c1} ${c2} ${p3}`;
    })
    .join(" ");
  const branchPaths = branches
    .map((branch) => {
      const p0 = pt(num(branch.p0.x), num(branch.p0.z));
      const c1 = pt(num(branch.c1.x), num(branch.c1.z));
      const c2 = pt(num(branch.c2.x), num(branch.c2.z));
      const p3 = pt(num(branch.p3.x), num(branch.p3.z));
      return `M${p0} C${c1} ${c2} ${p3}`;
    })
    .join(" ");
  const p = curve.profile.params;

  // baseline axis for the elevation frame
  const axisY = py(bounds.minZ - spanZ * 0.02);
  const axisX = px(bounds.minX - spanX * 0.01);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Fig. V1: four-phase rational elevation profile with monoline branches">
  <rect x="0" y="0" width="${W}" height="${H}" fill="#ffffff"/>
  <text x="${margin.left}" y="24" font-family="Georgia, serif" font-size="17" font-weight="600" fill="${INK}">Fig. V1 · Four-phase rational elevation profile, monoline with branches</text>
  <text x="${margin.left}" y="42" font-family="ui-monospace, Menlo, monospace" font-size="11.5" fill="${MUTED}">rise ${fmt(num(p.riseSlope))} · crest weight ${fmt(num(p.crestWeight))} · fall ${fmt(num(p.fallSlope))} · recovery ${fmt(num(p.recoverySlope))} · ${fitted.spans.length} cubic spans · max fit error ${fitted.errorPercent.toFixed(2)}% of diagonal</text>
  <line x1="${fmt(axisX)}" y1="${fmt(axisY)}" x2="${fmt(W - margin.right)}" y2="${fmt(axisY)}" stroke="${AXIS}" stroke-width="1"/>
  <line x1="${fmt(axisX)}" y1="${fmt(margin.top - 8)}" x2="${fmt(axisX)}" y2="${fmt(axisY)}" stroke="${AXIS}" stroke-width="1"/>
  <text x="${fmt(W - margin.right)}" y="${fmt(axisY - 5)}" text-anchor="end" font-family="ui-monospace, Menlo, monospace" font-size="11" fill="${INK}">x (along profile)</text>
  <text x="${fmt(axisX - 8)}" y="${fmt(margin.top - 12)}" text-anchor="start" font-family="ui-monospace, Menlo, monospace" font-size="11" fill="${INK}">z (height)</text>
  <g fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <path d="${mainSpans}" data-role="main-fitted"/>
    <path d="${branchPaths}" data-role="branches"/>
  </g>
  <g font-family="ui-monospace, Menlo, monospace" font-size="11" fill="${MUTED}">
    <line x1="${margin.left}" y1="${H - 32}" x2="${margin.left + 28}" y2="${H - 32}" stroke="${INK}" stroke-width="2"/>
    <text x="${margin.left + 36}" y="${H - 28}">solid monoline: cubic Bézier fit of the exact rational profile</text>
    <text x="${margin.left + 36}" y="${H - 13}">branches: exact rational cubics · fit error ${fitted.errorPercent.toFixed(2)}% of diagonal (≤ 2%)</text>
  </g>
</svg>`;
}
