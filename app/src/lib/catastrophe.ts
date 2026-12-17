/**
 * app/src/lib/catastrophe.ts — exact rational cusp manifold and catastrophe switch.
 *
 * The cusp control plane of z³ − a z − b = 0 has exact discriminant 4a³ − 27b²
 * and a regime rule switching between one-well branch and two-well curl. Beside
 * it is the pre-solved rational cusp manifold: take z and a as smooth rational
 * functions of the parameter and read b directly as z³ − a z. A rational Möbius
 * step s(u) = k u / (1 + (k − 1) u) controls when the drop happens, so no cubic
 * roots and no solver are needed.
 *
 * No vine imports. This module depends only on `exact-rational.ts`.
 */

import { num, q, qadd, qsub, qmul, qdiv, qneg, rat, qLabel, ONE, ZERO, type Qa } from "./exact-rational.ts";

const qCompare = (a: Qa, b: Qa): number => {
  const left = a.n * b.d;
  const right = b.n * a.d;
  return left < right ? -1 : left > right ? 1 : 0;
};

/* ------------------------------------------------------------------ */
/* 1 · Pre-solved rational cusp manifold                              */
/* ------------------------------------------------------------------ */

export interface CuspPathPreset {
  id: string;
  label: string;
  aStart: Qa;
  aEnd: Qa;
  z0: Qa;
  z1: Qa;
  /** positive rational steepness in the Möbius step s(u) = k u / (1 + (k − 1) u) */
  k: Qa;
}

export const CUSP_PATH_PRESETS: CuspPathPreset[] = [
  {
    id: "glide",
    label: "a stays < 0: a −1 → −1/4, one smooth glide",
    aStart: rat(-1),
    aEnd: rat(-1, 4),
    z0: rat(0),
    z1: rat(2),
    k: rat(1),
  },
  {
    id: "cross",
    label: "a crosses 0: a −1 → +1, S-cliff at the crossing",
    aStart: rat(-1),
    aEnd: rat(1),
    z0: rat(0),
    z1: rat(2),
    k: rat(1),
  },
  {
    id: "swift",
    label: "a crosses 0 with the swift step k = 4",
    aStart: rat(-1),
    aEnd: rat(1),
    z0: rat(0),
    z1: rat(2),
    k: rat(4),
  },
  {
    id: "late",
    label: "a crosses 0 with the late step k = 1/4",
    aStart: rat(-1),
    aEnd: rat(1),
    z0: rat(0),
    z1: rat(2),
    k: rat(1, 4),
  },
];

export interface CuspCurvePoint {
  u: Qa;
  s: Qa;
  a: Qa;
  z: Qa;
  x: Qa;
  y: Qa;
}

/** s(u) = k u / (1 + (k − 1) u): exact rational speed control, 0 → 0 and 1 → 1 */
export function mobiusStep(k: Qa, u: Qa): Qa {
  return qdiv(qmul(k, u), qadd(ONE, qmul(qsub(k, ONE), u)));
}

export function cuspPoint(preset: CuspPathPreset, u: Qa): CuspCurvePoint {
  const s = mobiusStep(preset.k, u);
  const a = qadd(preset.aStart, qmul(qsub(preset.aEnd, preset.aStart), s));
  const z = qadd(preset.z0, qmul(qsub(preset.z1, preset.z0), s));
  const y = qsub(qmul(qmul(z, z), z), qmul(a, z));
  return { u, s, a, z, x: a, y };
}

/** where the smooth control a(u) crosses 0, both in s and in u coordinates */
export function cuspCrossing(preset: CuspPathPreset): {
  crosses: boolean;
  sCross: Qa | null;
  uCross: Qa | null;
} {
  const span = qsub(preset.aEnd, preset.aStart);
  if (span.n === 0n) return { crosses: false, sCross: null, uCross: null };
  const sCross = qdiv(qneg(preset.aStart), span);
  if (qCompare(sCross, ZERO) < 0 || qCompare(sCross, ONE) > 0) {
    return { crosses: false, sCross: null, uCross: null };
  }
  // invert s = k u / (1 + (k − 1) u): u = s / (k − s(k − 1))
  const denominator = qsub(preset.k, qmul(sCross, qsub(preset.k, ONE)));
  if (denominator.n === 0n) return { crosses: false, sCross: null, uCross: null };
  return { crosses: true, sCross, uCross: qdiv(sCross, denominator) };
}

export function cuspSamples(preset: CuspPathPreset, count = 64): CuspCurvePoint[] {
  const points: CuspCurvePoint[] = [];
  for (let i = 0; i <= count; i++) points.push(cuspPoint(preset, rat(i, count)));
  return points;
}

export function cuspText(preset: CuspPathPreset): string {
  const cross = cuspCrossing(preset);
  const kMinus = qsub(preset.k, ONE);
  const step = kMinus.n === 0n ? "s(u) = u" : `s(u) = ${qLabel(preset.k)}u / (1 + (${qLabel(kMinus)})u)`;
  const result = cross.crosses
    ? `a = 0 at s = ${qLabel(cross.sCross!)}, u = ${qLabel(cross.uCross!)} → S-cliff`
    : "a never crosses 0 → one smooth glide";
  return `${preset.label} · ${step} · ${result}`;
}

/* ------------------------------------------------------------------ */
/* 2 · Cusp catastrophe regime switch                                 */
/* ------------------------------------------------------------------ */

export interface CatastrophePreset {
  id: string;
  label: string;
  a: Qa;
  b: Qa;
  /** exact rational roots of z³ − a z − b = 0 (repeated when the boundary has a double root) */
  roots: Qa[];
}

export const CATASTROPHE_PRESETS: CatastrophePreset[] = [
  {
    id: "branch",
    label: "branch regime — a = 0, b = 1: z³ − 1 = 0",
    a: rat(0),
    b: rat(1),
    roots: [rat(1)],
  },
  {
    id: "curl",
    label: "curl regime — a = 7/4, b = 3/4: two wells, three rational roots",
    a: rat(7, 4),
    b: rat(3, 4),
    roots: [rat(-1), rat(-1, 2), rat(3, 2)],
  },
  {
    id: "boundary",
    label: "switch boundary — a = 3/4, b = 1/4: double root at −1/2",
    a: rat(3, 4),
    b: rat(1, 4),
    roots: [rat(-1, 2), rat(-1, 2), rat(1)],
  },
  {
    id: "branchNeg",
    label: "branch regime — a = 0, b = −1: z³ + 1 = 0",
    a: rat(0),
    b: rat(-1),
    roots: [rat(-1)],
  },
];

export type CatastropheRegime = "branch" | "curl" | "boundary";

export interface CatastropheReadout {
  a: Qa;
  b: Qa;
  /** exact discriminant 4a³ − 27b² of z³ − a z − b */
  discriminant: Qa;
  regime: CatastropheRegime;
  stableStates: 1 | 2;
  description: string;
}

/** the exact cusp discriminant 4a³ − 27b² of z³ − a z − b = 0 */
export function cuspDiscriminant(a: Qa, b: Qa): Qa {
  const a3 = qmul(qmul(a, a), a);
  const b2 = qmul(b, b);
  return qsub(qmul(q(4n), a3), qmul(q(27n), b2));
}

/** evaluate the catastrophe equilibrium polynomial z³ − a z − b exactly */
export function cubicValue(a: Qa, b: Qa, z: Qa): Qa {
  return qsub(qsub(qmul(qmul(z, z), z), qmul(a, z)), b);
}

export function catastropheAt(a: Qa, b: Qa): CatastropheReadout {
  const discriminant = cuspDiscriminant(a, b);
  if (discriminant.n > 0n) {
    return {
      a,
      b,
      discriminant,
      regime: "curl",
      stableStates: 2,
      description: "two stable wells (three real equilibria): the curl can choose either side",
    };
  }
  if (discriminant.n < 0n) {
    return {
      a,
      b,
      discriminant,
      regime: "branch",
      stableStates: 1,
      description: "one stable well (one real equilibrium): a single branch continues",
    };
  }
  return {
    a,
    b,
    discriminant,
    regime: "boundary",
    stableStates: 1,
    description: "double root at the boundary: the switch point between branch and curl",
  };
}

export function catastropheText(preset: CatastrophePreset): string {
  const readout = catastropheAt(preset.a, preset.b);
  return (
    `a = ${qLabel(preset.a)}, b = ${qLabel(preset.b)} · ` +
    `D = 4a³ − 27b² = ${qLabel(readout.discriminant)} · ` +
    `${readout.regime.toUpperCase()} regime — ${readout.description} · ` +
    `roots: ${preset.roots.map(qLabel).join(", ")}`
  );
}

const fmt = (value: number, places = 2): string => {
  const s = value.toFixed(places);
  return s.replace(/\.?0+$/, "") || "0";
};

/** a labelled sampled drawing of the potential V(z) = z⁴/4 − a z²/2 − b z */
export function potentialSvg(a: Qa, b: Qa, roots: Qa[], width = 520, height = 220): string {
  const an = num(a);
  const bn = num(b);
  const zMin = -2.2;
  const zMax = 2.2;
  const potential = (z: number): number => (z * z * z * z) / 4 - (an * z * z) / 2 - bn * z;
  const samples: Array<[number, number]> = [];
  let vMin = Infinity;
  let vMax = -Infinity;
  for (let i = 0; i <= 140; i++) {
    const z = zMin + ((zMax - zMin) * i) / 140;
    const v = potential(z);
    samples.push([z, v]);
    if (v < vMin) vMin = v;
    if (v > vMax) vMax = v;
  }
  const left = 48;
  const right = 18;
  const top = 46;
  const bottom = 32;
  const plotW = width - left - right;
  const plotH = height - top - bottom;
  const spanV = vMax - vMin || 1;
  const sx = (z: number): number => left + ((z - zMin) / (zMax - zMin)) * plotW;
  const sy = (v: number): number => top + ((vMax - v) / spanV) * plotH;
  const d = samples.map(([z, v], index) => `${index === 0 ? "M" : "L"}${fmt(sx(z))} ${fmt(sy(v))}`).join(" ");
  const zeroY = Math.max(top, Math.min(top + plotH, sy(0)));
  const dots = roots
    .map((root) => {
      const zn = num(root);
      const v = potential(zn);
      return `<circle cx="${fmt(sx(zn))}" cy="${fmt(sy(v))}" r="4.2" fill="#b0842a" stroke="#2a2118" stroke-width="1.2"/>`;
    })
    .join("");
  const rootLabels = roots
    .map((root) => {
      const zn = num(root);
      const v = potential(zn);
      return `<text x="${fmt(sx(zn))}" y="${fmt(sy(v) - 10)}" text-anchor="middle" font-family="ui-monospace, Menlo, monospace" font-size="12" fill="#2a2118">${qLabel(root)}</text>`;
    })
    .join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="100%" role="img" aria-label="Cusp potential for a = ${qLabel(a)}, b = ${qLabel(b)}">
  <rect x="0" y="0" width="${width}" height="${height}" rx="6" fill="#fff"/>
  <text x="16" y="21" font-family="Georgia, serif" font-size="16" font-weight="600" fill="#2a2118">Fig. K2 · Cusp potential V(z) = z⁴/4 − a z²/2 − b z</text>
  <text x="16" y="37" font-family="ui-monospace, Menlo, monospace" font-size="12" fill="#6f4a2a">a = ${qLabel(a)}, b = ${qLabel(b)} · gold dots: exact roots of z³ − a z − b = 0 · curve sampled</text>
  <line x1="${left}" y1="${fmt(zeroY)}" x2="${width - right}" y2="${fmt(zeroY)}" stroke="#9b8a6b" stroke-width="1.2"/>
  <line x1="${fmt(sx(0))}" y1="${top}" x2="${fmt(sx(0))}" y2="${height - bottom}" stroke="#9b8a6b" stroke-width="1.2"/>
  <text x="${width - right + 2}" y="${fmt(zeroY + 4)}" font-family="ui-monospace, Menlo, monospace" font-size="12" fill="#2a2118">z</text>
  <text x="${fmt(sx(0) + 4)}" y="${top - 4}" font-family="ui-monospace, Menlo, monospace" font-size="12" fill="#2a2118">V</text>
  <path d="${d}" fill="none" stroke="#2f6fa8" stroke-width="2"/>
  ${dots}
  ${rootLabels}
</svg>`;
}
