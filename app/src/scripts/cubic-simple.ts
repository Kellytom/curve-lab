// /cubic-chains-simple/: the two formula buttons on every card, and the row that applies
// one of them to the whole page.
//
//   [simplify c]  the coefficients as decimals, every term kept;
//   [simplify f]  the smallest terms dropped as well, with its measured cost.
//
// The card's formula is display only; the exact fractions stay in the export's JSON.
// The maths is app/src/lib/simplify-formula.ts, and this file wires the buttons.
import {
  parseMonomial,
  simplifyCoefficients,
  simplifyScalar,
  simplifyTerms,
  type Simplified,
  type Term,
} from "../lib/simplify-formula.ts";

type Mode = "none" | "c" | "f";

interface Axis {
  code: HTMLElement;
  prefix: string;
  exact: string;
  orig: Term[] | null;
  out: Simplified | null;
  /** [simplify c] produced the exact scalar form, not decimals */
  scalarForm: boolean;
  scalar?: string;
}

interface State {
  codes: HTMLElement[];
  exact: string[];
  c: boolean;
  f: boolean;
  buttons: HTMLButtonElement[];
}

const MODE_KEY = "cubic-simple-mode";
const states = new WeakMap<HTMLElement, State>();

function cardState(card: HTMLElement): State | null {
  const old = states.get(card);
  if (old) return old;
  const codes = Array.from(card.querySelectorAll<HTMLElement>(".chain-formula code"));
  if (codes.length < 2) return null;
  const buttons = Array.from(card.querySelectorAll<HTMLButtonElement>(".chain-simplify"));
  const state: State = {
    codes,
    exact: codes.slice(0, 2).map((c) => c.textContent ?? ""),
    c: false,
    f: false,
    buttons,
  };
  states.set(card, state);
  return state;
}

const evalTerms = (terms: Term[], t: number): number => {
  let s = 0;
  for (const term of terms) s += term.coef * Math.pow(t, term.power);
  return s;
};

/** the formula's parameter interval, from the box line the card prints; default [0,1] */
function domainOf(card: HTMLElement): [number, number] {
  const text = (card.querySelector(".chain-formula span")?.textContent ?? "").replace(/−/g, "-");
  const m = /[tT]\s*∈\s*\[\s*(-?[\d./]+)\s*,\s*(-?[\d./]+)/.exec(text);
  if (!m) return [0, 1];
  const num = (v: string) => (v.includes("/") ? Number(v.split("/")[0]) / Number(v.split("/")[1]) : Number(v));
  const lo = num(m[1]);
  const hi = num(m[2]);
  return hi > lo ? [lo, hi] : [0, 1];
}

/** how far the drawn curve moves, in model units, across both axes */
function curveCost(axes: Axis[], domain: [number, number]): number {
  let cost = 0;
  for (let i = 0; i <= 240; i++) {
    const t = domain[0] + ((domain[1] - domain[0]) * i) / 240;
    const dx = axes[0]?.orig && axes[0].out ? evalTerms(axes[0].orig, t) - evalTerms(axes[0].out.terms, t) : 0;
    const dy = axes[1]?.orig && axes[1].out ? evalTerms(axes[1].orig, t) - evalTerms(axes[1].out.terms, t) : 0;
    cost = Math.max(cost, Math.hypot(dx, dy));
  }
  return cost;
}

function apply(card: HTMLElement, state: State): void {
  const readout = card.querySelector<HTMLElement>(".chain-simplified");
  const cBtn = state.buttons.find((b) => b.dataset.action === "c");
  const fBtn = state.buttons.find((b) => b.dataset.action === "f");
  if (cBtn) cBtn.setAttribute("aria-pressed", String(state.c));
  if (fBtn) fBtn.setAttribute("aria-pressed", String(state.f));

  if (!state.c && !state.f) {
    state.codes.slice(0, 2).forEach((code, i) => (code.textContent = state.exact[i]));
    if (readout) {
      readout.hidden = true;
      readout.textContent = "";
    }
    return;
  }

  const axes: Axis[] = [];
  let kept = 0;
  let total = 0;
  let failed = 0;
  const scalars: string[] = [];
  state.codes.slice(0, 2).forEach((code, i) => {
    const exact = state.exact[i];
    // the card prints `x(t) = …`; the label is kept, the body is what is simplified
    const label = /^(\s*[xy]\s*(?:\(\s*t\s*\))?\s*=)\s*/i.exec(exact);
    const prefix = label ? `${label[1]} ` : "";
    const body = label ? exact.slice(label[0].length) : exact;
    const orig = parseMonomial(body);
    // [simplify c] first tries the exact scalar form; only a modest scalar is accepted.
    // [simplify f] always drops terms, so it is a decimal sketch by construction.
    let out: Simplified | null = state.f ? simplifyTerms(body) : simplifyScalar(body);
    const scalarForm = Boolean(out?.exact);
    if (!out) out = state.f ? simplifyTerms(body) : simplifyCoefficients(body);
    if (!orig || !out) {
      code.textContent = exact;
      failed += 1;
      axes.push({ code, prefix, exact, orig: null, out: null, scalarForm: false });
      return;
    }
    if (scalarForm && out.scalar) scalars.push(out.scalar);
    code.textContent = prefix + out.text;
    kept += out.kept;
    total += out.total;
    axes.push({ code, prefix, exact, orig, out, scalarForm, scalar: out.scalar });
  });

  if (!readout) return;
  const size = Number(card.dataset.modelSize) || 0;
  let costText = "";
  if (size > 0) {
    const percent = (100 * curveCost(axes, domainOf(card))) / size;
    costText = `the curve moves by ${percent.toFixed(2)}% of its short side`;
    if (state.f && percent >= 0.1) costText += " — a coarser curve, not the same one";
  } else {
    costText = "the curve's size is not in the file, so the cost cannot be measured";
  }
  const exactAxes = axes.filter((a) => a.scalarForm).length;
  if (!state.f && exactAxes === 2) {
    readout.hidden = false;
    readout.textContent =
      `every term kept, exact: the same curve, written as one scalar × integers` +
      (scalars.length === 2 && scalars[0] !== scalars[1] ? ` (1/${scalars[0]} and 1/${scalars[1]})` : scalars[0] ? ` (1/${scalars[0]})` : "") +
      `; the exact fraction formula is in the JSON` +
      (failed ? ` — ${failed} axis could not be read as a monomial and is unchanged` : "");
    return;
  }
  const what = state.f ? `both axes: kept ${kept} of ${total} terms` : "every term kept";
  readout.hidden = false;
  readout.textContent =
    `${what}${!state.f && exactAxes ? " (one axis exact as a scalar × integers)" : ""}, coefficients to 3 decimals; ${costText}; the exact fraction formula is in the JSON` +
    (failed ? ` — ${failed} axis could not be read as a monomial and is unchanged` : "");
}

const first = (el: EventTarget | null): HTMLButtonElement | null =>
  el instanceof Element ? (el.closest<HTMLButtonElement>(".chain-simplify") ?? null) : null;

const cards = Array.from(document.querySelectorAll<HTMLElement>(".chain-card"));
const cardStates = new Map<HTMLElement, State>();
for (const card of cards) {
  const state = cardState(card);
  if (!state) continue;
  if (!state.exact.some((t) => simplifyCoefficients(t) !== null)) {
    // an integral, a ratio or the even-odd form: no dead buttons on the card
    const group = state.buttons[0]?.closest<HTMLElement>(".chain-simplify-group");
    if (group) group.hidden = true;
    for (const button of state.buttons) {
      button.disabled = true;
      button.title = "this formula is a ratio or an integral, not a monomial; the exact text is in the JSON";
    }
    continue;
  }
  cardStates.set(card, state);
}

// ---------------------------------------------------------------- apply to the page

const allRow = document.getElementById("simple-all");
const allRead = document.getElementById("simple-all-read");
const allButtons = allRow ? Array.from(allRow.querySelectorAll<HTMLButtonElement>("[data-all]")) : [];

function applyAll(mode: Mode): void {
  for (const [card, state] of cardStates) {
    state.c = mode === "c";
    state.f = mode === "f";
    apply(card, state);
  }
  for (const button of allButtons) button.setAttribute("aria-pressed", String(button.dataset.all === mode));
  if (allRead) {
    const readable = cardStates.size;
    allRead.textContent =
      mode === "none"
        ? `the exact fractions · ${readable} of ${cards.length} formulas can be simplified`
        : mode === "c"
          ? `every coefficient as a decimal · ${readable} of ${cards.length} formulas`
          : `the small terms dropped · ${readable} of ${cards.length} formulas`;
  }
}

if (allButtons.length) {
  let saved: Mode = "none";
  try {
    const stored = localStorage.getItem(MODE_KEY);
    if (stored === "c" || stored === "f" || stored === "none") saved = stored;
  } catch {
    // a closed storage is not a failure: the page simply opens exact
  }
  applyAll(saved);
}

document.addEventListener("click", (event) => {
  const all = event.target instanceof Element ? event.target.closest<HTMLButtonElement>("[data-all]") : null;
  if (all) {
    const mode = all.dataset.all as Mode;
    applyAll(mode);
    try {
      localStorage.setItem(MODE_KEY, mode);
    } catch {
      // the choice simply does not outlive this visit
    }
    return;
  }
  const button = first(event.target);
  if (!button) return;
  const card = button.closest<HTMLElement>(".chain-card");
  if (!card) return;
  const state = cardStates.get(card);
  if (!state) return;
  const action = button.dataset.action;
  if (action === "c") state.c = !state.c;
  else if (action === "f") state.f = !state.f;
  else return;
  apply(card, state);
});
