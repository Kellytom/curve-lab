/**
 * app/src/lib/simplify-formula.ts — the card's formula in readable numbers.
 *
 * The operator, 2026-12-09: "we need to get control of some of these numbers... way too
 * big", pointing at `x(t) = −363/25t + 2178/25t² − 3146/15t³ …` for c-0002 euler-hook
 * (also Figs 29, 32, 49). Two buttons:
 *
 *   simplify c — the coefficients as decimals, every term kept;
 *   simplify f — the smallest terms dropped as well, with the count stated.
 *
 * This changes the DISPLAY only. The exact fraction formula stays in the export's JSON and
 * in the card's own data; nothing here is written back.
 */

export interface Term {
  /** the coefficient, as a number (the exact text is lost here on purpose) */
  coef: number;
  power: number;
}

export interface Simplified {
  text: string;
  kept: number;
  total: number;
  /** the terms the simplified text is made of, for measuring what the change costs */
  terms: Term[];
  /** for [simplify f]: the largest dropped term as a share of the largest term kept or dropped */
  largestDroppedShare?: number;
  /** for [simplify c]: the exact form is one scalar times integers; no term changed */
  exact?: boolean;
  /** the scalar's denominator, when the exact form was used */
  scalar?: string;
}

const SUP = "⁰¹²³⁴⁵⁶⁷⁸⁹";

const superscript = (n: number): string => (n === 0 ? "" : n === 1 ? "t" : `t${[...String(n)].map((d) => SUP[Number(d)]).join("")}`);

/**
 * Read a monomial sum written the way the cards print it — unicode minus,
 * superscripts, `a/b t^n`, no multiplication sign. Anything else (a ratio, an
 * integral, an even-odd form) returns null: the buttons then say so rather than
 * printing a wrong simplification.
 */
export function parseMonomial(text: string): Term[] | null {
  if (!text) return null;
  // the card prints `x(t) = …` or `x = …`; the label is not part of the formula
  const raw = text.trim().replace(/^[xy]\s*(?:\(\s*t\s*\))?\s*=\s*/, "");
  if (/[()=∫Σ]|cos|sin|\bw\b|\bu\b|[ₖ]/.test(raw)) return null;
  // the cards have printed "+ -12t" in the past; the two signs are one minus
  const s = raw.replace(/[−–]/g, "-").replace(/\s+/g, "").replace(/\+-/g, "-");
  if (!s) return null;
  const chunks = s.split(/(?=[+-])/).filter(Boolean);
  const terms: Term[] = [];
  for (const chunk of chunks) {
    const sign = chunk.startsWith("-") ? -1 : 1;
    const body = chunk.replace(/^[+-]/, "");
    const match = /^(\d+(?:\/\d+)?|\d*\.\d+)?(?:·|\*)?(t(?:\^(\d+)|([⁰¹²³⁴⁵⁶⁷⁸⁹]+))?)?$/.exec(body);
    if (!match || body === "") return null;
    const [, coefText, tText, caret, sup] = match;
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

const numberText = (v: number, digits: number): string => {
  const rounded = Number(Math.abs(v).toFixed(digits));
  return String(rounded);
};

/** render terms in the card's own style: unicode minus, " + ", superscripts */
export function renderMonomial(terms: Term[], digits = 3): string {
  let out = "";
  terms.forEach((term, i) => {
    const body = `${Math.abs(term.coef) === 1 && term.power > 0 ? "" : numberText(term.coef, digits)}${superscript(term.power)}`;
    if (i === 0) out += (term.coef < 0 ? "−" : "") + body;
    else out += (term.coef < 0 ? " − " : " + ") + body;
  });
  return out || "0";
}

/** every term kept, coefficients as decimals */
export function simplifyCoefficients(text: string, digits = 3): Simplified | null {
  const terms = parseMonomial(text)?.filter((t) => t.coef !== 0);
  if (!terms || !terms.length) return null;
  return { text: renderMonomial(terms, digits), kept: terms.length, total: terms.length, terms };
}

/**
 * Drop the terms smaller than `share` of the largest, then show decimals.
 * The largest term is always kept, so a formula never simplifies to nothing.
 */
export function simplifyTerms(text: string, share = 0.01, digits = 3): Simplified | null {
  const parsed = parseMonomial(text)?.filter((t) => t.coef !== 0);
  if (!parsed || !parsed.length) return null;
  const max = Math.max(...parsed.map((t) => Math.abs(t.coef)));
  if (!(max > 0)) return null;
  const kept = parsed.filter((t) => Math.abs(t.coef) >= share * max);
  const dropped = parsed.filter((t) => Math.abs(t.coef) < share * max);
  if (!kept.length) kept.push(parsed.reduce((a, b) => (Math.abs(a.coef) >= Math.abs(b.coef) ? a : b)));
  return {
    text: renderMonomial(kept, digits),
    kept: kept.length,
    total: parsed.length,
    terms: kept,
    largestDroppedShare: dropped.length ? Math.max(...dropped.map((t) => Math.abs(t.coef))) / max : 0,
  };
}


// ---------------------------------------------------------------- the exact scalar form

interface ExactTerm {
  n: bigint;
  d: bigint;
  power: number;
}

const int = (v: string): bigint => BigInt(v);
const bigGcd = (a: bigint, b: bigint): bigint => (b ? bigGcd(b, a % b) : a < 0n ? -a : a);
const bigLcm = (a: bigint, b: bigint): bigint => (a / bigGcd(a, b)) * b;

/**
 * Read a monomial with exact rational coefficients. A decimal coefficient returns null:
 * a decimal is a sample of a fraction, and this form is about being exact.
 */
export function parseMonomialExact(text: string): ExactTerm[] | null {
  if (!text) return null;
  const raw = text.trim().replace(/^[xy]\s*(?:\(\s*t\s*\))?\s*=\s*/, "");
  if (/[()=∫Σ.]|cos|sin|\bw\b|\bu\b|[ₖ]/.test(raw)) return null;
  const s = raw.replace(/[−–]/g, "-").replace(/\s+/g, "").replace(/\+-/g, "-");
  const out: ExactTerm[] = [];
  for (const chunk of s.split(/(?=[+-])/).filter(Boolean)) {
    const sign = chunk.startsWith("-") ? -1n : 1n;
    const body = chunk.replace(/^[+-]/, "");
    const m = /^(\d+(?:\/\d+)?)?(?:·|\*)?(t(?:\^(\d+)|([⁰¹²³⁴⁵⁶⁷⁸⁹]+))?)?$/.exec(body);
    if (!m || body === "") return null;
    const [, coefText, tText, caret, sup] = m;
    let n = 1n;
    let d = 1n;
    if (coefText) {
      const [a, b] = coefText.split("/");
      n = int(a);
      d = b ? int(b) : 1n;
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

/**
 * Write the same curve as one scalar times integer coefficients — exact, no approximation.
 * Used only when the common denominator is modest: a scalar of 1/126,000 with terms in the
 * millions is not simpler, and the decimals are then the readable form.
 */
export function simplifyScalar(
  text: string,
  maxDenominator = 1000n,
  maxInteger = 5000n,
  digits = 3,
): Simplified | null {
  const exact = parseMonomialExact(text);
  if (!exact) return null;
  const terms = exact.filter((t) => t.n !== 0n);
  if (!terms.length) return null;
  const L = terms.reduce((acc, t) => bigLcm(acc, t.d), 1n);
  if (L <= 1n || L > maxDenominator) return null;
  const integers = terms.map((t) => ({ n: t.n * (L / t.d), d: 1n, power: t.power }));
  const maxInt = integers.reduce((m, t) => (t.n < 0n ? -t.n : t.n) > m ? (t.n < 0n ? -t.n : t.n) : m, 0n);
  if (maxInt > maxInteger) return null;
  const numeric: Term[] = integers.map((t) => ({ coef: Number(t.n), power: t.power }));
  const body = renderMonomial(numeric, digits);
  return {
    text: `1/${L} · (${body})`,
    kept: terms.length,
    total: terms.length,
    terms: numeric,
    exact: true,
    scalar: L.toString(),
  };
}
