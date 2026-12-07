/**
 * exp.ts — the live dial on /exp/.
 *
 * Two numbers, both taken from the construction rather than from the drawing:
 * the outer x root (which changes the shape) and the x width (which only
 * stretches it). Every move rebuilds the polynomial from its roots, resamples
 * it at exact stations and redraws; the crossing count is recomputed from the
 * curve, not remembered.
 */
import { curveFromRoots, figure, crossings, numericCurve, polyAtD } from "../lib/exp-family.ts";

const host = document.getElementById("exp-live");
if (host) {
  const configEl = document.getElementById("exp-live-config");
  const cfg = JSON.parse(configEl!.textContent!);

  const outer = document.getElementById("exp-outer") as HTMLInputElement;
  const width = document.getElementById("exp-width") as HTMLInputElement;
  const outerOut = document.getElementById("exp-outer-out")!;
  const widthOut = document.getElementById("exp-width-out")!;
  const pathEl = document.getElementById("exp-live-path") as unknown as SVGPathElement;
  const dotsEl = document.getElementById("exp-live-dots") as unknown as SVGGElement;
  const readEl = document.getElementById("exp-live-read")!;

  const draw = () => {
    const outerRoot = Number(outer.value);
    const lead = Number(width.value);
    outerOut.textContent = outerRoot.toFixed(1);
    widthOut.textContent = `${lead.toFixed(2)}×`;

    const curve = curveFromRoots({
      uid: "live",
      name: "live",
      domain: cfg.domain,
      xRoots: [...cfg.xRoots.slice(0, -1), outerRoot],
      yRoots: cfg.yRoots,
      xLead: lead,
    });

    const f = figure(curve, 640, 440);
    pathEl.setAttribute("d", f.path);

    // crossings from the curve, not from the figure's default search
    const nc = numericCurve(curve);
    const cs = crossings(nc, cfg.domain as [number, number], 96);
    dotsEl.replaceChildren(
      ...cs.map(([a]) => {
        const c = document.createElementNS("http://www.w3.org/2000/svg", "circle");
        c.setAttribute("cx", String(f.px(polyAtD(nc.x, a))));
        c.setAttribute("cy", String(f.py(polyAtD(nc.y, a))));
        c.setAttribute("r", "4.5");
        c.setAttribute("fill", "#b03030");
        return c;
      }),
    );

    const wRatio = (f.x1 - f.x0) / ((f.y1 - f.y0) || 1);
    readEl.textContent =
      `x = ${lead}·t(t² − 4)(t² − 16)(t² − ${(outerRoot * outerRoot).toFixed(2)})  ·  ` +
      `${cs.length} crossings  ·  width / height ${wRatio.toFixed(2)}`;
  };

  let frame = 0;
  const schedule = () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(draw);
  };
  outer.addEventListener("input", schedule);
  width.addEventListener("input", schedule);
  draw();
}

// ---------------------------------------------------------------- d3 zoom
//
// Pinch on a Mac touchpad arrives as a wheel event with ctrlKey set, which is
// exactly what d3-zoom handles; dragging pans. The curve is a view of the
// build-time path, so zooming changes nothing about the curve.
import { select } from "d3-selection";
import { zoom, zoomIdentity } from "d3-zoom";

const zoomSvg = document.getElementById("exp-zoom-svg");
if (zoomSvg) {
  const svg = select(zoomSvg);
  const layer = select("#exp-zoom-g");
  const readout = document.getElementById("exp-zoom-read");
  const behaviour = zoom()
    .scaleExtent([0.4, 20])
    .on("zoom", (event) => {
      layer.attr("transform", event.transform.toString());
      if (readout) readout.textContent = `${event.transform.k.toFixed(2)}×`;
    });
  svg.call(behaviour);
  const reset = document.getElementById("exp-zoom-reset");
  reset?.addEventListener("click", () => {
    svg.call(behaviour.transform, zoomIdentity);
  });
}
