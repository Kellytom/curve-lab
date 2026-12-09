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
