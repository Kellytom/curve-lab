/**
 * app/src/scripts/vine-theory.ts — wiring for the theory section on /vine/.
 *
 * The exact maths lives in app/src/lib/vine-dynamics.ts. This file only reads
 * the select controls and paints the readouts and the selected potential.
 */

import {
  BIFURCATION_PRESETS,
  CATASTROPHE_PRESETS,
  CHAOS_R_PRESETS,
  CUSP_PATH_PRESETS,
  bifurcationText,
  catastropheText,
  chaosText,
  cuspText,
  potentialSvg,
} from "../lib/vine-dynamics.ts";

const $ = <T extends Element>(id: string): T | null => document.getElementById(id) as unknown as T | null;

function markActive(selector: string, attribute: string, value: string): void {
  for (const node of document.querySelectorAll<Element>(selector)) {
    const active = node.getAttribute(attribute) === value;
    node.setAttribute("data-active", active ? "true" : "false");
    const circle = node.querySelector("circle");
    if (circle) circle.setAttribute("fill", active ? "#b0842a" : "#9b8a6b");
    const path = node.querySelector("path");
    if (path) {
      path.setAttribute("stroke-width", active ? "3" : "1.6");
      path.setAttribute("opacity", active ? "1" : "0.55");
    }
  }
}

export function initVineTheory(): void {
  const bifSelect = $<HTMLSelectElement>("vine-bif-lambda");
  const bifReadout = $<HTMLParagraphElement>("vine-bif-readout");
  if (bifSelect && bifReadout) {
    const update = (): void => {
      const preset = BIFURCATION_PRESETS.find((row) => row.id === bifSelect.value) ?? BIFURCATION_PRESETS[0];
      bifReadout.textContent = bifurcationText(preset.lambda);
      markActive("[data-bif-preset]", "data-bif-preset", preset.id);
    };
    bifSelect.addEventListener("change", update);
    update();
  }

  const cuspSelect = $<HTMLSelectElement>("vine-cusp-path");
  const cuspReadout = $<HTMLParagraphElement>("vine-cusp-readout");
  if (cuspSelect && cuspReadout) {
    const update = (): void => {
      const preset = CUSP_PATH_PRESETS.find((row) => row.id === cuspSelect.value) ?? CUSP_PATH_PRESETS[0];
      cuspReadout.textContent = cuspText(preset);
      markActive("[data-cusp-preset]", "data-cusp-preset", preset.id);
    };
    cuspSelect.addEventListener("change", update);
    update();
  }

  const chaosSelect = $<HTMLSelectElement>("vine-chaos-r");
  const chaosReadout = $<HTMLParagraphElement>("vine-chaos-readout");
  if (chaosSelect && chaosReadout) {
    const update = (): void => {
      const preset = CHAOS_R_PRESETS.find((row) => row.id === chaosSelect.value) ?? CHAOS_R_PRESETS[0];
      chaosReadout.textContent = chaosText(preset.r);
    };
    chaosSelect.addEventListener("change", update);
    update();
  }

  const catSelect = $<HTMLSelectElement>("vine-cat-preset");
  const catReadout = $<HTMLParagraphElement>("vine-cat-readout");
  const catPotential = $<HTMLDivElement>("vine-cat-potential");
  if (catSelect && catReadout && catPotential) {
    const update = (): void => {
      const preset = CATASTROPHE_PRESETS.find((row) => row.id === catSelect.value) ?? CATASTROPHE_PRESETS[0];
      catReadout.textContent = catastropheText(preset);
      catPotential.innerHTML = potentialSvg(preset.a, preset.b, preset.roots);
      markActive("[data-cat-preset]", "data-cat-preset", preset.id);
    };
    catSelect.addEventListener("change", update);
    update();
  }
}
