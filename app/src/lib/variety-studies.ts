/**
 * app/src/lib/variety-studies.ts — clean variety studies built from the actual
 * methods of the project, not re-parameterised copies of one curve.
 *
 * Methods shown:
 * 1. four-phase rational elevation profile + arc weave (the desk's own method);
 * 2. logistic bifurcation tree (sampled attractor branches);
 * 3. logistic single-orbit sweep (one continuous sampled curve);
 * 4. cusp pitchfork slice z³ − a z = 0 (three equilibrium branches);
 * 5. cusp catastrophe surface A3, b = z³ − a z, projected as a wireframe;
 * 6. bimodal crisis map f_r(x) = r x(1−x)((x−c)²+d)/(1+b x²);
 * 7. rational circle / torus map return curve;
 * 8. Shilnikov rational 3D spiral-loop projected to 2D.
 *
 * Every gallery figure is clean monoline black on white: no pastel arcs, no
 * angles, no centres and no frame. Sampled figures say they are sampled.
 */

import { DEFAULT_VARIETY_PARAMS, buildVarietyCurve, type VarietyCurveParams } from "./variety-curves.ts";
import { DEFAULT_FRAME, buildArcVine } from "./variety-arcs.ts";
import { smoothBezierFromArcs } from "./variety-bezier-chain.ts";
import { varietyCurveSvg } from "./variety-curves-svg.ts";
import { bimodalMap, torusCircleMap } from "./chaos.ts";
import { q, num, rat, type Qa } from "./exact-rational.ts";
import { catmullRomD } from "./svg.ts";

export type VarietyKind = "profile" | "bifurcation" | "catastrophe" | "chaos" | "shape";

export interface VarietyStudyPreset {
  id: string;
  kind: VarietyKind;
  name: string;
  caption: string;
}

export interface VarietyStudy {
  preset: VarietyStudyPreset;
  svg: string;
}

export type FitPoint = [number, number];

const W = 648;
const H = 432;

const fmt = (value: number, places = 2): string => {
  const s = value.toFixed(places);
  return s.replace(/\.?0+$/, "") || "0";
};

/** clean monoline plot from sample points (cubic Catmull-Rom chains) */
function cleanPlotSvg(
  title: string,
  subtitle: string,
  paths: FitPoint[][],
  options: { dots?: FitPoint[]; strokeWidth?: number } = {},
): string {
  const all = [...paths.flat(), ...(options.dots ?? [])];
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const [x, y] of all) {
    minX = Math.min(minX, x);
    maxX = Math.max(maxX, x);
    minY = Math.min(minY, y);
    maxY = Math.max(maxY, y);
  }
  const spanX = maxX - minX || 1;
  const spanY = maxY - minY || 1;
  const margin = { left: 54, right: 26, top: 58, bottom: 28 };
  const plotW = W - margin.left - margin.right;
  const plotH = H - margin.top - margin.bottom;
  const scale = Math.min(plotW / spanX, plotH / spanY);
  const offsetX = margin.left + (plotW - spanX * scale) / 2;
  const offsetY = margin.top + (plotH - spanY * scale) / 2;
  const map = (p: FitPoint): FitPoint => [offsetX + (p[0] - minX) * scale, offsetY + (maxY - p[1]) * scale];
  const mappedPaths = paths.map((pts) => catmullRomD(pts.map(map), 2));
  const dotsMarkup = (options.dots ?? [])
    .map((p) => {
      const [x, y] = map(p);
      return `<circle cx="${fmt(x, 1)}" cy="${fmt(y, 1)}" r="0.85" fill="#111111"/>`;
    })
    .join("");
  const pathMarkup = mappedPaths
    .map(
      (d) =>
        `<path d="${d}" fill="none" stroke="#111111" stroke-width="${options.strokeWidth ?? 2}" stroke-linecap="round" stroke-linejoin="round"/>`,
    )
    .join("\n  ");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${title}">
  <rect x="0" y="0" width="${W}" height="${H}" fill="#ffffff"/>
  <text x="${margin.left}" y="27" font-family="Georgia, serif" font-size="15" font-weight="600" fill="#111111">${title}</text>
  <text x="${margin.left}" y="44" font-family="ui-monospace, Menlo, monospace" font-size="10" fill="#555555">${subtitle}</text>
  ${dotsMarkup}
  ${pathMarkup}
</svg>`;
}

/* 1 · rational elevation profile + arc weave (the desk's own method) */
const profileStudy = (): VarietyStudy => {
  const curve = buildVarietyCurve(DEFAULT_VARIETY_PARAMS);
  const arcs = buildArcVine(curve, { frame: DEFAULT_FRAME });
  const smooth = smoothBezierFromArcs(arcs, curve.fitted.scale);
  return {
    preset: {
      id: "method-profile",
      kind: "profile",
      name: "rational elevation profile + arc weave",
      caption: "four rational cubic phases → circle arcs → smooth cubic chain",
    },
    svg: varietyCurveSvg(curve, arcs, smooth, {
      clean: true,
      title: "Rational elevation profile + arc weave",
      subtitle: "four-phase rational profile → 36 circle arcs → smooth cubic Bézier chain",
    }),
  };
};

/* 2 · logistic bifurcation tree (sampled) */
const logisticTreeStudy = (): VarietyStudy => {
  const dots: FitPoint[] = [];
  const rMin = 2.5;
  const rMax = 4;
  for (let i = 0; i <= 240; i++) {
    const r = rMin + ((rMax - rMin) * i) / 240;
    let x = 0.35;
    for (let k = 0; k < 70; k++) x = r * x * (1 - x);
    for (let k = 0; k < 12; k++) {
      dots.push([r, x]);
      x = r * x * (1 - x);
    }
  }
  return {
    preset: {
      id: "method-logistic-tree",
      kind: "bifurcation",
      name: "logistic bifurcation tree",
      caption: "x ↦ r x(1−x), sampled attractor branches r = 2.5 … 4",
    },
    svg: cleanPlotSvg(
      "Logistic bifurcation tree · x ↦ r x(1 − x)",
      "sampled doubles: r 2.5–4, 70 discarded + 12 kept steps; period doubling into chaos",
      [],
      { dots },
    ),
  };
};

/* 3 · logistic single-orbit sweep (sampled continuous curve) */
const logisticSweepStudy = (): VarietyStudy => {
  let x = 0.2;
  const pts: FitPoint[] = [];
  for (let i = 0; i <= 520; i++) {
    const t = i / 520;
    const r = 2.6 + 1.4 * t;
    x = r * x * (1 - x);
    pts.push([r, x]);
  }
  return {
    preset: {
      id: "method-logistic-sweep",
      kind: "chaos",
      name: "logistic single-orbit sweep",
      caption: "r advanced while keeping xₙ; one continuous meandering sampled curve",
    },
    svg: cleanPlotSvg(
      "Logistic single-orbit sweep · r(t), xₙ kept",
      "sampled doubles: one step per r increment from 2.6 to 4, initial x₀ = 0.2",
      [pts],
    ),
  };
};

/* 4 · cusp pitchfork slice z³ − a z = 0 */
const cuspPitchforkStudy = (): VarietyStudy => {
  const upper: FitPoint[] = [];
  const lower: FitPoint[] = [];
  const zero: FitPoint[] = [];
  for (let i = 0; i <= 80; i++) {
    const a = (4 * i) / 80;
    const z = Math.sqrt(a);
    upper.push([a, z]);
    lower.push([a, -z]);
    zero.push([a, 0]);
  }
  return {
    preset: {
      id: "method-cusp-pitchfork",
      kind: "bifurcation",
      name: "cusp pitchfork slice",
      caption: "z³ − a z = 0: equilibrium branches 0 and ±√a for a ≥ 0",
    },
    svg: cleanPlotSvg(
      "Cusp pitchfork slice · z³ − a z = 0",
      "three equilibrium branches: z = 0 and z = ±√a (sampled algebraic plot)",
      [zero, upper, lower],
    ),
  };
};

/* 5 · cusp catastrophe surface A3, b = z³ − a z, projected wireframe */
const cuspSurfaceStudy = (): VarietyStudy => {
  const paths: FitPoint[][] = [];
  const project = (a: number, z: number): FitPoint => {
    const b = z * z * z - a * z;
    return [a + 0.52 * b, z - 0.34 * b];
  };
  for (const a of [-1, -0.5, 0, 0.5, 1]) {
    const pts: FitPoint[] = [];
    for (let i = 0; i <= 60; i++) {
      const z = -2 + (4 * i) / 60;
      pts.push(project(a, z));
    }
    paths.push(pts);
  }
  for (const z of [-1.6, -0.8, 0, 0.8, 1.6]) {
    const pts: FitPoint[] = [];
    for (let i = 0; i <= 40; i++) {
      const a = -1 + (2 * i) / 40;
      pts.push(project(a, z));
    }
    paths.push(pts);
  }
  return {
    preset: {
      id: "method-cusp-surface",
      kind: "catastrophe",
      name: "cusp catastrophe surface A3",
      caption: "equilibrium sheet b = z³ − a z projected as a monoline wireframe",
    },
    svg: cleanPlotSvg(
      "Cusp catastrophe surface A3 · b = z³ − a z",
      "projected wireframe of the equilibrium sheet (a, z, b); sampled grid curves",
      paths,
      { strokeWidth: 1.4 },
    ),
  };
};

/* 6 · bimodal crisis map graph, exact rational formula sampled */
const bimodalStudy = (): VarietyStudy => {
  const r = rat(9, 2);
  const c = rat(1, 2);
  const d = rat(1, 4);
  const b = rat(1, 5);
  const pts: FitPoint[] = [];
  for (let i = 0; i <= 200; i++) {
    const x: Qa = q(BigInt(i), 200n);
    const y = bimodalMap(r, c, d, b, x);
    pts.push([num(x), num(y)]);
  }
  return {
    preset: {
      id: "method-bimodal-map",
      kind: "chaos",
      name: "bimodal crisis map",
      caption: "f_r(x) = r x(1−x)((x−c)²+d)/(1+b x²), r = 9/2, c = 1/2, d = 1/4, b = 1/5",
    },
    svg: cleanPlotSvg(
      "Bimodal crisis map · rational two-hump map",
      "f_r(x) = r x(1−x)((x−c)²+d)/(1+b x²) · r=9/2, c=1/2, d=1/4, b=1/5 · sampled exact rational formula",
      [pts],
    ),
  };
};

/* 7 · rational circle / torus map return curve */
const torusMapStudy = (): VarietyStudy => {
  const K = rat(3, 2);
  const pts: FitPoint[] = [];
  for (let i = 0; i <= 240; i++) {
    const u = q(BigInt(i), 240n);
    const v = torusCircleMap(u, K);
    pts.push([num(u), num(v)]);
  }
  return {
    preset: {
      id: "method-torus-map",
      kind: "chaos",
      name: "rational circle / torus map",
      caption: "u ↦ u + 1/3 − K u(1−u)(1−2u)/(1+4u(1−u)), K = 3/2",
    },
    svg: cleanPlotSvg(
      "Rational circle map · torus return curve",
      "u ↦ u + 1/3 − K u(1−u)(1−2u)/(1+4u(1−u)) · K = 3/2 · sampled rational formula",
      [pts],
    ),
  };
};

/* 8b · fold catastrophe A2: x² + a = 0 */
const foldStudy = (): VarietyStudy => {
  const upper: FitPoint[] = [];
  const lower: FitPoint[] = [];
  for (let i = 0; i <= 80; i++) {
    const a = (-4 * i) / 80;
    const x = Math.sqrt(-a);
    upper.push([a, x]);
    lower.push([a, -x]);
  }
  return {
    preset: {
      id: "method-fold-a2",
      kind: "catastrophe",
      name: "fold catastrophe A2",
      caption: "x² + a = 0: two equilibrium branches ±√(−a) meet at a = 0",
    },
    svg: cleanPlotSvg(
      "Fold catastrophe A2 · x² + a = 0",
      "two equilibrium branches x = ±√(−a) for a ≤ 0, merging at the fold a = 0",
      [upper, lower],
    ),
  };
};

/* 8c · elementary U, V, W, M, N shapes */
const shapeFamilyStudy = (): VarietyStudy => {
  const paths: FitPoint[][] = [];
  const centers = [-2.2, -1.1, 0, 1.1, 2.2];
  const scale = 0.52;
  const place = (center: number, p: FitPoint): FitPoint => [center + p[0] * scale, 0.1 + p[1] * scale];
  // U — parabola
  const U: FitPoint[] = [];
  for (let i = 0; i <= 40; i++) {
    const t = -1 + (2 * i) / 40;
    U.push([t, t * t]);
  }
  paths.push(U.map((p) => place(centers[0], p)));
  // V — two straight sides
  paths.push(
    [
      [-0.9, 1.8],
      [0, 0],
    ].map((p) => place(centers[1], p as FitPoint)),
  );
  paths.push(
    [
      [0, 0],
      [0.9, 1.8],
    ].map((p) => place(centers[1], p as FitPoint)),
  );
  // W — quartic with two wells
  const W: FitPoint[] = [];
  for (let i = 0; i <= 60; i++) {
    const t = -1 + (2 * i) / 60;
    W.push([t, t ** 4 - 0.75 * t ** 2 + 0.18]);
  }
  paths.push(W.map((p) => place(centers[2], p)));
  // M — quartic with two humps
  const M: FitPoint[] = [];
  for (let i = 0; i <= 60; i++) {
    const t = -1 + (2 * i) / 60;
    M.push([t, -(t ** 4) + 0.75 * t ** 2 + 0.32]);
  }
  paths.push(M.map((p) => place(centers[3], p)));
  // N — two uprights and a diagonal
  paths.push(
    [
      [-0.6, 0],
      [-0.6, 1.8],
    ].map((p) => place(centers[4], p as FitPoint)),
  );
  paths.push(
    [
      [-0.6, 1.8],
      [0.6, 0],
    ].map((p) => place(centers[4], p as FitPoint)),
  );
  paths.push(
    [
      [0.6, 0],
      [0.6, 1.8],
    ].map((p) => place(centers[4], p as FitPoint)),
  );
  return {
    preset: {
      id: "method-shapes",
      kind: "shape",
      name: "elementary shape family",
      caption: "U parabola, V lines, W/M quartic polynomials, N uprights and diagonal",
    },
    svg: cleanPlotSvg(
      "Shape family · U · V · W · M · N",
      "normalized polynomial and line shapes: U = t², W = t⁴ − 3/4 t² + 9/50, M mirror, V and N lines",
      paths,
      { strokeWidth: 1.6 },
    ),
  };
};

/* 8 · Shilnikov rational 3D spiral-loop projected to 2D */
const shilnikovStudy = (): VarietyStudy => {
  const pts: FitPoint[] = [];
  const k = 1.15;
  const r0 = 120;
  const eps = 0.35;
  const Hpeak = 110;
  const p = 2;
  const qExp = 3;
  for (let i = 0; i <= 360; i++) {
    const u = (0.93 * i) / 360;
    const s = (k * u) / (1 - u * u);
    const R = (r0 * (1 - u)) / (1 - u + eps);
    const x = (R * (1 - s * s)) / (1 + s * s);
    const y = (R * 2 * s) / (1 + s * s);
    const zDen = (1 - u) ** qExp + 0.25;
    const z = (Hpeak * u ** p * (1 - u) ** qExp) / zDen;
    // oblique projection of the 3D rational spiral-loop into the 2D figure
    pts.push([x + 0.5 * z, y + 0.32 * z]);
  }
  return {
    preset: {
      id: "method-shilnikov",
      kind: "chaos",
      name: "Shilnikov rational spiral-loop",
      caption: "stereographic spiral with rational radial envelope and elevated return",
    },
    svg: cleanPlotSvg(
      "Shilnikov rational spiral-loop · 3D projected",
      "s(u) = k u/(1−u²), R(u) = r₀(1−u)/(1−u+ε), stereographic (x,y) + elevated z(u); projected to 2D",
      [pts],
    ),
  };
};

export function buildVarietyStudies(): VarietyStudy[] {
  return [
    profileStudy(),
    logisticTreeStudy(),
    logisticSweepStudy(),
    cuspPitchforkStudy(),
    foldStudy(),
    cuspSurfaceStudy(),
    bimodalStudy(),
    torusMapStudy(),
    shilnikovStudy(),
    shapeFamilyStudy(),
  ];
}
