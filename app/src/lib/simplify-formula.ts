/**
 * app/src/lib/simplify-formula.ts — the card's formula, written smaller.
 *
 * Two operations, both display-only; the exact fraction formula stays in the export's JSON:
 *
 *   [simplify c]  one scalar × integers when the common denominator is modest (exact),
 *                 decimals otherwise;
 *   [simplify f]  the formula refactored: terms are dropped only while the drawn curve
 *                 stays within 5% of its short side, in exact fractions. The caller draws
 *                 that formula's curve in red behind the black original.
 *
 * The operator, 2026-12-09: "simplify f should actually simplify the formula, not make it
 * decimal. the refactored formula can be in red behind the black line. some error is fine."
 */

export interface Term {
  coef: number;
  power: number;
}

export interface Simplified {
  text: string;
  kept: number;
  total: number;
  /** the terms the text is made of, for drawing and measuring */
  terms: Term[];
  /** true for the exact scalar form and the exact refactor */
  exact?: boolean;
  /** the scalar's denominator, when [simplify c] used the exact form */
  scalar?: string;
}

const SUP = "⁰¹²³⁴⁵⁶⁷⁸⁹";
const superscript = (n: number): string => (n === 0 ? "" : n === 1 ? "t" : `t${[...String(n)].map((d) => SUP[Number(d)]).join("")}`);

/** split `x(t) = …` into a monomial sum; null when the formula is a ratio, an integral, etc. */
export function parseMonomial(text: string): Term[] | null {
  if (!text) return null;
  const raw = text.trim().replace(/^[xy]\s*(?:\(\s*t\s*\))?\s*=\s*/, "");
  if (/[()=∫Σ]|cos|sin|\bw\b|\bu\b|[ₖ]/.test(raw)) return null;
  // the cards once printed "+ -12t"; the two signs are one minus
  const s = raw.replace(/[−–]/g, "-").replace(/\s+/g, "").replace(/\+-/g, "-");
  if (!s) return null;
  const terms: Term[] = [];
  for (const chunk of s.split(/(?=[+-])/).filter(Boolean)) {
    const sign = chunk.startsWith("-") ? -1 : 1;
    const body = chunk.replace(/^[+-]/, "");
    const m = /^(\d+(?:\/\d+)?|\d*\.\d+)?(?:·|\*)?(t(?:\^(\d+)|([⁰¹²³⁴⁵⁶⁷⁸⁹]+))?)?$/.exec(body);
    if (!m || body === "") return null;
    const [, coefText, tText, caret, sup] = m;
    if (coefText === undefined && tText === undefined) return null;
    let coef = 1;
    if (coefText) {
      coef = coefText.includes("/") ? Number(coefText.split("/")[0]) / Number(coefText.split("/")[1]) : Number(coefText);
      if (!Number.isFinite(coef)) return null;
    }
    let power = 0;
    if (tText) {
      if (caret) power = Number(caret);
      else if (sup) power = Number([...sup].map((c) => SUP.indexOf(c)).join(""));
      else power = 1;
      if (!Number.isFinite(power)) return null;
    }
    terms.push({ coef: sign * coef, power });
  }
  return terms.length ? terms : null;
}

const numberText = (v: number, digits: number): string => String(Number(Math.abs(v).toFixed(digits)));

/** render numeric terms in the card's style: unicode minus, " + ", superscript powers */
export function renderMonomial(terms: Term[], digits = 3): string {
  let out = "";
  terms.forEach((term, i) => {
    const body = `${Math.abs(term.coef) === 1 && term.power > 0 ? "" : numberText(term.coef, digits)}${superscript(term.power)}`;
    if (i === 0) out += (term.coef < 0 ? "−" : "") + body;
    else out += (term.coef < 0 ? " − " : " + ") + body;
  });
  return out || "0";
}

/** [simplify c] fallback: every term kept, coefficients as decimals */
export function simplifyCoefficients(text: string, digits = 3): Simplified | null {
  const terms = parseMonomial(text)?.filter((t) => t.coef !== 0);
  if (!terms || !terms.length) return null;
  return { text: renderMonomial(terms, digits), kept: terms.length, total: terms.length, terms };
}

// ---------------------------------------------------------------- exact fractions

export interface ExactTerm {
  n: bigint;
  d: bigint;
  power: number;
}

const bigGcd = (a: bigint, b: bigint): bigint => (b ? bigGcd(b, a % b) : a < 0n ? -a : a);
const bigLcm = (a: bigint, b: bigint): bigint => (a / bigGcd(a, b)) * b;
const reduce = (n: bigint, d: bigint): [bigint, bigint] => {
  const g = bigGcd(n, d);
  return [n / g, d / g];
};

/** exact rational monomial; a decimal coefficient returns null, because a decimal is a sample */
export function parseMonomialExact(text: string): ExactTerm[] | null {
  if (!text) return null;
  const raw = text.trim().replace(/^[xy]\s*(?:\(\s*t\s*\))?\s*=\s*/, "");
  if (/[()=∫Σ.]|cos|sin|\bw\b|\bu\b|[ₖ]/.test(raw)) return null;
  const s = raw.replace(/[−–]/g, "-").replace(/\s+/g, "").replace(/\+-/g, "-");
  if (!s) return null;
  const out: ExactTerm[] = [];
  for (const chunk of s.split(/(?=[+-])/).filter(Boolean)) {
    const sign = chunk.startsWith("-") ? -1n : 1n;
    const body = chunk.replace(/^[+-]/, "");
    const m = /^(\d+(?:\/\d+)?)?(?:·|\*)?(t(?:\^(\d+)|([⁰¹²³⁴⁵⁶⁷⁸⁹]+))?)?$/.exec(body);
    if (!m || body === "") return null;
    const [, coefText, tText, caret, sup] = m;
    if (coefText === undefined && tText === undefined) return null;
    let n = 1n;
    let d = 1n;
    if (coefText) {
      const [a, b] = coefText.split("/");
      n = BigInt(a);
      d = b ? BigInt(b) : 1n;
    }
    let power = 0;
    if (tText) {
      if (caret) power = Number(caret);
      else if (sup) power = Number([...sup].map((c) => SUP.indexOf(c)).join(""));
      else power = 1;
    }
    out.push({ n: sign * n, d, power });
  }
  return out.length ? out : null;
}

export function renderExactTerms(terms: ExactTerm[]): string {
  let out = "";
  terms.forEach((term, i) => {
    const [n, d] = reduce(term.n < 0n ? -term.n : term.n, term.d);
    const pow = superscript(term.power);
    const body = `${d === 1n && n === 1n && term.power > 0 ? "" : d === 1n ? n.toString() : `${n}/${d}`}${pow}`;
    if (i === 0) out += (term.n < 0n ? "−" : "") + body;
    else out += (term.n < 0n ? " − " : " + ") + body;
  });
  return out || "0";
}

/**
 * [simplify c]: one scalar times integer coefficients — exact. Used only when the scalar
 * is modest; 1/126,000 with terms in the millions is not simpler than the fractions.
 */
export function simplifyScalar(text: string, maxDenominator = 1000n, maxInteger = 5000n, digits = 3): Simplified | null {
  const exact = parseMonomialExact(text);
  if (!exact) return null;
  const terms = exact.filter((t) => t.n !== 0n);
  if (!terms.length) return null;
  const L = terms.reduce((acc, t) => bigLcm(acc, t.d), 1n);
  if (L <= 1n || L > maxDenominator) return null;
  const integers = terms.map((t) => ({ n: t.n * (L / t.d), d: 1n, power: t.power }));
  const maxInt = integers.reduce((m, t) => {
    const a = t.n < 0n ? -t.n : t.n;
    return a > m ? a : m;
  }, 0n);
  if (maxInt > maxInteger) return null;
  const numeric: Term[] = integers.map((t) => ({ coef: Number(t.n), power: t.power }));
  return {
    text: `1/${L} · (${renderMonomial(numeric, digits)})`,
    kept: terms.length,
    total: terms.length,
    terms: numeric,
    exact: true,
    scalar: L.toString(),
  };
}

/**
 * [simplify f]: drop terms only while the curve stays inside an allowance, in exact fractions.
 * Coefficient size is not a safe guide: on the fourth-power family a term at 1% of the largest
 * moves the curve by hundreds of thousands of percent through cancellation. The default
 * allowance is 5% of the short side ("some error is fine").
 */
export interface Refactor {
  x: ExactTerm[];
  y: ExactTerm[];
  /** the largest movement at the end, in model units */
  cost: number;
  dropped: number;
  total: number;
}

export function refactorByError(
  xTerms: ExactTerm[],
  yTerms: ExactTerm[],
  domain: [number, number],
  size: number,
  tolerance = 0.05,
  samples = 300,
): Refactor | null {
  if (!(size > 0)) return null;
  const val = (t: ExactTerm): number => Number(t.n) / Number(t.d);
  const x0 = xTerms.filter((t) => t.n !== 0n);
  const y0 = yTerms.filter((t) => t.n !== 0n);
  if (!x0.length || !y0.length) return null;
  const at = (terms: ExactTerm[], t: number): number => terms.reduce((s, k) => s + val(k) * Math.pow(t, k.power), 0);
  const ts = Array.from({ length: samples + 1 }, (_, i) => domain[0] + ((domain[1] - domain[0]) * i) / samples);
  const costOf = (kx: ExactTerm[], ky: ExactTerm[]): number => {
    let worst = 0;
    for (const t of ts) {
      const dx = at(x0, t) - at(kx, t);
      const dy = at(y0, t) - at(ky, t);
      worst = Math.max(worst, Math.hypot(dx, dy));
    }
    return worst;
  };
  let keepX = [...x0];
  let keepY = [...y0];
  let current = 0;
  while (keepX.length + keepY.length > 2) {
    let best: { axis: "x" | "y"; index: number; cost: number } | null = null;
    for (const axis of ["x", "y"] as const) {
      const list = axis === "x" ? keepX : keepY;
      for (let i = 0; i < list.length; i++) {
        const next = list.filter((_, k) => k !== i);
        const cost = axis === "x" ? costOf(next, keepY) : costOf(keepX, next);
        if (!best || cost < best.cost) best = { axis, index: i, cost };
      }
    }
    if (!best || best.cost > tolerance * size) break;
    if (best.axis === "x") keepX = keepX.filter((_, k) => k !== best!.index);
    else keepY = keepY.filter((_, k) => k !== best!.index);
    current = best.cost;
  }
  const total = x0.length + y0.length;
  const kept = keepX.length + keepY.length;
  if (kept === total) return null; // nothing could be dropped inside the allowance
  return { x: keepX, y: keepY, cost: current, dropped: total - kept, total };
}
