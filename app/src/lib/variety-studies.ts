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

import {
  DEFAULT_VARIETY_PARAMS,
  buildVarietyCurve,
  varietyReadout,
  type VarietyCurveParams,
} from "./variety-curves.ts";
import { DEFAULT_FRAME, buildArcVine, arcVineReadout } from "./variety-arcs.ts";
import { smoothBezierFromArcs, smoothBezierReadout } from "./variety-bezier-chain.ts";
import { varietyCurveSvg } from "./variety-curves-svg.ts";
import { bimodalMap, torusCircleMap } from "./chaos.ts";
import { q, num, rat, type Qa } from "./exact-rational.ts";
import { catmullRomD } from "./svg.ts";
import { studyVineSvg } from "./variety-study-vines.ts";

export type VarietyKind = "profile" | "bifurcation" | "catastrophe" | "chaos" | "shape";

export interface VarietyStudyPreset {
  id: string;
  kind: VarietyKind;
  name: string;
  caption: string;
  /** the stated equation or rule that the main drawing is computed from */
  formula: string;
  /** what was actually evaluated, sampled or fitted for the drawing */
  readout: string;
}

export interface VarietyStudy {
  preset: VarietyStudyPreset;
  /** standard clean method drawing (copied below the line) */
  svg: string;
  /** clean vine drawing following the method's hidden base curve (above the line) */
  vineSvg: string;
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
  const svg = varietyCurveSvg(curve, arcs, smooth, {
    clean: true,
    title: "Rational elevation profile + arc weave",
    subtitle: "four-phase rational profile → 36 circle arcs → smooth cubic Bézier chain",
  });
  return {
    preset: {
      id: "method-profile",
      kind: "profile",
      name: "rational elevation profile + arc weave",
      caption: "four rational cubic phases → circle arcs → smooth cubic chain",
      formula:
        "z(s) = [z_a(1−s)³ + 3w₁c₁s(1−s)² + 3w₂c₂s²(1−s) + z_b s³] / [(1−s)³ + 3w₁s(1−s)² + 3w₂s²(1−s) + s³], c₁ = z_a + m_aΔu/(3w₁), c₂ = z_b − m_bΔu/(3w₂)",
      readout: `${varietyReadout(curve)} · ${arcVineReadout(arcs)} · ${smoothBezierReadout(smooth)}`,
    },
    svg,
    vineSvg: svg,
  };
};

/* 2 · logistic bifurcation tree (sampled) */
const logisticTreeStudy = (): VarietyStudy => {
  const dots: FitPoint[] = [];
  const branches: FitPoint[][] = Array.from({ length: 12 }, () => []);
  const rMin = 2.5;
  const rMax = 4;
  for (let i = 0; i <= 240; i++) {
    const r = rMin + ((rMax - rMin) * i) / 240;
    let x = 0.35;
    for (let k = 0; k < 70; k++) x = r * x * (1 - x);
    const xs: number[] = [];
    for (let k = 0; k < 12; k++) {
      dots.push([r, x]);
      xs.push(x);
      x = r * x * (1 - x);
    }
    xs.sort((a, b) => a - b);
    xs.forEach((value, rank) => branches[rank].push([r, value]));
  }
  const title = "Logistic bifurcation tree · x ↦ r x(1 − x)";
  const subtitle = "sampled doubles: r 2.5–4, 70 discarded + 12 kept steps; period doubling into chaos";
  // Rotate the hidden guide -90° on screen so the tree grows upward. Sorted
  // attractor ranks give the tree's branches; a short moving average removes
  // finite-sample jitter so the visible vine follows the branches cleanly.
  const smoothBranch = (branch: FitPoint[]): FitPoint[] =>
    branch.map((point, index) => {
      let sum = 0;
      let count = 0;
      for (let k = Math.max(0, index - 4); k <= Math.min(branch.length - 1, index + 4); k++) {
        sum += branch[k][1];
        count += 1;
      }
      return [point[0], sum / count];
    });
  const guide = [0, 2, 4, 5, 7, 9, 11].map((rank) =>
    smoothBranch(branches[rank]).map(([r, x]) => [-x, r] as FitPoint),
  );
  return {
    preset: {
      id: "method-logistic-tree",
      kind: "bifurcation",
      name: "logistic bifurcation tree",
      caption: "x ↦ r x(1−x), sampled attractor branches r = 2.5 … 4",
      formula: "x ↦ r x(1 − x), r ∈ [2.5, 4]",
      readout: "sampled doubles: 241 r values, 70 discarded + 12 kept iterates each, 2,892 plotted points",
    },
    svg: cleanPlotSvg(title, subtitle, [], { dots }),
    vineSvg: studyVineSvg(guide, { title, subtitle, arcs: 9 }),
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
  const title = "Logistic single-orbit sweep · r(t), xₙ kept";
  const subtitle = "sampled doubles: one step per r increment from 2.6 to 4, initial x₀ = 0.2";
  const guide = [pts.map(([r, value]) => [-value, r] as FitPoint)];
  return {
    preset: {
      id: "method-logistic-sweep",
      kind: "chaos",
      name: "logistic single-orbit sweep",
      caption: "r advanced while keeping xₙ; one continuous meandering sampled curve",
      formula: "r_n = 2.6 + 1.4 n/520, x_{n+1} = r_n x_n(1 − x_n), x₀ = 0.2",
      readout: "sampled doubles: 521 points, r from 2.6 to 4 in 1/520 steps, x₀ = 0.2 retained across steps",
    },
    svg: cleanPlotSvg(title, subtitle, [pts]),
    vineSvg: studyVineSvg(guide, { title, subtitle }),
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
  const title = "Cusp pitchfork slice · z³ − a z = 0";
  const subtitle = "three equilibrium branches: z = 0 and z = ±√a (sampled algebraic plot)";
  return {
    preset: {
      id: "method-cusp-pitchfork",
      kind: "bifurcation",
      name: "cusp pitchfork slice",
      caption: "z³ − a z = 0: equilibrium branches 0 and ±√a for a ≥ 0",
      formula: "z³ − a z = 0 ⇒ z = 0 and z = ±√a (a ≥ 0)",
      readout: "81 stations over a ∈ [0, 4] on each of 3 branches (243 plotted points)",
    },
    svg: cleanPlotSvg(title, subtitle, [zero, upper, lower]),
    vineSvg: studyVineSvg([zero, upper, lower], { title, subtitle }),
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
  const title = "Cusp catastrophe surface A3 · b = z³ − a z";
  const subtitle = "projected wireframe of the equilibrium sheet (a, z, b); sampled grid curves";
  return {
    preset: {
      id: "method-cusp-surface",
      kind: "catastrophe",
      name: "cusp catastrophe surface A3",
      caption: "equilibrium sheet b = z³ − a z projected as a monoline wireframe",
      formula: "b = z³ − a z; projection (a, z, b) ↦ (a + 0.52 b, z − 0.34 b)",
      readout: "10 projected grid curves (5 a-slices × 61 + 5 z-slices × 41 = 510 points)",
    },
    svg: cleanPlotSvg(title, subtitle, paths, { strokeWidth: 1.4 }),
    vineSvg: studyVineSvg(paths, { title, subtitle }),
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
  const title = "Bimodal crisis map · rational two-hump map";
  const subtitle =
    "f_r(x) = r x(1−x)((x−c)²+d)/(1+b x²) · r=9/2, c=1/2, d=1/4, b=1/5 · sampled exact rational formula";
  return {
    preset: {
      id: "method-bimodal-map",
      kind: "chaos",
      name: "bimodal crisis map",
      caption: "f_r(x) = r x(1−x)((x−c)²+d)/(1+b x²), r = 9/2, c = 1/2, d = 1/4, b = 1/5",
      formula: "f_r(x) = r x(1 − x)((x − c)² + d)/(1 + b x²), r = 9/2, c = 1/2, d = 1/4, b = 1/5",
      readout: "201 rational stations x = i/200 evaluated exactly as Qa fractions (sampled drawing)",
    },
    svg: cleanPlotSvg(title, subtitle, [pts]),
    vineSvg: studyVineSvg([pts], { title, subtitle }),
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
  const title = "Rational circle map · torus return curve";
  const subtitle = "u ↦ u + 1/3 − K u(1−u)(1−2u)/(1+4u(1−u)) · K = 3/2 · sampled rational formula";
  return {
    preset: {
      id: "method-torus-map",
      kind: "chaos",
      name: "rational circle / torus map",
      caption: "u ↦ u + 1/3 − K u(1−u)(1−2u)/(1+4u(1−u)), K = 3/2",
      formula: "u ↦ u + 1/3 − K u(1 − u)(1 − 2u)/(1 + 4u(1 − u)), K = 3/2",
      readout: "241 rational stations u = i/240 with exact rational images plotted as a sampled drawing",
    },
    svg: cleanPlotSvg(title, subtitle, [pts]),
    vineSvg: studyVineSvg([pts], { title, subtitle }),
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
  const title = "Fold catastrophe A2 · x² + a = 0";
  const subtitle = "two equilibrium branches x = ±√(−a) for a ≤ 0, merging at the fold a = 0";
  return {
    preset: {
      id: "method-fold-a2",
      kind: "catastrophe",
      name: "fold catastrophe A2",
      caption: "x² + a = 0: two equilibrium branches ±√(−a) meet at a = 0",
      formula: "x² + a = 0 ⇒ x = ±√(−a) (a ≤ 0)",
      readout: "81 stations over a ∈ [−4, 0] on each of 2 branches (162 plotted points), meeting at a = 0",
    },
    svg: cleanPlotSvg(title, subtitle, [upper, lower]),
    vineSvg: studyVineSvg([upper, lower], { title, subtitle }),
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
  const title = "Shape family · U · V · W · M · N";
  const subtitle =
    "normalized polynomial and line shapes: U = t², W = t⁴ − 3/4 t² + 9/50, M mirror, V and N lines";
  return {
    preset: {
      id: "method-shapes",
      kind: "shape",
      name: "elementary shape family",
      caption: "U parabola, V lines, W/M quartic polynomials, N uprights and diagonal",
      formula:
        "U: y = t²; V: two lines; W: y = t⁴ − 3/4 t² + 9/50; M: y = −t⁴ + 3/4 t² + 8/25; N: two uprights + diagonal",
      readout: "8 paths, 173 stations placed at centres −2.2, −1.1, 0, 1.1, 2.2",
    },
    svg: cleanPlotSvg(title, subtitle, paths, { strokeWidth: 1.6 }),
    vineSvg: studyVineSvg(paths, { title, subtitle }),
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
  const title = "Shilnikov rational spiral-loop · 3D projected";
  const subtitle =
    "s(u) = k u/(1−u²), R(u) = r₀(1−u)/(1−u+ε), stereographic (x,y) + elevated z(u); projected to 2D";
  return {
    preset: {
      id: "method-shilnikov",
      kind: "chaos",
      name: "Shilnikov rational spiral-loop",
      caption: "stereographic spiral with rational radial envelope and elevated return",
      formula:
        "s(u) = k u/(1 − u²), R(u) = r₀(1 − u)/(1 − u + ε), (x, y) = R(1 − s², 2s)/(1 + s²), z(u) = H u^p (1 − u)^q/((1 − u)^q + 1/4)",
      readout:
        "sampled: 361 stations u ∈ [0, 0.93], k = 1.15, r₀ = 120, ε = 0.35, H = 110, p = 2, q = 3; projected (x + 0.5z, y + 0.32z)",
    },
    svg: cleanPlotSvg(title, subtitle, [pts]),
    vineSvg: studyVineSvg([pts], { title, subtitle }),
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
