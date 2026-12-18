/**
 * app/src/scripts/variety-turtle-desk.ts — wiring for /variety-turtle/.
 * No geometry or SVG rules live here; they are in app/src/lib/turtle-*.ts.
 */

import {
  TURTLE_EXAMPLE_SCRIPT,
  TURTLE_EXAMPLE_SENTENCE,
  scaleTurtleScript,
  translateTurtleSentence,
} from "../lib/turtle-commands.ts";
import {
  buildTurtle,
  headingDegrees,
  turtleRecordPayload,
  type TurtleBuildResult,
} from "../lib/turtle-path.ts";
import { turtleSvg } from "../lib/turtle-svg.ts";
import { TURTLE_GALLERY } from "../lib/turtle-gallery.ts";
import { varietyFitExplanation, varietyParamSummary } from "../lib/variety-solver.ts";
import { qLabel } from "../lib/exact-rational.ts";
import {
  moveTurtleEditPoint,
  nudgeTurtleCurve,
  setTurtlePointHeading,
  setTurtlePointLength,
  setTurtlePointRadius,
  setTurtlePointSide,
  turtleEditPoints,
  type TurtleEditPoint,
  type TurtleEditOutcome,
} from "../lib/turtle-edit.ts";

const state = {
  sidesVisible: true,
  problemsVisible: false,
  selectedPointId: null as string | null,
  sourceSentence: TURTLE_EXAMPLE_SENTENCE,
  excludeFitFamilies: undefined as string[] | undefined,
  result: null as TurtleBuildResult | null,
  savedRows: [] as Array<Record<string, unknown>>,
  message: "",
};

const $ = <T extends HTMLElement>(id: string): T | null => document.querySelector<T>(`#${id}`);
const escapeHtml = (text: string): string =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

function updateLineNumbers(script: string): void {
  const pre = $("turtle-line-numbers");
  const area = $<HTMLTextAreaElement>("turtle-script");
  if (!pre) return;
  const count = Math.max(1, script.split("\n").length);
  pre.textContent = Array.from({ length: count }, (_, i) => `${i + 1}`).join("\n");
  if (area) pre.scrollTop = area.scrollTop;
}

function applyVisibility(): void {
  const figure = $("turtle-figure");
  if (figure) {
    figure.classList.toggle("hide-sides", !state.sidesVisible);
    figure.classList.toggle("hide-problems", !state.problemsVisible);
  }
  const sidesButton = $<HTMLButtonElement>("turtle-toggle-sides");
  if (sidesButton) {
    sidesButton.textContent = state.sidesVisible ? "hide side curves" : "show side curves";
    sidesButton.setAttribute("aria-pressed", state.sidesVisible ? "true" : "false");
  }
  const problemsButton = $<HTMLButtonElement>("turtle-toggle-problems");
  const problemsCount = state.result?.problems.length ?? 0;
  if (problemsButton) {
    problemsButton.hidden = problemsCount === 0;
    problemsButton.textContent = `${state.problemsVisible ? "hide" : "show"} problems (${problemsCount})`;
    problemsButton.setAttribute("aria-pressed", state.problemsVisible ? "true" : "false");
  }
  const panel = $("turtle-problems-panel");
  if (panel) panel.hidden = problemsCount === 0 || !state.problemsVisible;
}

function readoutMarkup(result: TurtleBuildResult): string {
  if (!result.ok || !result.curve || !result.companions) {
    return '<p class="turtle-error-note">No path: fix the numbered errors first.</p>';
  }
  const curve = result.curve;
  const comp = result.companions;
  const totalLength = curve.primitives.reduce(
    (sum, primitive) => sum + (typeof primitive.length === "number" ? primitive.length : 0),
    0,
  );
  const analysis = result.analysis;
  const analysisText = analysis
    ? `<p><strong>curve analysis:</strong> ${analysis.method} · length ${analysis.length.toFixed(3)} · chord ${analysis.chord.toFixed(3)} · bend ${analysis.bend.toFixed(3)} · area ${analysis.area.toFixed(3)} · self-crossings ${analysis.selfIntersections} (${analysis.meetingPoints} place${analysis.meetingPoints === 1 ? "" : "s"}) · total turn ${analysis.totalTurningDeg.toFixed(1)}° · corners ${analysis.corners} · curvature max ${analysis.curvatureMax === null ? "cusp" : analysis.curvatureMax.toFixed(3)} / median ${analysis.curvatureMedian.toFixed(3)} · bbox ${analysis.bounds.width.toFixed(2)} × ${analysis.bounds.height.toFixed(2)}</p>`
    : "";
  const branchCount = curve.primitives.filter((p) => p.branch).length;
  const branchText = branchCount ? ` · ${branchCount} branch primitives` : "";
  const cornerText = curve.corners.length
    ? curve.corners
        .map(
          (corner) =>
            `line ${corner.line}: ${qLabel(corner.at.x)},${qLabel(corner.at.y)} ${corner.side} ${corner.turnDeg.toFixed(1)}°`,
        )
        .join(" · ")
    : "none";
  return `
    <p><strong>closed:</strong> ${curve.closed ? "yes — on x-axis" : "no"} · baseline gap ${qLabel(curve.baselineGap)}</p>
    <p><strong>end pose:</strong> (${qLabel(curve.end.x)}, ${qLabel(curve.end.y)}), heading ${headingDegrees(curve.end.dir).toFixed(2)}°</p>
    <p><strong>primitives:</strong> ${curve.primitives.length} (${curve.primitives.filter((p) => p.kind === "arc").length} arcs, ${curve.primitives.filter((p) => p.kind === "line").length} straights${branchText}) · total length ${totalLength.toFixed(3)}</p>
    <p><strong>internal corners:</strong> ${cornerText}</p>
    <p><strong>tier:</strong> ${curve.tier === "integer" ? "integer lattice" : "exact rational fractions"}${curve.approxAngles ? " · degree labels approximated using rational circle points" : ""}</p>
    <p><strong>companions:</strong> ${comp.law}, ${comp.familyId} (${comp.formulaWithParams}) · residual ${comp.residual.toFixed(4)} · widths L ${comp.leftWidth} / R ${comp.rightWidth} · left ${comp.left.length} ops · right ${comp.right.length} ops · ${comp.intersections} crossing${comp.intersections === 1 ? "" : "s"}</p>
    ${analysisText}`;
}

function problemsMarkup(result: TurtleBuildResult): string {
  if (!result.problems.length) return "<li>No problems found.</li>";
  return result.problems
    .map((problem) => `<li><strong>${escapeHtml(problem.kind)}</strong>: ${escapeHtml(problem.message)}</li>`)
    .join("");
}

function currentWidth(inputId: string, fallback = 0.5): number {
  const input = $<HTMLInputElement>(inputId);
  const value = Number(input?.value);
  return Number.isFinite(value) && value >= 0 ? value : fallback;
}

function render(): void {
  const area = $<HTMLTextAreaElement>("turtle-script");
  if (!area) return;
  const script = area.value;
  updateLineNumbers(script);
  const leftWidth = currentWidth("turtle-left-width");
  const rightWidth = currentWidth("turtle-right-width");
  const result = buildTurtle(script, {
    leftWidth,
    rightWidth,
    excludeFitFamilies: state.excludeFitFamilies,
  });
  state.result = result;
  const figure = $("turtle-figure");
  const status = $("turtle-status");
  const errors = $("turtle-errors");
  const readout = $("turtle-readout");
  const problemsList = $("turtle-problems-list");
  const json = $("turtle-json");
  const fitInfo = $("turtle-fit-info");
  if (fitInfo) {
    fitInfo.textContent = result.varietyFit
      ? `grey fit: ${result.varietyFit.familyName} — ${result.varietyFit.formulaWithParams} · residual ${result.varietyFit.residual.toFixed(4)} · steepest drop slope ${result.varietyFit.maxDropSlope.toFixed(1)} · left width ${result.varietyFit.leftWidth} / right width ${result.varietyFit.rightWidth}`
      : "no variety formula fit";
  }
  const fitFormula = $("turtle-fit-formula");
  const fitMeta = $("turtle-fit-meta");
  const fitExplain = $("turtle-fit-explain");
  const fitSides = $("turtle-fit-sides");
  if (fitFormula) {
    fitFormula.textContent = result.varietyFit
      ? result.varietyFit.formulaWithParams
      : "No variety formula fit for this script.";
  }
  if (fitMeta) {
    fitMeta.textContent = result.varietyFit
      ? `${result.varietyFit.familyName} · parameters: ${varietyParamSummary(result.varietyFit.params)} · residual ${result.varietyFit.residual.toFixed(4)} · steepest drop slope ${result.varietyFit.maxDropSlope.toFixed(1)}`
      : "no variety formula fit";
  }
  if (fitExplain) fitExplain.textContent = varietyFitExplanation(result.varietyFit ?? null);
  if (fitSides) {
    fitSides.textContent = result.varietyFit
      ? `left side (width ${result.varietyFit.leftWidth}): ${result.varietyFit.leftFormulaWithParams} · right side (width ${result.varietyFit.rightWidth}): ${result.varietyFit.rightFormulaWithParams}`
      : "no side formulas";
  }
  if (!result.ok) {
    if (figure) {
      figure.innerHTML = `<p class="turtle-empty">script has ${result.errors.length} error${result.errors.length === 1 ? "" : "s"} — nothing drawn. Check the numbered errors beside the editor.</p>`;
    }
    if (status) status.textContent = `errors: ${result.errors.length}`;
    if (errors) {
      errors.hidden = false;
      errors.innerHTML = result.errors
        .map(
          (error) =>
            `<li>${error.line > 0 ? `line ${error.line}: ` : "script: "}${escapeHtml(error.message)}</li>`,
        )
        .join("");
    }
    if (readout) readout.innerHTML = readoutMarkup(result);
    if (problemsList) problemsList.innerHTML = "<li>No path to check.</li>";
  } else {
    if (figure)
      figure.innerHTML = turtleSvg(result, {
        title: "Turtle high-level curve · main 2 pt + companion sides 1 pt",
      });
    if (status) {
      const cornerText = result.curve?.corners.length
        ? `${result.curve.corners.length} internal corner${result.curve.corners.length === 1 ? "" : "s"}`
        : "no internal corners";
      status.textContent = `closed on x-axis · ${result.curve?.primitives.length ?? 0} primitives · ${cornerText} · ${result.curve?.tier ?? "rational"}${result.problems.length ? ` · ${result.problems.length} problem${result.problems.length === 1 ? "" : "s"}` : ""}`;
    }
    if (errors) {
      errors.hidden = true;
      errors.innerHTML = "";
    }
    if (readout) readout.innerHTML = readoutMarkup(result);
    if (problemsList) problemsList.innerHTML = problemsMarkup(result);
  }
  if (json) {
    json.textContent = JSON.stringify(
      turtleRecordPayload(result, { script, sourceSentence: state.sourceSentence }),
      null,
      2,
    );
  }
  applyVisibility();
  syncPointSelection();
}

function selectedEditPoint(): { point: TurtleEditPoint; primitiveText: string } | null {
  if (!state.selectedPointId || !state.result?.ok || !state.result.curve) return null;
  const points = turtleEditPoints(state.result.curve);
  const point = points.find((candidate) => candidate.id === state.selectedPointId);
  if (!point) return null;
  const primitive = state.result.curve.primitives[point.primitiveIndex];
  return { point, primitiveText: primitive?.text ?? "" };
}

function syncPointSelection(): void {
  const figure = $("turtle-figure");
  if (figure) {
    const circles = figure.querySelectorAll<SVGCircleElement>('[data-role="turtle-point"]');
    circles.forEach((circle) => {
      const selected = circle.getAttribute("data-point-id") === state.selectedPointId;
      if (selected) circle.setAttribute("data-selected", "true");
      else circle.removeAttribute("data-selected");
      circle.setAttribute("r", "3.2");
    });
  }
  const info = $("turtle-point-info");
  const radiusInput = $<HTMLInputElement>("turtle-point-radius");
  const headingInput = $<HTMLInputElement>("turtle-point-heading");
  const sideSelect = $<HTMLSelectElement>("turtle-point-side");
  const lengthInput = $<HTMLInputElement>("turtle-point-length");
  const moreButton = $<HTMLButtonElement>("turtle-point-more");
  const lessButton = $<HTMLButtonElement>("turtle-point-less");
  const applyButton = $<HTMLButtonElement>("turtle-point-apply");
  const selected = selectedEditPoint();
  if (!selected) {
    state.selectedPointId = null;
    if (info) {
      info.textContent =
        "Click any hollow point on the curve. Arrow keys move a selected point; the input boxes rewrite its line in the numbered script.";
    }
    for (const element of [
      radiusInput,
      headingInput,
      sideSelect,
      lengthInput,
      moreButton,
      lessButton,
      applyButton,
    ]) {
      if (element) element.disabled = true;
    }
    if (radiusInput) radiusInput.value = "";
    if (headingInput) headingInput.value = "";
    if (lengthInput) lengthInput.value = "";
    return;
  }
  const { point, primitiveText } = selected;
  if (info) {
    info.textContent = `selected line ${point.line} (${primitiveText}) · ${point.kind} ${point.role} point · (${point.x.toFixed(
      2,
    )}, ${point.y.toFixed(2)})${point.movable ? "" : ` — ${point.reason ?? "not movable"}`}`;
  }
  const enabled = point.movable;
  const isArc = point.kind === "arc";
  if (radiusInput) {
    radiusInput.disabled = !enabled || !isArc;
    radiusInput.value =
      isArc && point.radius !== undefined ? String(Math.round(point.radius * 1000) / 1000) : "";
  }
  if (headingInput) {
    headingInput.disabled = !enabled;
    headingInput.value = String(Math.round(point.headingDeg * 100) / 100);
  }
  if (sideSelect) {
    sideSelect.disabled = !enabled || !isArc;
    sideSelect.value = point.side ?? "left";
  }
  if (lengthInput) {
    lengthInput.disabled = !enabled || isArc;
    lengthInput.value =
      !isArc && point.length !== undefined ? String(Math.round(point.length * 1000) / 1000) : "";
  }
  for (const button of [moreButton, lessButton, applyButton]) {
    if (button) button.disabled = !enabled;
  }
  if (moreButton) moreButton.disabled = !enabled || !isArc;
  if (lessButton) lessButton.disabled = !enabled || !isArc;
}

function setPointMessage(message: string): void {
  const element = $("turtle-point-message");
  if (element) element.textContent = message;
}

function applyPointEdit(outcome: TurtleEditOutcome, what: string): void {
  if (!outcome.ok) {
    setPointMessage(`edit refused: ${outcome.message ?? "not possible"}`);
    return;
  }
  setPointMessage(`${what} — line updated`);
  setScript(outcome.script, true);
}

function runPointEdit(edit: (script: string, pointId: string) => TurtleEditOutcome, what: string): void {
  const area = $<HTMLTextAreaElement>("turtle-script");
  if (!area || !state.selectedPointId) {
    setPointMessage("select a point first");
    return;
  }
  applyPointEdit(edit(area.value, state.selectedPointId), what);
}

function applyPointInputs(): void {
  const area = $<HTMLTextAreaElement>("turtle-script");
  const selected = selectedEditPoint();
  if (!area || !selected) {
    setPointMessage("select a point first");
    return;
  }
  if (!selected.point.movable) {
    setPointMessage(selected.point.reason ?? "this point is not movable");
    return;
  }
  let script = area.value;
  const pointId = selected.point.id;
  const isArc = selected.point.kind === "arc";
  let outcome: TurtleEditOutcome = { ok: true, script, message: "no change" };
  if (isArc) {
    const radius = Number($<HTMLInputElement>("turtle-point-radius")?.value);
    const heading = Number($<HTMLInputElement>("turtle-point-heading")?.value);
    const side = ($<HTMLSelectElement>("turtle-point-side")?.value ?? "left") as "left" | "right";
    if (Number.isFinite(radius) && radius > 0) {
      outcome = setTurtlePointRadius(script, pointId, radius);
      if (!outcome.ok) return applyPointEdit(outcome, "radius");
      script = outcome.script;
    }
    if (Number.isFinite(heading)) {
      outcome = setTurtlePointHeading(script, pointId, heading);
      if (!outcome.ok) return applyPointEdit(outcome, "heading");
      script = outcome.script;
    }
    outcome = setTurtlePointSide(script, pointId, side);
    if (!outcome.ok) return applyPointEdit(outcome, "turn side");
    script = outcome.script;
  } else {
    const heading = Number($<HTMLInputElement>("turtle-point-heading")?.value);
    const length = Number($<HTMLInputElement>("turtle-point-length")?.value);
    if (Number.isFinite(heading)) {
      outcome = setTurtlePointHeading(script, pointId, heading);
      if (!outcome.ok) return applyPointEdit(outcome, "heading");
      script = outcome.script;
    }
    if (Number.isFinite(length) && length > 0) {
      outcome = setTurtlePointLength(script, pointId, length);
      if (!outcome.ok) return applyPointEdit(outcome, "length");
      script = outcome.script;
    }
  }
  setPointMessage("element inputs applied — line updated");
  setScript(script, true);
}

function setScript(script: string, preserveSelection = false): void {
  const area = $<HTMLTextAreaElement>("turtle-script");
  if (area) area.value = script;
  if (!preserveSelection) {
    state.selectedPointId = null;
    setPointMessage("");
  }
  render();
}

function setMessage(text: string): void {
  state.message = text;
  const element = $("turtle-message");
  if (element) element.textContent = text;
}

async function refreshSaved(selectedUid = ""): Promise<void> {
  try {
    const response = await fetch("/api/turtle-curves/", { headers: { accept: "application/json" } });
    const data = (await response.json()) as { rows?: Array<Record<string, unknown>> };
    state.savedRows = data.rows ?? [];
    const select = $<HTMLSelectElement>("turtle-saved");
    if (select) {
      select.innerHTML = [
        `<option value="">choose a saved curve…</option>`,
        ...state.savedRows.map(
          (row) =>
            `<option value="${escapeHtml(String(row.uid ?? ""))}">${escapeHtml(String(row.name ?? ""))} · ${escapeHtml(String(row.uid ?? ""))}</option>`,
        ),
      ].join("");
      if (selectedUid && state.savedRows.some((row) => String(row.uid ?? "") === selectedUid)) {
        select.value = selectedUid;
      }
    }
  } catch {
    setMessage("could not read saved turtle records");
  }
}

function applySavedRow(row: Record<string, unknown>): void {
  const name = $<HTMLInputElement>("turtle-name");
  if (name) name.value = String(row.name ?? "");
  const savedCompanions = row.companions as { leftWidth?: number; rightWidth?: number } | null;
  const leftInput = $<HTMLInputElement>("turtle-left-width");
  const rightInput = $<HTMLInputElement>("turtle-right-width");
  if (leftInput) leftInput.value = String(Number(savedCompanions?.leftWidth ?? 0.5));
  if (rightInput) rightInput.value = String(Number(savedCompanions?.rightWidth ?? 0.5));
  const sentence = $<HTMLTextAreaElement>("turtle-sentence");
  state.sourceSentence = String(row.sourceSentence ?? "");
  if (sentence) sentence.value = state.sourceSentence;
  setScript(String(row.script ?? ""));
}

async function loadSavedUid(uid: string, auto = false): Promise<void> {
  if (!uid) {
    setMessage("choose a saved record to load");
    return;
  }
  let row = state.savedRows.find((item) => String(item.uid) === uid);
  if (!row) {
    await refreshSaved(uid);
    row = state.savedRows.find((item) => String(item.uid) === uid);
  }
  if (!row) {
    setMessage(`record ${uid} not found`);
    return;
  }
  applySavedRow(row);
  const select = $<HTMLSelectElement>("turtle-saved");
  if (select) select.value = uid;
  setMessage(
    auto
      ? `loaded ${uid} from the dropdown — edit it and save to make another curve`
      : `loaded ${uid} — edit it and save as a new record`,
  );
}

function scriptListeners(): void {
  const area = $<HTMLTextAreaElement>("turtle-script");
  area?.addEventListener("input", render);
  area?.addEventListener("scroll", () => updateLineNumbers(area.value));

  $("turtle-figure")?.addEventListener("click", (event) => {
    const circles = [
      ...document.querySelectorAll<SVGCircleElement>('#turtle-figure [data-role="turtle-point"]'),
    ];
    if (!circles.length) return;
    const mouse = event as MouseEvent;
    let nearest: SVGCircleElement | null = null;
    let nearestDistance = Infinity;
    for (const circle of circles) {
      const rect = circle.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const distance = Math.hypot(mouse.clientX - cx, mouse.clientY - cy);
      if (distance < nearestDistance) {
        nearestDistance = distance;
        nearest = circle;
      }
    }
    if (!nearest || nearestDistance > 28) return;
    const id = nearest.getAttribute("data-point-id");
    if (!id) return;
    state.selectedPointId = id;
    setPointMessage("");
    syncPointSelection();
  });
  $("turtle-point-more")?.addEventListener("click", () =>
    runPointEdit((script, pointId) => nudgeTurtleCurve(script, pointId, "more"), "more curve"),
  );
  $("turtle-point-less")?.addEventListener("click", () =>
    runPointEdit((script, pointId) => nudgeTurtleCurve(script, pointId, "less"), "less curve"),
  );
  $("turtle-point-apply")?.addEventListener("click", applyPointInputs);
  $("turtle-point-deselect")?.addEventListener("click", () => {
    state.selectedPointId = null;
    syncPointSelection();
  });
  for (const id of [
    "turtle-left-width",
    "turtle-right-width",
    "turtle-point-radius",
    "turtle-point-heading",
    "turtle-point-side",
    "turtle-point-length",
  ]) {
    $(id)?.addEventListener(
      "change",
      id.startsWith("turtle-left") || id.startsWith("turtle-right") ? render : applyPointInputs,
    );
  }
  window.addEventListener("keydown", (event) => {
    if (!state.selectedPointId) return;
    const target = event.target as HTMLElement | null;
    if (target && ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)) return;
    const steps: Record<string, [number, number]> = {
      ArrowLeft: [-1, 0],
      ArrowRight: [1, 0],
      ArrowUp: [0, 1],
      ArrowDown: [0, -1],
    };
    const delta = steps[event.key];
    if (!delta) return;
    event.preventDefault();
    const scriptArea = $<HTMLTextAreaElement>("turtle-script");
    if (!scriptArea) return;
    const step = event.shiftKey ? 5 : 1;
    const outcome = moveTurtleEditPoint(
      scriptArea.value,
      state.selectedPointId,
      delta[0] * step,
      delta[1] * step,
    );
    applyPointEdit(outcome, `arrow ${event.key}`);
  });
  $("turtle-draw")?.addEventListener("click", render);
  $("turtle-reset")?.addEventListener("click", () => {
    state.sourceSentence = TURTLE_EXAMPLE_SENTENCE;
    state.excludeFitFamilies = undefined;
    const sentence = $<HTMLTextAreaElement>("turtle-sentence");
    if (sentence) sentence.value = TURTLE_EXAMPLE_SENTENCE;
    setScript(TURTLE_EXAMPLE_SCRIPT);
    setMessage("reset to the worked example");
  });
  $("turtle-lattice")?.addEventListener("click", () => {
    const current = area?.value ?? "";
    setScript(scaleTurtleScript(current, 5));
    setMessage("scaled lengths and radii ×5 for the lattice preset series");
  });
  $("turtle-translate")?.addEventListener("click", () => {
    const sentence = $<HTMLTextAreaElement>("turtle-sentence")?.value ?? "";
    const translated = translateTurtleSentence(sentence);
    const note = $("turtle-translate-status");
    state.sourceSentence = sentence;
    if (!translated.ok) {
      if (note) note.textContent = `could not translate: ${translated.errors.join("; ")}`;
      return;
    }
    setScript(translated.script);
    if (note)
      note.textContent = `translated with ${translated.tableVersion} (${translated.lines.length} lines)`;
    setMessage("sentence translated into numbered turtle code");
  });
  document.querySelectorAll<HTMLButtonElement>(".turtle-gallery-load").forEach((button) => {
    button.addEventListener("click", () => {
      const uid = button.getAttribute("data-gallery-uid") ?? "";
      const example = TURTLE_GALLERY.find((item) => item.uid === uid);
      if (!example) return;
      const name = $<HTMLInputElement>("turtle-name");
      if (name) name.value = example.name;
      const sentence = $<HTMLTextAreaElement>("turtle-sentence");
      state.sourceSentence = example.sourceSentence;
      state.excludeFitFamilies = example.excludeFitFamilies;
      if (sentence) sentence.value = example.sourceSentence;
      setScript(example.script);
      setMessage(`loaded archetype ${example.id}: ${example.name}`);
    });
  });
  $("turtle-toggle-sides")?.addEventListener("click", () => {
    state.sidesVisible = !state.sidesVisible;
    applyVisibility();
  });
  $("turtle-toggle-problems")?.addEventListener("click", () => {
    state.problemsVisible = !state.problemsVisible;
    applyVisibility();
  });
  $("turtle-save")?.addEventListener("click", async () => {
    const name = ($<HTMLInputElement>("turtle-name")?.value ?? "").trim();
    const script = area?.value ?? "";
    const leftWidth = currentWidth("turtle-left-width");
    const rightWidth = currentWidth("turtle-right-width");
    if (!name) {
      setMessage("type a name before saving");
      return;
    }
    try {
      const response = await fetch("/api/turtle-curves/", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name, script, sourceSentence: state.sourceSentence, leftWidth, rightWidth }),
      });
      const data = (await response.json()) as { uid?: string; error?: string };
      if (!response.ok) {
        setMessage(`save refused: ${data.error ?? "invalid script"}`);
        return;
      }
      await refreshSaved(data.uid ?? "");
      setMessage(
        `saved ${data.uid} ${name} — it is in the saved-curves dropdown; edit it and save again to make another`,
      );
    } catch {
      setMessage("save failed: server did not answer");
    }
  });
  $("turtle-saved")?.addEventListener("change", () => {
    const uid = $<HTMLSelectElement>("turtle-saved")?.value ?? "";
    if (uid) void loadSavedUid(uid, true);
  });
  $("turtle-load")?.addEventListener("click", async () => {
    const uid = $<HTMLSelectElement>("turtle-saved")?.value ?? "";
    await loadSavedUid(uid, false);
  });
}

const initialArea = $<HTMLTextAreaElement>("turtle-script");
if (initialArea) {
  initialArea.value = TURTLE_EXAMPLE_SCRIPT;
}
scriptListeners();
render();
void refreshSaved();
