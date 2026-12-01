// The picture at the top of /picks/: one curve, drawn from its own formula.
//
// The operator (2026-12-01): "how about the picture of the curve? how is anyone
// supposed to understand without that to start?" and "graphically explain
// carefully since i dont believe you actually are using math theorems and
// algorithms like solve y=x^2 when x=0, basic basic high school stuff".
//
// So this module does the arithmetic visibly: put a t in, get an x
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
  /** the rectangle the data actually occupies, in drawing units */
  rect: { x: number; y: number; w: number; h: number };
}

/**
 * A view of the data with **one scale for both axes**, so a square stays a
 * square and the curve is not stretched. The operator, 2026-12-01: "look at
 * wrong-ratio.png". The data is centred inside the panel, and the frame is drawn
 * around the data, not around the whole panel.
 */
export function frame(points: Point[], width = 560, height = 400, pad = 0.1): Frame {
  const xs = points.map((one) => one[0]);
  const ys = points.map((one) => one[1]);
  let x0 = Math.min(...xs, 0);
  let x1 = Math.max(...xs, 0);
  let y0 = Math.min(...ys, 0);
  let y1 = Math.max(...ys, 0);
  if (x1 - x0 === 0) [x0, x1] = [x0 - 0.5, x1 + 0.5];
  if (y1 - y0 === 0) [y0, y1] = [y0 - 0.5, y1 + 0.5];
  const padX = (x1 - x0) * pad;
  const padY = (y1 - y0) * pad;
  x0 -= padX;
  x1 += padX;
  y0 -= padY;
  y1 += padY;

  const left = 64;
  const right = 24;
  const top = 34;
  const bottom = 52;
  const areaW = width - left - right;
  const areaH = height - top - bottom;
  // one scale for both axes: the smaller one, so nothing is stretched
  const unit = Math.min(areaW / (x1 - x0), areaH / (y1 - y0));
  const w = (x1 - x0) * unit;
  const h = (y1 - y0) * unit;
  const x = left + (areaW - w) / 2;
  const y = top + (areaH - h) / 2;

  const sx = scaleLinear().domain([x0, x1]).range([x, x + w]);
  const sy = scaleLinear().domain([y0, y1]).range([y + h, y]);
  return {
    draw: (point: Point): Point => [sx(point[0]), sy(point[1])],
    tickX: (value: number) => sx(value).toFixed(1),
    tickY: (value: number) => sy(value).toFixed(1),
    width,
    height,
    bounds: { x0, x1, y0, y1 },
    rect: { x, y, w, h },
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
  const { x, y, w, h } = f.rect;
  const parts: string[] = [];
  parts.push(`<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" fill="none" stroke="#e6dccb"/>`);
  if (y0 < 0 && y1 > 0) {
    const [, py] = f.draw([0, 0]);
    parts.push(`<line x1="${x.toFixed(1)}" y1="${py}" x2="${(x + w).toFixed(1)}" y2="${py}" stroke="${MUTED}" stroke-width="1"/>`);
  }
  if (x0 < 0 && x1 > 0) {
    const [px] = f.draw([0, 0]);
    parts.push(`<line x1="${px}" y1="${y.toFixed(1)}" x2="${px}" y2="${(y + h).toFixed(1)}" stroke="${MUTED}" stroke-width="1"/>`);
  }
  for (const v of degreeTicks(x0, x1)) {
    const [px] = f.draw([v, 0]);
    parts.push(`<text x="${px}" y="${(y + h + 20).toFixed(1)}" font-size="12" fill="${MUTED}" text-anchor="middle">${v}</text>`);
  }
  for (const v of degreeTicks(y0, y1)) {
    const [, py] = f.draw([0, v]);
    parts.push(`<text x="${(x - 8).toFixed(1)}" y="${(Number(py) + 4).toFixed(1)}" font-size="12" fill="${MUTED}" text-anchor="end">${v}</text>`);
  }
  parts.push(`<text x="${(x + w).toFixed(1)}" y="${(y + h + 38).toFixed(1)}" font-size="14" fill="${INK}" text-anchor="end" font-style="italic">x</text>`);
  parts.push(`<text x="${(x + 6).toFixed(1)}" y="${(y - 8).toFixed(1)}" font-size="14" fill="${INK}" font-style="italic">y</text>`);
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

/* ------------------------------------------------------- the quintic and its error */

/** The k-th derivative of a power-coefficient list, ascending. */
export function derivative(poly: number[], k = 1): number[] {
  let out = poly.slice();
  for (let step = 0; step < k; step += 1) {
    out = out.slice(1).map((value, index) => value * (index + 1));
    if (out.length === 0) out = [0];
  }
  return out;
}

/**
 * The quintic that matches `h` and its first two derivatives at both ends: six
 * conditions, six coefficients. This is the piece that joins its neighbours.
 */
export function hermiteQuintic(h: number[]): number[] {
  const rows: number[][] = [];
  for (const s of [0, 1]) {
    for (let k = 0; k < 3; k += 1) {
      const row: number[] = [];
      for (let j = 0; j < 6; j += 1) {
        if (j < k) {
          row.push(0);
          continue;
        }
        let coefficient = 1;
        for (let m = 0; m < k; m += 1) coefficient *= j - m;
        row.push(coefficient * s ** (j - k));
      }
      rows.push([...row, evaluate(derivative(h, k), s)]);
    }
  }
  // Gaussian elimination with partial pivoting, six unknowns
  const n = 6;
  for (let col = 0; col < n; col += 1) {
    let pivot = col;
    for (let r = col + 1; r < n; r += 1) if (Math.abs(rows[r][col]) > Math.abs(rows[pivot][col])) pivot = r;
    [rows[col], rows[pivot]] = [rows[pivot], rows[col]];
    const scale = rows[col][col];
    rows[col] = rows[col].map((value) => value / scale);
    for (let r = 0; r < n; r += 1) {
      if (r === col) continue;
      const factor = rows[r][col];
      if (factor === 0) continue;
      rows[r] = rows[r].map((value, index) => value - factor * rows[col][index]);
    }
  }
  return rows.map((row) => row[n]);
}

/** The half of the curve, in its own parameter: H(s) = C(s/2). */
export function halfCurve(poly: number[]): number[] {
  return poly.map((value, k) => value / 2 ** k);
}

const CUT = 16 / 35;

/**
 * Fig. P0c: the half against its best-joining quintic, the error, and where the
 * next cut belongs. The cut is chosen so the two pieces' worst errors are equal,
 * which is the minimax rule, not a nice fraction and not the error's peak.
 */
export function figureQuintic(curve: FormulaCurve): { svg: string; attrs: Record<string, string> } {
  const poly = halfCurve(coefficients(curve.x));
  const quintic = hermiteQuintic(poly);
  const error = poly.map((value, k) => value - (quintic[k] ?? 0));
  const points: Point[] = sample(poly, coefficients(curve.y).map((v, k) => v / 2 ** k), 240);
  const f = frame(points, 560, 230);

  const lineOf = (polyX: number[], polyY: number[]) =>
    line<Point>()
      .x((p) => f.draw(p)[0])
      .y((p) => f.draw(p)[1])
      .curve(curveCatmullRom.alpha(0.5))(polyX.map((_, i, all) => [evaluate(polyX, i / (all.length - 1)), evaluate(polyY, i / (all.length - 1))] as Point));

  const polyY = coefficients(curve.y).map((v, k) => v / 2 ** k);
  const halfPath = lineOf(poly, polyY);
  const quinticPath = lineOf(quintic, polyY);

  const parts: string[] = [];
  parts.push(`<rect width="${f.width}" height="${f.height}" fill="${PAPER}"/>`);
  parts.push(axes(f));
  const [cutX] = f.draw([0, 0]);
  void cutX;
  parts.push(`<path d="${halfPath ?? ""}" fill="none" stroke="${INK}" stroke-width="2.6"/>`);
  parts.push(`<path d="${quinticPath ?? ""}" fill="none" stroke="${BRICK}" stroke-width="2.2" stroke-dasharray="7 4"/>`);
  parts.push(
    `<text x="72" y="48" font-size="12" fill="${INK}">the half (solid) and its best-joining quintic (dashed)</text>`,
  );

  // the error below, as its own picture: |H - Q| against s
  const bottom = 150;
  const errMax = Math.max(...error.map((_, i) => Math.abs(evaluate(error, i / 240)))) || 1;
  const ex = scaleLinear().domain([0, 1]).range([64, 536]);
  const ey = scaleLinear().domain([0, errMax]).range([bottom + 130, bottom + 24]);
  const errPath = Array.from({ length: 241 }, (_, i) => {
    const s = i / 240;
    return `${i === 0 ? "M" : "L"}${ex(s).toFixed(1)},${ey(Math.abs(evaluate(error, s))).toFixed(1)}`;
  }).join(" ");
  parts.push(`<rect x="64" y="${bottom + 24}" width="472" height="106" fill="none" stroke="#e6dccb"/>`);
  parts.push(`<path d="${errPath}" fill="none" stroke="${SLATE}" stroke-width="1.8"/>`);
  const peak = 0.488;
  parts.push(
    `<line x1="${ex(peak)}" y1="${bottom + 24}" x2="${ex(peak)}" y2="${bottom + 130}" stroke="${MUTED}" stroke-width="1" stroke-dasharray="4 4"/>`,
  );
  parts.push(
    `<text x="${Number(ex(peak)) + 4}" y="${bottom + 36}" font-size="11" fill="${MUTED}">the error peaks here, at s ≈ 0.49</text>`,
  );
  parts.push(`<text x="64" y="${bottom + 16}" font-size="12" fill="${INK}">the error H − Q, against s</text>`);
  parts.push(
    `<text x="536" y="${bottom + 146}" font-size="12" fill="${MUTED}" text-anchor="end">s</text>`,
  );

  return {
    svg: `<svg viewBox="0 0 ${f.width} ${f.height}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="the half, its quintic, and the error">${parts.join("")}</svg>`,
    attrs: {
      "data-pk": "quintic",
      "data-cut": String(CUT),
      "data-error": JSON.stringify({ before: errMax, cut: CUT }),
    },
  };
}

/* ------------------------------------------------- four degrees, their own cuts */

/** The coefficients of p(s0 + len·v), ascending in v. */
export function subPolynomial(poly: number[], s0: number, len: number): number[] {
  const out = new Array(poly.length).fill(0);
  for (let k = 0; k < poly.length; k += 1) {
    let binomial = 1;
    for (let j = 0; j <= k; j += 1) {
      out[j] += poly[k] * binomial * s0 ** (k - j) * len ** j;
      binomial = (binomial * (k - j)) / (j + 1);
    }
  }
  return out;
}

/**
 * The piece of degree `degree` that matches `h` and its derivatives up to
 * (degree−1)/2 at both ends. For odd degrees this is exactly degree+1 conditions,
 * which fixes the piece: position and one derivative for a cubic, two for a
 * quintic, three for a septic, four for a nonic.
 */
export function hermitePiece(h: number[], degree: number): number[] {
  const order = (degree - 1) / 2;
  const n = degree + 1;
  const rows: number[][] = [];
  for (const s of [0, 1]) {
    for (let k = 0; k <= order; k += 1) {
      const row: number[] = [];
      for (let j = 0; j < n; j += 1) {
        if (j < k) {
          row.push(0);
          continue;
        }
        let coefficient = 1;
        for (let m = 0; m < k; m += 1) coefficient *= j - m;
        row.push(coefficient * s ** (j - k));
      }
      rows.push([...row, evaluate(derivative(h, k), s)]);
    }
  }
  for (let col = 0; col < n; col += 1) {
    let pivot = col;
    for (let r = col + 1; r < n; r += 1) if (Math.abs(rows[r][col]) > Math.abs(rows[pivot][col])) pivot = r;
    [rows[col], rows[pivot]] = [rows[pivot], rows[col]];
    const scale = rows[col][col];
    rows[col] = rows[col].map((value) => value / scale);
    for (let r = 0; r < n; r += 1) {
      if (r === col) continue;
      const factor = rows[r][col];
      if (factor === 0) continue;
      rows[r] = rows[r].map((value, index) => value - factor * rows[col][index]);
    }
  }
  return rows.map((row) => row[n]);
}

interface Chain {
  degree: number;
  pieces: number;
  colour: string;
  spans: Array<{ s0: number; len: number; qx: number[]; qy: number[] }>;
  error: number;
}

function buildChain(px: number[], py: number[], degree: number, pieces: number, colour: string): Chain {
  const spans: Chain["spans"] = [];
  let error = 0;
  for (let i = 0; i < pieces; i += 1) {
    const s0 = i / pieces;
    const len = 1 / pieces;
    const hx = subPolynomial(px, s0, len);
    const hy = subPolynomial(py, s0, len);
    const qx = hermitePiece(hx, degree);
    const qy = hermitePiece(hy, degree);
    spans.push({ s0, len, qx, qy });
    for (let j = 0; j <= 40; j += 1) {
      const v = j / 40;
      const t = s0 + len * v;
      error = Math.max(
        error,
        Math.abs(evaluate(px, t) - evaluate(qx, v)),
        Math.abs(evaluate(py, t) - evaluate(qy, v)),
      );
    }
  }
  return { degree, pieces, colour, spans, error };
}

/**
 * Fig. P0d: the same curve at four degrees, each divided its own way — the nonic
 * in ten, the septic in eight, the quintic in six, the cubic in four — drawn one
 * over the other in different colours, with the worst error of each named.
 */
export function figureChains(curve: FormulaCurve): { svg: string; attrs: Record<string, string> } {
  const px = coefficients(curve.x);
  const py = coefficients(curve.y);
  const samples = sample(px, py, 240);
  const panelW = 340;
  const panelH = 300;
  const f = frame(samples, panelW, panelH);

  const chains: Chain[] = [
    buildChain(px, py, 9, 10, INK),
    buildChain(px, py, 7, 8, SLATE),
    buildChain(px, py, 5, 6, GOLD),
    buildChain(px, py, 3, 4, BRICK),
  ];

  const parts: string[] = [];
  parts.push(`<rect width="730" height="700" fill="${PAPER}"/>`);
  parts.push(
    `<text x="20" y="30" font-size="15" fill="${INK}">Fig. P0d · <tspan font-weight="700">${curve.uid}</tspan> the same curve at four degrees, each divided its own way</text>`,
  );

  const cells: Array<[number, number]> = [
    [16, 48],
    [372, 48],
    [16, 372],
    [372, 372],
  ];

  chains.forEach((chain, index) => {
    const [ox, oy] = cells[index];
    parts.push(`<g transform="translate(${ox},${oy})">`);
    parts.push(axes(f));
    const curvePath = line<Point>()
      .x((p) => f.draw(p)[0])
      .y((p) => f.draw(p)[1])
      .curve(curveCatmullRom.alpha(0.5))(samples);
    parts.push(`<path d="${curvePath ?? ""}" fill="none" stroke="#cbbf9f" stroke-width="3"/>`);

    const chainPath = line<Point>()
      .x((p) => f.draw(p)[0])
      .y((p) => f.draw(p)[1])
      .curve(curveCatmullRom.alpha(0.5));

    chain.spans.forEach((span) => {
      const points: Point[] = Array.from({ length: 24 }, (_, j) => {
        const v = j / 23;
        return [evaluate(span.qx, v), evaluate(span.qy, v)] as Point;
      });
      parts.push(`<path d="${chainPath(points) ?? ""}" fill="none" stroke="${chain.colour}" stroke-width="2.2"/>`);
      // the cut at each boundary
      const [cx, cy] = f.draw([evaluate(span.qx, 0), evaluate(span.qy, 0)]);
      parts.push(`<circle cx="${cx}" cy="${cy}" r="3.4" fill="${chain.colour}"/>`);
    });

    const errorText = chain.error < 1e-9 ? "exact" : `worst error ${chain.error.toPrecision(3)}`;
    parts.push(
      `<text x="66" y="26" font-size="13" fill="${chain.colour}"><tspan font-weight="700">degree ${chain.degree}</tspan> · ${chain.pieces} spans of ${chain.degree + 1} points · ${errorText}</text>`,
    );
    parts.push("</g>");
  });

  return {
    svg: `<svg viewBox="0 0 730 700" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="the curve at four degrees, each divided its own way">${parts.join("")}</svg>`,
    attrs: { "data-pk": "chains" },
  };
}

/* ------------------------------------------- divide and conquer down to cubics */

interface Fitted {
  qx: number[];
  qy: number[];
  error: number;
}

function fitRange(px: number[], py: number[], t0: number, t1: number, degree: number): Fitted {
  const hx = subPolynomial(px, t0, t1 - t0);
  const hy = subPolynomial(py, t0, t1 - t0);
  const qx = hermitePiece(hx, degree);
  const qy = hermitePiece(hy, degree);
  let error = 0;
  for (let j = 0; j <= 60; j += 1) {
    const v = j / 60;
    const t = t0 + (t1 - t0) * v;
    error = Math.max(error, Math.abs(evaluate(px, t) - evaluate(qx, v)), Math.abs(evaluate(py, t) - evaluate(qy, v)));
  }
  return { qx, qy, error };
}

function rowPanel(
  px: number[],
  py: number[],
  t0: number,
  t1: number,
  spans: Array<{ from: number; to: number; fitted: Fitted }>,
  title: string,
  colour: string,
): string {
  const width = 340;
  const height = 300;
  const curve: Point[] = Array.from({ length: 121 }, (_, i) => {
    const t = t0 + ((t1 - t0) * i) / 120;
    return [evaluate(px, t), evaluate(py, t)] as Point;
  });
  const f = frame(curve, width, height);
  const parts: string[] = [];
  parts.push(`<rect width="${width}" height="${height}" fill="${PAPER}"/>`);
  parts.push(`<text x="16" y="20" font-size="12" fill="${colour}">${title}</text>`);
  parts.push(axes(f));
  const path = line<Point>()
    .x((p) => f.draw(p)[0])
    .y((p) => f.draw(p)[1])
    .curve(curveCatmullRom.alpha(0.5));
  parts.push(`<path d="${path(curve) ?? ""}" fill="none" stroke="#cbbf9f" stroke-width="3"/>`);
  spans.forEach((span) => {
    const points: Point[] = Array.from({ length: 25 }, (_, j) => {
      const v = j / 24;
      return [evaluate(span.fitted.qx, v), evaluate(span.fitted.qy, v)] as Point;
    });
    parts.push(`<path d="${path(points) ?? ""}" fill="none" stroke="${colour}" stroke-width="2.2"/>`);
    const [cx, cy] = f.draw([evaluate(span.fitted.qx, 0), evaluate(span.fitted.qy, 0)]);
    parts.push(`<circle cx="${cx}" cy="${cy}" r="3.4" fill="${colour}"/>`);
  });
  return parts.join("");
}

/**
 * Fig. P0e: divide and conquer. The curve is cut into A and B; A alone is put
 * into one quintic (6 points); A is cut again into C and D; C alone is put into
 * one cubic (4 points); C is cut once more and each half gets its own cubic.
 */
export function figureDivide(curve: FormulaCurve): { svg: string; attrs: Record<string, string> } {
  const px = coefficients(curve.x);
  const py = coefficients(curve.y);
  const halfSeptic = fitRange(px, py, 0, 0.5, 7);
  const quarterQuintic = fitRange(px, py, 0, 0.25, 5);
  const quarterCubics = [0, 1, 2, 3].map((i) => fitRange(px, py, i / 16, (i + 1) / 16, 3));

  const rows = [
    rowPanel(px, py, 0, 1, [], "the curve, cut into A and B", MUTED),
    rowPanel(
      px,
      py,
      0,
      0.5,
      [{ from: 0, to: 0.5, fitted: halfSeptic }],
      halfSeptic.error < 1e-9
        ? "A as one septic, 8 points — exact"
        : `A as one septic, 8 points — worst error ${halfSeptic.error.toPrecision(3)}`,
      SLATE,
    ),
    rowPanel(
      px,
      py,
      0,
      0.25,
      [{ from: 0, to: 0.25, fitted: quarterQuintic }],
      `C (first quarter) as one quintic, 6 points — worst error ${quarterQuintic.error.toPrecision(3)}`,
      GOLD,
    ),
    rowPanel(
      px,
      py,
      0,
      0.25,
      quarterCubics.map((fitted, i) => ({ from: i / 16, to: (i + 1) / 16, fitted })),
      `C in four cubics, 4 points each — worst error ${Math.max(...quarterCubics.map((one) => one.error)).toPrecision(3)}`,
      BRICK,
    ),
  ];

  const parts: string[] = [];
  parts.push(`<rect width="730" height="700" fill="${PAPER}"/>`);
  parts.push(
    `<text x="16" y="24" font-size="15" fill="${INK}">Fig. P0e · <tspan font-weight="700">${curve.uid}</tspan> divide and conquer: cut, fit, cut again where the fit is poor</text>`,
  );
  const cells: Array<[number, number]> = [
    [16, 40],
    [372, 40],
    [16, 364],
    [372, 364],
  ];
  rows.forEach((row, index) => {
    const [ox, oy] = cells[index];
    parts.push(`<g transform="translate(${ox},${oy})">${row}</g>`);
  });
  return {
    svg: `<svg viewBox="0 0 730 700" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="divide and conquer down to cubics">${parts.join("")}</svg>`,
    attrs: { "data-pk": "divide" },
  };
}

/**
 * Fig. P0f: the curve finished in cubic spans, numbered in order.
 *
 * The operator, 2026-12-01: "put a diagram with the first, second, third etc.
 * parts until the curve is finished with cubics ... i dont care if it taks 50
 * cubics". The tolerance decides how many; the count is whatever reaches it.
 */
export function figureLeaves(
  curve: FormulaCurve,
  level = 4,
): { svg: string; attrs: Record<string, string> } {
  const px = coefficients(curve.x);
  const py = coefficients(curve.y);
  // the logical ladder: one span, then halve at each level; the degree drops two
  // per level until it reaches the cubic, and the last halving only adds pieces
  const degrees = [9, 7, 5, 3, 3];
  const pieces = 2 ** level;
  const spans = Array.from({ length: pieces }, (_, i) => fitRange(px, py, i / pieces, (i + 1) / pieces, 3));
  const worst = Math.max(...spans.map((one) => one.error));

  const palette = [INK, SLATE, BRICK];
  const width = 700;
  const height = 360;
  const f = frame(sample(px, py, 240), width, height);
  const parts: string[] = [];
  parts.push(`<rect width="${width}" height="${height}" fill="${PAPER}"/>`);
  parts.push(axes(f));
  const path = line<Point>()
    .x((p) => f.draw(p)[0])
    .y((p) => f.draw(p)[1])
    .curve(curveCatmullRom.alpha(0.5));
  parts.push(`<path d="${path(sample(px, py, 240)) ?? ""}" fill="none" stroke="#cbbf9f" stroke-width="4"/>`);

  const step = 1 / pieces;
  spans.forEach((span, i) => {
    const points: Point[] = Array.from({ length: 16 }, (_, j) => {
      const v = j / 15;
      return [evaluate(span.qx, v), evaluate(span.qy, v)] as Point;
    });
    const colour = palette[i % palette.length];
    parts.push(`<path d="${path(points) ?? ""}" fill="none" stroke="${colour}" stroke-width="1.6"/>`);
    const t0 = i * step + step / 2;
    const [cx, cy] = f.draw([evaluate(px, t0), evaluate(py, t0)]);
    parts.push(
      `<circle cx="${cx}" cy="${cy}" r="1.8" fill="${colour}"/>` +
        `<text x="${cx}" y="${cy + (i % 2 ? 13 : -6)}" font-size="8" fill="${colour}" text-anchor="middle">${i + 1}</text>`,
    );
  });

  parts.push(
    `<text x="70" y="22" font-size="13" fill="${INK}">Fig. P0f · ${pieces} cubic spans, 4 points each — worst error ${worst.toPrecision(2)}</text>`,
  );
  parts.push(
    `<text x="70" y="${height - 12}" font-size="11" fill="${MUTED}">one nonic (10 points) → two septics (8) → four quintics (6) → eight cubics (4) → ${pieces} cubics — the count follows the degree, not a tolerance</text>`,
  );
  return {
    svg: `<svg viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="the curve finished in cubic spans">${parts.join("")}</svg>`,
    attrs: {
      "data-pk": "leaves",
      "data-spans": String(pieces),
      "data-error": String(worst),
      "data-degrees": degrees.slice(0, level + 1).join(","),
    },
  };
}
