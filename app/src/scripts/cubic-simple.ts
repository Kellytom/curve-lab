// /cubic-chains-simple/: the two formula buttons on every card.
//
//   [simplify c]  the coefficients as decimals, every term kept;
//   [simplify f]  the smallest terms dropped as well, with the count stated.
//
// The card's formula is display only; the exact fractions stay in the export's JSON.
// The maths is app/src/lib/simplify-formula.ts, and this file wires the buttons.
import { simplifyCoefficients, simplifyTerms } from "../lib/simplify-formula.ts";

interface State {
  /** the two code elements: x then y */
  codes: HTMLElement[];
  exact: string[];
  c: boolean;
  f: boolean;
  buttons: HTMLButtonElement[];
}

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

function apply(card: HTMLElement, state: State): void {
  const readout = card.querySelector<HTMLElement>(".chain-simplified");
  const cBtn = state.buttons.find((b) => b.dataset.action === "c");
  const fBtn = state.buttons.find((b) => b.dataset.action === "f");
  if (cBtn) cBtn.setAttribute("aria-pressed", String(state.c));
  if (fBtn) fBtn.setAttribute("aria-pressed", String(state.f));

  let kept = 0;
  let total = 0;
  let failed = 0;
  state.codes.slice(0, 2).forEach((code, i) => {
    const exact = state.exact[i];
    if (!state.c && !state.f) {
      code.textContent = exact;
      return;
    }
    // the card prints `x(t) = …`; the label is kept, the body is what is simplified
    const label = /^(\s*[xy]\s*(?:\(\s*t\s*\))?\s*=)\s*/i.exec(exact);
    const prefix = label ? `${label[1]} ` : "";
    const body = label ? exact.slice(label[0].length) : exact;
    const out = state.f ? simplifyTerms(body) : simplifyCoefficients(body);
    if (!out) {
      code.textContent = exact;
      failed += 1;
      return;
    }
    code.textContent = prefix + out.text;
    kept += out.kept;
    total += out.total;
  });

  if (!readout) return;
  if (!state.c && !state.f) {
    readout.hidden = true;
    readout.textContent = "";
    return;
  }
  const what = state.f
    ? `both axes: kept ${kept} of ${total} terms (under 1% of the largest dropped)`
    : "every term kept on both axes";
  readout.hidden = false;
  readout.textContent =
    `${what}, coefficients to 3 decimals; the exact fraction formula is in the JSON` +
    (failed ? ` — ${failed} axis could not be read as a monomial and is unchanged` : "");
}

const first = (el: EventTarget | null): HTMLButtonElement | null =>
  el instanceof Element ? (el.closest<HTMLButtonElement>(".chain-simplify") ?? null) : null;

document.addEventListener("click", (event) => {
  const button = first(event.target);
  if (!button) return;
  const card = button.closest<HTMLElement>(".chain-card");
  if (!card) return;
  const state = cardState(card);
  if (!state) return;
  const action = button.dataset.action;
  if (action === "c") state.c = !state.c;
  else if (action === "f") state.f = !state.f;
  else return;
  apply(card, state);
});

// a formula the parser cannot read keeps its exact text and says so on hover
for (const card of Array.from(document.querySelectorAll<HTMLElement>(".chain-card"))) {
  const state = cardState(card);
  if (!state) continue;
  const readable = state.exact.some((t) => simplifyCoefficients(t) !== null);
  if (!readable) {
    for (const button of state.buttons) {
      button.disabled = true;
      button.title = "this formula is a ratio or an integral, not a monomial; the exact text is in the JSON";
    }
  }
}
