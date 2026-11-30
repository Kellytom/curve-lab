// The quintic sandbox in a real browser: draw on the pad, read the numbers.
//
//   node app/scripts/check-quintic-lab.mjs
//
// It proves the page is not just markup: the script must load, a pointer drag must
// become a stroke, the outline must be a cubic chain, and a control must change the
// readout. A page error or a failed assertion exits 1.

import { chromium } from "playwright-core";
import { gotoStable } from "./lib/navigate.mjs";

const EXE = process.env.CHROME_PATH || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const URL = process.env.QUINTIC_LAB_URL || "http://127.0.0.1:4321/quintic-lab";

const browser = await chromium.launch({ executablePath: EXE });
const page = await browser.newPage({ viewport: { width: 1200, height: 1000 } });
const errors = [];
page.on("pageerror", (error) => errors.push(`pageerror: ${error}`));
page.on("console", (message) => {
  if (message.type() === "error") errors.push(`console: ${message.text()}`);
});

const failures = [];
const check = (ok, what) => {
  if (!ok) failures.push(what);
};

await gotoStable(page, URL);
await page.waitForFunction(
  () => {
    const el = document.getElementById("ql-readout");
    return el && /span/.test(el.textContent || "");
  },
  { timeout: 20000 },
);

// the demo stroke is drawn on load: outline, spine and six-point marks exist
const state = await page.evaluate(() => ({
  readout: document.getElementById("ql-readout")?.textContent || "",
  outline: document.getElementById("ql-outline")?.getAttribute("d") || "",
  spine: document.getElementById("ql-spine")?.getAttribute("d") || "",
  marks: document.querySelectorAll("#ql-points circle").length,
  spans: Number((document.getElementById("ql-spans-slider") || {}).value),
}));
check(/span/.test(state.readout), "the readout names the spans");
check(state.outline.includes("C "), "the outline is a cubic chain, not a polyline");
check(state.outline.trim().endsWith("Z"), "the outline closes");
check(state.spine.length > 200, "the spine is drawn");
check(state.marks === state.spans * 6, `${state.marks} marks for ${state.spans} spans`);

// a pointer drag makes a new stroke: the readout changes and the guide follows it
const before = state.readout;
const box = await page.locator("#ql-pad").boundingBox();
await page.mouse.move(box.x + 120, box.y + 120);
await page.mouse.down();
for (let i = 1; i <= 24; i += 1) {
  const t = i / 24;
  await page.mouse.move(box.x + 120 + 700 * t, box.y + 260 + 120 * Math.sin(2 * Math.PI * t));
}
await page.mouse.up();
await page.waitForTimeout(300);

const after = await page.evaluate(() => ({
  readout: document.getElementById("ql-readout")?.textContent || "",
  guide: document.getElementById("ql-guide")?.getAttribute("d") || "",
  misses: document.querySelectorAll("#ql-points circle").length,
}));
check(after.guide.startsWith("M "), "the drawn guide is on the page");
check(after.readout !== before, "the readout follows the new stroke");
check(/stroke→quintic/.test(after.readout), "the readout reports the stroke→quintic miss");

// the lower display: curve and six points, fitted to their own frame
const inset = await page.evaluate(() => ({
  transform: document.getElementById("ql-inset-view")?.getAttribute("transform") || "",
  marks: document.querySelectorAll("#ql-inset-points circle").length,
  spine: document.getElementById("ql-inset-spine")?.getAttribute("d") || "",
}));
check(/scale\(/.test(inset.transform), "the lower display fits the points");
check(inset.marks === 6, "the lower display marks all six points");
check(inset.spine.includes("L "), "the lower display draws the curve");

// the third display: the same curve reduced to whole-px points, with its cost
const reduced = await page.evaluate(() => ({
  marks: document.querySelectorAll("#ql-reduced-points circle").length,
  spine: document.getElementById("ql-reduced-spine")?.getAttribute("d") || "",
  text: document.getElementById("ql-reduced-text")?.textContent || "",
}));
check(reduced.marks === 6, "the reduced display marks six whole-px points");
check(reduced.spine.includes("L "), "the reduced display draws the curve");
check(/worst [0-9.]+ px/.test(reduced.text), "the distilled display measures its cost");
check(/degree[- ][1-5]/.test(reduced.text), "the distilled display names its degree");
const parabola = await page.evaluate(async () => {
  const select = document.getElementById("ql-base");
  select.value = "q6-parabola-01";
  select.dispatchEvent(new globalThis.Event("change", { bubbles: true }));
  await new Promise((r) => globalThis.requestAnimationFrame(() => globalThis.requestAnimationFrame(r)));
  return document.getElementById("ql-reduced-text")?.textContent || "";
});
check(/degree-2/.test(parabola), "the parabola is read as a degree-2 curve");
const formula = await page.$eval("#ql-formula", (el) => el.textContent || "");
check(/y = /.test(formula), "a portable formula is printed");
check(/control points/.test(formula), "the formula names its control points");
check(/px per unit/.test(formula), "the formula says where its frame sits");
const pretty = await page.evaluate(() => ({
  katex: document.querySelectorAll("#ql-formula-pretty .katex").length,
  display: document.querySelectorAll("#ql-formula-pretty .katex-display").length,
}));
check(pretty.katex >= 1 && pretty.display >= 1, "the formula is also drawn as HTML (KaTeX)");
const twelfthsLine = await page.$eval("#ql-twelfths", (el) => el.textContent || "");
check(/on a 1\/[0-9]+ grid of 1024, exactly: \(/.test(twelfthsLine), "the exact grid line is in the box");
check(/worst [0-9.]+ px/.test(twelfthsLine), "the twelfths line carries its cost");
const visible = await page.$eval("#ql-formula-pretty .katex-html", (el) => el.textContent || "");
check(/≤/.test(visible) && !/quad/.test(visible), "the rendered formula shows ≤, not TeX source");

const parametric = await page.evaluate(async () => {
  const select = document.getElementById("ql-base");
  select.value = "q6-volute-01";
  select.dispatchEvent(new globalThis.Event("change", { bubbles: true }));
  await new Promise((r) => globalThis.requestAnimationFrame(() => globalThis.requestAnimationFrame(r)));
  return document.getElementById("ql-formula")?.textContent || "";
});
check(/^B\(t\) = /.test(parametric), "a curve that turns back keeps its B(t) form");
check(/x\(t\) = /.test(parametric) && /y\(t\) = /.test(parametric), "and prints x(t) and y(t) separately");

// a control changes the drawing: the swell in the middle
const wide = await page.evaluate(async () => {
  const slider = document.getElementById("ql-middle-slider");
  slider.value = "30";
  slider.dispatchEvent(new globalThis.Event("input", { bubbles: true }));
  await new Promise((r) => globalThis.requestAnimationFrame(() => globalThis.requestAnimationFrame(r)));
  return {
    readout: document.getElementById("ql-readout")?.textContent || "",
    outline: document.getElementById("ql-outline")?.getAttribute("d") || "",
  };
});
check(/width /.test(wide.readout), "the readout reports the width");
check(wide.outline.length > 200, "the outline survives a width change");

// a base quintic from the dropdown draws its own curve
const based = await page.evaluate(async () => {
  const select = document.getElementById("ql-base");
  select.value = "q6-volute-01";
  select.dispatchEvent(new globalThis.Event("change", { bubbles: true }));
  await new Promise((r) => globalThis.requestAnimationFrame(() => globalThis.requestAnimationFrame(r)));
  return {
    value: select.value,
    readout: document.getElementById("ql-readout")?.textContent || "",
    spine: document.getElementById("ql-spine")?.getAttribute("d") || "",
    chain: document.getElementById("ql-chain")?.getAttribute("d") || "",
    options: select.options.length,
    fullnessEnabled: !(document.getElementById("ql-fullness-slider")?.disabled ?? true),
  };
});
check(based.options >= 20, "the dropdown carries the classic quintics");
check(based.value === "q6-volute-01", "a base can be chosen");
check(/stroke→quintic/.test(based.readout), "a chosen base reports its miss");
check(based.spine.length > 200, "a chosen base draws its curve");
check(/joins G[123]/.test(based.readout), "the readout reports the join continuity");
check(based.chain.includes("C "), "the cubic chain is drawn as beziers");
check(based.fullnessEnabled, "fullness stays live on a base curve");

const fuller = await page.evaluate(async () => {
  const slider = document.getElementById("ql-fullness-slider");
  slider.value = "6";
  slider.dispatchEvent(new globalThis.Event("input", { bubbles: true }));
  await new Promise((r) => globalThis.requestAnimationFrame(() => globalThis.requestAnimationFrame(r)));
  return {
    readout: document.getElementById("ql-readout")?.textContent || "",
    spine: document.getElementById("ql-spine")?.getAttribute("d") || "",
  };
});
check(fuller.spine !== based.spine, "fullness reshapes a base curve");
check(/from q6-volute-01 · α 1\/2/.test(fuller.readout), "the readout names the fullness and the base");
check(await page.$eval("#ql-fullness-box", (el) => el.value === "1/2"), "the fraction box shows 1/2");

// the range is open for play, and changing fullness refits the view
const extreme = await page.evaluate(async () => {
  const fine = document.getElementById("ql-fullness-slider");
  const offset = document.getElementById("ql-offset-slider");
  fine.value = "12";
  fine.dispatchEvent(new globalThis.Event("input", { bubbles: true }));
  offset.value = "2";
  offset.dispatchEvent(new globalThis.Event("input", { bubbles: true }));
  await new Promise((r) => globalThis.requestAnimationFrame(() => globalThis.requestAnimationFrame(r)));
  return {
    fine: [fine.min, fine.max],
    offset: [offset.min, offset.max],
    readout: document.getElementById("ql-readout")?.textContent || "",
    transform: document.getElementById("ql-view")?.getAttribute("transform") || "",
  };
});
const basedScale = Number((/scale\(([0-9.]+)\)/.exec(based.transform) || [])[1]);
check(extreme.fine[0] === "0" && extreme.fine[1] === "12", "the fine fullness is 0 to 12 twelfths");
check(extreme.offset[0] === "-12" && extreme.offset[1] === "12", "the multiplier is -12 to 12");
check(/α 2\/1/.test(extreme.readout), "an extreme fullness is named as a fraction");
// The view fits the DRAWN curve now, not the handles (a loop's handles reach far
// past the loop). A fuller curve can therefore need a zoom in or a zoom out, so
// the assertion is that the fit happened, not which way.
const scale = Number((/scale\(([0-9.]+)\)/.exec(extreme.transform) || [])[1]);
check(Number.isFinite(scale) && scale > 0, `changing fullness refits the view: ${extreme.transform}`);
check(scale !== basedScale, "the fullness change moved the view");

// the multiplier steps over zero: a zero fullness is not a useful stop
const overZero = await page.evaluate(async () => {
  const m = document.getElementById("ql-offset-slider");
  m.value = "6";
  m.dispatchEvent(new globalThis.Event("input", { bubbles: true }));
  await new Promise((r) => globalThis.requestAnimationFrame(() => globalThis.requestAnimationFrame(r)));
  m.value = "0";
  m.dispatchEvent(new globalThis.Event("input", { bubbles: true }));
  await new Promise((r) => globalThis.requestAnimationFrame(() => globalThis.requestAnimationFrame(r)));
  return { value: m.value, box: document.getElementById("ql-fullness-box")?.value || "" };
});
check(overZero.value === "1", "times steps over zero");
check(overZero.box === "1/1", "zero is not a reachable fullness");

// the optional G3 join: exact at the join, and it says what it cost
const withG3 = await page.evaluate(async () => {
  // G3 is a two-cubic join: loosen the tolerance so the chain is two cubics
  const tolerance = document.getElementById("ql-tolerance-slider");
  tolerance.value = "1";
  tolerance.dispatchEvent(new globalThis.Event("input", { bubbles: true }));
  await new Promise((r) => globalThis.requestAnimationFrame(() => globalThis.requestAnimationFrame(r)));
  const select = document.getElementById("ql-join");
  select.value = "g3";
  select.dispatchEvent(new globalThis.Event("change", { bubbles: true }));
  await new Promise((r) => globalThis.requestAnimationFrame(() => globalThis.requestAnimationFrame(r)));
  return {
    readout: document.getElementById("ql-readout")?.textContent || "",
    chain: document.getElementById("ql-chain")?.getAttribute("d") || "",
  };
});
check(/joins G3 \(moved [0-9.]+ px\)/.test(withG3.readout), "the G3 join reports its cost");
check(withG3.chain !== based.chain, "the G3 join redraws the chain");

// the width can sit at the beginning, the middle or the end
const peakAtStart = await page.evaluate(async () => {
  const select = document.getElementById("ql-peak");
  select.value = "0.08";
  select.dispatchEvent(new globalThis.Event("change", { bubbles: true }));
  await new Promise((r) => globalThis.requestAnimationFrame(() => globalThis.requestAnimationFrame(r)));
  return document.getElementById("ql-outline")?.getAttribute("d") || "";
});
check(peakAtStart !== wide.outline, "the width position changes the outline");

// pan and zoom: the wheel scales, shift-drag moves, Fit resets
await page.mouse.move(400, 420);
await page.mouse.wheel(0, -400);
const zoomed = await page.$eval("#ql-view", (el) => el.getAttribute("transform") || "");
check(/scale\([2-9]/.test(zoomed) || /scale\(1\.[1-9]/.test(zoomed), "the wheel zooms in");
await page.keyboard.down("Shift");
await page.mouse.move(400, 420);
await page.mouse.down();
await page.mouse.move(460, 450);
await page.mouse.up();
await page.keyboard.up("Shift");
const panned = await page.$eval("#ql-view", (el) => el.getAttribute("transform") || "");
check(panned !== zoomed, "shift-drag pans");
await page.click("#ql-fit");
const fitted = await page.$eval("#ql-view", (el) => el.getAttribute("transform") || "");
check(/scale\(1\)/.test(fitted) && /translate\(0 0\)/.test(fitted), "Fit resets the view");

// mirror: draw one half, see the other half appear
// a first stroke clears the base and brings the mirror controls back
await page.mouse.move(480, 420);
await page.mouse.down();
await page.mouse.move(560, 380, { steps: 10 });
await page.mouse.up();
await page.waitForTimeout(200);
await page.selectOption("#ql-mirror", "right");
await page.mouse.move(560, 460);
await page.mouse.down();
await page.mouse.move(700, 380, { steps: 15 });
await page.mouse.move(820, 340, { steps: 15 });
await page.mouse.up();
await page.waitForTimeout(300);
const mirrored = await page.evaluate(() => {
  const d = document.getElementById("ql-guide")?.getAttribute("d") || "";
  const pts = [...d.matchAll(/([0-9.]+),([0-9.]+)/g)].map((m) => Number(m[1]));
  return {
    axis: Number(document.getElementById("ql-axis")?.getAttribute("x1") || 0),
    minX: Math.min(...pts),
    maxX: Math.max(...pts),
    readout: document.getElementById("ql-readout")?.textContent || "",
  };
});
check(mirrored.axis > 0, "the mirror axis is drawn");
check(
  mirrored.minX < mirrored.axis && mirrored.maxX > mirrored.axis,
  "the mirrored half is on the other side of the axis",
);
check(/span/.test(mirrored.readout), "the mirrored drawing is reduced like any stroke");
const symmetry = await page.evaluate(() => {
  const file = JSON.parse(document.getElementById("ql-json").value);
  const P = file.record.curves[0].spans[0].points;
  const a = (P[0][0] + P[5][0]) / 2;
  return [0, 1, 2].map((i) => {
    const j = 5 - i;
    return Math.max(Math.abs(P[i][0] + P[j][0] - 2 * a), Math.abs(P[i][1] - P[j][1]));
  });
});
check(Math.max(...symmetry) <= 1, `the mirrored curve's halves are the same (${symmetry})`);

// the end method: the shadow becomes the second half on release
await page.selectOption("#ql-mirror-method", "end");
await page.mouse.move(450, 420);
await page.mouse.down();
await page.mouse.move(600, 500, { steps: 15 });
await page.mouse.move(700, 540, { steps: 15 });
await page.mouse.up();
await page.waitForTimeout(300);
const ended = await page.evaluate(() => {
  const d = document.getElementById("ql-guide")?.getAttribute("d") || "";
  const pts = [...d.matchAll(/([0-9.]+),([0-9.]+)/g)].map((m) => Number(m[1]));
  return {
    axis: Number(document.getElementById("ql-axis")?.getAttribute("x1") || 0),
    maxX: Math.max(...pts),
  };
});
check(ended.axis > 0 && ended.maxX > ended.axis, "the shadow became the second half");

// the three turn/flip modes: a half turn draws no axis, the diagonal draws a 45-degree one
async function guideBounds() {
  return page.evaluate(() => {
    const d = document.getElementById("ql-guide")?.getAttribute("d") || "";
    const pts = [...d.matchAll(/(-?[0-9.]+),(-?[0-9.]+)/g)].map((m) => [Number(m[1]), Number(m[2])]);
    const xs = pts.map((p) => p[0]);
    const ys = pts.map((p) => p[1]);
    const axis = ["x1", "y1", "x2", "y2"].map((a) =>
      Number(document.getElementById("ql-axis")?.getAttribute(a) || 0),
    );
    return {
      minX: Math.min(...xs),
      maxX: Math.max(...xs),
      minY: Math.min(...ys),
      maxY: Math.max(...ys),
      axis,
      readout: document.getElementById("ql-readout")?.textContent || "",
    };
  });
}

// a plain three-point stroke: one span, so the formula check below still sees a
// polynomial. The boxes are compared against this same stroke.
async function drawPlain() {
  await page.mouse.move(500, 500);
  await page.mouse.down();
  await page.mouse.move(620, 380, { steps: 15 });
  await page.mouse.move(700, 320, { steps: 15 });
  await page.mouse.up();
  await page.waitForTimeout(400);
}

await page.selectOption("#ql-mirror", "none");
await page.selectOption("#ql-mirror-method", "middle");
await drawPlain();
const plain = await guideBounds();

// z: the copy is the half turn about the FIRST point, so it reaches left and down
await page.selectOption("#ql-mirror", "z");
await page.waitForTimeout(300);
const zed = await guideBounds();
check(
  zed.axis.every((v) => v === 0),
  "z draws no axis line",
);
check(/span/.test(zed.readout), "z is reduced like any stroke");
check(zed.minX < plain.minX - 20, `the z copy sits left of the first point (${zed.minX})`);

// s: the same turn about the LAST point, so it reaches right and up instead
await page.selectOption("#ql-mirror", "s");
await page.waitForTimeout(300);
const essed = await guideBounds();
check(
  essed.axis.every((v) => v === 0),
  "s draws no axis line",
);
check(/span/.test(essed.readout), "s is reduced like any stroke");
check(essed.maxX > plain.maxX + 20, `the s copy sits right of the last point (${essed.maxX})`);
check(Math.abs(essed.maxX - zed.maxX) > 20, "z and s are different figures");

// diagonal: a line at 45 degrees, and the copy lands across it
await page.selectOption("#ql-mirror", "diagonal");
await page.waitForTimeout(300);
const flipped = await guideBounds();
check(flipped.axis[2] > flipped.axis[0], "the diagonal draws a line");
check(
  Math.abs(Math.abs(flipped.axis[3] - flipped.axis[1]) - Math.abs(flipped.axis[2] - flipped.axis[0])) < 1,
  "the diagonal line is at 45 degrees",
);
check(/span/.test(flipped.readout), "the diagonal is reduced like any stroke");

await page.selectOption("#ql-mirror", "none");
await page.waitForTimeout(400);
await page.selectOption("#ql-mirror-method", "middle");

// reset restores every control, and download offers the draft file
await page.evaluate(() => {
  const slider = document.getElementById("ql-middle-slider");
  slider.value = "30";
  slider.dispatchEvent(new globalThis.Event("input", { bubbles: true }));
});
await page.click("#ql-reset");
await page.waitForTimeout(200);
const reset = await page.evaluate(() => ({
  box: document.getElementById("ql-fullness-box")?.value || "",
  middle: document.getElementById("ql-middle")?.textContent || "",
  join: document.getElementById("ql-join")?.value || "",
}));
check(reset.box === "1/1", "Reset restores the fullness to 1/1");
check(reset.middle === "14.0", "Reset restores the middle width");
check(reset.join === "g1", "Reset restores the G1 join");

const [download] = await Promise.all([
  page.waitForEvent("download", { timeout: 5000 }).catch(() => null),
  page.click("#ql-download"),
]);
check(
  download?.suggestedFilename() === "q6-lab-draft.quintic.json",
  "Download offers q6-lab-draft.quintic.json",
);
check(
  await page.$eval(
    "a[href='/quintic-explained.html']",
    (el) => el.textContent?.includes("explainer") ?? false,
  ),
  "the page links to the explainer",
);

// load the file back: change a control, feed the saved draft, see it restored
const draft = await page.$eval("#ql-json", (el) => el.value);
await page.evaluate(() => {
  const slider = document.getElementById("ql-middle-slider");
  slider.value = "30";
  slider.dispatchEvent(new globalThis.Event("input", { bubbles: true }));
});
await page.setInputFiles("#ql-load-file", {
  name: "draft.quintic.json",
  mimeType: "application/json",
  buffer: Buffer.from(draft, "utf8"),
});
await page.waitForTimeout(400);
const loaded = await page.evaluate(() => ({
  status: document.getElementById("ql-load-status")?.textContent || "",
  middle: document.getElementById("ql-middle")?.textContent || "",
  box: document.getElementById("ql-fullness-box")?.value || "",
  readout: document.getElementById("ql-readout")?.textContent || "",
}));
check(/^loaded /.test(loaded.status), `the file loads: ${loaded.status}`);
check(
  loaded.middle === "14.0",
  `the loaded view restores the middle width (${loaded.status} / ${loaded.middle})`,
);
check(loaded.box === "1/1", "the loaded view restores the fullness");
check(/from |base /.test(loaded.readout), "the loaded curve is on the pad");

const savedFormula = await page.evaluate(() => JSON.parse(document.getElementById("ql-json").value).formula);
check(
  savedFormula?.kind === "polynomial" && /^y = /.test(savedFormula?.text ?? ""),
  "the JSON carries the actual formula",
);
check(Array.isArray(savedFormula?.latex) && savedFormula.latex.length > 0, "the JSON carries the LaTeX too");
check(/grid of 1024/.test(savedFormula?.twelfths ?? ""), "the JSON carries the twelfths line");

// a two-span file is refused, not trimmed
const twoSpans = JSON.parse(draft);
const span = twoSpans.record.curves[0].spans[0];
twoSpans.record.curves[0].spans = [span, { ...span, uid: "q6-lab-draft:1" }];
await page.setInputFiles("#ql-load-file", {
  name: "two.quintic.json",
  mimeType: "application/json",
  buffer: Buffer.from(JSON.stringify(twoSpans), "utf8"),
});
await page.waitForTimeout(300);
const refused = await page.$eval("#ql-load-status", (el) => el.textContent || "");
check(/one span/.test(refused), `a two-span file is refused (${refused})`);

for (const message of errors) failures.push(message);
await browser.close();

if (failures.length) {
  console.error("FAIL");
  for (const failure of failures) console.error("  -", failure);
  process.exit(1);
}
console.log("ok  quintic sandbox: script loaded, drag drew, controls change the drawing");
