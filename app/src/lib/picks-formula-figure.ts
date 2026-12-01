// The picture at the top of /picks/: one curve, drawn from its own formula.
//
// The operator (2026-12-01): "how about the picture of the curve? how is anyone
// supposed to understand without that to start?" and "graphically explain
// carefully since i dont believe you actually are using math theorems and
// algorithms like solve y=x^2 when x=0, basic basic high school stuff".
//
// So this module does the high-school arithmetic visibly: put a t in, get an x
// and a y, mark it. It uses the printed formula (the curve), never the stored
// rows. d3 supplies the scales and the smooth line; y is flipped once at output,
// because data is y up and a drawing is y down.

import { curveCatmullRom, line, scaleLinear } from "d3";

export type Point = [number, number];

const INK = "#2e2413";
const MUTED = "#7b6c4e";
const GOLD = "#8c6a21";
const BRICK = "#9a3b2a";
const SLATE = "#35618a";
const PAPER = "#fffdf7";

export interface FormulaCurve {
  uid: string;
  name: string;
  x: string[];
  y: string[];
  axis: string | null;
}

/** "−79/105" or "-79/105" read as a number. */
export function coefficient(text: string): number {
  const clean = text.replace("−", "-").trim();
  const [top, bottom] = clean.split("/");
  const value = Number(top);
  return bottom ? value / Number(bottom) : value;
}

export function coefficients(list: string[]): number[] {
  return list.map(coefficient);
}

/** Put t in: the sum of cₖ·tᵏ, highest power first. */
export function evaluate(poly: number[], t: number): number {
  let value = 0;
  for (let k = poly.length - 1; k >= 0; k -= 1) value = value * t + poly[k];
  return value;
}

export function sample(polyX: number[], polyY: number[], count: number): Point[] {
  const points: Point[] = [];
  for (let i = 0; i <= count; i += 1) {
    const t = i / count;
    points.push([evaluate(polyX, t), evaluate(polyY, t)]);
  }
  return points;
}

interface Frame {
  draw: (point: Point) => Point;
  tickX: (value: number) => string;
  tickY: (value: number) => string;
  width: number;
  height: number;
  bounds: { x0: number; x1: number; y0: number; y1: number };
}

function frame(points: Point[], width = 560, height = 400): Frame {
  const xs = points.map((one) => one[0]);
  const ys = points.map((one) => one[1]);
  let x0 = Math.min(...xs, 0);
  let x1 = Math.max(...xs, 0);
  let y0 = Math.min(...ys, 0);
  let y1 = Math.max(...ys, 0);
  const padX = (x1 - x0 || 1) * 0.12;
  const padY = (y1 - y0 || 1) * 0.16;
  x0 -= padX;
  x1 += padX;
  y0 -= padY;
  y1 += padY;
  const left = 64;
  const right = 24;
  const top = 34;
  const bottom = 52;
  const sx = scaleLinear()
    .domain([x0, x1])
    .range([left, width - right]);
  const sy = scaleLinear()
    .domain([y0, y1])
    .range([height - bottom, top]);
  const draw = (point: Point): Point => [sx(point[0]), sy(point[1])];
  return {
    draw,
    tickX: (value: number) => sx(value).toFixed(1),
    tickY: (value: number) => sy(value).toFixed(1),
    width,
    height,
    bounds: { x0, x1, y0, y1 },
  };
}

function degreeTicks(lo: number, hi: number): number[] {
  const span = hi - lo;
  const rough = span / 5;
  const magnitude = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * magnitude).find((s) => s >= rough) ?? rough;
  const out: number[] = [];
  for (let v = Math.ceil(lo / step) * step; v <= hi; v += step) out.push(Number(v.toFixed(6)));
  return out;
}

function axes(f: Frame): string {
  const { x0, x1, y0, y1 } = f.bounds;
  const parts: string[] = [];
  // the frame
  parts.push(
    `<rect x="64" y="34" width="${f.width - 24 - 64}" height="${f.height - 52 - 34}" fill="none" stroke="#e6dccb"/>`,
  );
  // the x and y axes, wherever zero sits inside the frame
  if (y0 < 0 && y1 > 0) {
    const [, py] = f.draw([0, 0]);
    parts.push(
      `<line x1="64" y1="${py}" x2="${f.width - 24}" y2="${py}" stroke="${MUTED}" stroke-width="1"/>`,
    );
  }
  if (x0 < 0 && x1 > 0) {
    const [px] = f.draw([0, 0]);
    parts.push(
      `<line x1="${px}" y1="34" x2="${px}" y2="${f.height - 52}" stroke="${MUTED}" stroke-width="1"/>`,
    );
  }
  for (const v of degreeTicks(x0, x1)) {
    const [px] = f.draw([v, 0]);
    parts.push(
      `<text x="${px}" y="${f.height - 30}" font-size="12" fill="${MUTED}" text-anchor="middle">${v}</text>`,
    );
  }
  for (const v of degreeTicks(y0, y1)) {
    const [, py] = f.draw([0, v]);
    parts.push(
      `<text x="56" y="${Number(py) + 4}" font-size="12" fill="${MUTED}" text-anchor="end">${v}</text>`,
    );
  }
  parts.push(
    `<text x="${f.width - 26}" y="${f.height - 30}" font-size="14" fill="${INK}" text-anchor="end" font-style="italic">x</text>`,
  );
  parts.push(`<text x="72" y="26" font-size="14" fill="${INK}" font-style="italic">y</text>`);
  return parts.join("");
}

function dot(f: Frame, point: Point, colour: string): string {
  const [px, py] = f.draw(point);
  return `<circle cx="${px}" cy="${py}" r="3.6" fill="${colour}"/>`;
}

/** Fig. P0: the curve itself, the origin, the mirror line, and five values of t. */
export function figureFormula(curve: FormulaCurve): { svg: string; attrs: Record<string, string> } {
  const polyX = coefficients(curve.x);
  const polyY = coefficients(curve.y);
  const points = sample(polyX, polyY, 240);
  const f = frame(points);
  const path = line<Point>()
    .x((p) => f.draw(p)[0])
    .y((p) => f.draw(p)[1])
    .curve(curveCatmullRom.alpha(0.5))(points);

  const parts: string[] = [];
  parts.push(`<rect width="${f.width}" height="${f.height}" fill="${PAPER}"/>`);
  parts.push(axes(f));

  if (curve.axis !== null) {
    const [px] = f.draw([coefficient(curve.axis), 0]);
    parts.push(
      `<line x1="${px}" y1="34" x2="${px}" y2="${f.height - 52}" stroke="${SLATE}" stroke-width="1.6" stroke-dasharray="7 5"/>`,
    );
    parts.push(
      `<text x="${Number(px) + 6}" y="${f.height - 60}" font-size="12" fill="${SLATE}">x = ${curve.axis}: the mirror line</text>`,
    );
  }

  parts.push(`<path d="${path ?? ""}" fill="none" stroke="${INK}" stroke-width="2.6"/>`);

  // five values of t, with the point each one gives
  const marks: Array<[number, string]> = [
    [0, "t = 0"],
    [0.25, "t = 1/4"],
    [0.5, "t = 1/2"],
    [0.75, "t = 3/4"],
    [1, "t = 1"],
  ];
  const labels: Array<[string, number, number]> = [
    ["origin (0, 0)", 8, -8],
    ["", 0, 0],
    ["the middle", 8, 16],
    ["", 0, 0],
    ["end", -30, -8],
  ];
  marks.forEach(([t, label], index) => {
    const point: Point = [evaluate(polyX, t), evaluate(polyY, t)];
    const colour = t === 0 ? GOLD : t === 1 ? GOLD : INK;
    parts.push(dot(f, point, colour));
    const [px, py] = f.draw(point);
    const [text, dx, dy] = labels[index];
    if (text) {
      parts.push(
        `<text x="${Number(px) + dx}" y="${Number(py) + dy}" font-size="12" fill="${GOLD}">${text}</text>`,
      );
    }
    parts.push(
      `<text x="${Number(px) + 6}" y="${Number(py) + (t === 0 || t === 1 ? 12 : -7)}" font-size="11" fill="${MUTED}">${label}</text>`,
    );
  });

  // the origin as a cross, named
  const [ox, oy] = f.draw([0, 0]);
  parts.push(
    `<line x1="${Number(ox) - 6}" y1="${oy}" x2="${Number(ox) + 6}" y2="${oy}" stroke="${GOLD}" stroke-width="2"/>`,
    `<line x1="${ox}" y1="${Number(oy) - 6}" x2="${ox}" y2="${Number(oy) + 6}" stroke="${GOLD}" stroke-width="2"/>`,
  );

  parts.push(
    `<text x="70" y="52" font-size="13" fill="${INK}">Fig. P0 · <tspan font-weight="700">${curve.uid}</tspan> ${curve.name}, drawn from its formula</text>`,
  );

  return {
    svg: `<svg viewBox="0 0 ${f.width} ${f.height}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${curve.uid} drawn from its formula">${parts.join("")}</svg>`,
    attrs: { "data-pk": "formula", "data-bounds": JSON.stringify(f.bounds) },
  };
}


/** Fig. P0b: the first half, and a dashed copy of it reflected in the mirror line. */
export function figureHalf(curve: FormulaCurve): { svg: string; attrs: Record<string, string> } {
  if (curve.axis === null) {
    return { svg: "", attrs: { "data-pk": "half" } };
  }
  const polyX = coefficients(curve.x);
  const polyY = coefficients(curve.y);
  const all = sample(polyX, polyY, 240);
  const f = frame(all, 560, 400);
  const path = line<Point>()
    .x((p) => f.draw(p)[0])
    .y((p) => f.draw(p)[1])
    .curve(curveCatmullRom.alpha(0.5));

  const axis = coefficient(curve.axis);
  const firstHalf = all.slice(0, 121);
  const reflected = firstHalf.map((point): Point => [2 * axis - point[0], point[1]]);

  const parts: string[] = [];
  parts.push(`<rect width="${f.width}" height="${f.height}" fill="${PAPER}"/>`);
  parts.push(axes(f));
  const [px] = f.draw([axis, 0]);
  parts.push(
    `<line x1="${px}" y1="34" x2="${px}" y2="${f.height - 52}" stroke="${SLATE}" stroke-width="1.4" stroke-dasharray="7 5"/>`,
  );
  // the whole curve, pale
  parts.push(`<path d="${path(all) ?? ""}" fill="none" stroke="#cbbf9f" stroke-width="2.4"/>`);
  // the first half, solid
  parts.push(`<path d="${path(firstHalf) ?? ""}" fill="none" stroke="${INK}" stroke-width="2.8"/>`);
  // its reflection, dashed: it lands on the second half
  parts.push(
    `<path d="${path(reflected) ?? ""}" fill="none" stroke="${BRICK}" stroke-width="2.4" stroke-dasharray="6 4" opacity="0.95"/>`,
  );
  parts.push(dot(f, [0, 0], GOLD));
  parts.push(
    `<text x="70" y="52" font-size="13" fill="${INK}">Fig. P0b · <tspan font-weight="700">${curve.uid}</tspan> the first half, and a dashed copy of it reflected in x = ${curve.axis}</text>`,
  );
  parts.push(
    `<line x1="360" y1="66" x2="392" y2="66" stroke="${INK}" stroke-width="2.8"/><text x="398" y="70" font-size="12" fill="${MUTED}">first half, t = 0 … 1/2</text>`,
    `<line x1="360" y1="86" x2="392" y2="86" stroke="${BRICK}" stroke-width="2.4" stroke-dasharray="6 4"/><text x="398" y="90" font-size="12" fill="${MUTED}">its reflection: it lands on t = 1/2 … 1</text>`,
  );

  return {
    svg: `<svg viewBox="0 0 ${f.width} ${f.height}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${curve.uid}: half the curve and its reflection">${parts.join("")}</svg>`,
    attrs: { "data-pk": "half" },
  };
}
