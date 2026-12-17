/**
 * app/src/lib/variety-curves-svg.ts — SVG writer for the monoline arc vine.
 *
 * The fitted cubic Bézier chain is kept as an invisible guide only. The visible
 * main vine and its branches are circular-arc chains following that guide; no
 * guide stroke is drawn. Black 2 pt lines on white in the wide format
 * (9 × 6 in = 648 × 432 pt). Model +z is up; the single y-flip happens here.
 * Every figure label sits inside the figure.
 */

import { num } from "./exact-rational.ts";
import type { VarietyCurve } from "./variety-curves.ts";
import { buildArcVine, type ArcVine, type CircleArc } from "./variety-arcs.ts";

const W = 648;
const H = 432;
const INK = "#111111";
const MUTED = "#555555";
const AXIS = "#9b8a6b";

const fmt = (value: number, places = 2): string => {
  const s = value.toFixed(places);
  return s.replace(/\.?0+$/, "") || "0";
};

export function varietyCurveSvg(curve: VarietyCurve, arcsInput?: ArcVine): string {
  const { bounds, fitted, branches } = curve;
  const arcs = arcsInput ?? buildArcVine(curve);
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
  const pt = (p: [number, number]): string => `${fmt(px(p[0]))} ${fmt(py(p[1]))}`;

  // invisible guide: the fitted polynomial cubic Bézier chain
  const guidePath = fitted.spans
    .map((span) => {
      const p0 = pt(span.p0);
      const c1 = pt(span.c1);
      const c2 = pt(span.c2);
      const p3 = pt(span.p3);
      return `M${p0} C${c1} ${c2} ${p3}`;
    })
    .join(" ");

  const arcPath = (chain: CircleArc[]): string => {
    if (!chain.length) return "";
    let d = `M${pt(chain[0].start)}`;
    for (const arc of chain) {
      d += ` A${fmt(arc.radius)} ${fmt(arc.radius)} 0 ${arc.large} ${arc.sweep} ${pt(arc.end)}`;
    }
    return d;
  };
  // each branch chain restarts at its own base; arcs within a chain continue
  const branchArcsPath = arcs.branches
    .map((chain) => arcPath(chain))
    .filter(Boolean)
    .join(" ");
  const mainArcsPath = arcPath(arcs.main);
  const branchGuidePath = branches
    .map((branch) => {
      const p0 = pt([num(branch.p0.x), num(branch.p0.z)]);
      const c1 = pt([num(branch.c1.x), num(branch.c1.z)]);
      const c2 = pt([num(branch.c2.x), num(branch.c2.z)]);
      const p3 = pt([num(branch.p3.x), num(branch.p3.z)]);
      return `M${p0} C${c1} ${c2} ${p3}`;
    })
    .join(" ");
  const p = curve.profile.params;
  const axisY = py(bounds.minZ - spanZ * 0.02);
  const axisX = px(bounds.minX - spanX * 0.01);

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Fig. V1: monoline circular-arc vine following an invisible cubic Bézier guide">
  <rect x="0" y="0" width="${W}" height="${H}" fill="#ffffff"/>
  <text x="${margin.left}" y="22" font-family="Georgia, serif" font-size="17" font-weight="600" fill="${INK}">Fig. V1 · Circular-arc vine on an invisible cubic guide</text>
  <text x="${margin.left}" y="39" font-family="ui-monospace, Menlo, monospace" font-size="11" fill="${MUTED}">rise ${fmt(num(p.riseSlope))} · crest weight ${fmt(num(p.crestWeight))} · fall ${fmt(num(p.fallSlope))} · recovery ${fmt(num(p.recoverySlope))} · ${arcs.main.length} main + ${arcs.branchArcCount} branch arcs</text>
  <text x="${margin.left}" y="54" font-family="ui-monospace, Menlo, monospace" font-size="10.5" fill="${MUTED}">arc angles ${arcs.minAngle.toFixed(0)}–${arcs.maxAngle.toFixed(0)}° (min 30°) · max bow ${arcs.deviationPercent.toFixed(2)}% · guide not drawn</text>
  <line x1="${fmt(axisX)}" y1="${fmt(axisY)}" x2="${fmt(W - margin.right)}" y2="${fmt(axisY)}" stroke="${AXIS}" stroke-width="1"/>
  <line x1="${fmt(axisX)}" y1="${fmt(margin.top - 8)}" x2="${fmt(axisX)}" y2="${fmt(axisY)}" stroke="${AXIS}" stroke-width="1"/>
  <text x="${fmt(W - margin.right)}" y="${fmt(axisY - 5)}" text-anchor="end" font-family="ui-monospace, Menlo, monospace" font-size="11" fill="${INK}">x (along profile)</text>
  <text x="${fmt(axisX - 8)}" y="${fmt(margin.top - 12)}" text-anchor="start" font-family="ui-monospace, Menlo, monospace" font-size="11" fill="${INK}">z (height)</text>
  <path d="${guidePath}" fill="none" stroke="none" data-role="guide" aria-hidden="true"/>
  <path d="${branchGuidePath}" fill="none" stroke="none" data-role="branch-guide" aria-hidden="true"/>
  <g fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <path d="${mainArcsPath}" data-role="vine-arcs"/>
    <path d="${branchArcsPath}" data-role="branch-arcs"/>
  </g>
  <g font-family="ui-monospace, Menlo, monospace" font-size="11" fill="${MUTED}">
    <line x1="${margin.left}" y1="${H - 32}" x2="${margin.left + 28}" y2="${H - 32}" stroke="${INK}" stroke-width="2"/>
    <text x="${margin.left + 36}" y="${H - 28}">solid monoline: circle arcs following the invisible cubic guide</text>
    <text x="${margin.left + 36}" y="${H - 13}">guide: invisible fitted cubic spans · ${arcs.arcCount} exact-rational circle arcs · bow ${arcs.deviationPercent.toFixed(2)}%</text>
  </g>
</svg>`;
}
