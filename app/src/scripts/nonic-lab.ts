/**
 * The nonic sandbox's wiring. No maths here beyond plumbing: everything the page
 * draws comes from `app/src/lib/nonic-lab.ts`.
 *
 * Coordinates: the page (and the pointer) are y down; the model is y up. `pointerPoint`
 * on the way in and `plot` on the way out are the only two places a y flips.
 */

import {
  mirrorAxis,
  mirrorCopy,
  mirrorIsDiagonal,
  mirrorIsEdge,
  mirrorIsTurn,
  mirrorIsVertical,
  type MirrorKind,
  type MirrorMethod,
  bezierAt,
  blendFullness,
  catmullRomPath,
  distanceToQuintic,
  enclosedArea,
  rateCurve,
  exactGrid,
  exactFormula,
  simplifyControl,
  simplifyCurve,
  chainErrorOf,
  fitControl,
  invertHalfToQuintic,
  g3JoinPair,
  hermiteChain,
  joinReport,
  outline,
  outlineCrossings,
  outlinePath,
  nonicAt,
  elevate,
  rails,
  reduceStroke,
  type Point,
  type WidthProfile,
} from "../lib/nonic-lab.ts";
import { NONIC_CHOSEN } from "../lib/nonic-chosen.ts";
import { buildLabFile, splitFullness, STORE_PER_PX, type LabFormula, type LabView } from "../lib/nonic-save.ts";
import { remember as rememberMove, undo as undoMove, clear as clearHistory } from "./nonic-history.ts";
import katex from "katex";

const WIDTH = 1024;
const HEIGHT = 729;

const pad = document.getElementById("ql-pad") as unknown as SVGSVGElement;
const els = {
  outline: document.getElementById("ql-outline") as unknown as SVGPathElement,
  railsLeft: document.getElementById("ql-rails-left") as unknown as SVGPathElement,
  railsRight: document.getElementById("ql-rails-right") as unknown as SVGPathElement,
  guide: document.getElementById("ql-guide") as unknown as SVGPathElement,
  polygon: document.getElementById("ql-polygon") as unknown as SVGPathElement,
  ghost: document.getElementById("ql-ghost") as unknown as SVGPathElement,
  axis: document.getElementById("ql-axis") as unknown as SVGLineElement,
  spine: document.getElementById("ql-spine") as unknown as SVGPathElement,
  enclosed: document.getElementById("ql-enclosed") as unknown as SVGPathElement,
  chain: document.getElementById("ql-chain") as unknown as SVGPathElement,
  view: document.getElementById("ql-view") as unknown as SVGGElement,
  insetView: document.getElementById("ql-inset-view") as unknown as SVGGElement,
  insetChain: document.getElementById("ql-inset-chain") as unknown as SVGPathElement,
  insetSpine: document.getElementById("ql-inset-spine") as unknown as SVGPathElement,
  insetPoints: document.getElementById("ql-inset-points") as unknown as SVGGElement,
  reducedView: document.getElementById("ql-reduced-view") as unknown as SVGGElement,
  reducedSpine: document.getElementById("ql-reduced-spine") as unknown as SVGPathElement,
  reducedPoints: document.getElementById("ql-reduced-points") as unknown as SVGGElement,
  reducedText: document.getElementById("ql-reduced-text") as HTMLParagraphElement,
  formula: document.getElementById("ql-formula") as HTMLPreElement,
  formulaPretty: document.getElementById("ql-formula-pretty") as HTMLDivElement,
  twelfths: document.getElementById("ql-twelfths") as HTMLParagraphElement,
  json: document.getElementById("ql-json") as HTMLTextAreaElement,
  copy: document.getElementById("ql-copy") as HTMLButtonElement,
  download: document.getElementById("ql-download") as HTMLButtonElement,
  load: document.getElementById("ql-load") as HTMLButtonElement,
  loadFile: document.getElementById("ql-load-file") as HTMLInputElement,
  loadStatus: document.getElementById("ql-load-status") as HTMLParagraphElement,
  reset: document.getElementById("ql-reset") as HTMLButtonElement,
  fit: document.getElementById("ql-fit") as HTMLButtonElement,
  points: document.getElementById("ql-points") as unknown as SVGGElement,
  readout: document.getElementById("ql-readout") as HTMLElement,
  mirror: document.getElementById("ql-mirror") as HTMLSelectElement,
  mirrorMethod: document.getElementById("ql-mirror-method") as HTMLSelectElement,
  mode: document.getElementById("ql-mode") as HTMLSelectElement,
  spans: document.getElementById("ql-spans") as HTMLOutputElement,
  spansSlider: document.getElementById("ql-spans-slider") as HTMLInputElement,
  fullness: document.getElementById("ql-fullness") as HTMLOutputElement,
  fullnessSlider: document.getElementById("ql-fullness-slider") as HTMLInputElement,
  offset: document.getElementById("ql-offset") as HTMLOutputElement,
  offsetSlider: document.getElementById("ql-offset-slider") as HTMLInputElement,
  fullnessBox: document.getElementById("ql-fullness-box") as HTMLInputElement,
  ends: document.getElementById("ql-ends") as HTMLOutputElement,
  endsSlider: document.getElementById("ql-ends-slider") as HTMLInputElement,
  middle: document.getElementById("ql-middle") as HTMLOutputElement,
  middleSlider: document.getElementById("ql-middle-slider") as HTMLInputElement,
  peak: document.getElementById("ql-peak") as HTMLSelectElement,
  join: document.getElementById("ql-join") as HTMLSelectElement,
  power: document.getElementById("ql-power") as HTMLOutputElement,
  powerSlider: document.getElementById("ql-power-slider") as HTMLInputElement,
  tolerance: document.getElementById("ql-tolerance") as HTMLOutputElement,
  toleranceSlider: document.getElementById("ql-tolerance-slider") as HTMLInputElement,
  showRails: document.getElementById("ql-show-rails") as HTMLInputElement,
  showPoints: document.getElementById("ql-show-points") as HTMLInputElement,
  showInfluence: document.getElementById("ql-show-influence") as HTMLInputElement,
  influences: document.getElementById("ql-influences") as unknown as SVGGElement,
  stems: document.getElementById("ql-stems") as unknown as SVGGElement,
  ghostInfluence: document.getElementById("ql-ghost-influence") as unknown as SVGPathElement,
  demo: document.getElementById("ql-demo") as HTMLButtonElement,
  chosen: document.getElementById("ql-chosen") as HTMLSelectElement,
  clear: document.getElementById("ql-clear") as HTMLButtonElement,
};

/** The view: a uniform scale and a translation, applied to the drawing only. */
const view = { s: 1, tx: 0, ty: 0 };

function applyView(): void {
  const transform = `translate(${view.tx} ${view.ty}) scale(${view.s})`;
  els.view.setAttribute("transform", transform);
  if (els.reducedView) els.reducedView.setAttribute("transform", transform);
}

/** Pad coordinates (y down), before the view is undone. */
function padPoint(event: PointerEvent | WheelEvent): Point {
  const rect = pad.getBoundingClientRect();
  return [
    ((event.clientX - rect.left) / rect.width) * WIDTH,
    ((event.clientY - rect.top) / rect.height) * HEIGHT,
  ];
}

// -- mirror ---------------------------------------------------------------

function drawAxis(axis: Point | null): void {
  const kind = els.mirror.value as MirrorKind;
  if (!axis || kind === "none" || mirrorIsTurn(kind)) {
    els.axis.setAttribute("x1", "0");
    els.axis.setAttribute("y1", "0");
    els.axis.setAttribute("x2", "0");
    els.axis.setAttribute("y2", "0");
    return;
  }
  const svgY = HEIGHT - axis[1];
  if (mirrorIsVertical(kind)) {
    els.axis.setAttribute("x1", String(axis[0]));
    els.axis.setAttribute("y1", "0");
    els.axis.setAttribute("x2", String(axis[0]));
    els.axis.setAttribute("y2", String(HEIGHT));
  } else if (mirrorIsDiagonal(kind)) {
    // the 45-degree line through the pivot; it runs past every corner
    const long = WIDTH + HEIGHT;
    els.axis.setAttribute("x1", String(axis[0] - long));
    els.axis.setAttribute("y1", String(svgY + long));
    els.axis.setAttribute("x2", String(axis[0] + long));
    els.axis.setAttribute("y2", String(svgY - long));
  } else {
    els.axis.setAttribute("x1", "0");
    els.axis.setAttribute("y1", String(svgY));
    els.axis.setAttribute("x2", String(WIDTH));
    els.axis.setAttribute("y2", String(svgY));
  }
}

/**
 * Build `stroke` from the pen's points and the mirror settings.
 *
 * The pivot comes from `mirrorAxis`; whether the copy runs before or after the
 * drawn half follows from where that pivot sits. That one rule covers every
 * mode: an edge mirror at the first point puts the copy first, `s` puts it last,
 * and the rest follow the same logic with no per-mode branches.
 */
function compose(): void {
  const kind = els.mirror.value as MirrorKind;
  const method = els.mirrorMethod.value as MirrorMethod;
  if (kind === "none" || rawStroke.length < 2) {
    stroke = rawStroke.slice();
    els.ghost.setAttribute("d", "");
    drawAxis(rawStroke.length ? rawStroke[0] : null);
    return;
  }
  const axis = mirrorAxis(kind, rawStroke, method);
  const mirrored = mirrorCopy(rawStroke, axis, kind);
  const copyFirst = axis === rawStroke[0];
  stroke = copyFirst
    ? [...mirrored.slice().reverse(), ...rawStroke.slice(1)]
    : [...rawStroke, ...mirrored.slice(1)];
  els.ghost.setAttribute("d", copyFirst && method === "end" ? tracePath(mirrored.slice().reverse()) : "");
  drawAxis(axis);
}

/** Fit the pad's view to the control points, with a 40 px margin. */
function fitView(controls: Point[][]): void {
  // fit the DRAWN curve, not the handles: a loop's six points reach far past the
  // loop, so fitting them draws the loop small in the middle of the pad
  // sample EVERY curve and fit the drawn line, never the handles: a lace's handles reach
  // ten times wider than its curve, so fitting them draws the curve as a flat speck
  const all = controls.flatMap((control) => control.length >= 2
    ? Array.from({ length: 201 }, (_, k) => nonicAt(control, k / 200))
    : control);
  if (all.length === 0) return;
  const xs = all.map((p) => p[0]);
  const ys = all.map((p) => p[1]);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  const margin = 40;
  const w = Math.max(maxX - minX, 1e-6);
  const h = Math.max(maxY - minY, 1e-6);
  const scale = Math.min(
    (WIDTH - 2 * margin) / w,
    (HEIGHT - 2 * margin) / h,
    8,
  );
  view.s = Math.max(scale, 0.01);
  view.tx = (WIDTH - w * view.s) / 2 - minX * view.s;
  view.ty = (HEIGHT - h * view.s) / 2 - view.s * (HEIGHT - maxY);
  applyView();
}

/** Page to model: undo the view, then flip y once. */
function pointerPoint(event: PointerEvent | WheelEvent): Point {
  const [x, y] = padPoint(event);
  return [(x - view.tx) / view.s, HEIGHT - (y - view.ty) / view.s];
}
/** ... and the one flip on the way out. */
const plot = (p: Point): string => `${p[0].toFixed(2)},${(HEIGHT - p[1]).toFixed(2)}`;
/** The same mapping as numbers, for a line's ends. */
const pageXY = (p: Point): [number, number] => [p[0], HEIGHT - p[1]];

let stroke: Point[] = [];
/** The pen's own points; `stroke` is these, plus the mirrored half when a mirror is on. */
let rawStroke: Point[] = [];
let drawing = false;
/** When a base curve is chosen, its six points are the starting shape. */
const BASE_SAMPLES = 160;
let baseGuide: Point[] | null = null;
/** The ten control points of the curve on the pad, for direct editing. */
let currentControl: Point[] | null = null;
let draggingPoint: number | null = null;
/** An autodraw curve's own six points: drawn exactly, never blended again. */
let autoControl: Point[] | null = null;
let baseControl: Point[] | null = null;
let baseUid = "";
/** Show the curve on the pad in a box the operator can copy. */
/**
 * Fit the DRAWN curve into the pad, not its handles.
 *
 * Operator, 2026-12-01: "please fix c-0028 through 87 that are all like a flat line or
 * flat group of dots."  `fitControl` fits the ten handles, and a lace's handles spread
 * ten times wider than its curve, so the curve was drawn as a flat band a few pixels
 * tall. The curve is fitted here; a handle that lands far outside is pulled back to
 * the pad's edge rather than shrinking the picture to nothing (register row 83).
 */
function fitCurveControl(control: Point[], width: number, height: number, margin = 60): Point[] {
  const samples = Array.from({ length: 121 }, (_, i) => nonicAt(control, i / 120));
  const xs = samples.map((p) => p[0]);
  const ys = samples.map((p) => p[1]);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  const spanX = Math.max(maxX - minX, 1e-9);
  const spanY = Math.max(maxY - minY, 1e-9);
  let scale = Math.min((width - 2 * margin) / spanX, (height - 2 * margin) / spanY);
  const centreX = (minX + maxX) / 2;
  const centreY = (minY + maxY) / 2;
  const at = (p: Point, k: number): Point => [
    width / 2 + (p[0] - centreX) * k,
    height / 2 + (p[1] - centreY) * k,
  ];

  // The handles are left where they fall: pulling them in would shrink the curve back
  // to the flat band this fit exists to fix. A handle off the pad is still a handle.
  return control.map((p) => at(p, scale));
}

function showChosenName(uid: string, name: string): void {
  const box = document.getElementById("ql-chosen-name") as HTMLInputElement | null;
  if (!box) return;
  box.value = uid && uid !== "q9-lab-draft" ? `${uid} · ${name}` : name;
}

/** The uid and name the draft file carries. */
let labUid = "q9-lab-draft";
let labName = "sandbox draft";
/** The distilled formula, as last drawn, for the save file. */
let savedFormula: LabFormula | null = null;
/** When the heavy distillation last ran, so a drag does not pay for it every frame. */
let lastHeavy = 0;
/** The pad's mode: adjust the points (the default) or draw a new curve on purpose. */
let padMode: "adjust" | "draw" = "adjust";
/** Pan mode: a drag moves the view instead of the points. */
let panMode = false;

/** Every point whose influence is shown, in the order they were chosen. */
let influencePoints: number[] = [];
/** The last chosen one: its window is drawn thick and it owns the ghost. */
let influenceSelected: number | null = null;

/** The controls that only mean something for a reduced stroke. Fullness always does. */
function setReductionEnabled(on: boolean): void {
  for (const element of [els.mode, els.spansSlider, els.mirror, els.mirrorMethod]) {
    element.disabled = !on;
    // hidden, not merely greyed: on a base they would be two dead rows
    const label = element.closest("label");
    if (label) label.hidden = !on;
  }
}

const profile = (): WidthProfile => ({
  ends: Number(els.endsSlider.value),
  middle: Number(els.middleSlider.value),
  peak: Number(els.peak.value),
  power: Number(els.powerSlider.value),
});

const tolerance = (): number => Number(els.toleranceSlider.value);

/**
 * Fullness: a numerator in twelfths (0..12) times a whole multiplier (-12..12).
 * The product is always an exact number of twelfths, so the fraction never
 * drifts: 4/12 x 3 = 1, 6/12 x -3 = -3/2. Reduction is only for display.
 */
function fullnessFraction(): { p: number; m: number; n: number; q: number } {
  const p = Number(els.fullnessSlider.value);
  const m = Number(els.offsetSlider.value);
  const n = p * m;
  const gcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd(b, a % b));
  const g = gcd(n, 12) || 1;
  return { p, m, n: n / g, q: 12 / g };
}

const fullnessValue = (): number => {
  const f = fullnessFraction();
  return f.q === 0 ? 0 : f.n / f.q;
};

const fullnessText = (): string => {
  const f = fullnessFraction();
  return `${f.n}/${f.q}`;
};

/** The smallest chain of cubics whose measured miss is inside the tolerance. */
function cubicsFor(control: Point[]) {
  let cubics = 2;
  let chain = hermiteChain(control, cubics);
  let miss = chainErrorOf(chain, control);
  while (miss > tolerance() && cubics < 32) {
    cubics *= 2;
    chain = hermiteChain(control, cubics);
    miss = chainErrorOf(chain, control);
  }
  return { cubics, miss, chain };
}

/** The drawn beziers: joins G1 by construction (the Hermite construction). */
function chainPath(chain: Point[][]): string {
  const parts = [`M ${plot(chain[0][0])}`];
  for (const c of chain) parts.push(`C ${plot(c[1])} ${plot(c[2])} ${plot(c[3])}`);
  return parts.join(" ");
}

const INSET_W = 1024;
const INSET_H = 230;
const INSET_MARGIN = 18;

/** Model coordinates without the page's y flip: the inset group carries the flip. */
const raw = (p: Point): string => `${p[0].toFixed(2)},${p[1].toFixed(2)}`;

function rawChainPath(chain: Point[][]): string {
  const parts = [`M ${raw(chain[0][0])}`];
  for (const c of chain) parts.push(`C ${raw(c[1])} ${raw(c[2])} ${raw(c[3])}`);
  return parts.join(" ");
}

/** The lower display: the curve and its six points, fitted to their own frame. */
function drawInset(controls: Point[][], chainPaths: string[], spinePaths: string[]): void {
  els.insetChain.setAttribute("d", chainPaths.join(" "));
  els.insetSpine.setAttribute("d", spinePaths.join(" "));
  const all = controls.flat();
  if (all.length === 0) {
    els.insetView.removeAttribute("transform");
    els.insetPoints.replaceChildren();
    return;
  }
  const xs = all.map((p) => p[0]);
  const ys = all.map((p) => p[1]);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  const w = Math.max(maxX - minX, 1e-6);
  const h = Math.max(maxY - minY, 1e-6);
  const s = Math.min((INSET_W - 2 * INSET_MARGIN) / w, (INSET_H - 2 * INSET_MARGIN) / h);
  const tx = (INSET_W - w * s) / 2 - minX * s;
  const ty = INSET_MARGIN + s * maxY;
  els.insetView.setAttribute("transform", `translate(${tx} ${ty}) scale(${s} ${-s})`);
  els.insetPoints.replaceChildren(...all.map((p) => {
    const circle = document.createElementNS("http://www.w3.org/2000/svg", "circle");
    circle.setAttribute("cx", String(p[0]));
    circle.setAttribute("cy", String(p[1]));
    circle.setAttribute("r", String(4 / s));
    circle.setAttribute("fill", "#fff");
    circle.setAttribute("stroke", "#c0392b");
    circle.setAttribute("stroke-width", String(1.5 / s));
    return circle;
  }));
}

/**
 * The third display: the simplest Bézier that stays within 0.5 px of the curve —
 * the "x^2.01234 + 1.012345 is really x^2 + 1" reading. It prints the degree, the
 * small whole-px control points and the worst distance, so a claim of simplicity
 * carries its error.
 */
const REDUCED_W = 1024;
const REDUCED_H = 120;
const REDUCED_MARGIN = 14;

function drawSimplified(controls: Point[][]): void {
  // the fits cost ~150k evaluations; during a drag they wait for the pen to lift
  const now = performance.now();
  if (drawing && now - lastHeavy < 250) return;
  lastHeavy = now;
  if (controls.length === 0) {
    els.reducedSpine.setAttribute("d", "");
    els.reducedPoints.replaceChildren();
    els.reducedText.textContent = "distilled";
    els.formula.textContent = "";
    els.formulaPretty.replaceChildren();
    els.twelfths.textContent = "";
    savedFormula = null;
    return;
  }
  const shapes = controls.map((control) => simplifyCurve(control, 0.5));
  const degree = Math.max(...shapes.map((shape) => shape.degree));
  const error = Math.max(...shapes.map((shape) => shape.error));

  // the pad's own frame and view: the distilled curve is the same size and place
  applyView();
  const spine: string[] = [];
  const marks: SVGElement[] = [];
  for (const shape of shapes) {
    const steps = 120;
    spine.push(Array.from({ length: steps + 1 }, (_, k) => {
      const q = bezierAt(shape.control, k / steps);
      return `${k === 0 ? "M" : "L"} ${plot(q)}`;
    }).join(" "));
    for (const p of shape.control) {
      const circle = document.createElementNS("http://www.w3.org/2000/svg", "circle");
      circle.setAttribute("cx", String(p[0]));
      circle.setAttribute("cy", String(HEIGHT - p[1]));
      circle.setAttribute("r", String(4 / view.s));
      circle.setAttribute("fill", "#fff");
      circle.setAttribute("stroke", "#7a3b00");
      circle.setAttribute("stroke-width", String(1.4 / view.s));
      marks.push(circle);
    }
  }
  els.reducedSpine.setAttribute("d", spine.join(" "));
  els.reducedPoints.replaceChildren(...marks);

  const pairs = shapes[0].control.map(([x, y]) => `(${x},${y})`).join(" ");
  const plain = degree === 5
    ? "a degree-5 curve — nothing simpler is within half a pixel"
    : `a degree-${degree} curve`;
  els.reducedText.textContent =
    `Distilled: ${plain} — ${pairs} — worst ${error.toFixed(2)} px from the original. ` +
    "The same kind of shape, not a photo copy.";

  // the same curve on the PAD's twelfths: where the points sit, not the shape box
  const twelfths = simplifyControl(controls[0], WIDTH, 40);
  // the coarsest grid those twelfths actually sit on (the school gcd)
  const nums: Point[] = controls[0].map(([x, y]) => [
    Math.round((x / WIDTH) * 12),
    Math.round((y / WIDTH) * 12),
  ]);
  const grid = exactGrid(nums);
  const denom = 12 / grid.g;
  els.twelfths.textContent =
    `on a 1/${denom} grid of 1024, exactly: ${twelfths.text} · ` +
    `worst ${twelfths.error.toFixed(2)} px from the original curve`;

  const formula = exactFormula(controls[0]);
  savedFormula = {
    of: "exact",
    kind: "parametric",
    degree: formula.degree,
    unit: "px",
    text: formula.text,
    latex: formula.latex,
    points: formula.points,
    error: 0,
  };
  els.formulaPretty.replaceChildren(...formula.latex.map((line) => {
    const div = document.createElement("div");
    katex.render(line, div, { throwOnError: false, displayMode: true });
    return div;
  }));
  els.formula.textContent = formula.text;
}

function tracePath(points: Point[]): string {
  if (points.length < 2) return "";
  return points
    .map((p, i) => `${i === 0 ? "M" : "L"} ${plot(p)}`)
    .join(" ");
}

/** While the 100-curve sheet is up, the single-curve render must not overwrite it. */
let sheetMode = false;
/** The enclosed space is off by default; the territory button turns the fill on. */
let showTerritory = false;
/** The last territory ring drawn, so the toggle can show it without a redraw. */
let lastRing: string = "";

function render(): void {
  if (sheetMode) return;
  let alpha = 1;
  if (baseGuide) {
    // a base at fullness 1 is the sheet's curve; any other fullness is a new curve
    alpha = fullnessValue();
    baseControl = blendFullness(baseGuide, alpha);
    stroke = Array.from(
      { length: BASE_SAMPLES + 1 },
      (_, k) => nonicAt(baseControl as Point[], k / BASE_SAMPLES),
    );
  }
  const guide = tracePath(stroke);
  els.guide.setAttribute("d", guide);

  if (stroke.length < 4) {
    for (const el of [els.outline, els.spine, els.chain, els.railsLeft, els.railsRight,
      els.insetChain, els.insetSpine]) el.setAttribute("d", "");
    els.insetPoints.replaceChildren();
    els.insetView.removeAttribute("transform");
    els.reducedSpine.setAttribute("d", "");
    els.reducedPoints.replaceChildren();
    els.reducedText.textContent = "reduced to whole px";
    els.points.replaceChildren();
    els.influences?.replaceChildren();
    els.stems?.replaceChildren();
    els.ghostInfluence?.setAttribute("d", "");
    els.readout.textContent = "Pick a base nonic, or draw a stroke: press and drag in the box.";
    return;
  }

  let spans;
  try {
    if (autoControl) {
      spans = [{ control: autoControl, cubics: 0, chainMiss: 0, strokeMiss: 0 }];
    } else if (baseControl) {
      spans = [{ control: baseControl, cubics: 0, chainMiss: 0, strokeMiss: 0 }];
    } else if (mirrorIsEdge(els.mirror.value as MirrorKind)) {
      // the drawn half is the fit; the other half is its reflection, exactly.
      // Turns and the diagonal cannot use this: it inverts an edge mirror.
      const kind = els.mirror.value as MirrorKind;
      const vertical = mirrorIsVertical(kind);
      const axis = mirrorAxis(kind, rawStroke, els.mirrorMethod.value as MirrorMethod);
      const half = els.mirrorMethod.value === "middle"
        ? rawStroke.slice()
        : rawStroke.slice().reverse();
      const fitted = reduceStroke(half, {
        mode: els.mode.value === "lsq" ? "lsq" : "even",
        spans: 1,
        fullness: 1,
        tolerance: tolerance(),
      })[0].control;
      const reflect = ([x, y]: Point): Point =>
        vertical ? [2 * axis[0] - x, y] : [x, 2 * axis[1] - y];
      const leftHalf = kind === "left" || kind === "bottom"
        ? fitted
        : fitted.map(reflect);
      const control = blendFullness(
        invertHalfToQuintic(leftHalf, axis, vertical),
        fullnessValue(),
      );
      const miss = stroke.reduce(
        (worst, p) => Math.max(worst, distanceToQuintic(p, control)),
        0,
      );
      spans = [{ control, cubics: 2, chainMiss: 0, strokeMiss: miss }];
    } else {
      spans = reduceStroke(stroke, {
        mode: els.mode.value === "lsq" ? "lsq" : "even",
        spans: Number(els.spansSlider.value),
        fullness: fullnessValue(),
        tolerance: tolerance(),
      });
    }
  } catch (error) {
    els.readout.textContent = `Cannot reduce this stroke: ${(error as Error).message}`;
    return;
  }

  let drawnMiss = 0;
  let chainMiss = 0;
  let cubics = 0;
  const d: string[] = [];
  const railLeft: string[] = [];
  const railRight: string[] = [];
  const spine: string[] = [];
  let widest = 0;
  let narrowest = Number.POSITIVE_INFINITY;
  let crossings = 0;
  const chainPaths: string[] = [];
  let worstTurn = 0;
  let worstKappa = 0;
  let worstRate = 0;
  let joins = 0;
  const insetChain: string[] = [];
  const insetSpine: string[] = [];
  const controls: Point[][] = [];
  let g3Used = false;
  let g3Failed = false;
  let g3Cost = 0;

  const marks: SVGElement[] = [];
  for (const span of spans) {
    const fitted = cubicsFor(span.control);
    let use = fitted.cubics;
    let chain = fitted.chain;
    let miss = fitted.miss;
    if (els.join.value === "g3") {
      // the G3 construction is a pair: two cubics, whatever the tolerance says
      use = 2;
      const pair = g3JoinPair(span.control, 1000);
      const fallback = hermiteChain(span.control, 2);
      if (pair) {
        chain = pair.chain;
        miss = pair.error;
        g3Cost = Math.max(g3Cost, pair.error);
        g3Used = true;
      } else {
        chain = fallback;
        miss = chainErrorOf(fallback, span.control);
        g3Failed = true;
      }
    }
    cubics += use;
    chainMiss = Math.max(chainMiss, miss);
    drawnMiss = Math.max(drawnMiss, span.strokeMiss);
    chainPaths.push(chainPath(chain));
    insetChain.push(rawChainPath(chain));
    controls.push(span.control);
    for (const join of joinReport(chain)) {
      joins += 1;
      worstTurn = Math.max(worstTurn, join.angleDeg);
      worstKappa = Math.max(worstKappa, Math.abs(join.dKappa));
      worstRate = Math.max(worstRate, Math.abs(join.dRate));
    }

    const sides = outline(span.control, profile(), 140);
    widest = Math.max(widest, sides.widest);
    narrowest = Math.min(narrowest, sides.narrowest);
    crossings += outlineCrossings(sides);
    d.push(outlinePath(sides, plot));

    if (els.showRails.checked) {
      const band = rails(span.control, 6, 80);
      railLeft.push(band.left.map((p, i) => `${i === 0 ? "M" : "L"} ${plot(p)}`).join(" "));
      railRight.push(band.right.map((p, i) => `${i === 0 ? "M" : "L"} ${plot(p)}`).join(" "));
    }

    // the spine: the true nonic, sampled densely (the chain's miss is reported)
    const steps = 120;
    const sampled = Array.from({ length: steps + 1 }, (_, k) => nonicAt(span.control, k / steps));
    spine.push(sampled.map((q, k) => `${k === 0 ? "M" : "L"} ${plot(q)}`).join(" "));
    insetSpine.push(sampled.map((q, k) => `${k === 0 ? "M" : "L"} ${raw(q)}`).join(" "));

    if (els.showPoints.checked) {
      const HUES = [0, 60, 120, 180, 240, 300];
      const radii = stackRadii(span.control, 5.5);
      span.control.forEach((p, index) => {
        const hue = HUES[index % HUES.length];
        const circle = document.createElementNS("http://www.w3.org/2000/svg", "circle");
        circle.setAttribute("cx", String(p[0]));
        circle.setAttribute("cy", String(HEIGHT - p[1]));
        circle.setAttribute("r", String(radii[index]));
        circle.setAttribute("fill", `hsl(${hue} 68% 70%)`);
        circle.setAttribute("stroke", `hsl(${hue} 62% 44%)`);
        circle.setAttribute("stroke-width", "1.6");
        marks.push(circle);
      });
    }
  }

  currentControl = spans.length
    ? spans[0].control.map(([x, y]) => [x, y] as Point)
    : null;
  // the 72 grid shows whatever curve is on the pad
  window.dispatchEvent(new CustomEvent("nonic:show", { detail: currentControl }));

  els.outline.setAttribute("d", d.join(" "));
  els.spine.setAttribute("d", spine.join(" "));

  // the territory: the space the curve encloses, counted once however many loops
  // run around it (a winding-number sweep, not a signed-area sum)
  const ring = spans.length
    ? Array.from({ length: 161 }, (_, k) => nonicAt(spans[0].control, k / 160))
    : [];
  lastRing = ring.length ? ring.map((p, i) => `${i === 0 ? "M" : "L"}${plot(p)}`).join(" ") + " Z" : "";
  els.enclosed.setAttribute("d", showTerritory ? lastRing : "");
  const territory = spans.length ? enclosedArea(spans[0].control, 128, 400) : { area: 0, boxes: 0, fraction: 0 };
  els.chain.setAttribute("d", chainPaths.join(" "));
  els.railsLeft.setAttribute("d", els.showRails.checked ? railLeft.join(" ") : "");
  els.railsRight.setAttribute("d", els.showRails.checked ? railRight.join(" ") : "");
  els.points.replaceChildren(...marks);
  els.polygon?.setAttribute("d", controls.length ? throughPoints(controls[0]) : "");
  const angleNote = document.getElementById("ql-pad-status");
  if (angleNote && controls.length) {
    angleNote.textContent = `worst stem: ${worstStemAngle(controls[0]).toFixed(1)}° off the normal`;
  }
  drawInfluence(controls);
  if (fitPending) {
    fitView(controls);
    fitPending = false;
  }
  drawInset(controls, insetChain, insetSpine);
  drawSimplified(controls);
  writeJson(controls, alpha);

  const lead = baseGuide
    ? (alpha !== 1 ? `from ${baseUid} · α ${fullnessText()} · ` : `base ${baseUid} · `)
    : "";
  els.readout.textContent = lead +
    `${spans.length} span${spans.length === 1 ? "" : "s"} · ${cubics} cubics · ` +
    `stroke→nonic ${drawnMiss.toFixed(2)} px · chain ${chainMiss.toFixed(4)} px · ` +
    `width ${narrowest.toFixed(1)}–${widest.toFixed(1)} px` +
    (territory.fraction > 0 ? ` · encloses ${(territory.fraction * 100).toFixed(0)}% of its box` : "") +
    (crossings ? ` · the outline folds itself (${crossings})` : "") +
    (joins
      ? ` · ${
        g3Used
          ? `joins G3 (moved ${g3Cost.toFixed(2)} px)`
          : g3Failed
            ? "joins G1 (G3 not solvable here)"
            : worstKappa < 1e-9 && worstRate < 1e-6
              ? "joins G3 (exact)"
              : "joins G1"
      } (turn ${worstTurn.toFixed(2)}°, Δκ ${worstKappa.toFixed(3)}, Δκ′ ${worstRate.toFixed(2)})`
      : "");
}

/**
 * The operator's own score, or null. It is set by the `rate` button, never by
 * the dropdown: the dropdown is a pending choice, and reading it as the rating
 * made a shown 3 look like a rating nobody had given (operator, 2026-11-30).
 */
let manualScore: number | null = null;

/** Show what was actually saved: none, 0, 1 ... 10 — not the dropdown's value. */
function paintManual(): void {
  const label = document.getElementById("ql-mine-rating");
  if (label) label.textContent = `mine ${manualScore === null ? "\u2013" : manualScore}`;
  // a pending choice belongs to the curve it was made on: on a new curve both
  // the rating and the dropdown go back to none
  const select = document.getElementById("ql-manual") as HTMLSelectElement | null;
  if (select) select.value = manualScore === null ? "" : String(manualScore);
}

/** Recall the rating given to this uid, or show none. */
function recallRating(uid: string): void {
  const saved = deskState.ratings[uid];
  manualScore = Number.isFinite(saved) ? Number(saved) : null;
  paintManual();
}

/** Keep the rating given to this uid, so the next session still has it. */
function rememberRating(uid: string, value: number | null): void {
  if (value === null) delete deskState.ratings[uid];
  else deskState.ratings[uid] = value;
  saveDesk();
}

/** The save file, live in the box, so it can be copied without a server. */
function writeJson(controls: Point[][], alpha: number): void {
  const peakNames: Record<string, string> = {
    "0.5": "middle",
    "0.08": "beginning",
    "0.92": "end",
  };
  const view: LabView = {
    width: {
      ends: Number(els.endsSlider.value),
      middle: Number(els.middleSlider.value),
      peak: Number(els.peak.value),
      peakName: peakNames[els.peak.value] ?? "middle",
      power: Number(els.powerSlider.value),
    },
    fullness: fullnessText(),
    join: els.join.value === "g3" ? "g3" : "g1",
    base: baseGuide ? baseUid : null,
  };
  const rating = controls.length ? rateCurve(controls[0]) : null;
  if (rating) {
    const auto = document.getElementById("ql-auto-rating");
    if (auto) auto.textContent = `auto ${rating.stars}\u2605`;
  }
  els.json.value = JSON.stringify(
    buildLabFile(controls, view, {
      uid: labUid,
      name: labName,
      formula: savedFormula,
      rating: rating
        ? { auto: rating.score, stars: rating.stars, manual: manualScore, parts: rating.parts, why: rating.why }
        : null,
    }),
    null,
    2,
  );
}

els.download.addEventListener("click", () => {
  const blob = new Blob([els.json.value], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "q9-lab-draft.nonic.json";
  a.click();
  URL.revokeObjectURL(url);
});

els.reset.addEventListener("click", () => {
  els.spansSlider.value = "1";
  els.fullnessSlider.value = "12";
  els.offsetSlider.value = "1";
  lastMultiplier = 1;
  els.endsSlider.value = "1";
  els.middleSlider.value = "14";
  els.peak.value = "0.5";
  els.powerSlider.value = "1";
  els.toleranceSlider.value = "0.05";
  els.join.value = "g1";
  els.showRails.checked = true;
  els.showPoints.checked = true;
  els.showInfluence.checked = true;
  els.mode.value = "even";
  els.mirror.value = "none";
  els.mirrorMethod.value = "middle";
  // reset the controls, not the drawing: the stroke stays
  compose();
  els.ghost.setAttribute("d", "");
  syncOutputs();
  fitPending = true;
  schedule();
});

// -- load a saved file ----------------------------------------------------

els.load.addEventListener("click", () => els.loadFile.click());

/** Put a saved file back on the pad: six- or ten-point spans, either record. */
function applyLoaded(data: Record<string, unknown>): void {
  const record = (data.record ?? data) as {
    format?: string;
    curves?: { uid?: string; name?: string; spans?: { points?: [number, number][] }[] }[];
  };
  if (record.format !== "curve-lab.nonic/1" && record.format !== "curve-lab.quintic/1") {
    throw new Error(`not a curve-lab.nonic/1 or curve-lab.quintic/1 file (${record.format ?? "no format"})`);
  }
  const curve = record.curves?.[0];
  const spans = curve?.spans ?? [];
  if (spans.length !== 1) throw new Error(`the lab loads one span; this file has ${spans.length}`);
  const stored = spans[0].points ?? [];
  if (stored.length !== 6 && stored.length !== 10) {
    throw new Error(`a span is six or ten points; this one has ${stored.length}`);
  }
  const degree = stored.length - 1;
  const points = stored.map(([x, y]) => [x / STORE_PER_PX, y / STORE_PER_PX] as Point);

  const view = (data.view ?? null) as LabView | null;
  let alpha = 1;
  let fraction: [number, number] = [1, 1];
  if (view?.fullness) {
    const [n, q] = String(view.fullness).split("/").map(Number);
    if (Number.isFinite(n) && Number.isFinite(q) && q > 0) {
      alpha = n / q;
      fraction = [n, q];
    }
  }
  // the file holds the blended points; recover the guide they were blended from
  const p0 = points[0];
  const pEnd = points[degree];
  const guide = points.map((p, i) => {
    const l: Point = [
      ((degree - i) * p0[0] + i * pEnd[0]) / degree,
      ((degree - i) * p0[1] + i * pEnd[1]) / degree,
    ];
    if (alpha === 0) return l;
    return [
      (p[0] - (1 - alpha) * l[0]) / alpha,
      (p[1] - (1 - alpha) * l[1]) / alpha,
    ] as Point;
  });

  baseGuide = guide;
  baseControl = points;
  baseUid = curve?.uid ?? "";
  labUid = curve?.uid ?? "q9-lab-draft";
  labName = curve?.name ?? "loaded";


  if (view) {
    els.endsSlider.value = String(view.width.ends);
    els.middleSlider.value = String(view.width.middle);
    els.powerSlider.value = String(view.width.power);
    const peakOption = [...els.peak.options].find(
      (option) => Number(option.value) === Number(view.width.peak),
    );
    if (peakOption) els.peak.value = peakOption.value;
    els.join.value = view.join === "g3" ? "g3" : "g1";
  }
  const split = splitFullness(fraction[0], fraction[1]);
  els.fullnessSlider.value = String(split ? split.p : 12);
  els.offsetSlider.value = String(split ? split.m : 1);
  lastMultiplier = Number(els.offsetSlider.value);
  syncOutputs();
  setReductionEnabled(false);
  fitPending = true;
  schedule();
  const manual = (data.rating as { manual?: number | null } | undefined)?.manual ?? null;
  manualScore = manual === null || manual === undefined ? null : Number(manual);
  const select = document.getElementById("ql-manual") as HTMLSelectElement | null;
  if (select) select.value = manualScore === null ? "" : String(manualScore);
  paintManual();
  els.loadStatus.textContent = `loaded ${labUid} — ${labName}`;
}

els.loadFile.addEventListener("change", async () => {
  const file = els.loadFile.files?.[0];
  if (!file) return;
  els.loadFile.value = "";
  try {
    applyLoaded(JSON.parse(await file.text()) as Record<string, unknown>);
  } catch (error) {
    els.loadStatus.textContent = `cannot load: ${(error as Error).message}`;
  }
});

// pasting a saved file into the box puts it back on the pad
els.json.addEventListener("paste", () => {
  window.setTimeout(() => {
    const text = els.json.value.trim();
    if (!text.startsWith("{")) return;
    try {
      applyLoaded(JSON.parse(text) as Record<string, unknown>);
    } catch (error) {
      els.loadStatus.textContent = `cannot load: ${(error as Error).message}`;
    }
  }, 0);
});

document.getElementById("ql-rate")?.addEventListener("click", () => {
  const select = document.getElementById("ql-manual") as HTMLSelectElement | null;
  const value = select?.value ?? "";
  const number = Number(value);
  manualScore = value !== "" && Number.isFinite(number) ? Math.max(0, Math.min(10, number)) : null;
  rememberRating(labUid, manualScore);
  paintManual();
  schedule();
});

els.copy.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(els.json.value);
    els.copy.textContent = "Copied";
  } catch {
    els.json.select();
    els.copy.textContent = "Press ⌘C";
  }
  setTimeout(() => {
    els.copy.textContent = "Copy JSON";
  }, 1500);
});

function syncOutputs(): void {
  els.spans.textContent = els.spansSlider.value;
  const f = fullnessFraction();
  els.fullness.textContent = `${f.p}/12`;
  els.offset.textContent = String(f.m);
  els.fullnessBox.value = `${f.n}/${f.q}`;
  els.ends.textContent = Number(els.endsSlider.value).toFixed(1);
  els.middle.textContent = Number(els.middleSlider.value).toFixed(1);
  els.power.textContent = Number(els.powerSlider.value).toFixed(1);
  els.tolerance.textContent = Number(els.toleranceSlider.value).toFixed(3);
}

/** The curve as it was before a press, so a click that draws nothing can put it back. */
let strokeBeforePress: Point[] | null = null;

let pending = false;
function schedule(): void {
  if (pending) return;
  pending = true;
  requestAnimationFrame(() => {
    pending = false;
    syncOutputs();
    render();
  });
}

// -- editing the ten points ------------------------------------------------

/**
 * Radii that keep coincident points visible: an earlier point under a later one is
 * drawn bigger, so its rim shows round the edge (operator, 2026-12-01: "if there are
 * two dots on a point, make the lower or underneath dot bigger so it can be seen").
 */
function stackRadii(points: Point[], base: number, grow = 3.5, tolerance = 3): number[] {
  const radii = points.map(() => base);
  for (let i = 0; i < points.length; i += 1) {
    for (let j = i + 1; j < points.length; j += 1) {
      const d = Math.hypot(points[i][0] - points[j][0], points[i][1] - points[j][1]);
      if (d <= tolerance) radii[i] += grow;
    }
  }
  return radii;
}

/** The tangent of a Bézier at t: n times the degree-(n-1) Bezier of the differences. */
function nonicTangent(points: Point[], t: number): Point {
  const n = points.length - 1;
  let x = 0;
  let y = 0;
  for (let i = 0; i < n; i += 1) {
    let w = 1;
    for (let k = 0; k < i; k += 1) w = (w * (n - 1 - k)) / (k + 1);
    const b = w * t ** i * (1 - t) ** (n - 1 - i);
    x += n * (points[i + 1][0] - points[i][0]) * b;
    y += n * (points[i + 1][1] - points[i][1]) * b;
  }
  return [x, y];
}

/** A smooth curve through the points: a Catmull-Rom chain as cubic Béziers. */
function throughPoints(points: Point[]): string {
  if (points.length < 2) return "";
  const at = (i: number): Point => points[Math.max(0, Math.min(points.length - 1, i))];
  const parts: string[] = [`M ${plot(points[0])}`];
  for (let i = 0; i < points.length - 1; i += 1) {
    const p0 = at(i - 1);
    const p1 = at(i);
    const p2 = at(i + 1);
    const p3 = at(i + 2);
    const c1: Point = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2: Point = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    parts.push(`C ${plot(c1)} ${plot(c2)} ${plot(p2)}`);
  }
  return parts.join(" ");
}

/** The largest angle, in degrees, between a stem and the curve's normal at its foot. */
function worstStemAngle(points: Point[]): number {
  const n = points.length - 1;
  let worst = 0;
  for (let k = 1; k < n; k += 1) {
    const foot = nonicAt(points, k / n);
    const [tx, ty] = nonicTangent(points, k / n);
    const len = Math.hypot(tx, ty) || 1;
    const nx = -ty / len;
    const ny = tx / len;
    const sx = foot[0] - points[k][0];
    const sy = foot[1] - points[k][1];
    const sl = Math.hypot(sx, sy);
    if (sl < 1e-9) continue;
    const cos = Math.max(-1, Math.min(1, (sx * nx + sy * ny) / sl));
    worst = Math.max(worst, Math.acos(Math.abs(cos)) * (180 / Math.PI));
  }
  return worst;
}

/**
 * Move each interior point onto the normal at its own place on the curve, keeping its
 * distance. The curve moves when a point moves, so this is solved by iteration, with a
 * damping factor of one half: the operator, 2026-12-02, "set up a system where the lines
 * coming to the finished curve are perpendicular to the curve".
 */
function squareHandles(points: Point[], rounds = 240): Point[] {
  const work = points.map(([x, y]) => [x, y] as Point);
  const n = work.length - 1;
  for (let round = 0; round < rounds; round += 1) {
    for (let k = 1; k < n; k += 1) {
      const foot = nonicAt(work, k / n);
      const [tx, ty] = nonicTangent(work, k / n);
      const len = Math.hypot(tx, ty) || 1;
      const nx = -ty / len;
      const ny = tx / len;
      const sx = work[k][0] - foot[0];
      const sy = work[k][1] - foot[1];
      const along = sx * nx + sy * ny;
      const target: Point = [foot[0] + along * nx, foot[1] + along * ny];
      work[k] = [
        work[k][0] + 0.5 * (target[0] - work[k][0]),
        work[k][1] + 0.5 * (target[1] - work[k][1]),
      ];
    }
  }
  return work;
}

/** The control point under the pointer, if one is within a finger's width. */
function controlAt(p: Point): number | null {
  if (!currentControl) return null;
  const reach = 14 / (view.s || 1);
  let best: number | null = null;
  let near = reach;
  currentControl.forEach(([x, y], index) => {
    const d = Math.hypot(x - p[0], y - p[1]);
    if (d < near) {
      near = d;
      best = index;
    }
  });
  return best;
}

// -- the point's influence ------------------------------------------------

/** The Bernstein weight of point k at t: the exact share of that point in C(t). */
function bernstein(k: number, n: number, t: number): number {
  let c = 1;
  for (let i = 0; i < k; i += 1) c = (c * (n - i)) / (i + 1);
  return c * t ** k * (1 - t) ** (n - k);
}

/** The t window in which point k carries at least half of its peak weight. */
function influenceWindow(k: number, n: number): [number, number] {
  const peak = bernstein(k, n, k / n);
  const half = (t: number): number => bernstein(k, n, t) - peak / 2;
  let lo = 0;
  let hi = k / n;
  for (let i = 0; i < 40; i += 1) {
    const mid = (lo + hi) / 2;
    if (half(mid) < 0) lo = mid;
    else hi = mid;
  }
  const left = (lo + hi) / 2;
  lo = k / n;
  hi = 1;
  for (let i = 0; i < 40; i += 1) {
    const mid = (lo + hi) / 2;
    if (half(mid) > 0) lo = mid;
    else hi = mid;
  }
  const right = (lo + hi) / 2;
  return [left, right];
}

/**
 * The selected point's stem and window, and the ghost of the curve without it.
 *
 * Operator, 2026-12-01: "we have to have a meaningful relationship between the points and
 * the curve itself. one way i can imagine it is a line from the point to the part of the
 * curve it affects the most."  The line is exact: moving point k by δ moves C(t) by
 * δ·B_k(t), so the most affected place is where B_k peaks, at t = k/n, and the window is
 * where B_k is at least half its peak.
 */
function drawInfluence(controls: Point[][]): void {
  const on = els.showInfluence.checked && controls.length > 0;
  if (!on || !els.influences || !els.stems) {
    els.influences?.replaceChildren();
    els.stems?.replaceChildren();
    els.ghostInfluence?.setAttribute("d", "");
    return;
  }
  const control = controls[0];
  const n = control.length - 1;
  const hues = [0, 60, 120, 180, 240, 300];

  const windows: SVGElement[] = [];
  const stems: SVGElement[] = [];

  // every point gets a thin line to the place it moves most: on by default, because a
  // handle with no line is a dot with no meaning (operator, 2026-12-02)
  control.forEach((_p, index) => {
    if (index === 0 || index === n) return; // the ends are their own points: no line to draw
    const hue = hues[index % hues.length];
    const foot = nonicAt(control, index / n);
    const [ax, ay] = pageXY(control[index]);
    const [bx, by] = pageXY(foot);
    const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
    line.setAttribute("x1", String(ax));
    line.setAttribute("y1", String(ay));
    line.setAttribute("x2", String(bx));
    line.setAttribute("y2", String(by));
    line.setAttribute("stroke", `hsl(${hue} 62% 44%)`);
    line.setAttribute("stroke-width", "0.9");
    line.setAttribute("stroke-dasharray", "4 4");
    line.setAttribute("stroke-opacity", "0.5");
    stems.push(line);
  });

  for (const index of influencePoints) {
    if (index < 0 || index > n) continue;
    const [t0, t1] = influenceWindow(index, n);
    const hue = hues[index % hues.length];

    // the stretch this point shapes
    const span: string[] = [];
    const steps = 80;
    for (let i = 0; i <= steps; i += 1) {
      const t = t0 + ((t1 - t0) * i) / steps;
      span.push(`${i === 0 ? "M" : "L"} ${plot(nonicAt(control, t))}`);
    }
    const window = document.createElementNS("http://www.w3.org/2000/svg", "path");
    window.setAttribute("d", span.join(" "));
    window.setAttribute("fill", "none");
    window.setAttribute("stroke", `hsl(${hue} 62% 44%)`);
    window.setAttribute("stroke-linecap", "round");
    window.setAttribute("stroke-width", index === influenceSelected ? "5" : "2.5");
    window.setAttribute("stroke-opacity", index === influenceSelected ? "0.85" : "0.55");
    windows.push(window);

    // the stem: the point, to the place on the curve it moves most
    const foot = nonicAt(control, index / n);
    const [ax, ay] = pageXY(control[index]);
    const [bx, by] = pageXY(foot);
    const stem = document.createElementNS("http://www.w3.org/2000/svg", "line");
    stem.setAttribute("x1", String(ax));
    stem.setAttribute("y1", String(ay));
    stem.setAttribute("x2", String(bx));
    stem.setAttribute("y2", String(by));
    stem.setAttribute("stroke", `hsl(${hue} 62% 44%)`);
    stem.setAttribute("stroke-width", index === influenceSelected ? "1.6" : "1");
    stem.setAttribute("stroke-dasharray", "5 3");
    stem.setAttribute("stroke-opacity", index === influenceSelected ? "1" : "0.6");
    stems.push(stem);
  }
  els.influences.replaceChildren(...windows);
  els.stems.replaceChildren(...stems);

  // the ghost: the curve with the last chosen point replaced by its neighbours' average
  if (els.ghostInfluence && influenceSelected !== null) {
    const k = Math.max(0, Math.min(n, influenceSelected));
    const without = control.map(([x, y]) => [x, y] as Point);
    const before = control[Math.max(0, k - 1)];
    const after = control[Math.min(n, k + 1)];
    without[k] = [(before[0] + after[0]) / 2, (before[1] + after[1]) / 2];
    const ghost: string[] = [];
    for (let i = 0; i <= 120; i += 1) ghost.push(`${i === 0 ? "M" : "L"} ${plot(nonicAt(without, i / 120))}`);
    els.ghostInfluence.setAttribute("d", ghost.join(" "));
  } else {
    els.ghostInfluence?.setAttribute("d", "");
  }
}

// -- drawing --------------------------------------------------------------

let panStart: Point | null = null;
/** One fit request, taken by the next render after the geometry is recomputed. */
let fitPending = false;

pad.addEventListener("pointerdown", (event) => {
  event.preventDefault();
  pad.setPointerCapture(event.pointerId);
  if (panMode || event.shiftKey || event.button === 1) {
    panStart = padPoint(event);
    pad.style.cursor = "grabbing";
    return;
  }
  if (padMode === "draw") {
    // a click places a point; a drag draws through them
    const p = pointerPoint(event);
    rawStroke = rawStroke.length ? [...rawStroke, p] : [p];
    drawing = true;
    strokeBeforePress = null;
    compose();
    schedule();
    return;
  }
  const grabbed = controlAt(pointerPoint(event));
  if (grabbed !== null) {
    // Taking hold of a point edits the curve on the pad. Leaving the base must not
    // throw those ten points away: `leaveBase` clears `autoControl`, and without the
    // copy below the pad recomposed from the pen stroke and every dot jumped
    // (found 2026-12-01 while adding the influence stem).
    const keep = currentControl ? currentControl.map(([x, y]) => [x, y] as Point) : null;
    rememberMove(keep);
    leaveBase();
    if (keep) autoControl = keep;
    draggingPoint = grabbed;
    if (!influencePoints.includes(grabbed)) influencePoints.push(grabbed);
    influenceSelected = grabbed;
    schedule();
    return;
  }
  // adjust mode: a press that misses every point changes nothing, and drops the
  // chosen points' windows (the curve is untouched either way)
  influencePoints = [];
  influenceSelected = null;
  schedule();
  event.preventDefault();
});

pad.addEventListener("pointermove", (event) => {
  if (panStart) {
    const now = padPoint(event);
    view.tx += now[0] - panStart[0];
    view.ty += now[1] - panStart[1];
    panStart = now;
    applyView();
    return;
  }
  if (draggingPoint !== null && currentControl) {
    let moved = pointerPoint(event);
    // along the normal at the point's own place on the curve: the stem stays perpendicular
    if ((document.getElementById("ql-normal-drag") as HTMLInputElement | null)?.checked) {
      const control = currentControl;
      const k = draggingPoint;
      const foot = nonicAt(control, k / (control.length - 1));
      const [tx, ty] = nonicTangent(control, k / (control.length - 1));
      const len = Math.hypot(tx, ty) || 1;
      const nx = -ty / len;
      const ny = tx / len;
      const along = (moved[0] - foot[0]) * nx + (moved[1] - foot[1]) * ny;
      moved = [foot[0] + along * nx, foot[1] + along * ny];
    }
    currentControl[draggingPoint] = moved;
    autoControl = currentControl.map(([x, y]) => [x, y] as Point);
    schedule();
    return;
  }
  if (!drawing) return;
  const p = pointerPoint(event);
  const last = rawStroke[rawStroke.length - 1];
  // one point per 2 px of pen travel: the reduction resamples anyway
  if (!last || Math.hypot(p[0] - last[0], p[1] - last[1]) > 2) {
    rawStroke.push(p);
    compose();
    schedule();
  }
});

const release = (event: PointerEvent): void => {
  try {
    pad.releasePointerCapture(event.pointerId);
  } catch {
    /* the pointer was already released */
  }
};

const stop = (event: PointerEvent): void => {
  if (panStart) {
    panStart = null;
    release(event);
    pad.style.cursor = panMode ? "grab" : "";
    return;
  }
  // A dragged control point ends here. Without this branch the point kept following
  // the cursor for ever: `drawing` is false during a point drag, so the old code
  // returned before clearing it (operator, 2026-12-01: "clicking on a point in the
  // main display causes havoc ... the point keeps following the cursor no matter what").
  if (draggingPoint !== null) {
    draggingPoint = null;
    release(event);
    rememberCurve();
    schedule();
    return;
  }
  if (!drawing) return;
  drawing = false;
  release(event);
  els.ghost.setAttribute("d", "");
  // A press that never moved is a click, not a stroke: put the curve back, because a
  // bare click used to wipe the ten points (found while testing the influence stem).
  if (rawStroke.length < 3 && strokeBeforePress) {
    autoControl = strokeBeforePress;
    stroke = strokeBeforePress.map(([x, y]) => [x, y] as Point);
    strokeBeforePress = null;
    schedule();
    return;
  }
  strokeBeforePress = null;
  schedule();
};
pad.addEventListener("pointerup", stop);

pad.addEventListener("wheel", (event) => {
  event.preventDefault();
  const [x, y] = padPoint(event);
  const next = Math.min(8, Math.max(0.4, view.s * Math.exp(-event.deltaY * 0.0015)));
  const k = next / view.s;
  view.tx = x - k * (x - view.tx);
  view.ty = y - k * (y - view.ty);
  view.s = next;
  applyView();
}, { passive: false });

let lastMultiplier = 1;

for (const element of [els.fullnessSlider, els.offsetSlider]) {
  element.addEventListener("input", () => {
    fitPending = true;
  });
}

// A zero multiplier collapses the curve to the chord; the slider steps over it.
els.offsetSlider.addEventListener("input", () => {
  if (Number(els.offsetSlider.value) === 0) {
    els.offsetSlider.value = String(lastMultiplier < 0 ? -1 : 1);
  }
  lastMultiplier = Number(els.offsetSlider.value);
});

document.getElementById("ql-copy-chosen")?.addEventListener("click", async () => {
  const box = document.getElementById("ql-chosen-name") as HTMLInputElement | null;
  if (!box) return;
  try {
    await navigator.clipboard.writeText(box.value);
    box.select();
  } catch {
    box.select();
  }
});

els.fit.addEventListener("click", () => {
  // "Fit all": the handes too, so a point that sits outside the pad can be reached.
  // Loading centres the CURVE; this shows the whole design, handles and all.
  if (!currentControl || currentControl.length === 0) {
    view.s = 1;
    view.tx = 0;
    view.ty = 0;
    applyView();
    return;
  }
  const xs = currentControl.map((p) => p[0]);
  const ys = currentControl.map((p) => p[1]);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  const w = Math.max(maxX - minX, 1e-6);
  const h = Math.max(maxY - minY, 1e-6);
  const margin = 40;
  const scale = Math.min((WIDTH - 2 * margin) / w, (HEIGHT - 2 * margin) / h, 8);
  view.s = Math.max(scale, 0.01);
  view.tx = (WIDTH - w * view.s) / 2 - minX * view.s;
  view.ty = (HEIGHT - h * view.s) / 2 - view.s * (HEIGHT - maxY);
  applyView();
});
pad.addEventListener("pointercancel", stop);
pad.addEventListener("pointerleave", (event) => {
  if (event.buttons === 0 && (drawing || panStart || draggingPoint !== null)) stop(event);
});
// a lost focus or a hidden tab ends any drag: nothing should follow the cursor after it
window.addEventListener("blur", () => {
  panStart = null;
  draggingPoint = null;
  drawing = false;
});
window.addEventListener("pointerup", stop);

// -- controls -------------------------------------------------------------

for (const element of [els.spansSlider, els.fullnessSlider, els.offsetSlider,
  els.endsSlider, els.middleSlider,
  els.powerSlider, els.toleranceSlider]) {
  element.addEventListener("input", () => {
    rememberControls();
    schedule();
  });
}
for (const element of [els.mode, els.peak, els.join, els.showRails, els.showPoints, els.showInfluence]) {
  element.addEventListener("change", () => {
    rememberControls();
    schedule();
  });
}

// The mirror controls rebuild the stroke, not just the fit: choosing z after a
// stroke must change the picture at once, without drawing again.
for (const element of [els.mirror, els.mirrorMethod]) {
  element.addEventListener("change", () => {
    rememberControls();
    if (rawStroke.length >= 2) compose();
    schedule();
  });
}

const DEMO: Point[] = Array.from({ length: 80 }, (_, i) => {
  const t = i / 79;
  // a hand-like S in model coordinates (y up), 1000 x 540 page
  const x = 120 + 760 * t;
  const y = 260 + 120 * Math.sin(2 * Math.PI * t) - 40 * Math.sin(4 * Math.PI * t);
  return [x, y] as Point;
});

/** Back to a drawn stroke: the points come from the reduction again. */
function leaveBase(): void {
  autoControl = null;
  if (baseGuide === null) return;
  baseGuide = null;
  baseControl = null;
  baseUid = "";
  labUid = "q9-lab-draft";
  labName = "sandbox draft";
  setReductionEnabled(true);
}

els.chosen.addEventListener("change", async () => {
  const value = els.chosen.value;
  if (value.startsWith("uid:")) {
    // a curve saved from this lab: it is a record, so it opens by uid
    const uid = value.slice(4);
    const loaded = await loadSavedNonic(uid);
    if (!loaded) els.readout.textContent = `${uid} could not be opened: it has no ten control points (a stored outline has no formula)`;
    return;
  }
  const entry = NONIC_CHOSEN.find((one) => one.uid === value);
  if (!entry) return;
  showChosenName(entry.uid, entry.name);
  if (entry.points.length !== 10) {
    // the list carries a few curves above degree 9, which are not nonics: say so
    // rather than throw "a quintic needs six control points" at the operator
    els.readout.textContent =
      `${entry.uid} has ${entry.points.length} control points, not ten — it is above degree 9, ` +
      "so it cannot open in the nonic lab. Its name is in the box above, for copying.";
    return;
  }
  leaveBase();
  const control = fitCurveControl(entry.points as Point[], WIDTH, HEIGHT);
  autoControl = control;
  currentControl = control.map(([x, y]) => [x, y] as Point);
  // the drawn curve is centred and scaled into the pad, never left in a corner
  fitPending = true;
  // the dashed red is the curve as loaded: without this it kept the demo stroke
  stroke = Array.from({ length: 121 }, (_, i) => nonicAt(control, i / 120));
  influencePoints = [];
  influenceSelected = null;
  clearHistory();
  labUid = entry.uid;
  labName = entry.name;
  showChosenName(entry.uid, entry.name);
  baseUid = "";
  schedule();
});

els.demo.addEventListener("click", () => {
  leaveBase();
  rawStroke = DEMO.map((p) => [...p] as Point);
  compose();
  schedule();
});

els.clear.addEventListener("click", () => {
  leaveBase();
  rawStroke = [];
  compose();
  els.ghost.setAttribute("d", "");
  drawAxis(null);
  schedule();
});

// -- the desk's memory: settings and ratings survive a reload ---------------
//
// The operator, 2026-11-30: "make sure you are keeping track with desk io
// standards of all the settings from session to session: the stars keep getting
// lost on page update". One key, one shape, written on every change and read at
// boot; the ratings live here too, by uid, so a star given today is still there
// tomorrow.

const DESK_KEY = "curve-lab.quintic-lab/desk/1";

type DeskState = {
  ratings: Record<string, number>;
  index: number;
  territory: boolean;
  width: { ends: number; middle: number; peak: string; power: number };
  join: "g1" | "g3";
  tolerance: number;
  spans: number;
  /** The ten points of the curve being worked on, so a reload brings it back. */
  points?: Array<[number, number]>;
  /** The name and uid of what is on the pad, so the copy box is right after a reload. */
  uid?: string;
  name?: string;
};

const deskState: DeskState = {
  ratings: {},
  index: 0,
  territory: false,
  width: { ends: 1, middle: 14, peak: "0.5", power: 1 },
  join: "g1",
  tolerance: 0.05,
  spans: 1,
};

function readDesk(): void {
  try {
    const raw = localStorage.getItem(DESK_KEY);
    if (!raw) return;
    const saved = JSON.parse(raw) as Partial<DeskState>;
    if (saved.ratings && typeof saved.ratings === "object") deskState.ratings = saved.ratings;
    if (Number.isFinite(saved.index)) deskState.index = Number(saved.index);
    deskState.territory = Boolean(saved.territory);
    if (saved.width) Object.assign(deskState.width, saved.width);
    if (saved.join === "g1" || saved.join === "g3") deskState.join = saved.join;
    if (Number.isFinite(saved.tolerance)) deskState.tolerance = Number(saved.tolerance);
    if (Number.isFinite(saved.spans)) deskState.spans = Number(saved.spans);
    if (Array.isArray(saved.points) && saved.points.length === 10) deskState.points = saved.points;
    if (typeof saved.uid === "string") deskState.uid = saved.uid;
    if (typeof saved.name === "string") deskState.name = saved.name;
  } catch {
    // a damaged desk file is not a reason to stop: the defaults stand
  }
}

/** Keep the ten points on the pad in the desk, so a reload brings the same curve back. */
function rememberCurve(): void {
  if (!currentControl || currentControl.length !== 10) return;
  deskState.points = currentControl.map(([x, y]) => [x, y] as [number, number]);
  deskState.uid = labUid;
  deskState.name = labName;
  saveDesk();
}

function saveDesk(): void {
  try {
    localStorage.setItem(DESK_KEY, JSON.stringify(deskState));
  } catch {
    // private mode or a full disk: the desk still works for this page
  }
}

/** Put the saved controls back on the page, before the first draw. */
function restoreDesk(): void {
  els.endsSlider.value = String(deskState.width.ends);
  els.middleSlider.value = String(deskState.width.middle);
  els.peak.value = deskState.width.peak;
  els.powerSlider.value = String(deskState.width.power);
  els.join.value = deskState.join;
  els.toleranceSlider.value = String(deskState.tolerance);
  els.spansSlider.value = String(deskState.spans);
  showTerritory = deskState.territory;
  syncOutputs();
}

/** Remember the controls the operator moved, so a reload does not reset them. */
function rememberControls(): void {
  deskState.width = {
    ends: Number(els.endsSlider.value),
    middle: Number(els.middleSlider.value),
    peak: els.peak.value,
    power: Number(els.powerSlider.value),
  };
  deskState.join = els.join.value === "g3" ? "g3" : "g1";
  deskState.tolerance = Number(els.toleranceSlider.value);
  deskState.spans = Number(els.spansSlider.value);
  saveDesk();
}

readDesk();

// -- autodraw: the lab draws its own curves -------------------------------
//
// The 100 curves in `app/public/quintic-autodraw/` were written by
// `scripts/autodraw-quintics.ts`: every base family at several fullnesses, each
// also mirrored in x and y. The controls sit directly above the pad — a button
// starts the set, prev/next step it, "all 100" shows the contact sheet — and the
// URL `?autodraw=N` / `?sheet` opens the same two modes.

type AutoCurve = {
  uid: string;
  name: string;
  family: string;
  fullness: string;
  file: string;
  points: [number, number][];
  gesture: { crossings: number; inflections: number; xTurns: number; yTurns: number; aspect: number };
  formula: string;
  rating?: { score: number; stars: number; why: string };
};

const AUTO_MANIFEST = "/quintic-autodraw/manifest.json";

let autodrawCurves: AutoCurve[] | null = null;
let autodrawIndex = 0;
let autodrawOn = false;

async function loadAutodraw(): Promise<AutoCurve[]> {
  if (autodrawCurves === null) {
    // no-store: a regenerated manifest kept the old copy in the browser and the
    // stars were missing from a name that otherwise looked current
    const response = await fetch(AUTO_MANIFEST, { cache: "no-store" });
    const data = await response.json() as { curves?: AutoCurve[] };
    autodrawCurves = data.curves ?? [];
  }
  return autodrawCurves;
}

/** Draw one autodraw curve: its own six points, nothing to reduce. */
function applyAutoCurve(entry: AutoCurve): void {
  sheetMode = false;
  const points = entry.points as Point[];
  stroke = Array.from({ length: 129 }, (_, k) => nonicAt(points, k / 128));
  // its own points, drawn exactly: the base/blend path would re-blend them
  autoControl = points;
  baseGuide = null;
  baseControl = null;
  baseUid = entry.uid;
  labUid = entry.uid;
  labName = entry.name;
  els.spansSlider.value = "1";
  els.fullnessSlider.value = "12";
  els.offsetSlider.value = "1";
  lastMultiplier = 1;
  syncOutputs();
  setReductionEnabled(false);
  // fit now, not on the next frame: a scheduled fit races the render that drew it
  fitView([points]);
  fitPending = false;
  schedule();
}

/** The stars that belong beside the name, so they are never read past. */
function ratingText(index: number): string {
  const stars = autodrawCurves?.[index]?.rating?.stars;
  return stars ? ` \u00b7 \u2605${stars}/10` : "";
}

/** The bar above the pad: the stepper is visible only while stepping. */
function autodrawBar(on: boolean, total = 0, label = ""): void {
  const prev = document.getElementById("ql-prev") as HTMLButtonElement | null;
  const next = document.getElementById("ql-next") as HTMLButtonElement | null;
  const pos = document.getElementById("ql-autodraw-pos");
  const hint = document.getElementById("ql-autodraw-hint");
  if (hint) hint.hidden = on;
  // the stepper never hides: a control that appears and disappears moves the
  // ones beside it, and the operator asked for it to stay put at the line's start
  if (prev) prev.disabled = !on;
  if (next) next.disabled = !on;
  if (pos) pos.textContent = on ? `${autodrawIndex + 1}/${total} — ${label}${ratingText(autodrawIndex)}` : "";
}

/** Show curve `next`, wrapping at either end. */
async function showAutoCurve(next: number): Promise<void> {
  const curves = await loadAutodraw();
  if (curves.length === 0) {
    els.loadStatus.textContent = "autodraw manifest is empty — run scripts/autodraw-quintics.ts";
    return;
  }
  autodrawOn = true;
  autodrawIndex = ((next % curves.length) + curves.length) % curves.length;
  deskState.index = autodrawIndex;
  saveDesk();
  const entry = curves[autodrawIndex];
  applyAutoCurve(entry);
  autodrawBar(true, curves.length, entry.name);
  recallRating(entry.uid);
  const stars = entry.rating ? ` \u00b7 \u2605${entry.rating.stars}/10` : " \u00b7 no rating (reload: \u2318R)";
  els.loadStatus.textContent =
    `autodraw ${autodrawIndex + 1}/${curves.length} — ${entry.name} · ${entry.formula}${stars}`;
}

/** All of them at once, 10 across, each scaled to its own cell. */
function drawSheet(curves: AutoCurve[]): void {
  sheetMode = true;
  lastRing = "";
  const cols = 10;
  const rows = Math.ceil(curves.length / cols);
  const cellW = WIDTH / cols;
  const cellH = HEIGHT / rows;
  const inset = 6;
  const paths: string[] = [];
  curves.forEach((curve, index) => {
    const points = curve.points as Point[];
    const xs = points.map((p) => p[0]);
    const ys = points.map((p) => p[1]);
    const minX = Math.min(...xs);
    const minY = Math.min(...ys);
    const w = Math.max(Math.max(...xs) - minX, 1e-9);
    const h = Math.max(Math.max(...ys) - minY, 1e-9);
    const s = Math.min((cellW - 2 * inset) / w, (cellH - 2 * inset) / h);
    const ox = (index % cols) * cellW + (cellW - w * s) / 2;
    const oy = Math.floor(index / cols) * cellH + (cellH - h * s) / 2;
    const sampled = Array.from({ length: 41 }, (_, k) => nonicAt(points, k / 40));
    // within a cell the model's y is flipped once, like the pad: y up, screen down
    paths.push(catmullRomPath(sampled, (p) => {
      const x = ox + (p[0] - minX) * s;
      const y = oy + (h - (p[1] - minY)) * s;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    }));
  });
  // The sheet is drawn in pad units, so the view must be the whole pad. Without
  // this the base curve's fit (which runs on load, before the manifest arrives)
  // scales the 100 curves off the edge: a blank pad, on a slower machine.
  view.s = 1;
  view.tx = 0;
  view.ty = 0;
  fitPending = false;
  applyView();
  // the pad's own legend and note would sit on the first and last row
  document.getElementById("ql-legend")?.setAttribute("visibility", "hidden");
  document.getElementById("ql-pad-note")?.setAttribute("visibility", "hidden");
  els.spine.setAttribute("d", paths.join(" "));
  for (const key of ["outline", "chain", "railsLeft", "railsRight", "guide", "enclosed"] as const) {
    els[key].setAttribute("d", "");
  }
  els.points.replaceChildren();
  // the three side panels belong to one curve; with 100 on the pad they would
  // otherwise keep showing whichever curve was there before
  for (const key of ["insetSpine", "insetChain", "reducedSpine"] as const) {
    els[key].setAttribute("d", "");
  }
  els.insetPoints.replaceChildren();
  els.reducedPoints.replaceChildren();
  els.reducedText.textContent = "";
  els.formula.textContent = "";
  els.formulaPretty.replaceChildren();
  els.twelfths.textContent = "";
  const crossing = curves.filter((curve) => curve.gesture.crossings > 0).length;
  els.readout.textContent =
    `${curves.length} autodraw curves, ${cols} across · ${crossing} cross themselves · ` +
    `press autodraw to step through them`;
}

async function showSheet(): Promise<void> {
  const curves = await loadAutodraw();
  if (curves.length === 0) {
    els.loadStatus.textContent = "autodraw manifest is empty — run scripts/autodraw-quintics.ts";
    return;
  }
  autodrawOn = false;
  autodrawBar(false);
  drawSheet(curves);
  els.loadStatus.textContent = `${curves.length} autodraw curves on one pad`;
}

// The controls are always live: no URL, no pad tap, no focus needed.
const startButton = document.getElementById("ql-autodraw-start");
startButton?.addEventListener("click", () => {
  void showAutoCurve(autodrawOn ? autodrawIndex : 0);
});
document.getElementById("ql-autodraw-sheet")?.addEventListener("click", () => {
  void showSheet();
});
document.getElementById("ql-prev")?.addEventListener("click", () => {
  void showAutoCurve(autodrawIndex - 1);
});
document.getElementById("ql-next")?.addEventListener("click", () => {
  void showAutoCurve(autodrawIndex + 1);
});
document.getElementById("ql-territory")?.addEventListener("click", (event) => {
  showTerritory = !showTerritory;
  deskState.territory = showTerritory;
  saveDesk();
  const button = event.currentTarget as HTMLButtonElement;
  button.setAttribute("aria-pressed", String(showTerritory));
  els.enclosed.setAttribute("d", showTerritory && !sheetMode ? lastRing : "");
});
window.addEventListener("keydown", (event) => {
  if (!autodrawOn) return;
  if (event.key === "ArrowRight") void showAutoCurve(autodrawIndex + 1);
  if (event.key === "ArrowLeft") void showAutoCurve(autodrawIndex - 1);
});

/** `?autodraw=N` or `?sheet`. Resolves to true when it took over the page. */
/** Open any registry curve by uid: ?uid=c-0022 (a saved nonic, or the curve's own rows). */
async function loadSavedNonic(uid: string): Promise<boolean> {
  try {
    const response = await fetch(`/api/nonic-points/${encodeURIComponent(uid)}`);
    if (!response.ok) return false;
    const data = (await response.json()) as {
      uid?: string;
      name?: string;
      source?: string;
      degree?: number;
      points?: [number, number][];
    };
    const stored = data.points;
    if (!Array.isArray(stored) || stored.length !== 10) {
      if (data.degree && Number(data.degree) > 9) {
        els.readout.textContent =
          `${uid} is degree ${data.degree}: above a nonic, so it has ${stored?.length ?? "?"} control points, not ten. ` +
          "A nonic cannot hold it exactly; the degree-9 lab is the wrong room for this curve.";
      }
      return false;
    }
    const control = fitCurveControl(stored as Point[], WIDTH, HEIGHT);
    baseGuide = null;
    baseControl = null;
    baseUid = String(data.uid || uid);
    labUid = baseUid;
    labName = String(data.name || uid);
    showChosenName(labUid, labName);
    if (data.source === "rows" && Number(data.degree) > 9) {
      els.readout.textContent =
        `${uid} is degree ${data.degree}: its own curve is above a nonic, so the ten points are the exact curve lifted to 9 only as far as they reach`;
    }
    autoControl = control;
    currentControl = control;
    stroke = Array.from({ length: 121 }, (_, i) => nonicAt(control, i / 120));
    influencePoints = [];
    influenceSelected = null;
    clearHistory();
    fitPending = true;
    schedule();
    setTimeout(() => rememberCurve(), 0);
    return true;
  } catch {
    return false;
  }
}

async function bootAutodraw(): Promise<boolean> {
  const params = new URLSearchParams(location.search);
  if (params.has("uid")) {
    const loaded = await loadSavedNonic(String(params.get("uid")));
    if (loaded) return true;
  }
  if (!params.has("sheet") && !params.has("autodraw")) {
    // no URL: bring back the exact curve last worked on, ten points and all
    if (Array.isArray(deskState.points) && deskState.points.length === 10) {
      const control = deskState.points.map(([x, y]) => [x, y] as Point);
      labUid = deskState.uid || "q9-lab-draft";
      labName = deskState.name || "sandbox draft";
      showChosenName(labUid, labName);
      autoControl = control;
      currentControl = control.map(([x, y]) => [x, y] as Point);
      stroke = control.map(([x, y]) => [x, y] as Point);
      fitPending = true;
      schedule();
      return true;
    }
    // otherwise the curve the last session was on, if the desk remembers one
    if (deskState.index > 0) {
      try {
        await showAutoCurve(deskState.index);
        return true;
      } catch {
        return false;
      }
    }
    return false;
  }
  try {
    if (params.has("sheet")) {
      await showSheet();
      return true;
    }
    const start = Number(params.get("autodraw") ?? "0");
    await showAutoCurve(Number.isFinite(start) ? start : 0);
    return true;
  } catch {
    els.loadStatus.textContent =
      "autodraw could not load — is the dev server serving /quintic-autodraw/manifest.json?";
    return true;
  }
}

// Open on the first base curve, so the pad shows a classic quintic at once.
stroke = DEMO.map((p) => [...p] as Point);
schedule();

restoreDesk();
paintManual();

// the URL decides: ?autodraw=N, ?sheet, or the first base curve above
void bootAutodraw();

// the point HUD: its chosen points are the control points, drawn directly
window.addEventListener("nonic:control", (event) => {
  const points = (event as CustomEvent<Point[]>).detail;
  if (!Array.isArray(points) || points.length < 2) return;
  baseGuide = null;
  baseControl = null;
  baseUid = "";

  labUid = "q9-lab-draft";
  labName = "sandbox draft";
  // fewer points than a nonic holds: raise the lower-degree curve exactly
  const control = points.length === 10
    ? points.map(([x, y]) => [x, y] as Point)
    : elevate(points.map(([x, y]) => [x, y] as Point), points.length - 1, 9);
  autoControl = control;
  stroke = control.map(([x, y]) => [x, y] as Point);
  schedule();
});

/** Draw mode: an empty pad whose clicks place points; adjust mode: the curve's points. */
function setPadMode(mode: "adjust" | "draw"): void {
  padMode = mode;
  const select = document.getElementById("ql-pad-mode") as HTMLSelectElement | null;
  if (select && select.value !== mode) select.value = mode;
  select?.classList.toggle("drawing", mode === "draw");
  if (mode === "draw") {
    // deliberately empty: clicks are the only thing that makes a curve here
    rawStroke = [];
    stroke = [];
    autoControl = null;
    currentControl = null;
    influencePoints = [];
    influenceSelected = null;
    clearHistory();
    window.dispatchEvent(new CustomEvent("nonic:show", { detail: [] }));
    els.readout.textContent = "draw mode: click to place points, drag to draw; rejoin adjust to keep the curve";
    schedule();
  }
}
document.getElementById("ql-pad-mode")?.addEventListener("change", (event) => {
  setPadMode((event.target as HTMLSelectElement).value === "draw" ? "draw" : "adjust");
});
/** Cluster values within a tolerance and return each value's cluster mean, in whole px. */
function lattice(values: number[], tolerance: number): number[] {
  const order = values.map((v, i) => [v, i] as [number, number]).sort((a, b) => a[0] - b[0]);
  const groups: number[][] = [];
  let current: number[] = [order[0][1]];
  for (let k = 1; k < order.length; k += 1) {
    if (order[k][0] - order[k - 1][0] <= tolerance) current.push(order[k][1]);
    else { groups.push(current); current = [order[k][1]]; }
  }
  groups.push(current);
  const out = [...values];
  for (const group of groups) {
    const mean = Math.round(group.reduce((sum, i) => sum + values[i], 0) / group.length);
    for (const i of group) out[i] = mean;
  }
  return out;
}

/**
 * Tidy: put every point on one orthogonal lattice, whole pixels.
 *
 * Operator, 2026-12-03: "i wanted to simplify it so the control points were orthogonal to
 * each other or the same". Points whose x (or y) agree within 20 px take the same whole
 * number, so pairs end up on one vertical or horizontal line, and pairs that already
 * agree become one point. The curve's move is measured and reported, not assumed small.
 */
document.getElementById("ql-tidy")?.addEventListener("click", () => {
  if (!currentControl) return;
  const before = currentControl.map(([x, y]) => [x, y] as Point);
  const xs = lattice(before.map((p) => p[0]), 20);
  const ys = lattice(before.map((p) => p[1]), 20);
  const tidy = before.map(([,], i) => [xs[i], ys[i]] as Point);
  let worst = 0;
  for (let k = 0; k <= 200; k += 1) {
    const t = k / 200;
    const a = nonicAt(before, t);
    const b = nonicAt(tidy, t);
    worst = Math.max(worst, Math.hypot(a[0] - b[0], a[1] - b[1]));
  }
  const coincident = tidy.filter((p, i) => tidy.some((q, j) => j !== i && q[0] === p[0] && q[1] === p[1])).length;
  rememberMove(before);
  autoControl = tidy.map(([x, y]) => [x, y] as Point);
  currentControl = tidy.map(([x, y]) => [x, y] as Point);
  stroke = tidy.map(([x, y]) => [x, y] as Point);
  window.dispatchEvent(new CustomEvent("nonic:show", { detail: currentControl }));
  schedule();
  const note = document.getElementById("ql-undo-note");
  if (note) {
    note.textContent =
      `tidy: ${new Set(tidy.map((p) => p[0])).size} columns, ${new Set(tidy.map((p) => p[1])).size} rows, ` +
      `${coincident} points on another point; the curve moves ${worst.toFixed(1)} px at most`;
  }
});

document.getElementById("ql-pan")?.addEventListener("click", () => {
  panMode = !panMode;
  const button = document.getElementById("ql-pan");
  button?.setAttribute("aria-pressed", String(panMode));
  pad.style.cursor = panMode ? "grab" : "";
});

/** Put the points back as they were before the last move, and redraw every view. */
function undoPoints(): boolean {
  const previous = undoMove();
  if (!previous) return false;
  autoControl = previous.map(([x, y]) => [x, y] as Point);
  currentControl = previous.map(([x, y]) => [x, y] as Point);
  stroke = previous.map(([x, y]) => [x, y] as Point);
  influencePoints = [];
  influenceSelected = null;
  fitPending = false;
  window.dispatchEvent(new CustomEvent("nonic:show", { detail: currentControl }));
  schedule();
  return true;
}

document.getElementById("ql-undo")?.addEventListener("click", () => {
  const had = undoPoints();
  const status = document.getElementById("ql-undo-note");
  if (status) status.textContent = had ? "move undone" : "nothing to undo";
});

window.addEventListener("keydown", (event) => {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "z" && !event.shiftKey) {
    event.preventDefault();
    undoPoints();
  }
});

// a point selected in the 63 grid shows its own stem and window on the pad
window.addEventListener("nonic:select", (event) => {
  const index = (event as CustomEvent<number>).detail;
  if (Number.isInteger(index) && index !== null && index >= 0) {
    if (!influencePoints.includes(index)) influencePoints.push(index);
    influenceSelected = index;
  } else {
    influencePoints = [];
    influenceSelected = null;
  }
  schedule();
});

// the grid's drags are control-point moves
window.addEventListener("nonic:points", (event) => {
  const points = (event as CustomEvent<Point[]>).detail;
  if (!Array.isArray(points) || points.length !== 10) return;
  setTimeout(() => rememberCurve(), 0);
  autoControl = points.map(([x, y]) => [x, y] as Point);
  currentControl = autoControl;
  baseGuide = null;
  schedule();
});
