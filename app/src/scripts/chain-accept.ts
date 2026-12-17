// The [simple] button: accept the black degree+1 chain and hide the grey previous chain.
//
// The exporter writes the previous 0.1% chain behind the new one in 50% grey whenever the
// operator's rule (spans <= highest power + 1) moves the curve by 0.1% or more. Accepting is
// a view choice: both chains stay in the SVG and the JSON, so it is reversible and a reload
// keeps it. The list lives in localStorage; it is not a database record.

const KEY = "cubic-accepted-simple";

const load = (): Set<string> => {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return new Set(Array.isArray(raw) ? raw.filter((v): v is string => typeof v === "string") : []);
  } catch {
    return new Set();
  }
};

const save = (accepted: Set<string>): void => {
  try {
    localStorage.setItem(KEY, JSON.stringify([...accepted]));
  } catch {
    // a closed storage only costs the choice after a reload
  }
};

const setGrey = (card: Element, hidden: boolean): void => {
  for (const path of card.querySelectorAll<SVGElement>(".chain-underlay")) {
    path.style.display = hidden ? "none" : "";
  }
};

const accepted = load();

for (const card of Array.from(document.querySelectorAll<HTMLElement>(".chain-card"))) {
  const button = card.querySelector<HTMLButtonElement>(".chain-accept");
  if (!button) continue;
  const on = accepted.has(card.id);
  setGrey(card, on);
  button.setAttribute("aria-pressed", String(on));
}

document.addEventListener("click", (event) => {
  const button =
    event.target instanceof Element ? event.target.closest<HTMLButtonElement>(".chain-accept") : null;
  if (!button) return;
  const card = button.closest<HTMLElement>(".chain-card");
  if (!card) return;
  if (accepted.has(card.id)) {
    accepted.delete(card.id);
    setGrey(card, false);
    button.setAttribute("aria-pressed", "false");
  } else {
    accepted.add(card.id);
    setGrey(card, true);
    button.setAttribute("aria-pressed", "true");
  }
  save(accepted);
});

export {};
