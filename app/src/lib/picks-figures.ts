// SPEED ROWS ARE THE DERIVATIVE, NOT THE CURVE (operator, 2026-12-08; AGENTS.md THE SECOND RULE).
// A curve is x(t), y(t) and an origin; speedX/speedY are its derivative. This file reads
// them only as derivative data. A drawing of the curve is the integral, evaluated; the pair is never the drawing's source of truth and a caption never calls it the curve.
// The pictures on /picks/: how a curve is a pen, where its speed stops, where it
// is cut, and how a Bezier chain stands in for it.
//
// The operators (2026-12-01): "add illustrations to the picks, detailing and
// explaining high school level. use d3js or other standards for graphs, and hand
// pick our curves to show what you mean."
//
// Everything here is drawn at build time and written as SVG, so the page is the
// same on every load and prints. d3 supplies the scales and the line generator;
// the projection flips y once, because data is y up and a drawing is y down.
//
// Data: the curve's own integer speeds (workbench/curve-registry.json), the cuts
// and their reasons and the per-rung misses (workbench/quintic-from-catalogue-report.json),
// and the exact quintic spans (workbench/quintic-from-catalogue.json).

import { curveCatmullRom, line, scaleLinear } from "d3";

export type Point = [number, number];
export type Speed = number[];
export type Project = (point: Point) => Point;

export const INK = "#2e2413";
export const MUTED = "#7b6c4e";
export const GOLD = "#8c6a21";
export const BRICK = "#9a3b2a";
export const SLATE = "#35618a";
export const PAPER = "#fffdf7";

/* ------------------------------------------------------------------ the maths */

/** The position polynomial: integrate the speed with the constant taken as 0. */
export function positionOf(speed: Speed): Speed {
  return [0, ...speed.map((coefficient, index) => coefficient / (index + 1))];
}

export function evaluate(poly: Speed, t: number): number {
  let value = 0;
  for (let k = poly.length - 1; k >= 0; k -= 1) value = value * t + poly[k];
  return value;
}

function derivativeOf(poly: Speed): Speed {
  return poly.slice(1).map((coefficient, index) => coefficient * (index + 1));
}

/** f(t), f'(t), ... f^(order)(t). */
export function derivativesAt(poly: Speed, t: number, order: number): number[] {
  const out: number[] = [];
  let current = poly;
  for (let k = 0; k <= order; k += 1) {
    out.push(evaluate(current, t));
    current = derivativeOf(current);
  }
  return out;
}

export interface Sample {
  t: number;
  point: Point;
  speed: Point;
}

/** The pen's positions and speeds at `steps + 1` equal steps of t. */
export function sample(speedX: Speed, speedY: Speed, steps: number): Sample[] {
  const x = positionOf(speedX);
  const y = positionOf(speedY);
  const out: Sample[] = [];
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    out.push({
      t,
      point: [evaluate(x, t), evaluate(y, t)],
      speed: [evaluate(speedX, t), evaluate(speedY, t)],
    });
  }
  return out;
}

function combinations(n: number, k: number): number {
  let value = 1;
  for (let i = 0; i < k; i += 1) value = (value * (n - i)) / (i + 1);
  return value;
}

function factorial(n: number): number {
  let value = 1;
  for (let i = 2; i <= n; i += 1) value *= i;
  return value;
}

/**
 * The Bezier control points of one piece, by the Hermite rule: the ends stay on
 * the curve and the inner points come from the curve's own derivatives there.
 *
 *   P_k     = sum_{j<=k} C(k,j)/C(n,j) * h^j * f^(j)(a) / j!
 *   P_{n-k} = the same at b, with the sign (-1)^j
 */
export function chainSpan(speedX: Speed, speedY: Speed, a: number, b: number, degree: number): Point[] {
  const x = positionOf(speedX);
  const y = positionOf(speedY);
  const h = b - a;
  const middle = (degree - 1) / 2;
  const controls: Point[] = new Array(degree + 1);
  for (let k = 0; k <= middle; k += 1) {
    let startX = 0;
    let startY = 0;
    let endX = 0;
    let endY = 0;
    for (let j = 0; j <= k; j += 1) {
      const weight = ((combinations(k, j) / combinations(degree, j)) * h ** j) / factorial(j);
      startX += weight * derivativesAt(x, a, j)[j];
      startY += weight * derivativesAt(y, a, j)[j];
      const sign = j % 2 ? -1 : 1;
      endX += sign * weight * derivativesAt(x, b, j)[j];
      endY += sign * weight * derivativesAt(y, b, j)[j];
    }
    controls[k] = [startX, startY];
    controls[degree - k] = [endX, endY];
  }
  return controls;
}

/** Every piece of a chain, one control-point list per piece. */
export function chain(speedX: Speed, speedY: Speed, cuts: number[], degree: number): Point[][] {
  const spans: Point[][] = [];
  for (let i = 0; i < cuts.length - 1; i += 1) {
    spans.push(chainSpan(speedX, speedY, cuts[i], cuts[i + 1], degree));
  }
  return spans;
}

export function bezierAt(points: Point[], s: number): Point {
  let work = points.map((p) => [p[0], p[1]] as Point);
  while (work.length > 1) {
    const next: Point[] = [];
    for (let i = 0; i < work.length - 1; i += 1) {
      next.push([(1 - s) * work[i][0] + s * work[i + 1][0], (1 - s) * work[i][1] + s * work[i + 1][1]]);
    }
    work = next;
  }
  return work[0];
}

export type Bounds = [number, number, number, number];

export function boundsOf(points: Point[]): Bounds {
  let xMin = Infinity;
  let xMax = -Infinity;
  let yMin = Infinity;
  let yMax = -Infinity;
  for (const [x, y] of points) {
    if (x < xMin) xMin = x;
    if (x > xMax) xMax = x;
    if (y < yMin) yMin = y;
    if (y > yMax) yMax = y;
  }
  return [xMin, xMax, yMin, yMax];
}

export function unionBounds(a: Bounds, b: Bounds): Bounds {
  return [Math.min(a[0], b[0]), Math.max(a[1], b[1]), Math.min(a[2], b[2]), Math.max(a[3], b[3])];
}

/* ------------------------------------------------------------------ the frame */

export interface LegendItem {
  text: string;
  colour: string;
  dash?: boolean;
}

export interface Frame {
  id: string;
  title: string;
  subtitle?: string;
  legend?: LegendItem[];
  width?: number;
  data: Bounds;
  xLabel?: string;
  yLabel?: string;
  /** The plot height as a share of the width, before the data's own aspect wins. */
  ratio?: number;
}

export interface Panel {
  rect: { x: number; y: number; w: number; h: number };
  xScale: (value: number) => number;
  yScale: (value: number) => number;
  project: Project;
  xTicks: number[];
  yTicks: number[];
}

const TITLE_BAND = 56;
const LEGEND_LINE = 21;
const AXIS_BAND = 40;

/** The one flip: data is y up, the drawing is y down. */
function projector(rect: { x: number; y: number; w: number; h: number }, data: Bounds): Project {
  const [xMin, xMax, yMin, yMax] = data;
  const sx = scaleLinear()
    .domain([xMin, xMax])
    .range([rect.x, rect.x + rect.w]);
  const sy = scaleLinear()
    .domain([yMin, yMax])
    .range([rect.y + rect.h, rect.y]);
  return ([x, y]) => [sx(x), sy(y)];
}

function ticksFor(data: Bounds, count = 5): { x: number[]; y: number[] } {
  const [xMin, xMax, yMin, yMax] = data;
  return {
    x: scaleLinear().domain([xMin, xMax]).ticks(count),
    y: scaleLinear().domain([yMin, yMax]).ticks(count),
  };
}

function axisPath(
  rect: { x: number; y: number; w: number; h: number },
  panel: Panel,
  data: Bounds,
  options: { xLabel?: string; yLabel?: string },
): string {
  const [xMin, xMax, yMin, yMax] = data;
  const parts: string[] = [];
  parts.push(
    `<rect x="${rect.x}" y="${rect.y}" width="${rect.w}" height="${rect.h}" fill="${PAPER}" stroke="#d8ccae"/>`,
  );
  for (const value of panel.xTicks) {
    if (value < xMin || value > xMax) continue;
    const px = panel.xScale(value);
    parts.push(
      `<line x1="${px.toFixed(1)}" y1="${rect.y}" x2="${px.toFixed(1)}" y2="${rect.y + rect.h}" stroke="#e7ddc6"/>`,
    );
    parts.push(
      `<text x="${px.toFixed(1)}" y="${rect.y + rect.h + 15}" font-size="13" text-anchor="middle" fill="${MUTED}">${formatTick(value)}</text>`,
    );
  }
  for (const value of panel.yTicks) {
    if (value < yMin || value > yMax) continue;
    const py = panel.yScale(value);
    parts.push(
      `<line x1="${rect.x}" y1="${py.toFixed(1)}" x2="${rect.x + rect.w}" y2="${py.toFixed(1)}" stroke="#e7ddc6"/>`,
    );
    parts.push(
      `<text x="${rect.x - 7}" y="${py.toFixed(1)}" font-size="13" text-anchor="end" dominant-baseline="middle" fill="${MUTED}">${formatTick(value)}</text>`,
    );
  }
  if (options.xLabel) {
    parts.push(
      `<text x="${rect.x + rect.w}" y="${rect.y + rect.h + 32}" font-size="12" text-anchor="end" fill="${INK}">${escape(options.xLabel)}</text>`,
    );
  }
  if (options.yLabel) {
    parts.push(
      `<text x="${rect.x}" y="${rect.y - 8}" font-size="12" fill="${INK}">${escape(options.yLabel)}</text>`,
    );
  }
  return parts.join("");
}

function formatTick(value: number): string {
  const rounded = Math.abs(value) < 1e-9 ? 0 : value;
  return Number.isInteger(rounded) ? String(rounded) : String(Number(rounded.toFixed(2)));
}

export function escape(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

/** Title, optional subtitle and legend, and one plot rectangle filling the rest. */
export function frame(spec: Frame, draw: (panel: Panel) => string): string {
  const width = spec.width ?? 620;
  const [xMin, xMax, yMin, yMax] = spec.data;
  const dataW = Math.max(xMax - xMin, 1e-9);
  const dataH = Math.max(yMax - yMin, 1e-9);
  const aspect = Math.max(0.32, Math.min(spec.ratio ?? 0.62, (dataH / dataW) * 1.15));
  const legend = spec.legend ?? [];
  const top = TITLE_BAND + legend.length * LEGEND_LINE;
  const height = Math.round(top + width * aspect + AXIS_BAND + 8);
  const rect = {
    x: 54,
    y: top,
    w: width - 54 - 18,
    h: height - top - AXIS_BAND - 8,
  };
  const xScale = scaleLinear()
    .domain([xMin, xMax])
    .range([rect.x, rect.x + rect.w]);
  const yScale = scaleLinear()
    .domain([yMin, yMax])
    .range([rect.y + rect.h, rect.y]);
  const ticks = ticksFor(spec.data, 5);
  const panel: Panel = {
    rect,
    xScale,
    yScale,
    project: projector(rect, spec.data),
    xTicks: ticks.x,
    yTicks: ticks.y,
  };

  const head: string[] = [
    `<text x="14" y="22" font-size="16" font-weight="700" fill="${INK}">${escape(spec.title)}</text>`,
  ];
  if (spec.subtitle) {
    head.push(`<text x="14" y="40" font-size="13" fill="${MUTED}">${escape(spec.subtitle)}</text>`);
  }
  legend.forEach((item, index) => {
    const y = TITLE_BAND + 15 + index * LEGEND_LINE - 6;
    head.push(
      `<line x1="16" y1="${y - 4}" x2="44" y2="${y - 4}" stroke="${item.colour}" stroke-width="${item.dash ? 1.6 : 3}" stroke-dasharray="${item.dash ? "6 4" : ""}"/>`,
      `<text x="52" y="${y}" font-size="15" fill="${INK}">${escape(item.text)}</text>`,
    );
  });

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="100%" ` +
      `role="img" aria-label="${escape(spec.title)}" data-figure="${escape(spec.id)}">`,
    `<rect width="${width}" height="${height}" fill="${PAPER}"/>`,
    ...head,
    axisPath(rect, panel, spec.data, spec),
    draw(panel),
    `</svg>`,
  ].join("\n");
}

/* ------------------------------------------------------------------ marks */

export function pathOf(
  points: Point[],
  project: Project,
  options: { colour?: string; width?: number; dash?: string; opacity?: number; smooth?: boolean } = {},
): string {
  if (points.length < 2) return "";
  const generator = line<Point>()
    .x((p) => project(p)[0])
    .y((p) => project(p)[1]);
  // a plotted sequence is drawn as a curve, never as a jagged line: the stations
  // are exact, the drawing between them is a smooth approximation
  if (options.smooth) generator.curve(curveCatmullRom.alpha(0.5));
  const d = generator(points);
  if (!d) return "";
  return `<path d="${d}" fill="none" stroke="${options.colour ?? INK}" stroke-width="${options.width ?? 2}" stroke-linejoin="round" stroke-linecap="round" stroke-dasharray="${options.dash ?? ""}" opacity="${options.opacity ?? 1}"/>`;
}

/** A Bezier span drawn from its own control points, sampled finely enough to look smooth. */
export function bezierPathOf(
  controls: Point[],
  project: Project,
  options: { colour?: string; width?: number; dash?: string; samples?: number } = {},
): string {
  const samples = options.samples ?? 28;
  const points: Point[] = [];
  for (let i = 0; i <= samples; i += 1) points.push(bezierAt(controls, i / samples));
  return pathOf(points, project, options);
}

export function dotAt(point: Point, project: Project, options: { colour?: string; r?: number } = {}): string {
  const [x, y] = project(point);
  return `<circle cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="${options.r ?? 3.4}" fill="${options.colour ?? INK}" stroke="${PAPER}" stroke-width="1.2"/>`;
}

export function segment(
  from: Point,
  to: Point,
  project: Project,
  options: { colour?: string; width?: number; dash?: string } = {},
): string {
  const [x1, y1] = project(from);
  const [x2, y2] = project(to);
  return `<line x1="${x1.toFixed(2)}" y1="${y1.toFixed(2)}" x2="${x2.toFixed(2)}" y2="${y2.toFixed(2)}" stroke="${options.colour ?? MUTED}" stroke-width="${options.width ?? 1}" stroke-dasharray="${options.dash ?? ""}"/>`;
}

export function labelAt(
  point: Point,
  text: string,
  project: Project,
  options: {
    size?: number;
    colour?: string;
    dx?: number;
    dy?: number;
    anchor?: "start" | "middle" | "end";
  } = {},
): string {
  const [x, y] = project(point);
  return `<text x="${(x + (options.dx ?? 0)).toFixed(1)}" y="${(y + (options.dy ?? 0)).toFixed(1)}" font-size="${options.size ?? 12}" text-anchor="${options.anchor ?? "start"}" fill="${options.colour ?? INK}">${escape(text)}</text>`;
}

/* ------------------------------------------------------------------ the figures */

export interface Cut {
  t: string | number;
  why: string[];
}

export interface Picked {
  uid: string;
  name: string;
  speedX: Speed;
  speedY: Speed;
  cuts: Cut[];
  /** the chains by size: 4, 6, 8 and 10 points a piece */
  chains: Record<string, { spans: number; exact: boolean; fitError: number }>;
  /** the exact quintic spans from the record, if the curve is in it */
  quintic?: Point[][];
}

/**
 * A cut's t as a number. Exact cuts are written as fractions ("1/6"), which
 * Number() would turn into NaN, so the slash is read here, once.
 */
export function cutValue(cut: Cut): number {
  const raw = String(cut.t);
  if (raw.includes("/")) {
    const [numerator, denominator] = raw.split("/").map(Number);
    return numerator / denominator;
  }
  return Number(raw);
}

export function cutValues(picked: Picked): number[] {
  return picked.cuts.map(cutValue);
}

const WHY_COLOUR: Record<string, string> = {
  end: MUTED,
  "x speed": GOLD,
  "y speed": BRICK,
  bend: SLATE,
  cut: INK,
};

function whyColour(cut: Cut): string {
  for (const reason of cut.why) {
    if (WHY_COLOUR[reason]) return WHY_COLOUR[reason];
  }
  return INK;
}

/** Fig. P1: the pen, eleven equal steps of t, with a slider that moves it. */
export interface LiveFigure {
  svg: string;
  attrs: Record<string, string>;
}

export function figurePen(picked: Picked): LiveFigure {
  const steps = 10;
  const samples = sample(picked.speedX, picked.speedY, steps);
  const points = samples.map((one) => one.point);
  const arrows = samples.slice(1, -1).map((one) => {
    const [sx, sy] = one.speed;
    const length = Math.hypot(sx, sy) || 1;
    const reach = 0.09;
    return {
      from: one.point,
      to: [one.point[0] + (sx / length) * reach, one.point[1] + (sy / length) * reach] as Point,
    };
  });
  const data = unionBounds(boundsOf(points), boundsOf(arrows.flatMap((arrow) => [arrow.from, arrow.to])));
  let captured: Panel | undefined;

  const svg = frame(
    {
      id: "P1",
      title: `Fig. P1 · ${picked.uid} ${picked.name}: one pen, two formulas`,
      subtitle: "x(t) and y(t) give the pen's place at time t; each dot is t = 0.1 further on",
      data,
      xLabel: "x (grid units)",
      yLabel: "y",
    },
    (panel) => {
      captured = panel;
      const fine = sample(picked.speedX, picked.speedY, 240).map((one) => one.point);
      const marks: string[] = [pathOf(fine, panel.project, { colour: INK, width: 2.2 })];
      samples.forEach((one, index) => {
        marks.push(
          dotAt(one.point, panel.project, {
            colour: index === 0 || index === steps ? GOLD : INK,
            r: index === 0 || index === steps ? 4.6 : 3,
          }),
        );
        if (index % 2 === 0) {
          const last = index === steps;
          marks.push(
            labelAt(one.point, `t=${one.t.toFixed(1)}`, panel.project, {
              size: 12,
              colour: MUTED,
              dx: last ? -8 : 8,
              dy: -7,
              anchor: last ? "end" : "start",
            }),
          );
        }
        if (index > 0 && index < steps) {
          const arrow = arrows[index - 1];
          marks.push(segment(arrow.from, arrow.to, panel.project, { colour: GOLD, width: 1.3 }));
          marks.push(dotAt(arrow.to, panel.project, { colour: GOLD, r: 1.6 }));
        }
      });
      const [px, py] = panel.project(samples[0].point);
      marks.push(
        `<circle data-mark="pen" cx="${px.toFixed(2)}" cy="${py.toFixed(2)}" r="8" fill="none" stroke="${BRICK}" stroke-width="2"/>`,
      );
      return marks.join("");
    },
  );

  const panel = captured as Panel;
  return {
    svg,
    attrs: {
      "data-pk": "pen",
      "data-polys": JSON.stringify({ x: positionOf(picked.speedX), y: positionOf(picked.speedY) }),
      "data-bounds": JSON.stringify(data),
      "data-rect": JSON.stringify([panel.rect.x, panel.rect.y, panel.rect.w, panel.rect.h]),
      "data-marks": "pen",
    },
  };
}

/** Fig. P2: the two speeds, their zeros, and the same t on the curve. */
export function figureSpeeds(picked: Picked): LiveFigure {
  const width = 620;
  const steps = 240;
  const samples = sample(picked.speedX, picked.speedY, steps);
  const xs = samples.map((one) => one.speed[0]);
  const ys = samples.map((one) => one.speed[1]);
  const allSpeeds = [...xs, ...ys];
  const speedBounds: Bounds = [0, 1, Math.min(...allSpeeds, 0), Math.max(...allSpeeds, 0)];
  const curve = samples.map((one) => one.point);
  const data = boundsOf(curve);

  const chartHeight = 158;
  const titleBand = 58;
  const curveTop = titleBand + chartHeight + 58;
  const total = curveTop + 356;
  const chartLeft = 74;
  const chartWidth = (width - chartLeft - 18 - 24) / 2;
  const panelHeight = chartHeight - 26;

  const xScale = scaleLinear().domain([0, 1]).range([0, chartWidth]);
  const parts: string[] = [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${total}" width="100%" role="img" aria-label="${escape(`Fig. P2 ${picked.uid}`)}" data-figure="P2">`,
    `<rect width="${width}" height="${total}" fill="${PAPER}"/>`,
    `<text x="14" y="22" font-size="16" font-weight="700" fill="${INK}">Fig. P2 · ${escape(picked.uid)} ${escape(picked.name)}: where the pen stops moving</text>`,
    `<text x="14" y="40" font-size="13" fill="${MUTED}">A speed of zero is a moment the pen is not moving that way. The curve is cut there, and at a bend zero.</text>`,
  ];

  const chart = (values: number[], label: string, colour: string, at: number, mark: string): string => {
    const yScale = scaleLinear().domain([speedBounds[2], speedBounds[3]]).range([panelHeight, 0]);
    const out: string[] = [
      `<rect x="${at}" y="${titleBand}" width="${chartWidth}" height="${panelHeight}" fill="${PAPER}" stroke="#d8ccae"/>`,
      `<text x="${at + 7}" y="${titleBand + 15}" font-size="13" fill="${INK}">${escape(label)}</text>`,
      `<text x="${at - 6}" y="${titleBand + 11}" font-size="12" text-anchor="end" fill="${MUTED}">${formatTick(speedBounds[3])}</text>`,
      `<text x="${at - 6}" y="${titleBand + panelHeight - 3}" font-size="12" text-anchor="end" fill="${MUTED}">${formatTick(speedBounds[2])}</text>`,
    ];
    const zeroY = titleBand + yScale(0);
    out.push(
      `<line x1="${at}" y1="${zeroY.toFixed(1)}" x2="${at + chartWidth}" y2="${zeroY.toFixed(1)}" stroke="${MUTED}" stroke-width="1" stroke-dasharray="4 3"/>`,
    );
    const points: Point[] = samples.map((one, index) => [
      at + xScale(one.t),
      titleBand + yScale(values[index]),
    ]);
    out.push(pathOf(points, (p) => p, { colour, width: 2 }));
    for (const cut of picked.cuts) {
      const value = cutValue(cut);
      // every cut is a vertical line in both charts, so the two read together
      if (value <= 0 || value >= 1) continue;
      const sampleIndex = Math.round(value * steps);
      const px = at + xScale(value);
      const py = titleBand + yScale(values[sampleIndex]);
      out.push(
        `<line x1="${px.toFixed(1)}" y1="${titleBand + panelHeight}" x2="${px.toFixed(1)}" y2="${titleBand}" stroke="${whyColour(cut)}" stroke-width="1" stroke-dasharray="3 3"/>`,
      );
      out.push(
        `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="4" fill="${whyColour(cut)}" stroke="${PAPER}" stroke-width="1.2"/>`,
      );
    }
    out.push(`<text x="${at}" y="${titleBand + panelHeight + 17}" font-size="12" fill="${MUTED}">0</text>`);
    out.push(
      `<text x="${at + chartWidth / 2}" y="${titleBand + panelHeight + 17}" font-size="12" text-anchor="middle" fill="${MUTED}">t</text>`,
    );
    out.push(
      `<text x="${at + chartWidth}" y="${titleBand + panelHeight + 17}" font-size="12" text-anchor="end" fill="${MUTED}">1</text>`,
    );
    out.push(
      `<text x="${at - 8}" y="${(titleBand + yScale(0)).toFixed(1)}" font-size="12" text-anchor="end" dominant-baseline="middle" fill="${MUTED}">0</text>`,
    );
    out.push(
      `<line data-mark="${mark}-line" x1="${at}" y1="${titleBand}" x2="${at}" y2="${titleBand + panelHeight}" stroke="${BRICK}" stroke-width="1.5"/>`,
    );
    out.push(
      `<circle data-mark="${mark}-dot" cx="${at}" cy="${(titleBand + yScale(0)).toFixed(1)}" r="4.5" fill="${BRICK}" stroke="${PAPER}" stroke-width="1.2"/>`,
    );
    return out.join("");
  };

  parts.push(chart(xs, "sideways speed x'(t)", GOLD, chartLeft, "x"));
  parts.push(chart(ys, "upward speed y'(t)", BRICK, chartLeft + chartWidth + 24, "y"));

  const curveRect = { x: 74, y: curveTop, w: width - 92, h: total - curveTop - 46 };
  const xScaleCurve = scaleLinear()
    .domain([data[0], data[1]])
    .range([curveRect.x, curveRect.x + curveRect.w]);
  const yScaleCurve = scaleLinear()
    .domain([data[2], data[3]])
    .range([curveRect.y + curveRect.h, curveRect.y]);
  const projectCurve: Project = ([x, y]) => [xScaleCurve(x), yScaleCurve(y)];
  parts.push(
    `<rect x="${curveRect.x}" y="${curveRect.y}" width="${curveRect.w}" height="${curveRect.h}" fill="${PAPER}" stroke="#d8ccae"/>`,
  );
  for (const value of scaleLinear().domain([data[0], data[1]]).ticks(5)) {
    const px = xScaleCurve(value);
    parts.push(
      `<text x="${px.toFixed(1)}" y="${curveRect.y + curveRect.h + 15}" font-size="13" text-anchor="middle" fill="${MUTED}">${formatTick(value)}</text>`,
    );
  }
  for (const value of scaleLinear().domain([data[2], data[3]]).ticks(5)) {
    const py = yScaleCurve(value);
    parts.push(
      `<text x="${curveRect.x - 7}" y="${py.toFixed(1)}" font-size="13" text-anchor="end" dominant-baseline="middle" fill="${MUTED}">${formatTick(value)}</text>`,
    );
  }
  parts.push(
    `<text x="${curveRect.x + curveRect.w}" y="${curveRect.y + curveRect.h + 32}" font-size="12" text-anchor="end" fill="${INK}">x</text>`,
  );
  parts.push(`<text x="${curveRect.x}" y="${curveRect.y - 8}" font-size="12" fill="${INK}">y</text>`);
  parts.push(pathOf(curve, projectCurve, { colour: INK, width: 2.2 }));
  for (const cut of picked.cuts) {
    const value = cutValue(cut);
    if (value <= 0 || value >= 1) continue;
    const sampleIndex = Math.round(value * steps);
    const at = curve[sampleIndex];
    parts.push(dotAt(at, projectCurve, { colour: whyColour(cut), r: 4.4 }));
    // the reason is in the dot's colour, named in the legend line below;
    // text on a curve this busy would sit on the line and on the axis numbers
  }
  parts.push(
    `<text x="14" y="${total - 10}" font-size="13" fill="${MUTED}">Dots on the curve: gold = a sideways speed zero, brick = an upward speed zero, blue = a bend zero.</text>`,
  );
  const [penX, penY] = projectCurve(curve[0]);
  parts.push(
    `<circle data-mark="pen" cx="${penX.toFixed(2)}" cy="${penY.toFixed(2)}" r="8" fill="none" stroke="${BRICK}" stroke-width="2"/>`,
  );
  parts.push(`</svg>`);

  return {
    svg: parts.join("\n"),
    attrs: {
      "data-pk": "speeds",
      "data-polys": JSON.stringify({
        x: positionOf(picked.speedX),
        y: positionOf(picked.speedY),
        sx: picked.speedX,
        sy: picked.speedY,
      }),
      "data-curve": JSON.stringify({
        bounds: data,
        rect: [curveRect.x, curveRect.y, curveRect.w, curveRect.h],
      }),
      "data-charts": JSON.stringify([
        { rect: [chartLeft, titleBand, chartWidth, panelHeight], domain: [speedBounds[2], speedBounds[3]] },
        {
          rect: [chartLeft + chartWidth + 24, titleBand, chartWidth, panelHeight],
          domain: [speedBounds[2], speedBounds[3]],
        },
      ]),
    },
  };
}

/** Fig. P3: every cut, coloured by why it is a cut. */
export function figureCuts(picked: Picked): string {
  const samples = sample(picked.speedX, picked.speedY, 480);
  const points = samples.map((one) => one.point);
  const data = boundsOf(points);
  const legend: LegendItem[] = [
    { text: "the curve", colour: INK },
    { text: "an end", colour: MUTED },
    { text: "x speed zero", colour: GOLD },
    { text: "y speed zero", colour: BRICK },
    { text: "bend zero (inflection)", colour: SLATE },
  ];
  return frame(
    {
      id: "P3",
      title: `Fig. P3 · ${picked.uid} ${picked.name}: every cut, and why`,
      subtitle: "The cuts are the curve's own moments, not fractions chosen by eye",
      legend,
      data,
      xLabel: "x",
      yLabel: "y",
    },
    (panel) => {
      const marks: string[] = [pathOf(points, panel.project, { colour: INK, width: 2.2, smooth: true })];
      for (const cut of picked.cuts) {
        const value = cutValue(cut);
        const index = Math.min(samples.length - 1, Math.max(0, Math.round(value * (samples.length - 1))));
        const at = samples[index].point;
        marks.push(dotAt(at, panel.project, { colour: whyColour(cut), r: 5 }));
      }
      return marks.join("");
    },
  );
}

/** Fig. P4: the pieces, numbered, each one going a single way. */
export function figurePieces(picked: Picked): string {
  const samples = sample(picked.speedX, picked.speedY, 480);
  const points = samples.map((one) => one.point);
  const data = boundsOf(points);
  const cuts = cutValues(picked);
  const tones = [INK, GOLD];
  return frame(
    {
      id: "P4",
      title: `Fig. P4 · ${picked.uid} ${picked.name}: ${cuts.length - 1} pieces`,
      subtitle: "Between two cuts the pen never doubles back and the bend never changes sign",
      data,
      xLabel: "x",
      yLabel: "y",
    },
    (panel) => {
      const marks: string[] = [];
      for (let piece = 0; piece < cuts.length - 1; piece += 1) {
        const a = cuts[piece];
        const b = cuts[piece + 1];
        const inside = samples
          .filter((one) => one.t >= a - 1e-12 && one.t <= b + 1e-12)
          .map((one) => one.point);
        marks.push(pathOf(inside, panel.project, { colour: tones[piece % 2], width: 2.6 }));
        const middle = points[Math.round(((a + b) / 2) * (samples.length - 1))];
        marks.push(
          labelAt(middle, String(piece + 1), panel.project, {
            size: 13,
            colour: tones[piece % 2],
            dx: 6,
            dy: piece % 2 === 0 ? -8 : 16,
          }),
        );
      }
      for (const cut of picked.cuts) {
        const value = cutValue(cut);
        const index = Math.min(samples.length - 1, Math.max(0, Math.round(value * (samples.length - 1))));
        marks.push(dotAt(samples[index].point, panel.project, { colour: whyColour(cut), r: 4.4 }));
      }
      return marks.join("");
    },
  );
}

/** Fig. P5: the handles of one span, and the whole curve at two rungs. */
export function figureHandles(picked: Picked): string {
  const cuts = cutValues(picked);
  const controls = picked.quintic?.[0] ?? chainSpan(picked.speedX, picked.speedY, cuts[0], cuts[1], 5);
  const piece: Point[] = [];
  for (let i = 0; i <= 40; i += 1) piece.push(bezierAt(controls, i / 40));
  const samples = sample(picked.speedX, picked.speedY, 240).map((one) => one.point);
  const cubic = chain(picked.speedX, picked.speedY, cuts, 3);
  const quintic = picked.quintic ?? chain(picked.speedX, picked.speedY, cuts, 5);
  const pieceData = boundsOf([...piece, ...controls]);
  const wholeData = boundsOf([...samples, ...quintic.flat(), ...cubic.flat()]);

  const width = 620;
  const height = 470;
  const leftW = 300;
  const panelRect = { x: 54, y: 116, w: leftW, h: 250 };
  const wholeRect = { x: 54 + leftW + 46, y: 116, w: width - (54 + leftW + 46) - 18, h: 250 };
  const leftX = scaleLinear()
    .domain([pieceData[0], pieceData[1]])
    .range([panelRect.x, panelRect.x + panelRect.w]);
  const leftY = scaleLinear()
    .domain([pieceData[2], pieceData[3]])
    .range([panelRect.y + panelRect.h, panelRect.y]);
  const projectLeft: Project = ([x, y]) => [leftX(x), leftY(y)];
  const rightX = scaleLinear()
    .domain([wholeData[0], wholeData[1]])
    .range([wholeRect.x, wholeRect.x + wholeRect.w]);
  const rightY = scaleLinear()
    .domain([wholeData[2], wholeData[3]])
    .range([wholeRect.y + wholeRect.h, wholeRect.y]);
  const projectRight: Project = ([x, y]) => [rightX(x), rightY(y)];

  const axes = (
    rect: { x: number; y: number; w: number; h: number },
    data: Bounds,
    xScale: (value: number) => number,
    yScale: (value: number) => number,
    title: string,
  ): string => {
    const out: string[] = [
      `<rect x="${rect.x}" y="${rect.y}" width="${rect.w}" height="${rect.h}" fill="${PAPER}" stroke="#d8ccae"/>`,
      `<text x="${rect.x + 6}" y="${rect.y + 16}" font-size="12" fill="${MUTED}">${escape(title)}</text>`,
    ];
    for (const value of scaleLinear().domain([data[2], data[3]]).ticks(4)) {
      const py = yScale(value);
      out.push(
        `<text x="${rect.x - 7}" y="${py.toFixed(1)}" font-size="13" text-anchor="end" dominant-baseline="middle" fill="${MUTED}">${formatTick(value)}</text>`,
      );
    }
    for (const value of scaleLinear().domain([data[0], data[1]]).ticks(4)) {
      const px = xScale(value);
      out.push(
        `<text x="${px.toFixed(1)}" y="${rect.y + rect.h + 15}" font-size="13" text-anchor="middle" fill="${MUTED}">${formatTick(value)}</text>`,
      );
    }
    out.push(
      `<text x="${rect.x + rect.w}" y="${rect.y + rect.h + 32}" font-size="12" text-anchor="end" fill="${INK}">x</text>`,
    );
    out.push(`<text x="${rect.x}" y="${rect.y - 8}" font-size="12" fill="${INK}">y</text>`);
    return out.join("");
  };

  const parts: string[] = [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="100%" role="img" aria-label="${escape(`Fig. P5 ${picked.uid}`)}" data-figure="P5">`,
    `<rect width="${width}" height="${height}" fill="${PAPER}"/>`,
    `<text x="14" y="22" font-size="16" font-weight="700" fill="${INK}">Fig. P5 · ${escape(picked.uid)} ${escape(picked.name)}: the handles of one piece</text>`,
    `<text x="14" y="40" font-size="13" fill="${MUTED}">Six points rule a quintic span. The ends sit on the curve; the inner points lie along the way the pen is moving.</text>`,
    `<line x1="16" y1="62" x2="44" y2="62" stroke="${INK}" stroke-width="3"/><text x="52" y="66" font-size="15" fill="${INK}">the first piece, drawn by its six points (left) and the whole curve at two rungs (right)</text>`,
    `<line x1="16" y1="86" x2="44" y2="86" stroke="${GOLD}" stroke-width="1.6" stroke-dasharray="6 4"/><text x="52" y="90" font-size="15" fill="${INK}">the four-point chain of the whole curve</text>`,
  ];

  parts.push(axes(panelRect, pieceData, leftX, leftY, "the first piece, seen close"));
  parts.push(bezierPathOf(controls, projectLeft, { colour: INK, width: 2.6 }));
  const handles: Array<[number, number]> = [
    [0, 1],
    [1, 2],
    [2, 3],
    [3, 4],
    [4, 5],
  ];
  for (const [from, to] of handles) {
    parts.push(segment(controls[from], controls[to], projectLeft, { colour: GOLD, width: 1.2, dash: "5 4" }));
  }
  controls.forEach((control, index) => {
    parts.push(dotAt(control, projectLeft, { colour: index === 0 || index === 5 ? INK : GOLD, r: 4.6 }));
    parts.push(labelAt(control, `P${index}`, projectLeft, { size: 12, colour: INK, dx: 7, dy: -7 }));
  });

  parts.push(axes(wholeRect, wholeData, rightX, rightY, "the whole curve, two chains"));
  for (const span of cubic)
    parts.push(bezierPathOf(span, projectRight, { colour: GOLD, width: 1.6, dash: "6 4" }));
  for (const span of quintic) parts.push(bezierPathOf(span, projectRight, { colour: INK, width: 2.2 }));

  const quinticMiss = picked.chains["5"]?.exact ? "exact" : `miss ${picked.chains["5"].fitError.toFixed(4)}`;
  const cubicMiss = picked.chains["3"].fitError.toFixed(4);
  parts.push(
    `<text x="14" y="416" font-size="13" fill="${INK}">The six points miss by ${escape(quinticMiss)}; the four-point chain misses by ${cubicMiss}.</text>`,
  );
  parts.push(
    `<text x="14" y="436" font-size="13" fill="${MUTED}">Measured in grid units, the same units as the axes.</text>`,
  );
  parts.push(`</svg>`);
  return parts.join("\n");
}

/** Fig. P6: four rungs, four point counts, four measured misses. */
export function figureChainSizes(picked: Picked): string {
  const samples = sample(picked.speedX, picked.speedY, 320).map((one) => one.point);
  const cuts = cutValues(picked);
  const chains: Record<string, Point[][]> = {
    "3": chain(picked.speedX, picked.speedY, cuts, 3),
    "5": chain(picked.speedX, picked.speedY, cuts, 5),
    "7": chain(picked.speedX, picked.speedY, cuts, 7),
    "9": chain(picked.speedX, picked.speedY, cuts, 9),
  };
  let data = boundsOf(samples);
  for (const rung of ["3", "5", "7", "9"]) data = unionBounds(data, boundsOf(chains[rung].flat()));

  const width = 620;
  const columns = 2;
  const cellW = (width - 54 - 18 - 20) / columns;
  const cellH = 210;
  const top = 86;
  const height = top + 2 * (cellH + 46) + 44;
  const parts: string[] = [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="100%" role="img" aria-label="${escape(`Fig. P6 ${picked.uid}`)}" data-figure="P6">`,
    `<rect width="${width}" height="${height}" fill="${PAPER}"/>`,
    `<text x="14" y="22" font-size="16" font-weight="700" fill="${INK}">Fig. P6 · ${escape(picked.uid)} ${escape(picked.name)}: more points, closer curve</text>`,
    `<text x="14" y="40" font-size="13" fill="${MUTED}">The same curve at four chain sizes. The pale line is the curve itself; the dark line is the chain each rung draws.</text>`,
    `<line x1="16" y1="60" x2="44" y2="60" stroke="${MUTED}" stroke-width="2" stroke-dasharray="4 3"/><text x="52" y="64" font-size="15" fill="${INK}">the curve</text>`,
    `<line x1="150" y1="60" x2="178" y2="60" stroke="${INK}" stroke-width="2.4"/><text x="186" y="64" font-size="15" fill="${INK}">the chain</text>`,
  ];

  const order = ["3", "5", "7", "9"];
  order.forEach((rung, index) => {
    const column = index % columns;
    const row = Math.floor(index / columns);
    const rect = { x: 54 + column * (cellW + 20), y: top + row * (cellH + 46), w: cellW, h: cellH };
    const xScale = scaleLinear()
      .domain([data[0], data[1]])
      .range([rect.x, rect.x + rect.w]);
    const yScale = scaleLinear()
      .domain([data[2], data[3]])
      .range([rect.y + rect.h, rect.y]);
    const project: Project = ([x, y]) => [xScale(x), yScale(y)];
    parts.push(
      `<rect x="${rect.x}" y="${rect.y}" width="${rect.w}" height="${rect.h}" fill="${PAPER}" stroke="#d8ccae"/>`,
    );
    parts.push(pathOf(samples, project, { colour: MUTED, width: 2, dash: "4 3" }));
    for (const span of chains[rung]) parts.push(bezierPathOf(span, project, { colour: INK, width: 2 }));
    const entry = picked.chains[rung];
    const points = Number(rung) + 1;
    const label = entry.exact ? "exact" : `miss ${entry.fitError.toFixed(5)}`;
    parts.push(
      `<text x="${rect.x}" y="${rect.y + rect.h + 18}" font-size="13" fill="${INK}">${points} points per piece — ${escape(label)}</text>`,
    );
    parts.push(
      `<text x="${rect.x + rect.w}" y="${rect.y + rect.h + 18}" font-size="12" text-anchor="end" fill="${MUTED}">degree ${rung}</text>`,
    );
  });
  parts.push(
    `<text x="14" y="${height - 26}" font-size="13" fill="${MUTED}">${picked.chains["9"].exact ? "The ten-point chain holds this curve exactly: ten points can carry every term it has." : "The ten-point chain is still an approximation for this curve."}</text>`,
    `<text x="14" y="${height - 9}" font-size="13" fill="${MUTED}">Every number under a panel is measured, not assumed.</text>`,
  );
  parts.push(`</svg>`);
  return parts.join("\n");
}

/** Fig. P7: the left half and its reflection. */
export function figureMirror(picked: Picked): string {
  const samples = sample(picked.speedX, picked.speedY, 320);
  const points = samples.map((one) => one.point);
  const midpoint = sample(picked.speedX, picked.speedY, 2)[1].point;
  const left = samples.filter((one) => one.t <= 0.5).map((one) => one.point);
  const mirrored: Point[] = left.map(([x, y]) => [2 * midpoint[0] - x, y]);
  const data = unionBounds(boundsOf(points), boundsOf(mirrored));
  const legend: LegendItem[] = [
    { text: "the first half, t = 0 … 1/2", colour: INK },
    { text: "its reflection, drawn separately", colour: SLATE, dash: true },
    { text: "the mirror line, x of the middle", colour: MUTED, dash: true },
  ];
  return frame(
    {
      id: "P7",
      title: `Fig. P7 · ${picked.uid} ${picked.name}: the second half is the first half reflected`,
      subtitle: "Build one half, copy it through the mirror line, and the two ends meet exactly",
      legend,
      data,
      xLabel: "x",
      yLabel: "y",
    },
    (panel) => {
      const marks: string[] = [
        pathOf(left, panel.project, { colour: INK, width: 2.6 }),
        pathOf(mirrored, panel.project, { colour: SLATE, width: 2.2, dash: "6 4" }),
        segment([midpoint[0], data[2]], [midpoint[0], data[3]], panel.project, {
          colour: MUTED,
          width: 1,
          dash: "4 4",
        }),
        dotAt(midpoint, panel.project, { colour: MUTED, r: 4 }),
      ];
      return marks.join("");
    },
  );
}

/* ------------------------------------------------------------------ loops */

function segmentHit(a: Point, b: Point, c: Point, d: Point): Point | null {
  const cross = (o: Point, p: Point, q: Point): number =>
    (p[0] - o[0]) * (q[1] - o[1]) - (p[1] - o[1]) * (q[0] - o[0]);
  const d1 = cross(c, d, a);
  const d2 = cross(c, d, b);
  const d3 = cross(a, b, c);
  const d4 = cross(a, b, d);
  if (!((d1 > 0) !== (d2 > 0) && (d3 > 0) !== (d4 > 0))) return null;
  const t = d1 / (d1 - d2);
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
}

/**
 * Where the pen crosses its own path. Dense samples make one crossing show up
 * on a cluster of neighbouring segment pairs, so a hit within `tolerance` of an
 * earlier one is the same crossing, not a second one.
 */
export function selfCrossings(points: Point[], tolerance: number): Point[] {
  const found: Point[] = [];
  for (let i = 0; i < points.length - 1; i += 1) {
    for (let j = i + 2; j < points.length - 1; j += 1) {
      if (i === 0 && j === points.length - 2) continue;
      const hit = segmentHit(points[i], points[i + 1], points[j], points[j + 1]);
      if (!hit) continue;
      if (found.some((one) => Math.hypot(one[0] - hit[0], one[1] - hit[1]) < tolerance)) continue;
      found.push(hit);
    }
  }
  return found;
}

/** Fig. P8: a pick that loops, and the chain that still follows it. */
export function figureLoops(picked: Picked, rung = 7): string {
  const samples = sample(picked.speedX, picked.speedY, 400).map((one) => one.point);
  const data = boundsOf(samples);
  const size = Math.max(data[1] - data[0], data[3] - data[2], 1e-9);
  const crossings = selfCrossings(samples, size * 0.06);
  const cuts = cutValues(picked);
  const spans = chain(picked.speedX, picked.speedY, cuts, rung);
  const legend: LegendItem[] = [
    { text: "the curve, drawn from its two formulas", colour: INK },
    { text: `where it crosses itself (${crossings.length})`, colour: BRICK },
    { text: `the chain of ${rung}-point pieces`, colour: GOLD, dash: true },
  ];
  return frame(
    {
      id: "P8",
      title: `Fig. P8 · ${picked.uid} ${picked.name}: a pick that loops`,
      subtitle: "The pen crosses its own path; the curve is still two formulas, and the cuts still work",
      legend,
      data,
      xLabel: "x",
      yLabel: "y",
    },
    (panel) => {
      const marks: string[] = [pathOf(samples, panel.project, { colour: INK, width: 2.2 })];
      for (const span of spans) marks.push(bezierPathOf(span, panel.project, { colour: GOLD, width: 1.4, dash: "6 4" }));
      for (const crossing of crossings) {
        const [cx, cy] = panel.project(crossing);
        marks.push(
          `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="6" fill="none" stroke="${BRICK}" stroke-width="1.6"/>`,
        );
      }
      for (const cut of picked.cuts) {
        const value = cutValue(cut);
        const index = Math.min(samples.length - 1, Math.max(0, Math.round(value * (samples.length - 1))));
        marks.push(dotAt(samples[index], panel.project, { colour: whyColour(cut), r: 3.6 }));
      }
      return marks.join("");
    },
  );
}
