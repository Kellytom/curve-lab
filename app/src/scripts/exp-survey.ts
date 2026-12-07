/**
 * exp-survey.ts — the working page behind /exp/.
 *
 * Renders the candidate curves as small figures, keeps the stars in
 * exp/starred.json through /api/exp-star, and lets a factor pair be added to
 * either coordinate so you can see what one more turn does. Nothing here is a
 * separate drawing: every figure is built from the roots in the card's own spec.
 */
import { curveFromRoots, figure } from "../lib/exp-family.ts";

interface Spec {
  uid: string;
  name: string;
  domain: [number, number];
  xRoots: number[];
  yRoots: number[];
  xT?: boolean;
  yT?: boolean;
  xLead?: number;
}

const grid = document.getElementById("sv-grid");
const configEl = document.getElementById("sv-candidates");

if (grid && configEl) {
  const base = JSON.parse(configEl.textContent || "[]") as Spec[];
  const items: Spec[] = [...base];
  const starred = new Set<string>();
  let counter = 0;

  const loadStars = async () => {
    try {
      const res = await fetch("/api/exp-star", { cache: "no-store" });
      if (!res.ok) return;
      const list = (await res.json()) as Spec[];
      for (const row of list) starred.add(row.uid);
    } catch {
      /* the page still works without the store; stars then live only in memory */
    }
  };

  const card = (spec: Spec): HTMLElement => {
    const curve = curveFromRoots(spec as never);
    const f = figure(curve, 320, 240, 26);
    const fig = document.createElement("figure");
    fig.className = "sv-card";
    if (spec.uid === selected.uid) fig.classList.add("picked");
    fig.dataset.uid = spec.uid;

    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 320 240");
    svg.setAttribute("role", "img");
    svg.setAttribute("aria-label", spec.name);
    const rect = document.createElementNS("http://www.w3.org/2000/svg", "rect");
    rect.setAttribute("width", "320");
    rect.setAttribute("height", "240");
    rect.setAttribute("fill", "#fffef9");
    rect.setAttribute("stroke", "#e6dccb");
    svg.append(rect);
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", f.path);
    path.setAttribute("fill", "none");
    path.setAttribute("stroke", "#2a2118");
    path.setAttribute("stroke-width", "1.6");
    svg.append(path);
    for (const d of f.dots) {
      const c = document.createElementNS("http://www.w3.org/2000/svg", "circle");
      c.setAttribute("cx", d.x.toFixed(1));
      c.setAttribute("cy", d.y.toFixed(1));
      c.setAttribute("r", "3");
      c.setAttribute("fill", "#b03030");
      svg.append(c);
    }
    fig.append(svg);

    fig.addEventListener("click", (event) => {
      if ((event.target as HTMLElement).closest(".sv-star")) return;
      selected = spec;
      if (selectedLabel) selectedLabel.textContent = spec.name;
      for (const other of grid!.querySelectorAll(".sv-card")) other.classList.toggle("picked", other === fig);
    });

    const cap = document.createElement("figcaption");
    const name = document.createElement("span");
    name.className = "sv-name";
    name.textContent = spec.name;
    const meta = document.createElement("span");
    meta.className = "sv-meta";
    meta.textContent = `${f.dots.length} crossings`;
    const star = document.createElement("button");
    star.type = "button";
    star.className = "sv-star";
    star.title = "star this curve";
    const paint = (on: boolean) => {
      star.textContent = on ? "★" : "☆";
      star.setAttribute("aria-pressed", String(on));
      star.classList.toggle("on", on);
    };
    paint(starred.has(spec.uid));
    star.addEventListener("click", async () => {
      const on = !star.classList.contains("on");
      paint(on);
      if (on) starred.add(spec.uid);
      else starred.delete(spec.uid);
      try {
        await fetch("/api/exp-star", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ item: spec, on }),
        });
      } catch {
        /* keep the choice in memory; the button still shows what you pressed */
      }
    });
    cap.append(name, meta, star);
    fig.append(cap);
    return fig;
  };

  const draw = () => grid.replaceChildren(...items.map(card));

  // one more factor pair, on either coordinate
  const side = document.getElementById("sv-side") as HTMLSelectElement | null;
  const root = document.getElementById("sv-root") as HTMLInputElement | null;
  const rootOut = document.getElementById("sv-root-out");
  const add = document.getElementById("sv-add");
  const lead = document.getElementById("sv-lead") as HTMLInputElement | null;
  const leadOut = document.getElementById("sv-lead-out");
  const counterEl = document.getElementById("sv-count");

  const seed = base.find((s) => s.uid === "pasted-base") ?? base[0];
  let selected: Spec = seed;
  const selectedLabel = document.getElementById("sv-selected");

  const updateLabel = () => {
    if (root && rootOut) rootOut.textContent = Number(root.value).toFixed(1);
  };
  root?.addEventListener("input", updateLabel);
  updateLabel();

  // the width dial rebuilds the selected card in place: a stretch, not a new curve
  const repaint = (spec: Spec) => {
    const old = grid.querySelector(`.sv-card[data-uid="${spec.uid}"]`);
    if (!old) return;
    old.replaceWith(card(spec));
  };

  lead?.addEventListener("input", () => {
    if (!lead) return;
    const v = Number(lead.value);
    if (leadOut) leadOut.textContent = `${v.toFixed(1)}×`;
    selected = { ...selected, xLead: v };
    const at = items.findIndex((s) => s.uid === selected.uid);
    if (at >= 0) items[at] = selected;
    repaint(selected);
  });

  add?.addEventListener("click", () => {
    if (!side || !root) return;
    const r = Number(root.value);
    counter += 1;
    const spec: Spec = {
      ...selected,
      uid: `cand-${counter}`,
      name: `${side.value === "x" ? "x" : "y"} + (t²−${(r * r).toFixed(2)})`,
      xRoots: side.value === "x" ? [...selected.xRoots, r].sort((a, b) => a - b) : selected.xRoots,
      yRoots: side.value === "y" ? [...selected.yRoots, r].sort((a, b) => a - b) : selected.yRoots,
    };
    items.unshift(spec);
    selected = spec;
    if (selectedLabel) selectedLabel.textContent = spec.name;
    draw();
    if (counterEl) counterEl.textContent = String(items.length);
  });

  if (counterEl) counterEl.textContent = String(items.length);
  if (selectedLabel) selectedLabel.textContent = selected.name;
  await loadStars();
  draw();
}
