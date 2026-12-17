/**
 * app/src/lib/variety-curves-svg.ts — SVG writer for the variety-curves desk.
 *
 * Two modes:
 * - annotated pastel study (default): every visible circle arc has its own
 *   pastel colour, centre dot, spoke and angle label; the smooth dark-blue cubic
 *   Bézier chain runs over them; small dark-blue leaves decorate branch ends;
 *   the frame is dashed.
 * - clean study (`clean: true`): only the smooth monoline cubic Bézier vine,
 *   branches and leaves in black on white — no angles, centres, pastel arcs,
 *   frame or guide. Used for the variety gallery.
 */

import { num } from "./exact-rational.ts";
import type { VarietyCurve } from "./variety-curves.ts";
import { buildArcVine, DEFAULT_ARC_WEAVE, type ArcVine, type CircleArc } from "./variety-arcs.ts";
import { smoothBezierFromArcs, type SmoothArcVine, type SmoothBezierChain } from "./variety-bezier-chain.ts";
import type { Vec } from "./vine.ts";

const W = 648;
const H = 432;
const INK = "#111111";
const MUTED = "#555555";
const AXIS = "#9b8a6b";
const SMOOTH = "#274690";

const PASTELS = [
  "#d97b8a",
  "#5ea7d1",
  "#6bbf74",
  "#dba64e",
  "#a486d6",
  "#4fb8ad",
  "#dd86b8",
  "#b6a544",
  "#7f93d8",
  "#95b36a",
  "#d88a63",
  "#62b58d",
];

const fmt = (value: number, places = 2): string => {
  const s = value.toFixed(places);
  return s.replace(/\.?0+$/, "") || "0";
};

export interface VarietySvgOptions {
  /** clean monoline study: no pastel arcs, angles, centres, frame or guide */
  clean?: boolean;
  title?: string;
  subtitle?: string;
}

interface DrawArc {
  arc: CircleArc;
  color: string;
  label: string;
  branch: boolean;
}

export function varietyCurveSvg(
  curve: VarietyCurve,
  arcsInput?: ArcVine,
  smoothInput?: SmoothArcVine,
  options: VarietySvgOptions = {},
): string {
  const clean = options.clean ?? false;
  const { bounds, fitted } = curve;
  const arcs = arcsInput ?? buildArcVine(curve);
  const smooth = smoothInput ?? smoothBezierFromArcs(arcs, fitted.scale);
  const drawMain: DrawArc[] = arcs.main.map((arc, index) => ({
    arc,
    color: PASTELS[index % PASTELS.length],
    label: `#${index + 1}`,
    branch: false,
  }));
  const drawBranches: DrawArc[] = [];
  let bi = 0;
  for (const chain of arcs.branches) {
    bi += 1;
    chain.forEach((arc, index) => {
      drawBranches.push({
        arc,
        color: PASTELS[(drawMain.length + drawBranches.length) % PASTELS.length],
        label: `b${bi}.${index + 1}`,
        branch: true,
      });
    });
  }
  const allDraw = [...drawMain, ...drawBranches];

  const margin = clean
    ? { left: 26, right: 26, top: 58, bottom: 24 }
    : { left: 58, right: 28, top: 78, bottom: 62 };
  const plotW = W - margin.left - margin.right;
  const plotH = H - margin.top - margin.bottom;
  const baseX = bounds.maxX - bounds.minX || 1;
  const baseZ = bounds.maxZ - bounds.minZ || 1;
  let minX = bounds.minX - baseX * 0.05;
  let maxX = bounds.maxX + baseX * 0.05;
  let minZ = bounds.minZ - baseZ * 0.05;
  let maxZ = bounds.maxZ + baseZ * 0.05;
  for (const draw of allDraw) {
    for (const pt of [draw.arc.start, draw.arc.end]) {
      minX = Math.min(minX, pt[0]);
      maxX = Math.max(maxX, pt[0]);
      minZ = Math.min(minZ, pt[1]);
      maxZ = Math.max(maxZ, pt[1]);
    }
    if (!clean) {
      minX = Math.min(minX, draw.arc.center[0]);
      maxX = Math.max(maxX, draw.arc.center[0]);
      minZ = Math.min(minZ, draw.arc.center[1]);
      maxZ = Math.max(maxZ, draw.arc.center[1]);
    }
  }
  for (const leafDeco of arcs.leaves) {
    const a = [num(leafDeco.base.x), num(leafDeco.base.y)];
    const b = [num(leafDeco.tip.x), num(leafDeco.tip.y)];
    minX = Math.min(minX, a[0], b[0]);
    maxX = Math.max(maxX, a[0], b[0]);
    minZ = Math.min(minZ, a[1], b[1]);
    maxZ = Math.max(maxZ, a[1], b[1]);
  }
  if (!clean) {
    minX = Math.min(minX, arcs.frame.minX);
    maxX = Math.max(maxX, arcs.frame.maxX);
    minZ = Math.min(minZ, arcs.frame.minZ);
    maxZ = Math.max(maxZ, arcs.frame.maxZ);
  }
  const spanX = maxX - minX || 1;
  const spanZ = maxZ - minZ || 1;
  const scale = Math.min(plotW / spanX, plotH / spanZ);
  const offsetX = margin.left + (plotW - spanX * scale) / 2;
  const offsetY = margin.top + (plotH - spanZ * scale) / 2;
  const px = (x: number): number => offsetX + (x - minX) * scale;
  const py = (z: number): number => offsetY + (maxZ - z) * scale;
  const pt = (p: [number, number]): string => `${fmt(px(p[0]))} ${fmt(py(p[1]))}`;
  const vecPt = (v: Vec): [number, number] => [num(v.x), num(v.y)];

  const smoothPath = (chain: SmoothBezierChain): string => {
    if (!chain.spans.length) return "";
    let d = `M${pt(chain.spans[0].p0)}`;
    for (const span of chain.spans) {
      d += ` C${pt(span.c1)} ${pt(span.c2)} ${pt(span.p3)}`;
    }
    return d;
  };
  const smoothMainPath = smoothPath(smooth.main);
  const smoothBranchPath =
    smooth.branches
      .map((branch) => smoothPath(branch))
      .filter(Boolean)
      .join(" ") || "M0 0";

  const leafMarkup = (stroke: string, width: number): string => {
    const paths = arcs.leaves
      .map((leafDeco) => {
        const base = leafDeco.base;
        const tip = leafDeco.tip;
        const basePt = pt(vecPt(base));
        const tipPt = pt(vecPt(tip));
        const r = fmt(num(leafDeco.radius) * scale);
        const sweeps = leafDeco.arcs.map((arc) => (arc.ccw === 1 ? 0 : 1));
        return (
          `M${basePt} A${r} ${r} 0 0 ${sweeps[0]} ${tipPt} ` +
          `M${basePt} A${r} ${r} 0 0 ${sweeps[1]} ${tipPt}`
        );
      })
      .join(" ");
    return `<g data-role="leaves" data-leaf-count="${arcs.leaves.length}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"><path d="${paths}"/></g>`;
  };

  if (clean) {
    const title = options.title ?? "Variety curve study";
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${title}">
  <rect x="0" y="0" width="${W}" height="${H}" fill="#ffffff"/>
  <text x="${margin.left}" y="28" font-family="Georgia, serif" font-size="15" font-weight="600" fill="${INK}">${title}</text>
  ${options.subtitle ? `<text x="${margin.left}" y="45" font-family="ui-monospace, Menlo, monospace" font-size="10" fill="${MUTED}">${options.subtitle}</text>` : ""}
  <g data-role="clean-vine" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <path d="${smoothMainPath}" data-role="clean-main"/>
    <path d="${smoothBranchPath}" data-role="clean-branches"/>
  </g>
  ${leafMarkup(INK, 1.6)}
</svg>`;
  }

  const guidePath = fitted.spans
    .map((span) => {
      const p0 = pt(span.p0);
      const c1 = pt(span.c1);
      const c2 = pt(span.c2);
      const p3 = pt(span.p3);
      return `M${p0} C${c1} ${c2} ${p3}`;
    })
    .join(" ");

  const arcPath = (arc: CircleArc): string =>
    `M${pt(arc.start)} A${fmt(arc.radius * scale)} ${fmt(arc.radius * scale)} 0 ${arc.large} ${arc.sweep} ${pt(arc.end)}`;

  const arcMidpoint = (arc: CircleArc): [number, number] => {
    const cx = px(arc.center[0]);
    const cy = py(arc.center[1]);
    const sx = px(arc.start[0]);
    const sy = py(arc.start[1]);
    const vx = sx - cx;
    const vy = sy - cy;
    const turn = ((arc.angleDegrees * Math.PI) / 180) * (arc.sweep === 1 ? 1 : -1) * 0.5;
    const cos = Math.cos(turn);
    const sin = Math.sin(turn);
    return [cx + vx * cos - vy * sin, cy + vx * sin + vy * cos];
  };

  const arcMarkup = (draw: DrawArc): string => {
    const { arc, color, label, branch } = draw;
    const cx = px(arc.center[0]);
    const cy = py(arc.center[1]);
    const mid = arcMidpoint(arc);
    const dx = mid[0] - cx;
    const dy = mid[1] - cy;
    const len = Math.hypot(dx, dy) || 1;
    const labelX = Math.min(W - 24, Math.max(24, mid[0] + (dx / len) * 11));
    const labelY = Math.min(H - 80, Math.max(72, mid[1] + (dy / len) * 11));
    const angle = Math.round(arc.angleDegrees);
    const title = `${label} ${branch ? "branch" : "main"} arc: centre (${fmt(arc.center[0], 1)}, ${fmt(arc.center[1], 1)}), angle ${angle}°`;
    return `<g data-role="arc" data-arc-label="${label}" data-angle="${angle}">
      <title>${title}</title>
      <path d="${arcPath(arc)}" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
      <line x1="${fmt(cx)}" y1="${fmt(cy)}" x2="${fmt(mid[0])}" y2="${fmt(mid[1])}" stroke="${color}" stroke-width="0.7" opacity="0.35"/>
      <circle cx="${fmt(cx)}" cy="${fmt(cy)}" r="2.7" fill="${color}" stroke="#ffffff" stroke-width="0.9"/>
      <text x="${fmt(labelX)}" y="${fmt(labelY)}" text-anchor="middle" font-family="ui-monospace, Menlo, monospace" font-size="${branch ? 8 : 8.5}" font-weight="600" fill="${color}" stroke="#ffffff" stroke-width="2.4" paint-order="stroke" stroke-linejoin="round">${angle}°</text>
    </g>`;
  };

  const mainMarkup = drawMain.map(arcMarkup).join("\n    ");
  const branchMarkup = drawBranches.map(arcMarkup).join("\n    ");
  const p = curve.profile.params;
  const axisY = py(minZ + spanZ * 0.02);
  const axisX = px(minX + spanX * 0.01);

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Fig. V1: pastel circle-arc vine and smooth cubic Bézier chain">
  <rect x="0" y="0" width="${W}" height="${H}" fill="#ffffff"/>
  <text x="${margin.left}" y="22" font-family="Georgia, serif" font-size="17" font-weight="600" fill="${INK}">Fig. V1 · Circle-arc vine and smooth cubic Bézier chain</text>
  <text x="${margin.left}" y="39" font-family="ui-monospace, Menlo, monospace" font-size="11" fill="${MUTED}">rise ${fmt(num(p.riseSlope))} · crest weight ${fmt(num(p.crestWeight))} · fall ${fmt(num(p.fallSlope))} · recovery ${fmt(num(p.recoverySlope))} · ${arcs.main.length} main + ${arcs.branchArcCount} branch arcs</text>
  <text x="${margin.left}" y="54" font-family="ui-monospace, Menlo, monospace" font-size="10.5" fill="${MUTED}">angles ${arcs.minAngle.toFixed(0)}–${arcs.maxAngle.toFixed(0)}° (min ${DEFAULT_ARC_WEAVE.minAngleDegrees}°) · max bow ${arcs.deviationPercent.toFixed(2)}% · guide not drawn</text>
  <rect data-role="frame" x="${fmt(px(arcs.frame.minX))}" y="${fmt(py(arcs.frame.maxZ))}" width="${fmt((arcs.frame.maxX - arcs.frame.minX) * scale)}" height="${fmt((arcs.frame.maxZ - arcs.frame.minZ) * scale)}" fill="none" stroke="#777777" stroke-width="1" stroke-dasharray="6 4"/>
  <text x="${fmt(px(arcs.frame.minX) + 5)}" y="${fmt(py(arcs.frame.maxZ) + 13)}" font-family="ui-monospace, Menlo, monospace" font-size="10" fill="#777777">frame</text>
  <line x1="${fmt(axisX)}" y1="${fmt(axisY)}" x2="${fmt(W - margin.right)}" y2="${fmt(axisY)}" stroke="${AXIS}" stroke-width="1"/>
  <line x1="${fmt(axisX)}" y1="${fmt(margin.top - 8)}" x2="${fmt(axisX)}" y2="${fmt(axisY)}" stroke="${AXIS}" stroke-width="1"/>
  <text x="${fmt(W - margin.right)}" y="${fmt(axisY - 5)}" text-anchor="end" font-family="ui-monospace, Menlo, monospace" font-size="11" fill="${INK}">x (along profile)</text>
  <text x="${fmt(axisX - 8)}" y="${fmt(margin.top - 12)}" text-anchor="start" font-family="ui-monospace, Menlo, monospace" font-size="11" fill="${INK}">z (height)</text>
  <path d="${guidePath}" fill="none" stroke="none" data-role="guide" aria-hidden="true"/>
  <g data-role="vine-arcs">
    ${mainMarkup}
  </g>
  <g data-role="branch-arcs">
    ${branchMarkup}
  </g>
  <g data-role="smooth-bezier" fill="none" stroke="${SMOOTH}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
    <path d="${smoothMainPath}" data-role="smooth-main"/>
    <path d="${smoothBranchPath}" data-role="smooth-branches"/>
  </g>
  ${leafMarkup(SMOOTH, 1.8)}
  <g font-family="ui-monospace, Menlo, monospace" font-size="9.5" fill="${MUTED}">
    <text x="${margin.left}" y="${H - 38}">pastel arcs: colour / dot centre / angle° · dark blue: smooth cubic chain (fit ${smooth.errorPercent.toFixed(2)}%)</text>
    <text x="${margin.left}" y="${H - 24}">guide invisible (${fitted.spans.length} spans) · ${arcs.arcCount} exact-rational arcs · bow ${arcs.deviationPercent.toFixed(2)}%</text>
    <text x="${margin.left}" y="${H - 10}">small leaf at each branch tip · arc centres and angles are educational overlays</text>
  </g>
</svg>`;
}
