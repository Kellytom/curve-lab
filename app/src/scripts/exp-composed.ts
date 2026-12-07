/**
 * exp-composed.ts — the bend slider under each composed curve.
 *
 * The curve is rebuilt from its row spec on every move: `x = T_a(g(t))`,
 * `y = T_b(t)`, `g(t) = (t + c t³)/(1 + c)`. The bend is on x only; on both
 * coordinates it would be a change of clock and nothing would move.
 */
import { composedCurve, figure, measure } from "../lib/exp-family.ts";

const modelsEl = document.getElementById("composed-models");
if (modelsEl) {
  const models = JSON.parse(modelsEl.textContent || "[]") as Array<{ uid: string; a: number; b: number }>;
  for (const m of models) {
    const slider = document.getElementById(`sl-${m.uid}`) as HTMLInputElement | null;
    const out = document.getElementById(`slv-${m.uid}`);
    const path = document.getElementById(`path-${m.uid}`) as unknown as SVGPathElement | null;
    const dots = document.getElementById(`dots-${m.uid}`);
    const sub = document.getElementById(`sub-${m.uid}`);
    if (!slider || !path || !dots) continue;

    const redraw = () => {
      const v = Number(slider.value);
      const cNum = `${Math.round(v * 100)}/100`;
      const curve = composedCurve({ a: m.a, b: m.b, c: cNum });
      const f = figure(curve, 640, 440);
      const meas = measure(curve);
      path.setAttribute("d", f.path);
      dots.replaceChildren(
        ...f.dots.map((d) => {
          const el = document.createElementNS("http://www.w3.org/2000/svg", "circle");
          el.setAttribute("cx", String(d.x));
          el.setAttribute("cy", String(d.y));
          el.setAttribute("r", "4.5");
          el.setAttribute("fill", "#b03030");
          return el;
        }),
      );
      if (out) out.textContent = v.toFixed(2);
      if (sub) {
        sub.textContent = `degree ${meas.degree} · ${meas.crossings} crossings (${meas.axial} on the mirror line, ${meas.offAxis} off it)`;
      }
    };
    slider.addEventListener("input", redraw);
  }
}
