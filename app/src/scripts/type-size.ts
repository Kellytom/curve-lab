/**
 * The type-size control: two buttons and a readout, in the site header on every page.
 *
 * The operator, 2026-11-30: "put a +- button in every astro css so wiwiwig what i want is
 * what i get: 1/2 margins and type that gets bigger or smaller depending on my needs".
 *
 * One number drives it: `--type-scale` on the root. `main` is zoomed by that factor and its
 * width, ceiling and inline padding are divided by it, so the type grows and the half-inch
 * margin stays exactly a half inch — the compensation is in app-shell.css, not here.
 * Stored per browser so the choice survives a reload. The steps are in
 * `lib/type-scale.ts`, which a unit test can reach.
 */

import { DEFAULT_SCALE, nextScale, normaliseScale } from "../lib/type-scale.ts";

const KEY = "curve-lab:type-scale";

const root = document.documentElement;

function read(): number {
  try {
    return normaliseScale(Number(localStorage.getItem(KEY)));
  } catch {
    return DEFAULT_SCALE;
  }
}

function apply(scale: number): void {
  root.style.setProperty("--type-scale", String(scale));
  for (const readout of document.querySelectorAll<HTMLElement>("[data-type-readout]")) {
    readout.textContent = `${Math.round(scale * 100)}%`;
  }
  try {
    localStorage.setItem(KEY, String(scale));
  } catch {
    // a browser that refuses storage still gets the size; it just will not remember it
  }
}

let scale = read();
apply(scale);

for (const button of document.querySelectorAll<HTMLButtonElement>("[data-type-step]")) {
  button.addEventListener("click", () => {
    scale = nextScale(scale, Number(button.dataset.typeStep) || 1);
    apply(scale);
  });
}

for (const button of document.querySelectorAll<HTMLButtonElement>("[data-type-reset]")) {
  button.addEventListener("click", () => {
    scale = DEFAULT_SCALE;
    apply(scale);
  });
}
