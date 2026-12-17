/**
 * app/src/scripts/vine-desk.ts — the wiring for /vine/.
 *
 * The maths is app/src/lib/vine.ts; the SVG writer is vine-svg.ts; the clear-space
 * measure is vine-clearance.ts. This file reads the controls, redraws the figure
 * at once, measures clearance after a short pause, remembers the desk in
 * localStorage, and reads and writes the save file.
 */

import type { VineDesign } from "../lib/vine.ts";
import { FORMAT_PT, vineSvg, type VineEntry, type VineFormat } from "../lib/vine-svg.ts";
import { clearanceReport, type ClearanceReport } from "../lib/vine-clearance.ts";
import { isWarpId } from "../lib/vine-warp.ts";
import { buildCycleVine, cycleVariant, getVineGallery } from "../lib/vine-gallery.ts";
import { initVineTheory } from "./vine-theory.ts";

const $ = <T extends Element>(id: string): T => document.getElementById(id) as unknown as T;

type Shrink = [number, number];

interface DeskOptions {
  curlDetail: number;
  curlShrink: Shrink;
  curlScale: number;
  leaves: boolean;
  berries: boolean;
  stations: boolean;
  warp: string;
  /** deterministic Halton iteration index; 0 is the original hand-set vine */
  variant: number;
}

interface DeskState {
  name: string;
  format: VineFormat;
  entry: VineEntry;
  options: DeskOptions;
}

const DEFAULTS: DeskState = {
  name: "vine-1",
  format: "tall",
  entry: "bottom",
  options: {
    curlDetail: 0,
    curlShrink: [4, 5],
    curlScale: 100,
    leaves: true,
    berries: true,
    stations: false,
    warp: "none",
    variant: 0,
  },
};

const DESK_KEY = "curve-lab.vine-desk/1";
const FILE_FORMAT = "curve-lab.vine/1";
const SHRINKS: Record<string, Shrink> = {
  "4/5": [4, 5],
  "3/4": [3, 4],
  "5/6": [5, 6],
  "2/3": [2, 3],
};
const DETAIL_WORDS: Record<string, string> = {
  "-2": "sparse",
  "-1": "light",
  "0": "standard",
  "1": "fuller",
  "2": "fullest",
};

const els = {
  figure: $<HTMLDivElement>("vine-figure"),
  status: $<HTMLParagraphElement>("vine-status"),
  state: $<HTMLDivElement>("vine-state"),
  format: $<HTMLSelectElement>("vine-format"),
  entry: $<HTMLSelectElement>("vine-entry"),
  detailSlider: $<HTMLInputElement>("vine-detail-slider"),
  detail: $<HTMLOutputElement>("vine-detail"),
  shrink: $<HTMLSelectElement>("vine-shrink"),
  curlSlider: $<HTMLInputElement>("vine-curl-slider"),
  curl: $<HTMLOutputElement>("vine-curl"),
  leaves: $<HTMLInputElement>("vine-leaves"),
  berries: $<HTMLInputElement>("vine-berries"),
  stations: $<HTMLInputElement>("vine-stations"),
  warp: $<HTMLSelectElement>("vine-warp"),
  variantPrev: $<HTMLButtonElement>("vine-variant-prev"),
  variantNext: $<HTMLButtonElement>("vine-variant-next"),
  variantReadout: $<HTMLOutputElement>("vine-variant-readout"),
  reset: $<HTMLButtonElement>("vine-reset"),
  name: $<HTMLInputElement>("vine-name"),
  json: $<HTMLTextAreaElement>("vine-json"),
  copy: $<HTMLButtonElement>("vine-copy"),
  download: $<HTMLButtonElement>("vine-download"),
  load: $<HTMLButtonElement>("vine-load"),
  loadFile: $<HTMLInputElement>("vine-load-file"),
  loadStatus: $<HTMLParagraphElement>("vine-load-status"),
};

let state: DeskState = structuredClone(DEFAULTS);
let restoreOk = false;
let drawTimer = 0;
let measureTimer = 0;
let currentDesign: VineDesign = buildCycleVine();
let currentArcs = 0;
let lastReport: ClearanceReport | null = null;

function shrinkKey(value: Shrink): string {
  const key = `${value[0]}/${value[1]}`;
  return key in SHRINKS ? key : "4/5";
}

function clampNumber(value: unknown, min: number, max: number, fallback: number): number {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, Math.round(n)));
}

function sanitizeOptions(raw: unknown): DeskOptions {
  const source = (raw ?? {}) as Partial<DeskOptions>;
  const pair =
    Array.isArray(source.curlShrink) && source.curlShrink.length === 2
      ? [Number(source.curlShrink[0]), Number(source.curlShrink[1])]
      : DEFAULTS.options.curlShrink;
  const shrink =
    pair[0] > 0 && pair[1] > pair[0] ? ([pair[0], pair[1]] as Shrink) : DEFAULTS.options.curlShrink;
  return {
    curlDetail: clampNumber(source.curlDetail, -2, 2, 0),
    curlShrink: shrink,
    curlScale: clampNumber(source.curlScale, 70, 120, 100),
    leaves: source.leaves === undefined ? true : Boolean(source.leaves),
    berries: source.berries === undefined ? true : Boolean(source.berries),
    stations: Boolean(source.stations),
    warp: isWarpId(source.warp) ? source.warp : "none",
    variant: clampNumber(source.variant, 0, 100000, 0),
  };
}

function sanitizeState(raw: unknown): DeskState {
  const source = (raw ?? {}) as Partial<DeskState>;
  const format: VineFormat = source.format === "wide" || source.format === "square" ? source.format : "tall";
  const entry: VineEntry = source.entry === "left" || source.entry === "right" ? source.entry : "bottom";
  return {
    name: typeof source.name === "string" && source.name.trim() ? source.name.trim() : DEFAULTS.name,
    format,
    entry,
    options: sanitizeOptions(source.options),
  };
}

function readDesk(): void {
  restoreOk = false;
  try {
    const raw = localStorage.getItem(DESK_KEY);
    if (!raw) return;
    state = sanitizeState(JSON.parse(raw));
    restoreOk = true;
  } catch {
    // a damaged desk file is not a reason to stop: the defaults stand
    state = structuredClone(DEFAULTS);
  }
}

function saveDesk(): void {
  try {
    localStorage.setItem(DESK_KEY, JSON.stringify(state));
  } catch {
    // private mode or a full disk: the desk still works for this page
  }
}

function syncControls(): void {
  els.format.value = state.format;
  els.entry.value = state.entry;
  els.detailSlider.value = String(state.options.curlDetail);
  els.shrink.value = shrinkKey(state.options.curlShrink);
  els.curlSlider.value = String(state.options.curlScale);
  els.leaves.checked = state.options.leaves;
  els.berries.checked = state.options.berries;
  els.stations.checked = state.options.stations;
  els.warp.value = state.options.warp;
  els.name.value = state.name;
  paintOutputs();
}

function paintOutputs(): void {
  els.detail.textContent = DETAIL_WORDS[String(state.options.curlDetail)] ?? "standard";
  els.curl.textContent = `${state.options.curlScale}%`;
  if (els.variantReadout) {
    const entries = getVineGallery().entries;
    const position = entries.findIndex((entry) => entry.iteration === state.options.variant);
    const where = position >= 0 ? ` · gallery ${position + 1}/${entries.length}` : " · outside gallery";
    els.variantReadout.textContent = `Halton iteration ${state.options.variant}${where}`;
  }
}

function readControls(): void {
  state.format = (els.format.value as VineFormat) || "tall";
  state.entry = (els.entry.value as VineEntry) || "bottom";
  state.options = {
    curlDetail: clampNumber(els.detailSlider.value, -2, 2, 0),
    curlShrink: SHRINKS[els.shrink.value] ?? DEFAULTS.options.curlShrink,
    curlScale: clampNumber(els.curlSlider.value, 70, 120, 100),
    leaves: els.leaves.checked,
    berries: els.berries.checked,
    stations: els.stations.checked,
    warp: isWarpId(els.warp.value) ? els.warp.value : "none",
    variant: state.options.variant,
  };
  paintOutputs();
}

function writeJson(): void {
  const file = {
    format: FILE_FORMAT,
    name: state.name,
    view: { format: state.format, entry: state.entry },
    options: state.options,
    summary: {
      arcs: currentArcs,
      leaves: currentDesign.leaves.length,
      berries: currentDesign.berries.length,
      variant: state.options.variant,
      minGap: lastReport ? Number(lastReport.minGap.toFixed(2)) : null,
      collisions: lastReport ? lastReport.collisions.length : null,
    },
  };
  els.json.value = JSON.stringify(file, null, 2);
}

/** redraw the picture at once (fast: exact fractions and an SVG string) */
function drawFigure(): void {
  currentDesign = buildCycleVine(state.options);
  els.figure.innerHTML = vineSvg(currentDesign, { format: state.format, entry: state.entry });
  currentArcs = currentDesign.strokes.reduce((sum, s) => sum + s.arcs.length, 0);
  const fmt = FORMAT_PT[state.format];
  els.state.textContent =
    `format ${fmt.inches} · entry ${state.entry} · 2 pt lines · arcs ${currentArcs} · leaves ${currentDesign.leaves.length} · berries ${currentDesign.berries.length} · variant ${state.options.variant}\n` +
    `leaf and berry sizes are fixed · clearance floor ${lastReport?.floor ?? 8} units`;
  els.status.dataset.state = "clear";
  els.status.textContent = "measuring clearance…";
  writeJson();
}

/** measure clear space and paint the status line */
function measureClearance(): void {
  lastReport = clearanceReport(currentDesign);
  const report = lastReport;
  const pair = report.collisions[0];
  els.status.dataset.state = report.collisions.length ? "collision" : "clear";
  els.status.textContent = pair
    ? `collision: ${report.collisions.length} pair${report.collisions.length === 1 ? "" : "s"} closer than the floor — ${pair.a} and ${pair.b} at ${pair.gap.toFixed(1)} units`
    : `clear: no collisions — tightest gap ${report.minGap.toFixed(1)} units (floor ${report.floor})`;
  const fmt = FORMAT_PT[state.format];
  els.state.textContent =
    `format ${fmt.inches} · entry ${state.entry} · 2 pt lines · arcs ${currentArcs} · leaves ${currentDesign.leaves.length} · berries ${currentDesign.berries.length} · variant ${state.options.variant}\n` +
    (pair
      ? `collision: ${pair.a} and ${pair.b} at ${pair.gap.toFixed(1)} units`
      : `clear · tightest gap ${report.minGap.toFixed(1)} units · floor ${report.floor}`);
  writeJson();
}

function refreshNow(): void {
  window.clearTimeout(drawTimer);
  window.clearTimeout(measureTimer);
  drawTimer = 0;
  measureTimer = 0;
  drawFigure();
  measureClearance();
}

function scheduleDraw(): void {
  if (drawTimer) return;
  drawTimer = window.setTimeout(() => {
    drawTimer = 0;
    drawFigure();
    scheduleMeasure();
  }, 30);
}

function scheduleMeasure(): void {
  window.clearTimeout(measureTimer);
  measureTimer = window.setTimeout(() => {
    measureTimer = 0;
    measureClearance();
  }, 160);
}

function onControl(): void {
  readControls();
  saveDesk();
  scheduleDraw();
}

for (const el of [
  els.format,
  els.entry,
  els.shrink,
  els.detailSlider,
  els.curlSlider,
  els.leaves,
  els.berries,
  els.stations,
  els.warp,
]) {
  el.addEventListener("input", onControl);
  el.addEventListener("change", onControl);
}

function stepVariant(direction: 1 | -1): void {
  const next = cycleVariant(state.options.variant, direction);
  state.options.variant = next.iteration;
  syncControls();
  saveDesk();
  refreshNow();
  els.loadStatus.textContent = `variant ${next.position + 1} of ${next.count} · Halton iteration ${next.iteration}`;
}

els.variantPrev.addEventListener("click", () => stepVariant(-1));
els.variantNext.addEventListener("click", () => stepVariant(1));

els.reset.addEventListener("click", () => {
  state = structuredClone(DEFAULTS);
  syncControls();
  saveDesk();
  refreshNow();
});

els.name.addEventListener("input", () => {
  state.name = els.name.value.trim() || DEFAULTS.name;
  saveDesk();
  writeJson();
});

els.copy.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(els.json.value);
    els.loadStatus.textContent = `copied ${els.json.value.length} characters`;
  } catch (error) {
    els.loadStatus.textContent = `cannot copy: ${(error as Error).message}`;
  }
});

els.download.addEventListener("click", () => {
  const blob = new Blob([els.json.value], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  const safe = state.name.replace(/[^a-z0-9]+/gi, "-").replace(/^-+|-+$/g, "") || "vine";
  a.href = url;
  a.download = `${safe}.vine.json`;
  a.click();
  URL.revokeObjectURL(url);
  els.loadStatus.textContent = `downloaded ${a.download}`;
});

els.load.addEventListener("click", () => els.loadFile.click());

els.loadFile.addEventListener("change", async () => {
  const file = els.loadFile.files?.[0];
  if (!file) return;
  els.loadFile.value = "";
  try {
    const data = JSON.parse(await file.text()) as Record<string, unknown>;
    if (data.format !== FILE_FORMAT) throw new Error(`not a ${FILE_FORMAT} file`);
    const view = (data.view ?? {}) as { format?: unknown; entry?: unknown };
    state = sanitizeState({
      name: data.name,
      format: view.format,
      entry: view.entry,
      options: data.options,
    });
    syncControls();
    saveDesk();
    refreshNow();
    els.loadStatus.textContent = `loaded ${state.name}`;
  } catch (error) {
    els.loadStatus.textContent = `cannot load: ${(error as Error).message}`;
  }
});

// boot: restore the saved desk, put its values on the controls, and draw once
initVineTheory();
readDesk();
syncControls();
currentDesign = buildCycleVine(state.options);
refreshNow();
els.loadStatus.textContent = restoreOk ? "restored the desk from the last session" : "";

export type { DeskOptions, DeskState };
