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
import { q, type Qa } from "../lib/exact-rational.ts";

const parseQa = (text: string): Qa => {
  const trimmed = text.trim();
  const [top, bottom] = trimmed.split("/");
  return q(BigInt(top), BigInt(bottom ?? "1"));
};

const paramsFromForm = (): VarietyCurveParams => {
  const rise = document.querySelector<HTMLSelectElement>("#variety-rise")?.value ?? "1";
  const crest = document.querySelector<HTMLSelectElement>("#variety-crest")?.value ?? "1";
  const fall = document.querySelector<HTMLSelectElement>("#variety-fall")?.value ?? "-2";
  const recovery = document.querySelector<HTMLSelectElement>("#variety-recovery")?.value ?? "1";
  return {
    ...DEFAULT_VARIETY_PARAMS,
    riseSlope: parseQa(rise),
    crestWeight: parseQa(crest),
    fallSlope: parseQa(fall),
    recoverySlope: parseQa(recovery),
  };
};

const render = (): void => {
  const params = paramsFromForm();
  const curve = buildVarietyCurve(params);
  const figure = document.querySelector<HTMLElement>("#variety-figure");
  const status = document.querySelector<HTMLElement>("#variety-status");
  if (figure) figure.innerHTML = varietyCurveSvg(curve);
  if (status) {
    status.textContent = varietyReadout(curve);
    status.dataset.fit = curve.fitted.errorPercent <= 2 ? "within-2-percent" : "over-2-percent";
  }
};

for (const id of ["#variety-rise", "#variety-crest", "#variety-fall", "#variety-recovery"]) {
  document.querySelector<HTMLSelectElement>(id)?.addEventListener("change", render);
}
document.querySelector<HTMLButtonElement>("#variety-reset")?.addEventListener("click", () => {
  const reset: Record<string, string> = {
    "#variety-rise": "1",
    "#variety-crest": "1",
    "#variety-fall": "-2",
    "#variety-recovery": "1",
  };
  for (const [id, value] of Object.entries(reset)) {
    const select = document.querySelector<HTMLSelectElement>(id);
    if (select) select.value = value;
  }
  render();
});

const initial = document.querySelector<HTMLElement>("#variety-status");
if (initial) initial.dataset.fit = "within-2-percent";
