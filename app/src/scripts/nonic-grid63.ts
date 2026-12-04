/**
 * The design grid under the pad on /nonic-lab/: the 630 grid, ten cells to a unit.
 *
 * The operator, 2026-12-01: "if the grid is 630 lets settle on 63x63 with a
 * decimal option. the points are placed exactly, eg 12.3 and we will decide if
 * they should move over to 12. it will require x and y input boxes that show up
 * when the point is clicked. The curve will look a little small in the 63x63 box,
 * so make the box 63 wide by maybe 32 tall for now and we will adjust if we need
 * to"; and "if the grid is not big enough to hold all the control points, make it
 * bigger proportionally. 63.0 is the default only. i assume the dotted lines
 * around the dots mean they are off the grid."
 *
 * So the window opens at 63 by 32 units — ten cells of the 630 grid to the unit,
 * one decimal place, exact — and grows in the same proportion whenever a control
 * point would fall outside it. A point outside the current window is drawn as a
 * hollow dashed dot on the edge, so it is never silently lost.
 *
 * Coordinates are grid units: x to the right, y up, one decimal = one cell of the
 * 630 grid. The pad's model box (1024 by 729) maps to 63 by 32 units in every
 * case, so typing 12.3 always means the same place whatever the window size.
 */
import { remember as rememberMove } from "./nonic-history.ts";

(() => {
  const DEFAULT_U = 63; // the default window, in units
  const DEFAULT_V = 32;
  const BOX_W = 630; // pixels the grid is drawn across, at one cell to the pixel
  const BOX_H = 320;
  const VB_X = -28; // the viewBox is shifted left for the y numbers
  const VB_W = 658;
  const VB_H = 344;
  const WIDTH = 1024; // the pad's model box, the space the points live in
  const HEIGHT = 729;
  const HIT = 8; // pixels: how near a click has to be to take a point
  const MARGIN = 2; // whole units of breathing space round the points

  const HUES = [0, 60, 120, 180, 240, 300];
  const fillOf = (index: number): string => `hsl(${HUES[index % HUES.length]} 68% 70%)`;
  const edgeOf = (index: number): string => `hsl(${HUES[index % HUES.length]} 62% 44%)`;

  const svg = document.getElementById("ql-grid63") as SVGSVGElement | null;
  const gridLines = document.getElementById("ql-grid63-lines");
  const pointLayer = document.getElementById("ql-grid63-points");
  const labels = document.getElementById("ql-grid63-labels");
  const inputs = document.getElementById("ql-grid63-inputs");
  const inputX = document.getElementById("ql-grid63-x") as HTMLInputElement | null;
  const inputY = document.getElementById("ql-grid63-y") as HTMLInputElement | null;
  const which = document.getElementById("ql-grid63-which");
  const note = document.getElementById("ql-grid63-note");

  if (!svg || !gridLines || !pointLayer) return;

  // (0, 0) is the CENTRE of the pad: the operator's rule, 2026-12-03, "the centre of
  // the display x y is 0 0". A curve centred on the pad therefore reads symmetric
  // numbers, which is what a rotation needs.
  const HALF_U = DEFAULT_U / 2;
  const HALF_V = DEFAULT_V / 2;
  const toUnits = (x: number, y: number): [number, number] => [
    (x / WIDTH) * DEFAULT_U - HALF_U,
    (y / HEIGHT) * DEFAULT_V - HALF_V,
  ];
  const toModel = (u: number, v: number): [number, number] => [
    ((u + HALF_U) / DEFAULT_U) * WIDTH,
    ((v + HALF_V) / DEFAULT_V) * HEIGHT,
  ];

  let control: Array<[number, number]> | null = null; // model space, as the pad holds it
  let selected: number | null = null;
  let dragging: number | null = null;

  type Window = { loU: number; hiU: number; loV: number; hiV: number; s: number };
  let win: Window = { loU: -HALF_U, hiU: HALF_U, loV: -HALF_V, hiV: HALF_V, s: BOX_W / DEFAULT_U };

  /** The window: the default box, grown in proportion to hold every point. */
  const windowFor = (points: Array<[number, number]> | null): Window => {
    let loU = -HALF_U;
    let hiU = HALF_U;
    let loV = -HALF_V;
    let hiV = HALF_V;
    let outside = false;
    if (points) {
      for (const [x, y] of points) {
        const [u, v] = toUnits(x, y);
        if (u < -HALF_U || u > HALF_U || v < -HALF_V || v > HALF_V) outside = true;
        loU = Math.min(loU, Math.floor(u));
        hiU = Math.max(hiU, Math.ceil(u));
        loV = Math.min(loV, Math.floor(v));
        hiV = Math.max(hiV, Math.ceil(v));
      }
    }
    // the default box while every point fits; only a point outside grows it
    if (!outside) {
      return { loU: -HALF_U, hiU: HALF_U, loV: -HALF_V, hiV: HALF_V, s: BOX_W / DEFAULT_U };
    }
    // whole units of margin, then the same proportion as the default box, and always
    // symmetric about 0 0: the centre of the grid must not drift when a handle is wide
    loU -= MARGIN;
    loV -= MARGIN;
    hiU += MARGIN;
    hiV += MARGIN;
    const halfU = Math.max(Math.abs(loU), Math.abs(hiU));
    const halfV = Math.max(Math.abs(loV), Math.abs(hiV));
    loU = -halfU;
    hiU = halfU;
    loV = -halfV;
    hiV = halfV;
    let spanU = hiU - loU;
    let spanV = hiV - loV;
    const ratio = DEFAULT_U / DEFAULT_V; // 63 : 32
    if (spanU / spanV > ratio) {
      spanV = spanU / ratio;
    } else {
      spanU = spanV * ratio;
    }
    spanU = Math.ceil(spanU);
    spanV = Math.ceil(spanV);
    return {
      loU: -spanU / 2,
      hiU: spanU / 2,
      loV: -spanV / 2,
      hiV: spanV / 2,
      s: BOX_W / spanU,
    };
  };

  const place = (u: number, v: number): [number, number] => [
    (u - win.loU) * win.s,
    BOX_H - (v - win.loV) * win.s,
  ];

  const inside = (u: number, v: number): boolean =>
    u >= win.loU && u <= win.hiU && v >= win.loV && v <= win.hiV;

  const clamp = (v: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, v));
  const tenth = (v: number): number => Math.round(v * 10) / 10;

  /** Lines every unit when there is room, every ten when the window is wide. */
  const lineStep = (): number => (win.s >= 4 ? 1 : 10);
  const labelStep = (): number => (win.s >= 4 ? 10 : 50);

  const drawGrid = (): void => {
    const step = lineStep();
    const parts: string[] = [];
    for (let u = Math.ceil(win.loU / step) * step; u <= win.hiU; u += step) {
      const [x] = place(u, 0);
      const heavy = Math.abs(u % (step * 10)) < 1e-9;
      parts.push(
        `<line x1="${x.toFixed(2)}" y1="0" x2="${x.toFixed(2)}" y2="${BOX_H}" stroke="${heavy ? "#cfc2a4" : "#eee5d2"}" stroke-width="${heavy ? 1 : 0.5}"/>`,
      );
    }
    for (let v = Math.ceil(win.loV / step) * step; v <= win.hiV; v += step) {
      const [, y] = place(0, v);
      const heavy = Math.abs(v % (step * 10)) < 1e-9;
      parts.push(
        `<line x1="0" y1="${y.toFixed(2)}" x2="${BOX_W}" y2="${y.toFixed(2)}" stroke="${heavy ? "#cfc2a4" : "#eee5d2"}" stroke-width="${heavy ? 1 : 0.5}"/>`,
      );
    }
    gridLines.innerHTML = parts.join("");

    if (!labels) return;
    const every = labelStep();
    const text: string[] = [];
    for (let u = Math.ceil(win.loU / every) * every; u <= win.hiU; u += every) {
      const [x] = place(u, 0);
      text.push(
        `<text x="${x.toFixed(1)}" y="${BOX_H + 13}" font-family="Helvetica, Arial, sans-serif" font-size="9" fill="#8a7a5c" text-anchor="middle">${u}</text>`,
      );
    }
    for (let v = Math.ceil(win.loV / every) * every; v <= win.hiV; v += every) {
      const [, y] = place(0, v);
      text.push(
        `<text x="-3" y="${(y + 3).toFixed(1)}" font-family="Helvetica, Arial, sans-serif" font-size="9" fill="#8a7a5c" text-anchor="end">${v}</text>`,
      );
    }
    labels.innerHTML = text.join("");
  };

  /** An earlier point under a later one is drawn bigger, so its rim shows. */
  const stackRadii = (points: Array<[number, number]>, base: number, grow = 2.5, tolerance = 2): number[] => {
    const radii = points.map(() => base);
    for (let i = 0; i < points.length; i += 1) {
      for (let j = i + 1; j < points.length; j += 1) {
        const d = Math.hypot(points[i][0] - points[j][0], points[i][1] - points[j][1]);
        if (d <= tolerance) radii[i] += grow;
      }
    }
    return radii;
  };

  const draw = (): void => {
    win = windowFor(control);
    drawGrid();
    pointLayer.replaceChildren();
    if (!control) return;
    const radii = stackRadii(control, 4.5);
    control.forEach(([x, y], index) => {
      const [u, v] = toUnits(x, y);
      const [px, py] = place(clamp(u, win.loU, win.hiU), clamp(v, win.loV, win.hiV));
      const dot = document.createElementNS("http://www.w3.org/2000/svg", "circle");
      dot.setAttribute("cx", px.toFixed(2));
      dot.setAttribute("cy", py.toFixed(2));
      dot.setAttribute("r", String(index === selected ? radii[index] + 1.5 : radii[index]));
      dot.setAttribute("fill", inside(u, v) ? fillOf(index) : "none");
      dot.setAttribute("stroke", index === selected ? "#2e2413" : edgeOf(index));
      dot.setAttribute("stroke-width", index === selected ? "2" : inside(u, v) ? "0.9" : "1.6");
      if (!inside(u, v)) dot.setAttribute("stroke-dasharray", "2 2");
      dot.dataset.index = String(index);
      pointLayer.append(dot);
    });
    if (note) {
      const grown = win.hiU - win.loU > DEFAULT_U || win.hiV - win.loV > DEFAULT_V;
      note.textContent = grown
        ? `grid ${win.loU} … ${win.hiU} by ${win.loV} … ${win.hiV} — grown to hold all ten points; dashed dots sit on the edge`
        : `grid −${HALF_U} … ${HALF_U} by −${HALF_V} … ${HALF_V} (the default, centred on 0 0); click a point to type its x and y`;
    }
    if (inputX) {
      inputX.min = String(win.loU);
      inputX.max = String(win.hiU);
    }
    if (inputY) {
      inputY.min = String(win.loV);
      inputY.max = String(win.hiV);
    }
  };

  /** Tell the pad where the ten points are. */
  const publish = (): void => {
    if (!control) return;
    const detail = control.map(([x, y]) => [x, y]);
    window.dispatchEvent(new CustomEvent("nonic:points", { detail }));
    window.dispatchEvent(new CustomEvent("nonic:show", { detail }));
  };

  const showInputs = (): void => {
    if (!inputs) return;
    if (selected === null || !control) {
      inputs.hidden = true;
      return;
    }
    inputs.hidden = false;
    const [u, v] = toUnits(control[selected][0], control[selected][1]);
    if (inputX) inputX.value = u.toFixed(1);
    if (inputY) inputY.value = v.toFixed(1);
    if (which) which.textContent = `point ${selected + 1} of ${control.length}`;
  };

  const nearest = (u: number, v: number): number | null => {
    if (!control) return null;
    let best: number | null = null;
    let near = HIT;
    control.forEach(([x, y], index) => {
      const [pu, pv] = toUnits(x, y);
      const [cx, cy] = place(clamp(pu, win.loU, win.hiU), clamp(pv, win.loV, win.hiV));
      const [mx, my] = place(u, v);
      const d = Math.hypot(cx - mx, cy - my);
      if (d <= near) {
        near = d;
        best = index;
      }
    });
    return best;
  };

  const atPointer = (event: PointerEvent): [number, number] => {
    const rect = svg.getBoundingClientRect();
    // the viewBox, not the box: x runs from -28, so a raw fraction would be 28 px out
    const px = VB_X + ((event.clientX - rect.left) / rect.width) * VB_W;
    const py = ((event.clientY - rect.top) / rect.height) * VB_H;
    return [
      clamp(tenth(win.loU + px / win.s), win.loU, win.hiU),
      clamp(tenth(win.loV + (BOX_H - py) / win.s), win.loV, win.hiV),
    ];
  };

  svg.addEventListener("pointerdown", (event) => {
    if (!control) return;
    const [u, v] = atPointer(event);
    const hit = nearest(u, v);
    if (hit === null) {
      // Clicking an empty place adds a point there. A nonic holds ten, so an
      // eleventh drops the first (operator, 2026-12-01: "let me click to add a new
      // point in the lower hud as well, dropping the first point").
      rememberMove(control);
      control.push(toModel(u, v));
      while (control.length > 10) control.shift();
      selected = control.length - 1;
      dragging = selected;
      svg.setPointerCapture(event.pointerId);
      draw();
      showInputs();
      window.dispatchEvent(new CustomEvent("nonic:select", { detail: selected }));
      publish();
      event.preventDefault();
      return;
    }
    selected = hit;
    dragging = hit;
    if (control) rememberMove(control);
    svg.setPointerCapture(event.pointerId);
    draw();
    showInputs();
    // tell the pad whose influence to draw
    window.dispatchEvent(new CustomEvent("nonic:select", { detail: hit }));
    event.preventDefault();
  });

  svg.addEventListener("pointermove", (event) => {
    if (dragging === null || !control) return;
    const [u, v] = atPointer(event);
    control[dragging] = toModel(u, v);
    draw();
    showInputs();
    publish(); // the pad follows the point as it moves, not only on release
  });

  svg.addEventListener("pointerup", () => {
    dragging = null;
  });

  const type = (): void => {
    if (!control || selected === null) return;
    rememberMove(control);
    const u = clamp(tenth(Number(inputX?.value ?? "0") || 0), win.loU, win.hiU);
    const v = clamp(tenth(Number(inputY?.value ?? "0") || 0), win.loV, win.hiV);
    control[selected] = toModel(u, v);
    draw();
    publish();
    showInputs();
  };
  inputX?.addEventListener("change", type);
  inputY?.addEventListener("change", type);

  window.addEventListener("nonic:show", (event) => {
    const detail = (event as CustomEvent<Array<[number, number]>>).detail;
    if (!Array.isArray(detail) || detail.length < 2) return;
    control = detail.map(([x, y]) => [x, y]);
    if (selected !== null && selected >= control.length) selected = null;
    draw();
    showInputs();
  });

  draw();
})();
