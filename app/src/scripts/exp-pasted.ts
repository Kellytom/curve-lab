/**
 * exp-pasted.ts — sliders on the position-first curves.
 *
 *   bend:  x(t) → x(g(t)),  g = (t + c·t³/R²)/(1+c)
 *   add:   one row gains k·t^power
 *
 * The bend keeps the range and moves the crossings; the added term trades
 * crossings against lean when it breaks parity.
 */
import { bendRows, addTermRows, scaleRows, figure, measure } from "../lib/exp-family.ts";

const el = document.getElementById("pasted-models");
if (el) {
  const models = JSON.parse(el.textContent || "[]") as Array<{
    uid: string;
    kind: "pasted-bend" | "pasted-add";
    x: string[];
    y: string[];
    c?: string;
    w?: string;
    axis?: "x" | "y";
    power?: number;
    k?: string;
  }>;
  for (const m of models) {
    const slider = document.getElementById(`slp-${m.uid}`) as HTMLInputElement | null;
    const out = document.getElementById(`slpv-${m.uid}`);
    const path = document.getElementById(`path-${m.uid}`) as unknown as SVGPathElement | null;
    const dots = document.getElementById(`dots-${m.uid}`);
    const sub = document.getElementById(`sub-${m.uid}`);
    if (!slider || !path || !dots) continue;

    const widthEl = document.getElementById(`slw-${m.uid}`) as HTMLInputElement | null;
    const widthOut = document.getElementById(`slwv-${m.uid}`);

    const redraw = () => {
      const v = Number(slider.value);
      let x = m.x;
      let y = m.y;
      if (m.kind === "pasted-bend") {
        x = bendRows(m.x, `${Math.round(v * 10)}/10`, 7);
        const w = Number(widthEl?.value ?? 1);
        if (w !== 1) x = scaleRows(x, `${Math.round(w * 10)}/10`);
        if (widthOut) widthOut.textContent = w.toFixed(1);
      } else if (m.axis === "x") {
        x = addTermRows(m.x, m.power ?? 2, String(Math.round(v)));
      } else {
        y = addTermRows(m.y, m.power ?? 2, String(Math.round(v)));
      }
      const curve = { uid: m.uid, name: m.uid, domain: [-7, 7] as [number, number], x, y };
      const f = figure(curve, 640, 440, 46, true, 360);
      const meas = measure(curve);
      path.setAttribute("d", f.path);
      dots.replaceChildren(
        ...f.dots.map((d) => {
          const c = document.createElementNS("http://www.w3.org/2000/svg", "circle");
          c.setAttribute("cx", String(d.x));
          c.setAttribute("cy", String(d.y));
          c.setAttribute("r", "4.5");
          c.setAttribute("fill", "#b03030");
          return c;
        }),
      );
      if (out) out.textContent = m.kind === "pasted-bend" ? v.toFixed(1) : String(Math.round(v));
      if (sub) {
        sub.textContent = `degree ${meas.degree} · ${meas.crossings} crossings (${meas.axial} on the mirror line, ${meas.offAxis} off it)`;
      }
    };
    slider.addEventListener("input", redraw);
    widthEl?.addEventListener("input", redraw);
  }
}
