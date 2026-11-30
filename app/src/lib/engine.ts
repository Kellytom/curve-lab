/**
 * Engine: place a chain of clothoid segments in the plane and read it back.
 *
 * The Python engine (`curve_lab/engine.py`) hands the geometry to the compiled
 * Clothoids library. This twin carries its own backend, so it runs anywhere:
 * a clothoid's position is an integral of cos/sin of its tangent angle, and the
 * integral is done by adaptive Simpson to about 1e-12 — measured against the
 * same integral in `tests/js/engine.test.ts`, and against the Python engine on
 * the same designs in `tests/js/fixtures/engine-parity.json`.
 *
 * What this module owns is the part that is ours whatever the backend: resolving
 * each segment's starting curvature, carrying position and direction across
 * joins, measuring the continuity that results, and one global arc length.
 *
 * Continuity is structural and measured. A join inherits position, tangent and,
 * when `kappa0` is null, curvature. A curvature set by hand is honoured and the
 * jump against the previous end is reported, never smoothed.
 *
 * Coordinates: y up, angles in radians, arc length in the design's own units.
 */

export type Point = [number, number];

export type SegmentSpec = {
  kappa0: number | null;
  /** Curvature rate per unit arc length. */
  kd: number;
  length: number;
  /** A tangent jump before this segment, radians. The first segment's is ignored. */
  corner?: number;
};

export type DesignLike = {
  anchor?: { x?: number; y?: number; angle?: number };
  segments: SegmentSpec[];
};

export type Join = {
  /** Arc length where the join sits. */
  at: number;
  between: [number, number];
  /** Curvature after minus curvature before. */
  d_kappa: number;
  corner: number;
  /** True when the curvature was carried, not set. */
  inherited: boolean;
};

/** The geometry a backend must provide, addressed by arc length from the start. */
export type CurveBackend = {
  length: number;
  point(s: number): Point;
  tangent(s: number): number;
  kappa(s: number): number;
  bounds(): [number, number, number, number];
};

/** Segment metadata: where it starts on the chain and what it starts from. */
export class Placed {
  readonly index: number;
  readonly sBase: number;
  readonly length: number;
  readonly k0: number;
  readonly kd: number;
  readonly t0: number;

  constructor(index: number, sBase: number, length: number, k0: number, kd: number, t0: number) {
    this.index = index;
    this.sBase = sBase;
    this.length = length;
    this.k0 = k0;
    this.kd = kd;
    this.t0 = t0;
  }

  tangent(sLocal: number): number {
    return this.t0 + this.k0 * sLocal + 0.5 * this.kd * sLocal * sLocal;
  }

  kappa(sLocal: number): number {
    return this.k0 + this.kd * sLocal;
  }

  /** Total turning over the segment, in radians. */
  turn(): number {
    return this.k0 * this.length + 0.5 * this.kd * this.length ** 2;
  }
}

/** The placed chain, addressed by one global arc length. */
export class Chain {
  readonly curve: CurveBackend;
  readonly segments: Placed[];
  readonly design: DesignLike;
  readonly joins: Join[];
  readonly backend: string;
  readonly length: number;

  constructor(
    curve: CurveBackend,
    segments: Placed[],
    design: DesignLike,
    joins: Join[],
    backend: string,
  ) {
    this.curve = curve;
    this.segments = segments;
    this.design = design;
    this.joins = joins;
    this.backend = backend;
    this.length = curve.length;
  }

  point(s: number): Point {
    return this.curve.point(this.clampToChain(s));
  }

  tangent(s: number): number {
    return this.curve.tangent(this.clampToChain(s));
  }

  kappa(s: number): number {
    return this.curve.kappa(this.clampToChain(s));
  }

  /** A point `distance` to the left of the curve, along the normal. */
  offsetPoint(s: number, distance: number): Point {
    const here = this.clampToChain(s);
    const [x, y] = this.curve.point(here);
    const [nx, ny] = this.normal(here);
    return [x + distance * nx, y + distance * ny];
  }

  normal(s: number): Point {
    const a = this.tangent(s);
    return [-Math.sin(a), Math.cos(a)];
  }

  /** A float product can land an epsilon past the end; the chain answers at the end. */
  private clampToChain(s: number): number {
    return Math.min(Math.max(s, 0), this.length);
  }

  locate(s: number): [Placed, number] {
    const clamped = Math.min(Math.max(s, 0), this.length);
    for (const placed of this.segments) {
      if (clamped <= placed.sBase + placed.length + 1e-12) {
        return [placed, Math.min(clamped - placed.sBase, placed.length)];
      }
    }
    const last = this.segments[this.segments.length - 1];
    return [last, last.length];
  }

  sample(n: number): [number, number, number][] {
    if (n < 2) throw new Error("need at least two sample points");
    const out: [number, number, number][] = [];
    for (let i = 0; i < n; i += 1) {
      const s = (this.length * i) / (n - 1);
      const [x, y] = this.point(s);
      out.push([x, y, s]);
    }
    return out;
  }

  /** Smallest radius of curvature on the chain, as [radius, s]. */
  minRadius(): [number, number] {
    let best = Number.POSITIVE_INFINITY;
    let bestS = 0;
    const n = Math.max(64, this.segments.length * 64);
    for (let i = 0; i <= n; i += 1) {
      const s = (this.length * i) / n;
      const k = Math.abs(this.kappa(s));
      if (k > 1e-12 && 1 / k < best) {
        best = 1 / k;
        bestS = s;
      }
    }
    return [best, bestS];
  }

  bounds(): [number, number, number, number] {
    return this.curve.bounds();
  }

  get g2(): boolean {
    return this.joins.every((join) => Math.abs(join.d_kappa) < 1e-9 && Math.abs(join.corner) < 1e-12);
  }

  get maxJoinKappaError(): number {
    return this.joins.reduce((worst, join) => Math.max(worst, Math.abs(join.d_kappa)), 0);
  }

  get maxCorner(): number {
    return this.joins.reduce((worst, join) => Math.max(worst, Math.abs(join.corner)), 0);
  }

  get cornerCount(): number {
    return this.joins.filter((join) => Math.abs(join.corner) >= 1e-12).length;
  }
}

// ---------------------------------------------------------------------------
// the backend: a clothoid is an integral
// ---------------------------------------------------------------------------

/**
 * cos and sin of the tangent angle, integrated from 0 to `s`, by adaptive
 * Simpson. The tangent angle at u is `t0 + k0 u + kd u^2 / 2`.
 */
function integrate(s: number, t0: number, k0: number, kd: number): Point {
  const angle = (u: number): number => t0 + k0 * u + (0.5 * kd * u * u);
  if (Math.abs(s) < 1e-15) return [0, 0];

  const simpson = (a: number, b: number, fa: number, fb: number, fm: number): number =>
    ((b - a) / 6) * (fa + 4 * fm + fb);

  // integrate both components together so one pass of refinement serves both
  const rec = (
    a: number,
    b: number,
    fa: number,
    fb: number,
    ga: number,
    gb: number,
    wholeF: number,
    wholeG: number,
    depth: number,
  ): Point => {
    const m = (a + b) / 2;
    const lm = (a + m) / 2;
    const rm = (m + b) / 2;
    const fm = Math.cos(angle(m));
    const gm = Math.sin(angle(m));
    const flm = Math.cos(angle(lm));
    const glm = Math.sin(angle(lm));
    const frm = Math.cos(angle(rm));
    const grm = Math.sin(angle(rm));
    const leftF = simpson(a, m, fa, fm, flm);
    const leftG = simpson(a, m, ga, gm, glm);
    const rightF = simpson(m, b, fm, fb, frm);
    const rightG = simpson(m, b, gm, gb, grm);
    const f = leftF + rightF;
    const g = leftG + rightG;
    if (depth <= 0 || (Math.abs(f - wholeF) <= 1e-14 && Math.abs(g - wholeG) <= 1e-14)) {
      return [f, g];
    }
    const left = rec(a, m, fa, fm, ga, gm, leftF, leftG, depth - 1);
    const right = rec(m, b, fm, fb, gm, gb, rightF, rightG, depth - 1);
    return [left[0] + right[0], left[1] + right[1]];
  };

  const mid = s / 2;
  const fa = 1;
  const fb = Math.cos(angle(s));
  const ga = 0;
  const gb = Math.sin(angle(s));
  const fm = Math.cos(angle(mid));
  const gm = Math.sin(angle(mid));
  return rec(0, s, fa, fb, ga, gb, simpson(0, s, fa, fb, fm), simpson(0, s, ga, gb, gm), 40);
}

type ResolvedSegment = { k0: number; kd: number; length: number; corner: number };

/**
 * The Fresnel backend: each segment integrated from its own start, then placed
 * by the pose the engine carried to it. This is the copy of the geometry the
 * compiled library otherwise owns, which is why the tests measure it against the
 * integral and against the Python chains.
 */
class FresnelBackend implements CurveBackend {
  readonly length: number;
  private readonly starts: { s: number; x: number; y: number; t: number; k0: number; kd: number; length: number }[] = [];

  constructor(segments: ResolvedSegment[], anchor: { x: number; y: number; angle: number }) {
    let sBase = 0;
    let poseX = anchor.x;
    let poseY = anchor.y;
    let poseT = anchor.angle;
    for (const segment of segments) {
      const t0 = poseT + segment.corner;
      this.starts.push({
        s: sBase,
        x: poseX,
        y: poseY,
        t: t0,
        k0: segment.k0,
        kd: segment.kd,
        length: segment.length,
      });
      const [dx, dy] = integrate(segment.length, t0, segment.k0, segment.kd);
      poseX += dx;
      poseY += dy;
      poseT = t0 + segment.k0 * segment.length + 0.5 * segment.kd * segment.length ** 2;
      sBase += segment.length;
    }
    this.length = sBase;
  }

  point(s: number): Point {
    const seg = this.segmentAt(s);
    const local = s - seg.s;
    const [dx, dy] = integrate(local, seg.t, seg.k0, seg.kd);
    return [seg.x + dx, seg.y + dy];
  }

  tangent(s: number): number {
    const seg = this.segmentAt(s);
    const local = s - seg.s;
    return seg.t + seg.k0 * local + 0.5 * seg.kd * local * local;
  }

  kappa(s: number): number {
    const seg = this.segmentAt(s);
    return seg.k0 + seg.kd * (s - seg.s);
  }

  bounds(): [number, number, number, number] {
    const n = Math.max(64, Math.ceil(this.length) * 2);
    let minX = Number.POSITIVE_INFINITY;
    let minY = Number.POSITIVE_INFINITY;
    let maxX = Number.NEGATIVE_INFINITY;
    let maxY = Number.NEGATIVE_INFINITY;
    for (let i = 0; i <= n; i += 1) {
      const [x, y] = this.point((this.length * i) / n);
      minX = Math.min(minX, x);
      minY = Math.min(minY, y);
      maxX = Math.max(maxX, x);
      maxY = Math.max(maxY, y);
    }
    return [minX, minY, maxX, maxY];
  }

  private segmentAt(s: number): { s: number; x: number; y: number; t: number; k0: number; kd: number; length: number } {
    const clamped = Math.min(Math.max(s, 0), this.length);
    // at a join the later segment answers, which is what the Python backend
    // does: the tangent after a corner, not the one before it
    for (const segment of this.starts) {
      if (clamped < segment.s + segment.length) return segment;
    }
    return this.starts[this.starts.length - 1];
  }
}

/** Resolve the design, then hand the geometry to the backend. */
export function build(design: DesignLike): Chain {
  const anchorIn = design.anchor ?? {};
  const x = Number(anchorIn.x ?? 0);
  const y = Number(anchorIn.y ?? 0);
  const tAnchor = Number(anchorIn.angle ?? 0);

  let t = tAnchor;
  let k = 0;
  let sBase = 0;
  const resolved: ResolvedSegment[] = [];
  const placed: Placed[] = [];
  const joins: Join[] = [];

  design.segments.forEach((segment, i) => {
    const corner = i > 0 ? Number(segment.corner ?? 0) : 0;
    t += corner;
    const k0 = segment.kappa0 === null || segment.kappa0 === undefined ? k : Number(segment.kappa0);
    if (i > 0) {
      joins.push({
        at: sBase,
        between: [i - 1, i],
        d_kappa: k0 - k,
        corner,
        inherited: segment.kappa0 === null || segment.kappa0 === undefined,
      });
    }
    resolved.push({ k0, kd: segment.kd, length: segment.length, corner });
    const piece = new Placed(i, sBase, segment.length, k0, segment.kd, t);
    placed.push(piece);
    k = k0 + segment.kd * segment.length;
    t = piece.tangent(segment.length);
    sBase += segment.length;
  });

  const curve = new FresnelBackend(resolved, { x, y, angle: tAnchor });
  return new Chain(curve, placed, design, joins, "fresnel");
}

/** The numbers that decide whether the drawing is what the design asked for. */
export function report(chain: Chain): {
  segments: number;
  length: number;
  join_g2: boolean;
  join_kappa_error_max: number;
  corner_count: number;
  corner_max: number;
  min_radius: number;
  min_radius_at: number;
  bounds: [number, number, number, number];
  backend: string;
} {
  const [rMin, rAt] = chain.minRadius();
  return {
    segments: chain.segments.length,
    length: chain.length,
    join_g2: chain.g2,
    join_kappa_error_max: chain.maxJoinKappaError,
    corner_count: chain.cornerCount,
    corner_max: chain.maxCorner,
    min_radius: rMin,
    min_radius_at: rAt,
    bounds: chain.bounds(),
    backend: chain.backend,
  };
}
