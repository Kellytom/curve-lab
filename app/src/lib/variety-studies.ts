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
  buildVarietyProfile,
  profilePointExact,
  varietyReadout,
  type VarietyCurveParams,
} from "./variety-curves.ts";
import { DEFAULT_FRAME, buildArcVine, arcVineReadout } from "./variety-arcs.ts";
import { smoothBezierFromArcs, smoothBezierReadout } from "./variety-bezier-chain.ts";
import { varietyCurveSvg } from "./variety-curves-svg.ts";
import { bimodalMap, torusCircleMap } from "./chaos.ts";
import { q, qadd, qmul, qsub, num, rat, type Qa } from "./exact-rational.ts";
import { catmullRomD } from "./svg.ts";
import { studyVineSvg } from "./variety-study-vines.ts";
import {
  buildMainCurveSvg,
  buildOutlierStudySvg,
  type CurvePoint,
  type OutlierVariants,
} from "./variety-outlier-svg.ts";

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
  /** clean vine drawing following the method's hidden base curve (above the line on /variety-vine/) */
  vineSvg: string;
  /** plain base-curve standard drawing used below the line on /variety-curves/ */
  plainSvg: string;
  /** main curve 2 pt with formula-varied outlier sides 1 pt */
  outlierSvg: string;
  outlierReadout: string;
  outlierDeltaPercent: number;
  outlierIntersections: number;
  outlierFlagged: boolean;
}

type StudyCore = Pick<VarietyStudy, "preset" | "svg" | "vineSvg">;

const withOutlier = (
  core: StudyCore,
  variants: OutlierVariants,
  meta: { title: string; subtitle: string; plainSvg?: string; readout?: string },
): VarietyStudy => {
  const outlier = buildOutlierStudySvg(variants, {
    title: meta.title,
    subtitle: meta.subtitle,
  });
  return {
    ...core,
    plainSvg: meta.plainSvg ?? core.svg,
    outlierSvg: outlier.svg,
    outlierReadout: meta.readout ?? core.preset.readout,
    outlierDeltaPercent: outlier.deltaPercent,
    outlierIntersections: outlier.intersections,
    outlierFlagged: outlier.flagged,
  };
};

const qr = (value: number): Qa => q(BigInt(Math.round(value * 10000)), 10000n);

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

const profilePath = (params: VarietyCurveParams): CurvePoint[] => {
  const profile = buildVarietyProfile(params);
  const points: CurvePoint[] = [];
  for (let i = 0; i <= 120; i++) {
    const u = rat(i, 120);
    const point = profilePointExact(profile, u);
    points.push([num(point.x), num(point.z)]);
  }
  return points;
};

const scaledProfileParams = (factor: number): VarietyCurveParams => {
  const k = qr(factor);
  const p = DEFAULT_VARIETY_PARAMS;
  return {
    ...p,
    z0: qmul(p.z0, k),
    peak: qmul(p.peak, k),
    trough: qmul(p.trough, k),
    final: qmul(p.final, k),
    riseSlope: qmul(p.riseSlope, k),
    fallSlope: qmul(p.fallSlope, k),
    recoverySlope: qmul(p.recoverySlope, k),
  };
};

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
  const mainPath = profilePath(DEFAULT_VARIETY_PARAMS);
  const plainSvg = buildMainCurveSvg(
    [mainPath],
    "Rational elevation profile · base curve",
    "four-phase rational cubic profile z(u) sampled at 121 rational stations",
  );
  const core: StudyCore = {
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
  return withOutlier(
    core,
    (delta) => ({
      main: [mainPath],
      plus: [profilePath(scaledProfileParams(1 + delta))],
      minus: [profilePath(scaledProfileParams(1 - delta))],
    }),
    {
      title: "Rational elevation profile · main curve + outlier sides",
      subtitle: "four-phase rational profile z(u); outlier sides vary the height scale ±",
      plainSvg,
      readout: varietyReadout(curve),
    },
  );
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
  const ranks = [0, 2, 4, 5, 7, 9, 11];
  const guide = ranks.map((rank) => smoothBranch(branches[rank]).map(([r, x]) => [-x, r] as FitPoint));
  const core: StudyCore = {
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
  return withOutlier(
    core,
    (delta) => ({
      main: ranks.map((rank) => smoothBranch(branches[rank]).map(([r, x]) => [r, x] as CurvePoint)),
      plus: ranks.map((rank) =>
        smoothBranch(branches[rank]).map(([r, x]) => [r, x * (1 + delta)] as CurvePoint),
      ),
      minus: ranks.map((rank) =>
        smoothBranch(branches[rank]).map(([r, x]) => [r, x * (1 - delta)] as CurvePoint),
      ),
    }),
    {
      title,
      subtitle,
    },
  );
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
  const core: StudyCore = {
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
  return withOutlier(
    core,
    (delta) => ({
      main: [pts.map(([r, x]) => [r, x] as CurvePoint)],
      plus: [pts.map(([r, x]) => [r, x * (1 + delta)] as CurvePoint)],
      minus: [pts.map(([r, x]) => [r, x * (1 - delta)] as CurvePoint)],
    }),
    {
      title,
      subtitle,
    },
  );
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
  const core: StudyCore = {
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
  const pitchforkPaths = (delta: number) => {
    const offset = delta * 4;
    const aValues = Array.from({ length: 81 }, (_, i) => (4 * i) / 80);
    const zeroSide = (sign: 1 | -1): CurvePoint[] => aValues.map((a): CurvePoint => [a, sign * offset]);
    const branchSide = (sign: 1 | -1, side: 1 | -1): CurvePoint[] =>
      aValues.map((a): CurvePoint => {
        const root = Math.sqrt(a * (1 + side * delta));
        return [a, sign * root + side * offset];
      });
    return {
      zero: [zeroSide(1), zeroSide(-1)],
      upper: [branchSide(1, 1), branchSide(1, -1)],
      lower: [branchSide(-1, 1), branchSide(-1, -1)],
    };
  };
  return withOutlier(
    core,
    (delta) => {
      const sides = pitchforkPaths(delta);
      return {
        main: [
          zero.map(([a, z]) => [a, z] as CurvePoint),
          upper.map(([a, z]) => [a, z] as CurvePoint),
          lower.map(([a, z]) => [a, z] as CurvePoint),
        ],
        plus: [sides.zero[0], sides.upper[0], sides.lower[0]],
        minus: [sides.zero[1], sides.upper[1], sides.lower[1]],
      };
    },
    {
      title,
      subtitle,
    },
  );
};

/* 5 · cusp catastrophe surface A3, b = z³ − a z, projected wireframe */
const cuspSurfaceStudy = (): VarietyStudy => {
  const surfacePaths = (bOffset: number): CurvePoint[][] => {
    const paths: CurvePoint[][] = [];
    const project = (a: number, z: number): CurvePoint => {
      const b = z * z * z - a * z + bOffset;
      return [a + 0.52 * b, z - 0.34 * b];
    };
    for (const a of [-1, -0.5, 0, 0.5, 1]) {
      const pts: CurvePoint[] = [];
      for (let i = 0; i <= 60; i++) {
        const z = -2 + (4 * i) / 60;
        pts.push(project(a, z));
      }
      paths.push(pts);
    }
    for (const z of [-1.6, -0.8, 0, 0.8, 1.6]) {
      const pts: CurvePoint[] = [];
      for (let i = 0; i <= 40; i++) {
        const a = -1 + (2 * i) / 40;
        pts.push(project(a, z));
      }
      paths.push(pts);
    }
    return paths;
  };
  const paths = surfacePaths(0);
  const title = "Cusp catastrophe surface A3 · b = z³ − a z";
  const subtitle = "projected wireframe of the equilibrium sheet (a, z, b); sampled grid curves";
  const core: StudyCore = {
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
  return withOutlier(
    core,
    (delta) => ({
      main: paths,
      plus: surfacePaths(delta * 4),
      minus: surfacePaths(-delta * 4),
    }),
    {
      title,
      subtitle,
    },
  );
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
  const core: StudyCore = {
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
  const mapPaths = (factor: number, offset: number): CurvePoint[][] => {
    const rScaled = qmul(r, qr(factor));
    const shift = q(BigInt(Math.round(offset * 10000)), 10000n);
    const out: CurvePoint[] = [];
    for (let i = 0; i <= 200; i++) {
      const x: Qa = q(BigInt(i), 200n);
      const y = qadd(bimodalMap(rScaled, c, d, b, x), shift);
      out.push([num(x), num(y)]);
    }
    return [out];
  };
  return withOutlier(
    core,
    (delta) => ({
      main: [pts.map(([x, y]) => [x, y] as CurvePoint)],
      plus: mapPaths(1 + delta, delta * 2),
      minus: mapPaths(1 - delta, -delta * 2),
    }),
    {
      title,
      subtitle,
    },
  );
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
  const core: StudyCore = {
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
  const torusPaths = (phaseShift: Qa): CurvePoint[][] => {
    const out: CurvePoint[] = [];
    for (let i = 0; i <= 240; i++) {
      const u = q(BigInt(i), 240n);
      const v = qadd(torusCircleMap(u, K), phaseShift);
      out.push([num(u), num(v)]);
    }
    return [out];
  };
  return withOutlier(
    core,
    (delta) => {
      const shift = q(BigInt(Math.round(delta * 10000)), 10000n);
      return {
        main: [pts.map(([x, y]) => [x, y] as CurvePoint)],
        plus: torusPaths(shift),
        minus: torusPaths(qsub(q(0n), shift)),
      };
    },
    {
      title,
      subtitle,
    },
  );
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
  const core: StudyCore = {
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
  const foldSide = (delta: number, sign: 1 | -1, side: 1 | -1): CurvePoint[] => {
    const offset = delta * 2;
    const out: CurvePoint[] = [];
    for (let i = 0; i <= 80; i++) {
      const a = (-4 * i) / 80;
      const x = sign * Math.sqrt(-a * (1 + sign * side * delta)) + side * offset;
      out.push([a, x]);
    }
    return out;
  };
  return withOutlier(
    core,
    (delta) => ({
      main: [upper.map(([a, x]) => [a, x] as CurvePoint), lower.map(([a, x]) => [a, x] as CurvePoint)],
      plus: [foldSide(delta, 1, 1), foldSide(delta, -1, 1)],
      minus: [foldSide(delta, 1, -1), foldSide(delta, -1, -1)],
    }),
    {
      title,
      subtitle,
    },
  );
};

/* 8c · elementary U, V, W, M, N shapes (illustrative rising/drop-off base curves) */
const shapeFamilyStudy = (): VarietyStudy => {
  interface LocalShape {
    kind: "y" | "x";
    center: number;
    points: FitPoint[];
  }
  const centers = [-2.2, -1.1, 0, 1.1, 2.2];
  const scale = 0.52;
  const place = (center: number, p: FitPoint): FitPoint => [center + p[0] * scale, 0.1 + p[1] * scale];
  const locals: LocalShape[] = [];
  // U — parabola
  const U: FitPoint[] = [];
  for (let i = 0; i <= 40; i++) {
    const t = -1 + (2 * i) / 40;
    U.push([t, t * t]);
  }
  locals.push({ kind: "y", center: centers[0], points: U });
  // V — two straight sides
  locals.push({
    kind: "y",
    center: centers[1],
    points: [
      [-0.9, 1.8],
      [0, 0],
    ],
  });
  locals.push({
    kind: "y",
    center: centers[1],
    points: [
      [0, 0],
      [0.9, 1.8],
    ],
  });
  // W — quartic with two wells
  const W: FitPoint[] = [];
  for (let i = 0; i <= 60; i++) {
    const t = -1 + (2 * i) / 60;
    W.push([t, t ** 4 - 0.75 * t ** 2 + 0.18]);
  }
  locals.push({ kind: "y", center: centers[2], points: W });
  // M — quartic with two humps
  const M: FitPoint[] = [];
  for (let i = 0; i <= 60; i++) {
    const t = -1 + (2 * i) / 60;
    M.push([t, -(t ** 4) + 0.75 * t ** 2 + 0.32]);
  }
  locals.push({ kind: "y", center: centers[3], points: M });
  // N — two uprights and a diagonal
  locals.push({
    kind: "x",
    center: centers[4],
    points: [
      [-0.6, 0],
      [-0.6, 1.8],
    ],
  });
  locals.push({
    kind: "x",
    center: centers[4],
    points: [
      [-0.6, 1.8],
      [0.6, 0],
    ],
  });
  locals.push({
    kind: "x",
    center: centers[4],
    points: [
      [0.6, 0],
      [0.6, 1.8],
    ],
  });
  const mainPaths = locals.map((shape) =>
    shape.points.map((point) => place(shape.center, point) as CurvePoint),
  );
  const bentPaths = (side: 1 | -1, delta: number): CurvePoint[][] => {
    const offset = delta * 1.6;
    return locals.map((shape) =>
      shape.points.map(([x, y]): CurvePoint => {
        if (shape.kind === "y") {
          const ySide = (1 + side * delta) * y + side * offset;
          return place(shape.center, [x, ySide]) as CurvePoint;
        }
        return place(shape.center, [x + side * offset, y]) as CurvePoint;
      }),
    );
  };
  const title = "Shape family · U · V · W · M · N";
  const subtitle =
    "normalized polynomial and line shapes: U = t², W = t⁴ − 3/4 t² + 9/50, M mirror, V and N lines";
  const core: StudyCore = {
    preset: {
      id: "method-shapes",
      kind: "shape",
      name: "elementary shape family",
      caption: "U parabola, V lines, W/M quartic polynomials, N uprights and diagonal",
      formula:
        "U: y = t²; V: two lines; W: y = t⁴ − 3/4 t² + 9/50; M: y = −t⁴ + 3/4 t² + 8/25; N: two uprights + diagonal",
      readout: "8 paths, 173 stations placed at centres −2.2, −1.1, 0, 1.1, 2.2",
    },
    svg: cleanPlotSvg(title, subtitle, mainPaths, { strokeWidth: 1.6 }),
    vineSvg: studyVineSvg(mainPaths, { title, subtitle }),
  };
  return withOutlier(
    core,
    (delta) => ({
      main: mainPaths,
      plus: bentPaths(1, delta),
      minus: bentPaths(-1, delta),
    }),
    {
      title,
      subtitle,
    },
  );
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
  const shilnikovPaths = (radiusScale: number): CurvePoint[][] => {
    const out: CurvePoint[] = [];
    const scaledR0 = r0 * radiusScale;
    for (let i = 0; i <= 360; i++) {
      const u = (0.93 * i) / 360;
      const s = (k * u) / (1 - u * u);
      const R = (scaledR0 * (1 - u)) / (1 - u + eps);
      const x = (R * (1 - s * s)) / (1 + s * s);
      const y = (R * 2 * s) / (1 + s * s);
      const zDen = (1 - u) ** qExp + 0.25;
      const z = (Hpeak * u ** p * (1 - u) ** qExp) / zDen;
      out.push([x + 0.5 * z, y + 0.32 * z]);
    }
    return [out];
  };
  const core: StudyCore = {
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
  return withOutlier(
    core,
    (delta) => ({
      main: [pts.map(([x, y]) => [x, y] as CurvePoint)],
      plus: shilnikovPaths(1 + delta),
      minus: shilnikovPaths(1 - delta),
    }),
    {
      title,
      subtitle,
    },
  );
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
