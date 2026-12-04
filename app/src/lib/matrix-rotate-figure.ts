/**
 * The figure on /matrix-rotate/: one triangle and its image under `3 + 4i`, drawn at
 * build time so the page is the same on every load and needs no client script.
 *
 * The operator, 2026-12-04: "set up a coordinate space d3js xy axis labelled to +-100.
 * draw a triangle (6,0), (12,0), (9,4) . Now rotate and expand by matrix multiplication
 * to a second triangle using the pythagorean triple 3,4,5 as the multiplier."
 *
 * d3 supplies the two scales. The SVG's y grows downward and the data's y grows upward,
 * so the y scale's range is [size - pad, pad]: that one line is the whole flip. `y` up is
 * then true for every coordinate the figure prints.
 *
 * The clean description is state/SPEC-matrix-rotate-int.md.
 */

import { scaleLinear } from "d3";

import { TRIANGLE, applyAll, type Point } from "./matrix-rotate.ts";

const GOLD = "#8c6a21";
const BLUE = "#2f6fa8";
const INK = "#2e2413";
const MUTED = "#7b6c4e";
const GRID = "#e7dfc9";
const RULE = "#c9bfa4";

const TICKS = Array.from({ length: 11 }, (_, i) => -100 + i * 20);

/** The image triangle, computed once from the formula. */
const IMAGE = applyAll(TRIANGLE);

export function matrixRotateFigure(size = 760): string {
  const pad = 58;
  const x = scaleLinear()
    .domain([-105, 105])
    .range([pad, size - pad]);
  const y = scaleLinear()
    .domain([-105, 105])
    .range([size - pad, pad]);

  const point = (p: Point) => `${x(p[0]).toFixed(1)},${y(p[1]).toFixed(1)}`;

  const grid = TICKS.flatMap((value) => {
    if (value === 0) return [];
    const line = `stroke="${GRID}" stroke-width="0.7"`;
    return [
      `<line x1="${x(value).toFixed(1)}" y1="${y(-100).toFixed(1)}" x2="${x(value).toFixed(1)}" y2="${y(100).toFixed(1)}" ${line}/>`,
      `<line x1="${x(-100).toFixed(1)}" y1="${y(value).toFixed(1)}" x2="${x(100).toFixed(1)}" y2="${y(value).toFixed(1)}" ${line}/>`,
    ];
  });

  const xTicks = TICKS.filter((value) => value !== 0).map(
    (value) =>
      `<line x1="${x(value).toFixed(1)}" y1="${(y(0) - 3).toFixed(1)}" x2="${x(value).toFixed(1)}" y2="${(y(0) + 3).toFixed(1)}" stroke="${RULE}"/>` +
      `<text data-axis="x" x="${x(value).toFixed(1)}" y="${(y(0) + 18).toFixed(1)}" text-anchor="middle" font-family="ui-monospace,Menlo,monospace" font-size="12" fill="${MUTED}">${value}</text>`,
  );

  const yTicks = TICKS.filter((value) => value !== 0).map(
    (value) =>
      `<line x1="${(x(0) - 3).toFixed(1)}" y1="${y(value).toFixed(1)}" x2="${(x(0) + 3).toFixed(1)}" y2="${y(value).toFixed(1)}" stroke="${RULE}"/>` +
      `<text data-axis="y" x="${(x(0) - 8).toFixed(1)}" y="${(y(value) + 4).toFixed(1)}" text-anchor="end" font-family="ui-monospace,Menlo,monospace" font-size="12" fill="${MUTED}">${value}</text>`,
  );

  const labels = [
    // the first triangle is small at a ±100 scale, so its labels stand above the axis,
    // clear of the ticks, and reach their dots with a leader line
    { at: TRIANGLE[0], dx: -22, dy: -10, anchor: "end", colour: GOLD },
    { at: TRIANGLE[1], dx: 18, dy: -10, anchor: "start", colour: GOLD },
    { at: TRIANGLE[2], dx: 14, dy: -22, anchor: "start", colour: GOLD },
    { at: IMAGE[0], dx: -10, dy: -10, anchor: "end", colour: BLUE },
    { at: IMAGE[1], dx: 10, dy: -10, anchor: "start", colour: BLUE },
    { at: IMAGE[2], dx: -10, dy: -10, anchor: "end", colour: BLUE },
  ].map(({ at, dx, dy, anchor, colour }) => {
    const sx = x(at[0]);
    const sy = y(at[1]);
    const tx = sx + dx;
    const ty = sy + dy;
    // the leader stops short of the text so the wire never touches a digit
    const lx = tx + (anchor === "end" ? 4 : -4);
    return (
      `<line x1="${sx.toFixed(1)}" y1="${sy.toFixed(1)}" x2="${lx.toFixed(1)}" y2="${ty.toFixed(1)}" stroke="${RULE}" stroke-width="0.8" stroke-dasharray="2 2"/>` +
      `<text x="${tx.toFixed(1)}" y="${ty.toFixed(1)}" text-anchor="${anchor}" font-family="ui-monospace,Menlo,monospace" font-size="14" fill="${colour}">(${at[0]}, ${at[1]})</text>`
    );
  });

  const joins = TRIANGLE.map(
    (p, i) =>
      `<line x1="${x(p[0]).toFixed(1)}" y1="${y(p[1]).toFixed(1)}" x2="${x(IMAGE[i][0]).toFixed(1)}" y2="${y(IMAGE[i][1]).toFixed(1)}" stroke="${RULE}" stroke-width="1" stroke-dasharray="4 4"/>`,
  );

  const dots = [...TRIANGLE, ...IMAGE]
    .map(
      (p) =>
        `<circle cx="${x(p[0]).toFixed(1)}" cy="${y(p[1]).toFixed(1)}" r="3.8" fill="#fffdf7" stroke="${TRIANGLE.includes(p) ? GOLD : BLUE}" stroke-width="2"/>`,
    )
    .join("");

  return `<svg viewBox="0 0 ${size} ${size}" width="100%" role="img" aria-label="The triangle (6,0) (12,0) (9,4) and its image after multiplying by 3 + 4i: (18,24) (36,48) (11,48), on axes from minus 100 to 100">
  <rect width="${size}" height="${size}" fill="#fffdf7"/>
  <text x="${pad}" y="28" font-family="Georgia,serif" font-size="17" fill="${INK}">Fig. M1 — one triangle, multiplied by 3 + 4i</text>
  <g font-family="ui-monospace,Menlo,monospace" font-size="15">
    <rect x="${pad}" y="40" width="18" height="3" fill="${GOLD}"/>
    <text x="${pad + 26}" y="46" fill="${INK}">the triangle ×1</text>
    <rect x="${pad + 210}" y="40" width="18" height="3" fill="${BLUE}"/>
    <text x="${pad + 236}" y="46" fill="${INK}">the image ×(3 + 4i), five times the size</text>
  </g>
  ${grid.join("")}
  <line x1="${x(-104).toFixed(1)}" y1="${y(0).toFixed(1)}" x2="${x(104).toFixed(1)}" y2="${y(0).toFixed(1)}" stroke="${MUTED}" stroke-width="1.2"/>
  <line x1="${x(0).toFixed(1)}" y1="${y(-104).toFixed(1)}" x2="${x(0).toFixed(1)}" y2="${y(104).toFixed(1)}" stroke="${MUTED}" stroke-width="1.2"/>
  <polygon points="${x(105).toFixed(1)},${y(0).toFixed(1)} ${x(99).toFixed(1)},${(y(0) - 4).toFixed(1)} ${x(99).toFixed(1)},${(y(0) + 4).toFixed(1)}" fill="${MUTED}"/>
  <polygon points="${x(0).toFixed(1)},${y(105).toFixed(1)} ${(x(0) - 4).toFixed(1)},${y(99).toFixed(1)} ${(x(0) + 4).toFixed(1)},${y(99).toFixed(1)}" fill="${MUTED}"/>
  <text x="${x(100).toFixed(1)}" y="${(y(0) + 34).toFixed(1)}" text-anchor="end" font-family="Georgia,serif" font-size="15" fill="${INK}">x</text>
  <text x="${(x(0) + 10).toFixed(1)}" y="${(y(100) + 4).toFixed(1)}" font-family="Georgia,serif" font-size="15" fill="${INK}">y</text>
  ${xTicks.join("")}
  ${yTicks.join("")}
  <text x="${(x(0) - 8).toFixed(1)}" y="${(y(0) + 18).toFixed(1)}" text-anchor="end" font-family="ui-monospace,Menlo,monospace" font-size="12" fill="${MUTED}">0</text>
  <circle cx="${x(0).toFixed(1)}" cy="${y(0).toFixed(1)}" r="2.6" fill="${MUTED}"/>
  ${joins.join("")}
  <polygon id="mr-triangle-a" data-points="${TRIANGLE.map((p) => p.join(",")).join(" ")}" points="${TRIANGLE.map(point).join(" ")}" fill="${GOLD}" fill-opacity="0.16" stroke="${GOLD}" stroke-width="2.4" stroke-linejoin="round"/>
  <polygon id="mr-triangle-b" data-points="${IMAGE.map((p) => p.join(",")).join(" ")}" points="${IMAGE.map(point).join(" ")}" fill="${BLUE}" fill-opacity="0.12" stroke="${BLUE}" stroke-width="2.4" stroke-linejoin="round"/>
  ${dots}
  ${labels.join("")}
</svg>`;
}
