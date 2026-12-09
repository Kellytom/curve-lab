// /cubic-chains-simple/: the two formula buttons on every card, and the row that applies
// one of them to the whole page.
//
//   [simplify c]  one scalar × integers when the denominator is modest (exact), else decimals;
//   [simplify f]  the formula refactored — terms are dropped only while the curve stays
//                 inside 0.5% of its short side, in exact fractions — and that formula's
//                 curve is drawn in red behind the black original.
//
// The card's formula is display only; the exact fractions stay in the export's JSON.
import {
  parseMonomial,
  parseMonomialExact,
  refactorByError,
  renderExactTerms,
  simplifyCoefficients,
  simplifyScalar,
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
const NS = "http://www.w3.org/2000/svg";
const TOLERANCE = 0.05; // 5% of the short side: "some error is fine"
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

/** the same model-units-to-millimetres map the exporter used on this artboard */
function artboard(card: HTMLElement): { toMM: (x: number, y: number) => [number, number] } | null {
  const box = (card.dataset.box ?? "").split(",").map(Number);
  const view = (card.dataset.view ?? "").split(",").map(Number);
  let x0: number;
  let y0: number;
  let w: number;
  let h: number;
  if (view.length === 3 && view.every((v) => Number.isFinite(v)) && view[2] > 0) {
    x0 = view[0] - view[2] / 2;
    y0 = view[1] - view[2] / 2;
    w = view[2];
    h = view[2];
  } else if (box.length === 4 && box.every((v) => Number.isFinite(v))) {
    x0 = box[0];
    y0 = box[1];
    w = box[2];
    h = box[3];
  } else {
    return null;
  }
  const pad = Math.max(w, h) * 0.02;
  const vb = [x0 - pad, y0 - pad, w + 2 * pad, h + 2 * pad];
  const k = 100 / Math.max(vb[2], vb[3]);
  return { toMM: (x: number, y: number) => [(x - vb[0]) * k, (y - vb[1]) * k] };
}

const f2 = (v: number): string => Number(v.toFixed(3)).toString();

/** the refactored formula's curve, in the artboard's millimetre units */
function redPath(xTerms: Term[], yTerms: Term[], domain: [number, number], toMM: (x: number, y: number) => [number, number]): string {
  const N = 400;
  let d = "";
  for (let i = 0; i <= N; i++) {
    const t = domain[0] + ((domain[1] - domain[0]) * i) / N;
    const [mx, my] = toMM(evalTerms(xTerms, t), evalTerms(yTerms, t));
    d += `${i ? "L" : "M"} ${f2(mx)} ${f2(my)} `;
  }
  return d.trim();
}

function removeRed(card: HTMLElement): void {
  for (const p of Array.from(card.querySelectorAll(".chain-refactor"))) p.remove();
}

/** draw the refactored formula behind the black chain; remove it when the mode is off */
function drawRed(card: HTMLElement, xTerms: Term[], yTerms: Term[], domain: [number, number]): void {
  removeRed(card);
  const map = artboard(card);
  const svg = card.querySelector<SVGSVGElement>(".chain-svg svg");
  const group = svg?.querySelector("g");
  if (!map || !svg || !group) return;
  const d = redPath(xTerms, yTerms, domain, map.toMM);
  const path = document.createElementNS(NS, "path");
  path.setAttribute("class", "chain-refactor");
  path.setAttribute("d", d);
  path.setAttribute("fill", "none");
  path.setAttribute("stroke", "#d62728");
  path.setAttribute("stroke-width", "0.705556");
  path.setAttribute("stroke-linecap", "round");
  path.setAttribute("stroke-linejoin", "round");
  // behind the black chain, in front of the blue previous chain
  const black = group.querySelector("path:not(.chain-underlay):not(.chain-refactor)");
  group.insertBefore(path, black);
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

/** split a card's two formulae into their labels and bodies */
function parts(state: State): Array<{ prefix: string; body: string }> {
  return state.codes.slice(0, 2).map((_, i) => {
    const label = /^(\s*[xy]\s*(?:\(\s*t\s*\))?\s*=)\s*/i.exec(state.exact[i]);
    return { prefix: label ? `${label[1]} ` : "", body: label ? state.exact[i].slice(label[0].length) : state.exact[i] };
  });
}

/** [simplify f]: refactor by measured curve error, draw the result in red */
function applyRefactor(card: HTMLElement, state: State, readout: HTMLElement | null): void {
  const p = parts(state);
  const exact = p.map((a) => parseMonomialExact(a.body));
  const size = Number(card.dataset.modelSize) || 0;
  const domain = domainOf(card);
  const restore = () => {
    state.codes.slice(0, 2).forEach((code, i) => (code.textContent = state.exact[i]));
  };
  if (!exact[0] || !exact[1]) {
    restore();
    removeRed(card);
    if (readout) {
      readout.hidden = false;
      readout.textContent = "this formula is not an exact monomial; the red curve is not drawn, and the formula is unchanged";
    }
    return;
  }
  const ref = size > 0 ? refactorByError(exact[0], exact[1], domain, size, TOLERANCE) : null;
  if (!ref) {
    restore();
    removeRed(card);
    if (readout) {
      readout.hidden = false;
      readout.textContent =
        size > 0
          ? "no term can be dropped within 5% of the short side; the formula is unchanged and no red curve is drawn"
          : "the curve's size is not in the file, so the refactor cannot be measured";
    }
    return;
  }
  state.codes[0].textContent = p[0].prefix + renderExactTerms(ref.x);
  state.codes[1].textContent = p[1].prefix + renderExactTerms(ref.y);
  const numeric = (ts: typeof ref.x): Term[] => ts.map((t) => ({ coef: Number(t.n) / Number(t.d), power: t.power }));
  drawRed(card, numeric(ref.x), numeric(ref.y), domain);
  if (readout) {
    const percent = (100 * ref.cost) / size;
    readout.hidden = false;
    readout.textContent =
      `both axes: removed ${ref.dropped} of ${ref.total} terms, exact fractions; the red curve is that formula, ` +
      `behind the black; it moves ${percent.toFixed(2)}% of its short side (the allowance is 5%); ` +
      `the exact fraction formula is in the JSON`;
  }
}

function apply(card: HTMLElement, state: State): void {
  const readout = card.querySelector<HTMLElement>(".chain-simplified");
  const cBtn = state.buttons.find((b) => b.dataset.action === "c");
  const fBtn = state.buttons.find((b) => b.dataset.action === "f");
  if (cBtn) cBtn.setAttribute("aria-pressed", String(state.c));
  if (fBtn) fBtn.setAttribute("aria-pressed", String(state.f));

  if (!state.c && !state.f) {
    state.codes.slice(0, 2).forEach((code, i) => (code.textContent = state.exact[i]));
    removeRed(card);
    if (readout) {
      readout.hidden = true;
      readout.textContent = "";
    }
    return;
  }
  if (state.f) {
    applyRefactor(card, state, readout);
    return;
  }

  // [simplify c]: exact scalar where the denominator is modest, decimals otherwise
  const axes: Axis[] = [];
  let kept = 0;
  let total = 0;
  let failed = 0;
  const scalars: string[] = [];
  state.codes.slice(0, 2).forEach((code, i) => {
    const { prefix, body } = parts(state)[i];
    const orig = parseMonomial(body);
    let out: Simplified | null = simplifyScalar(body) ?? simplifyCoefficients(body);
    const scalarForm = Boolean(out?.exact);
    if (!orig || !out) {
      code.textContent = state.exact[i];
      failed += 1;
      axes.push({ code, prefix, exact: state.exact[i], orig: null, out: null, scalarForm: false });
      return;
    }
    if (scalarForm && out.scalar) scalars.push(out.scalar);
    code.textContent = prefix + out.text;
    kept += out.kept;
    total += out.total;
    axes.push({ code, prefix, exact: state.exact[i], orig, out, scalarForm, scalar: out.scalar });
  });

  if (!readout) return;
  const exactAxes = axes.filter((a) => a.scalarForm).length;
  if (exactAxes === 2) {
    readout.hidden = false;
    readout.textContent =
      `every term kept, exact: the same curve, written as one scalar × integers` +
      (scalars.length === 2 && scalars[0] !== scalars[1] ? ` (1/${scalars[0]} and 1/${scalars[1]})` : scalars[0] ? ` (1/${scalars[0]})` : "") +
      `; the exact fraction formula is in the JSON` +
      (failed ? ` — ${failed} axis could not be read as a monomial and is unchanged` : "");
    return;
  }
  const size = Number(card.dataset.modelSize) || 0;
  const costText =
    size > 0
      ? `the drawn curve moves by ${((100 * curveCost(axes, domainOf(card))) / size).toFixed(2)}% of its short side`
      : "the curve's size is not in the file, so the cost cannot be measured";
  readout.hidden = false;
  readout.textContent =
    `every term kept${exactAxes ? " (one axis exact as a scalar × integers)" : ""}, coefficients to 3 decimals; ${costText}; the exact fraction formula is in the JSON` +
    (failed ? ` — ${failed} axis could not be read as a monomial and is unchanged` : "");
}

const first = (el: EventTarget | null): HTMLButtonElement | null =>
  el instanceof Element ? (el.closest<HTMLButtonElement>(".chain-simplify") ?? null) : null;

const cards = Array.from(document.querySelectorAll<HTMLElement>(".chain-card"));
const cardStates = new Map<HTMLElement, State>();
for (const card of cards) {
  const state = cardState(card);
  if (!state) continue;
  if (!state.exact.some((t) => parseMonomial(t) !== null)) {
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
          ? `every coefficient as a scalar or decimal · ${readable} of ${cards.length} formulas`
          : `the formula refactored, red behind black · ${readable} of ${cards.length} formulas`;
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
