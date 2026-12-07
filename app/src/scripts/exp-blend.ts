/**
 * exp-blend.ts — the "add" slider under each parity blend.
 *
 * The curve is rebuilt from its spec on every move:
 *   x = T_base + k·T_add,  y = T_other   (or the axes swapped)
 * From k = 0 to 4. Same-parity blends keep the mirror; opposite parity breaks it.
 */
import { blendCurve, figure, measure } from "../lib/exp-family.ts";

const el = document.getElementById("blend-models");
if (el) {
  const models = JSON.parse(el.textContent || "[]") as Array<{
    uid: string;
    axis: "x" | "y";
    base: number;
    add: number;
    other: number;
  }>;
  for (const m of models) {
    const slider = document.getElementById(`slb-${m.uid}`) as HTMLInputElement | null;
    const out = document.getElementById(`slbv-${m.uid}`);
    const path = document.getElementById(`path-${m.uid}`) as unknown as SVGPathElement | null;
    const dots = document.getElementById(`dots-${m.uid}`);
    const sub = document.getElementById(`sub-${m.uid}`);
    if (!slider || !path || !dots) continue;

    const redraw = () => {
      const v = Number(slider.value);
      const curve = blendCurve({
        axis: m.axis,
        base: m.base,
        add: m.add,
        kNum: Math.round(v * 2),
        kDen: 2,
        other: m.other,
      });
      const f = figure(curve, 640, 440);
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
      if (out) out.textContent = v.toFixed(1);
      if (sub) {
        sub.textContent = `degree ${meas.degree} · ${meas.crossings} crossings (${meas.axial} on the mirror line, ${meas.offAxis} off it)`;
      }
    };
    slider.addEventListener("input", redraw);
  }
}
