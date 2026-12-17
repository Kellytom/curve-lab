/**
 * app/src/scripts/variety-curves-desk.ts — wiring for /variety-curves/.
 *
 * Reads the four rational select values, builds the exact rational profile and
 * its fitted cubic Bézier drawing, and replaces the figure + readout. No rules
 * live here; the maths and SVG writing are in app/src/lib/variety-curves*.ts.
 */

import {
  DEFAULT_VARIETY_PARAMS,
  buildVarietyCurve,
  varietyReadout,
  type VarietyCurveParams,
} from "../lib/variety-curves.ts";
import { varietyCurveSvg } from "../lib/variety-curves-svg.ts";
import { buildArcVine, arcVineReadout, DEFAULT_FRAME } from "../lib/variety-arcs.ts";
import { smoothBezierFromArcs, smoothBezierReadout } from "../lib/variety-bezier-chain.ts";
import { buildVarietyStudies } from "../lib/variety-studies.ts";
import { q, type Qa } from "../lib/exact-rational.ts";

const studies = new Map(buildVarietyStudies().map((study) => [study.preset.id, study]));

const parseQa = (text: string): Qa => {
  const trimmed = text.trim();
  const [top, bottom] = trimmed.split("/");
  return q(BigInt(top), BigInt(bottom ?? "1"));
};

const paramsFromForm = (): VarietyCurveParams => {
  const rise = document.querySelector<HTMLSelectElement>("#variety-rise")?.value ?? "1200";
  const crest = document.querySelector<HTMLSelectElement>("#variety-crest")?.value ?? "8";
  const fall = document.querySelector<HTMLSelectElement>("#variety-fall")?.value ?? "-1200";
  const recovery = document.querySelector<HTMLSelectElement>("#variety-recovery")?.value ?? "400";
  return {
    ...DEFAULT_VARIETY_PARAMS,
    riseSlope: parseQa(rise),
    crestWeight: parseQa(crest),
    fallSlope: parseQa(fall),
    recoverySlope: parseQa(recovery),
  };
};

const frameFromForm = () => {
  const value = (id: string, fallback: number): number => {
    const input = document.querySelector<HTMLInputElement>(id);
    return input ? Number(input.value) : fallback;
  };
  const frame = {
    minX: value("#variety-frame-left", DEFAULT_FRAME.minX),
    maxX: value("#variety-frame-right", DEFAULT_FRAME.maxX),
    minZ: value("#variety-frame-bottom", DEFAULT_FRAME.minZ),
    maxZ: value("#variety-frame-top", DEFAULT_FRAME.maxZ),
  };
  const out = (id: string, v: number) => {
    const output = document.querySelector<HTMLElement>(id);
    if (output) output.textContent = `${v}`;
  };
  out("#variety-frame-left-out", frame.minX);
  out("#variety-frame-right-out", frame.maxX);
  out("#variety-frame-bottom-out", frame.minZ);
  out("#variety-frame-top-out", frame.maxZ);
  return frame;
};

const render = (): void => {
  const params = paramsFromForm();
  const curve = buildVarietyCurve(params);
  const arcs = buildArcVine(curve, { frame: frameFromForm() });
  const smooth = smoothBezierFromArcs(arcs, curve.fitted.scale);
  const figure = document.querySelector<HTMLElement>("#variety-figure");
  const status = document.querySelector<HTMLElement>("#variety-status");
  const info = document.querySelector<HTMLElement>("#variety-method-info");
  const formula = document.querySelector<HTMLElement>("#variety-formula");
  const readout = document.querySelector<HTMLElement>("#variety-readout");
  const method = document.querySelector<HTMLSelectElement>("#variety-method")?.value ?? "desk";
  const study = studies.get(method);
  if (study) {
    if (figure) {
      figure.innerHTML = study.vineSvg;
      figure.dataset.method = study.preset.id;
    }
    if (status) {
      status.textContent = `${study.preset.kind} · ${study.preset.name} — ${study.preset.caption}`;
      status.dataset.method = study.preset.id;
      delete status.dataset.fit;
    }
    if (formula) formula.textContent = study.preset.formula;
    if (readout) readout.textContent = study.preset.readout;
    if (info) {
      info.hidden = false;
      info.dataset.method = study.preset.id;
    }
    return;
  }
  if (figure) {
    figure.innerHTML = varietyCurveSvg(curve, arcs, smooth);
    figure.dataset.method = "desk";
  }
  if (status) {
    status.textContent = `${varietyReadout(curve)} · ${arcVineReadout(arcs)} · ${smoothBezierReadout(smooth)}`;
    status.dataset.fit = curve.fitted.errorPercent <= 2 ? "within-2-percent" : "over-2-percent";
    status.dataset.method = "desk";
  }
  if (formula) formula.textContent = "";
  if (readout) readout.textContent = "";
  if (info) {
    info.hidden = true;
    delete info.dataset.method;
  }
};

const methodSelect = document.querySelector<HTMLSelectElement>("#variety-method");
methodSelect?.addEventListener("change", render);
for (const id of ["#variety-rise", "#variety-crest", "#variety-fall", "#variety-recovery"]) {
  document.querySelector<HTMLSelectElement>(id)?.addEventListener("change", render);
}
for (const id of [
  "#variety-frame-left",
  "#variety-frame-right",
  "#variety-frame-bottom",
  "#variety-frame-top",
]) {
  document.querySelector<HTMLInputElement>(id)?.addEventListener("input", render);
}
document.querySelector<HTMLButtonElement>("#variety-reset")?.addEventListener("click", () => {
  const reset: Record<string, string> = {
    "#variety-rise": "1200",
    "#variety-crest": "8",
    "#variety-fall": "-1200",
    "#variety-recovery": "400",
  };
  for (const [id, value] of Object.entries(reset)) {
    const select = document.querySelector<HTMLSelectElement>(id);
    if (select) select.value = value;
  }
  const frameReset: Record<string, number> = {
    "#variety-frame-left": DEFAULT_FRAME.minX,
    "#variety-frame-right": DEFAULT_FRAME.maxX,
    "#variety-frame-bottom": DEFAULT_FRAME.minZ,
    "#variety-frame-top": DEFAULT_FRAME.maxZ,
  };
  for (const [id, value] of Object.entries(frameReset)) {
    const input = document.querySelector<HTMLInputElement>(id);
    if (input) input.value = String(value);
  }
  if (methodSelect) methodSelect.value = "desk";
  render();
});

const initial = document.querySelector<HTMLElement>("#variety-status");
if (initial) {
  initial.dataset.fit = "within-2-percent";
  initial.dataset.method = "desk";
}
const initialFigure = document.querySelector<HTMLElement>("#variety-figure");
if (initialFigure) initialFigure.dataset.method = "desk";
