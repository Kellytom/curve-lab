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
import { qLabel } from "../lib/exact-rational.ts";

const state = {
  sidesVisible: true,
  problemsVisible: false,
  sourceSentence: TURTLE_EXAMPLE_SENTENCE,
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
    problemsButton.textContent = `${state.problemsVisible ? "hide" : "show"} problems (${problemsCount})`;
    problemsButton.setAttribute("aria-pressed", state.problemsVisible ? "true" : "false");
  }
  const panel = $("turtle-problems-panel");
  if (panel) panel.hidden = !state.problemsVisible;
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
    <p><strong>primitives:</strong> ${curve.primitives.length} (${curve.primitives.filter((p) => p.kind === "arc").length} arcs, ${curve.primitives.filter((p) => p.kind === "line").length} straights) · total length ${totalLength.toFixed(3)}</p>
    <p><strong>internal corners:</strong> ${cornerText}</p>
    <p><strong>tier:</strong> ${curve.tier === "integer" ? "integer lattice" : "exact rational fractions"}${curve.approxAngles ? " · degree labels approximated using rational circle points" : ""}</p>
    <p><strong>companions:</strong> ${comp.law}, width ±${qLabel(comp.width)} · left ${comp.left.length} ops · right ${comp.right.length} ops · ${comp.intersections} crossing${comp.intersections === 1 ? "" : "s"} · joins: ${comp.joins.map((join) => `${join.side} ${join.kind}`).join(", ") || "none"}</p>`;
}

function problemsMarkup(result: TurtleBuildResult): string {
  if (!result.problems.length) return "<li>No problems found.</li>";
  return result.problems
    .map((problem) => `<li><strong>${escapeHtml(problem.kind)}</strong>: ${escapeHtml(problem.message)}</li>`)
    .join("");
}

function render(): void {
  const area = $<HTMLTextAreaElement>("turtle-script");
  if (!area) return;
  const script = area.value;
  updateLineNumbers(script);
  const result = buildTurtle(script);
  state.result = result;
  const figure = $("turtle-figure");
  const status = $("turtle-status");
  const errors = $("turtle-errors");
  const readout = $("turtle-readout");
  const problemsList = $("turtle-problems-list");
  const json = $("turtle-json");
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
      status.textContent = `closed on x-axis · ${result.curve?.primitives.length ?? 0} primitives · ${cornerText} · ${result.curve?.tier ?? "rational"} · ${result.problems.length} problem${result.problems.length === 1 ? "" : "s"}`;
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
}

function setScript(script: string): void {
  const area = $<HTMLTextAreaElement>("turtle-script");
  if (area) area.value = script;
  render();
}

function setMessage(text: string): void {
  state.message = text;
  const element = $("turtle-message");
  if (element) element.textContent = text;
}

async function refreshSaved(): Promise<void> {
  try {
    const response = await fetch("/api/turtle-curves/", { headers: { accept: "application/json" } });
    const data = (await response.json()) as { rows?: Array<Record<string, unknown>> };
    state.savedRows = data.rows ?? [];
    const select = $<HTMLSelectElement>("turtle-saved");
    if (select) {
      select.innerHTML = [
        `<option value="">new record</option>`,
        ...state.savedRows.map(
          (row) =>
            `<option value="${escapeHtml(String(row.uid ?? ""))}">${escapeHtml(String(row.name ?? ""))} · ${escapeHtml(String(row.uid ?? ""))}</option>`,
        ),
      ].join("");
    }
  } catch {
    setMessage("could not read saved turtle records");
  }
}

function scriptListeners(): void {
  const area = $<HTMLTextAreaElement>("turtle-script");
  area?.addEventListener("input", render);
  area?.addEventListener("scroll", () => updateLineNumbers(area.value));

  $("turtle-draw")?.addEventListener("click", render);
  $("turtle-reset")?.addEventListener("click", () => {
    state.sourceSentence = TURTLE_EXAMPLE_SENTENCE;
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
    if (!name) {
      setMessage("type a name before saving");
      return;
    }
    try {
      const response = await fetch("/api/turtle-curves/", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name, script, sourceSentence: state.sourceSentence }),
      });
      const data = (await response.json()) as { uid?: string; error?: string };
      if (!response.ok) {
        setMessage(`save refused: ${data.error ?? "invalid script"}`);
        return;
      }
      setMessage(`saved ${data.uid} ${name}`);
      await refreshSaved();
      const select = $<HTMLSelectElement>("turtle-saved");
      if (select && data.uid) select.value = data.uid;
    } catch {
      setMessage("save failed: server did not answer");
    }
  });
  $("turtle-load")?.addEventListener("click", async () => {
    const uid = $<HTMLSelectElement>("turtle-saved")?.value ?? "";
    if (!uid) {
      setMessage("choose a saved record to load");
      return;
    }
    await refreshSaved();
    const row = state.savedRows.find((item) => String(item.uid) === uid);
    if (!row) {
      setMessage(`record ${uid} not found`);
      return;
    }
    const name = $<HTMLInputElement>("turtle-name");
    if (name) name.value = String(row.name ?? "");
    const sentence = $<HTMLTextAreaElement>("turtle-sentence");
    state.sourceSentence = String(row.sourceSentence ?? "");
    if (sentence) sentence.value = state.sourceSentence;
    setScript(String(row.script ?? ""));
    setMessage(`loaded ${uid}`);
  });
}

const initialArea = $<HTMLTextAreaElement>("turtle-script");
if (initialArea) {
  initialArea.value = TURTLE_EXAMPLE_SCRIPT;
}
scriptListeners();
render();
void refreshSaved();
