/**
 * exp/curves.ts — the command-line writer.
 *
 * The maths lives in app/src/lib/exp-family.ts, the same module /exp/ renders
 * from, so the page and this report cannot drift apart. This file only turns a
 * measured curve into a standalone SVG.
 *
 * Run: node exp/family.ts   (writes exp/REPORT.md and exp/out/*.svg)
 */
export * from "../app/src/lib/exp-family.ts";

import { figure, measure, type Curve } from "../app/src/lib/exp-family.ts";

export function svgFor(c: Curve, title: string): { svg: string; crossings: number } {
  const f = figure(c, 900, 640);
  const m = measure(c);
  const dots = f.dots
    .map((d) => `<circle cx="${d.x.toFixed(2)}" cy="${d.y.toFixed(2)}" r="5" fill="#b03030"/>`)
    .join("\n    ");
  const mirror = f.mirrorX === null
    ? ""
    : `<line x1="${f.mirrorX.toFixed(2)}" y1="0" x2="${f.mirrorX.toFixed(2)}" y2="${f.height}" stroke="#7a3b00" stroke-width="1" stroke-dasharray="6 6" opacity="0.5"/>
  <text x="${(f.mirrorX + 6).toFixed(2)}" y="${f.height - 8}" font-size="12" fill="#7a3b00">mirror x = ${f.mirror!.toFixed(4)}</text>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${f.width}" height="${f.height}" viewBox="0 0 ${f.width} ${f.height}" font-family="Georgia, serif">
  <rect width="${f.width}" height="${f.height}" fill="#fbf8f1"/>
  <text x="24" y="34" font-size="22" fill="#2a2118">${escapeXml(title)}</text>
  <text x="24" y="54" font-size="13" fill="#6b5d4a">degree ${m.degree} · ${m.crossings} crossings (${m.axial} on the mirror line, ${m.offAxis} off it)</text>
  ${mirror}
  <path d="${f.path}" fill="none" stroke="#2a2118" stroke-width="2.2" stroke-linejoin="round"/>
    ${dots}
  <text x="24" y="${f.height - 16}" font-size="13" fill="#6b5d4a">x(t), y(t) exact at 480 stations; the path between stations is a cubic chain (approximate). Red dots: self-crossings. +y up.</text>
</svg>`;
  return { svg, crossings: f.dots.length };
}

function escapeXml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
