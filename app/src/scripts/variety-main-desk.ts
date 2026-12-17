/**
 * app/src/scripts/variety-main-desk.ts — wiring for the main-curve
 * /variety-curves/ page: selecting a method shows that study's main curve at
 * 2 pt with its two 1 pt outlier sides, plus its formula and readout.
 * All maths and SVG writing live in app/src/lib/variety-studies.ts and
 * variety-outlier-svg.ts; this page script only swaps the rendered study.
 */

import { buildVarietyStudies } from "../lib/variety-studies.ts";

const studies = new Map(buildVarietyStudies().map((study) => [study.preset.id, study]));

const sideNote = (deltaPercent: number, intersections: number): string =>
  `main curve 2 pt · outlier sides 1 pt (±${deltaPercent.toFixed(1)}%) · ${
    intersections
      ? `flagged ${intersections} intersection${intersections === 1 ? "" : "s"}`
      : "no side/main intersections"
  }`;

const render = (): void => {
  const id = document.querySelector<HTMLSelectElement>("#variety-method")?.value ?? "method-profile";
  const study = studies.get(id);
  if (!study) return;
  const figure = document.querySelector<HTMLElement>("#variety-figure");
  const status = document.querySelector<HTMLElement>("#variety-status");
  const formula = document.querySelector<HTMLElement>("#variety-formula");
  const readout = document.querySelector<HTMLElement>("#variety-readout");
  const info = document.querySelector<HTMLElement>("#variety-method-info");
  if (figure) {
    figure.innerHTML = study.outlierSvg;
    figure.dataset.method = id;
    figure.dataset.studyUid = study.studyUid;
  }
  if (status) {
    status.textContent = `${study.preset.kind} · ${study.preset.name}`;
    status.dataset.method = id;
  }
  if (formula) formula.textContent = study.preset.formula;
  if (readout) {
    readout.textContent = `${study.outlierReadout} · ${sideNote(
      study.outlierDeltaPercent,
      study.outlierIntersections,
    )}`;
  }
  if (info) info.dataset.method = id;
};

document.querySelector<HTMLSelectElement>("#variety-method")?.addEventListener("change", render);
const initialFigure = document.querySelector<HTMLElement>("#variety-figure");
if (initialFigure) initialFigure.dataset.method = initialFigure.dataset.method ?? "method-profile";
