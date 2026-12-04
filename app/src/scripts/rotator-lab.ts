/**
 * rotator-lab.ts — the wiring for /rotator-lab/.
 *
 * The maths is lib/chain.ts: the two lattices, each row's exact step, the walk and
 * the repeat that closes. The record plan is lib/rotator-record.ts. This file builds
 * the lettered table, draws the chain and posts the save. It carries no geometry.
 */

import { chainPathData, nonicAt } from "../lib/nonic-geometry.ts";
import {
  DISPLAYS,
  allInteger,
  buildChain,
  closureOf,
  letterOf,
  orientationOf,
  repeatChain,
  type ChainRow,
  type Lattice,
  type Mode,
  type Point,
  type Turn,
} from "../lib/chain.ts";

type Tile = { uid: string; name: string };
type SavedChain = {
  uid: string;
  name: string;
  lattice: Lattice;
  repeats: number;
  chain: Array<{ uid: string; name: string; turn: number; mode: string; reverse: boolean; orientation: string }>;
};

type RowState = {
  uid: string;
  name: string;
  orientation: "right" | "left";
  turn: Turn;
  mode: Mode;
  reverse: boolean;
};

type Last = {
  screens: Point[][];
  latticePoints: Point[][];
  chain: ReturnType<typeof buildChain>;
  closure: ReturnType<typeof closureOf>;
  repeats: number;
  closed: boolean;
  exact: boolean;
};

const $ = <T extends Element>(id: string): T => document.getElementById(id) as unknown as T;

const W = 1024;
const H = 729;
const PAD = 70;
const COLOURS = ["#1f3a5f", "#7a3b00", "#0f6b6b", "#8b2e5d", "#4a6b1f", "#5b2bd6", "#9a3b1f", "#2d5b7a"];

declare global {
  interface Window {
    rotatorState?: () => {
      lattice: Lattice;
      rows: RowState[];
      screens: Point[][];
      latticePoints: Point[][];
      repeats: number;
      closed: boolean;
      angle: number;
      scale: number;
    } | null;
  }
}

const readJson = <T,>(id: string, fallback: T): T => {
  const node = document.getElementById(id);
  if (!node?.textContent) return fallback;
  try {
    return JSON.parse(node.textContent) as T;
  } catch {
    return fallback;
  }
};

const squareTiles = readJson<Tile[]>("rot-tiles", []);
const triangleTiles = readJson<Tile[]>("rot-triangle-tiles", []);
const saved = readJson<SavedChain[]>("rot-saved", []);

const tilesFor = (which: Lattice): Tile[] => (which === "triangle" ? triangleTiles : squareTiles);
const rowsByLattice: Partial<Record<Lattice, RowState[]>> = {};

let lattice: Lattice = "square";
let rows: RowState[] = [];
let cache = new Map<string, Point[]>();
let last: Last | null = null;
let nameTouched = false;
let orientationTouched = false;
let facesSet = false;
let drawToken = 0;

const fmt = (value: number, places = 3): string => value.toFixed(places);

const samplesOf = (points: Point[], n = 64): Point[] =>
  Array.from({ length: n + 1 }, (_, k) => nonicAt(points, k / n));

async function loadPoints(uid: string): Promise<Point[]> {
  const cached = cache.get(uid);
  if (cached) return cached;
  const response = await fetch(`/api/nonic-points/${encodeURIComponent(uid)}`);
  const body = (await response.json()) as { points?: Point[]; error?: string };
  if (!response.ok || !Array.isArray(body.points) || body.points.length !== 10) {
    throw new Error(body.error || `${uid}: no ten points`);
  }
  cache.set(uid, body.points);
  return body.points;
}

const defaultTurn = (): Turn => (lattice === "square" ? 45 : 60);

const initialRows = (which: Lattice = lattice): RowState[] => {
  const pool = tilesFor(which);
  const second = which === "square" ? Math.min(2, Math.max(0, pool.length - 1)) : Math.min(1, Math.max(0, pool.length - 1));
  if (which === "triangle") {
    // six copies at 60° stable: 60, 120, 180, 240, 300, 360; one repeat closes
    return Array.from({ length: 6 }, (_, index) => {
      const row = defaultRow(index % 2 === 0 ? 0 : second, which);
      row.turn = 60;
      row.mode = "stable";
      return row;
    });
  }
  // Square: eight rows, expand + contract is 90° a pair, four pairs close once.
  return Array.from({ length: 8 }, (_, index) => {
    const row = defaultRow(index % 2 === 0 ? 0 : second, which);
    row.turn = 45;
    row.mode = index % 2 === 0 ? "expand" : "contract";
    return row;
  });
};

const defaultRow = (index: number, which: Lattice = lattice): RowState => {
  const pool = tilesFor(which);
  const tile = pool[index % Math.max(1, pool.length)] ?? { uid: "c-0022k", name: "wave3-balance-1200" };
  const turn = defaultTurn();
  const modes = DISPLAYS[which].find((entry) => entry.turn === turn)?.modes ?? ["stable"];
  return {
    uid: tile.uid,
    name: tile.name,
    orientation: "right",
    turn,
    mode: modes[0],
    reverse: false,
  };
};

/** Keep every row on a turn and mode the current display actually offers. */
function syncRows(): void {
  for (const row of rows) {
    const entry = DISPLAYS[lattice].find((one) => one.turn === row.turn && one.modes.length > 0);
    if (!entry) row.turn = defaultTurn();
    const modes = DISPLAYS[lattice].find((one) => one.turn === row.turn)?.modes ?? ["stable"];
    if (!modes.includes(row.mode)) row.mode = modes[0];
  }
}

function makeSelect(options: Array<{ value: string; text: string; disabled?: boolean }>, value: string, onChange: (next: string) => void): HTMLSelectElement {
  const select = document.createElement("select");
  for (const option of options) {
    const element = document.createElement("option");
    element.value = option.value;
    element.textContent = option.text;
    element.disabled = option.disabled === true;
    if (option.value === value) element.selected = true;
    select.appendChild(element);
  }
  select.addEventListener("change", () => {
    onChange(select.value);
    renderTable();
    void draw();
  });
  return select;
}

async function applyFacing(row: RowState): Promise<void> {
  const points = await loadPoints(row.uid);
  const measured = orientationOf(samplesOf(points));
  row.reverse = measured !== row.orientation;
}

function cell(): HTMLTableCellElement {
  return document.createElement("td");
}

function renderTable(): void {
  const body = $<HTMLTableSectionElement>("rot-chain-body");
  body.replaceChildren();
  const note = $("rot-chain-note");
  note.textContent = letterNote(lattice);

  let turned = 0;
  rows.forEach((row, index) => {
    turned += row.turn;
    const tr = document.createElement("tr");

    const letter = cell();
    letter.className = "rot-letter";
    letter.textContent = letterOf(index);
    tr.appendChild(letter);

    const curve = cell();
    curve.appendChild(
      makeSelect(
        tilesFor(lattice).map((tile) => ({ value: tile.uid, text: `${tile.uid} · ${tile.name}` })),
        row.uid,
        (value) => {
          const tile = tilesFor(lattice).find((one) => one.uid === value);
          if (!tile) return;
          row.uid = tile.uid;
          row.name = tile.name;
          void applyFacing(row).then(() => {
            renderTable();
            void draw();
          });
        },
      ),
    );
    curve.querySelector("select")?.classList.add("rot-curve");
    tr.appendChild(curve);

    const named = cell();
    const nameBox = document.createElement("input");
    nameBox.type = "text";
    nameBox.value = row.name;
    nameBox.className = "rot-name";
    nameBox.setAttribute("aria-label", `name of curve ${letterOf(index)}`);
    nameBox.addEventListener("input", () => {
      row.name = nameBox.value;
    });
    nameBox.addEventListener("change", () => {
      row.name = nameBox.value.trim() || row.name;
      nameBox.value = row.name;
      void draw();
    });
    named.appendChild(nameBox);
    tr.appendChild(named);

    const face = cell();
    face.appendChild(
      makeSelect(
        [
          { value: "right", text: "faces right" },
          { value: "left", text: "faces left" },
        ],
        row.orientation,
        (value) => {
          orientationTouched = true;
          row.orientation = value === "left" ? "left" : "right";
          void applyFacing(row).then(() => {
            renderTable();
            void draw();
          });
        },
      ),
    );
    face.querySelector("select")?.classList.add("rot-face");
    tr.appendChild(face);

    const change = cell();
    change.appendChild(
      makeSelect(
        DISPLAYS[lattice].map((entry) => ({
          value: String(entry.turn),
          text: entry.modes.length ? `${entry.turn}°` : `${entry.turn}° — not a single turn`,
          disabled: entry.modes.length === 0,
        })),
        String(row.turn),
        (value) => {
          const turn = Number(value) as Turn;
          const modes = DISPLAYS[lattice].find((entry) => entry.turn === turn)?.modes ?? [];
          if (!modes.length) return;
          row.turn = turn;
          row.mode = modes.includes(row.mode) ? row.mode : modes[0];
        },
      ),
    );
    tr.appendChild(change);

    const cumulative = cell();
    cumulative.className = "rot-turned";
    cumulative.textContent = `${turned}°`;
    tr.appendChild(cumulative);

    const size = cell();
    const modes = DISPLAYS[lattice].find((entry) => entry.turn === row.turn)?.modes ?? [];
    size.appendChild(
      makeSelect(
        modes.map((mode) => ({ value: mode, text: mode })),
        row.mode,
        (value) => {
          if (modes.includes(value as Mode)) row.mode = value as Mode;
        },
      ),
    );
    tr.appendChild(size);

    const seam = cell();
    const label = document.createElement("label");
    label.title = "reverse the start and the end";
    const reverse = document.createElement("input");
    reverse.type = "checkbox";
    reverse.checked = row.reverse;
    reverse.addEventListener("change", () => {
      row.reverse = reverse.checked;
      void draw();
    });
    label.appendChild(reverse);
    seam.appendChild(label);
    tr.appendChild(seam);

    const remove = cell();
    const button = document.createElement("button");
    button.type = "button";
    button.className = "rot-remove";
    button.textContent = "×";
    button.setAttribute("aria-label", `remove curve ${letterOf(index)}`);
    button.addEventListener("click", () => {
      rows.splice(index, 1);
      if (!rows.length) rows.push(defaultRow(0));
      renderTable();
      void draw();
    });
    remove.appendChild(button);
    tr.appendChild(remove);

    body.appendChild(tr);
  });
}

const letterNote = (which: Lattice): string =>
  which === "triangle"
    ? "60° steps: six copies close. 30° expand/contract is also there; the 15° wedge is the third display (45° − 30° = 15°, 24 wedges)."
    : "45° cannot keep its size on the square lattice; expand or contract. 90° can do all three.";

function niceStep(span: number): number {
  const raw = span / 6;
  const power = 10 ** Math.floor(Math.log10(raw));
  for (const factor of [1, 2, 2.5, 5, 10]) {
    if (raw <= factor * power) return factor * power;
  }
  return 10 * power;
}

function drawCurvePath(group: SVGGElement, curve: Point[], colour: string, dash: string, width: number, plot: (p: Point) => string): void {
  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  path.setAttribute("d", chainPathData(curve, 9, plot));
  path.setAttribute("fill", "none");
  path.setAttribute("stroke", colour);
  path.setAttribute("stroke-width", String(width));
  path.setAttribute("stroke-dasharray", dash);
  path.setAttribute("class", "rot-copy");
  group.appendChild(path);
}

function renderChain(repeated: Point[][][], plot: (p: Point) => string): void {
  const group = $<SVGGElement>("rot-ring");
  group.replaceChildren();
  repeated.forEach((repeat, repeatIndex) => {
    repeat.forEach((curve, curveIndex) => {
      const colour = COLOURS[curveIndex % COLOURS.length];
      drawCurvePath(group, curve, colour, repeatIndex === 0 ? "" : "5 4", repeatIndex === 0 ? 1.9 : 1.1, plot);
    });
  });
}

function renderJoins(repeated: Point[][][], plot: (p: Point) => string): number {
  const group = $<SVGGElement>("rot-joins");
  group.replaceChildren();
  let met = 0;
  let total = 0;
  repeated.forEach((repeat, repeatIndex) => {
    repeat.forEach((curve, curveIndex) => {
      const end = curve[curve.length - 1];
      let next: Point | null = null;
      if (curveIndex + 1 < repeat.length) next = repeat[curveIndex + 1][0];
      else if (repeatIndex + 1 < repeated.length) next = repeated[repeatIndex + 1][0][0];
      else next = repeated[0][0][0];
      const gap = next ? Math.hypot(next[0] - end[0], next[1] - end[1]) : Infinity;
      total += 1;
      if (gap < 1e-6) met += 1;
      const dot = document.createElementNS("http://www.w3.org/2000/svg", "circle");
      dot.setAttribute("cx", String(plot(end).split(" ")[0]));
      dot.setAttribute("cy", String(plot(end).split(" ")[1]));
      dot.setAttribute("r", gap < 1e-6 ? "3.4" : "2.6");
      dot.setAttribute("fill", gap < 1e-6 ? "#b03a2e" : "#ffffff");
      dot.setAttribute("stroke", "#b03a2e");
      dot.setAttribute("stroke-width", "1.2");
      dot.setAttribute("class", "rot-join");
      group.appendChild(dot);
    });
  });
  return total ? met / total : 0;
}

function renderFigure(screens: Point[][][], plot: (p: Point) => string, repeats: number, ringClosed: boolean): void {
  const grid = $<SVGGElement>("rot-grid");
  grid.replaceChildren();
  let minX = 0;
  let minY = 0;
  let maxX = 0;
  let maxY = 0;
  for (const repeat of screens) {
    for (const curve of repeat) {
      for (const p of curve) {
        minX = Math.min(minX, p[0]);
        minY = Math.min(minY, p[1]);
        maxX = Math.max(maxX, p[0]);
        maxY = Math.max(maxY, p[1]);
      }
    }
  }
  const span = Math.max(maxX - minX, maxY - minY);
  const step = niceStep(span);
  for (let x = Math.ceil(minX / step) * step; x <= maxX; x += step) {
    const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
    line.setAttribute("x1", plot([x, 0]).split(" ")[0]);
    line.setAttribute("x2", plot([x, 0]).split(" ")[0]);
    line.setAttribute("y1", "64");
    line.setAttribute("y2", String(H - 64));
    line.setAttribute("stroke", "#eee8dc");
    grid.appendChild(line);
  }
  for (let y = Math.ceil(minY / step) * step; y <= maxY; y += step) {
    const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
    line.setAttribute("x1", "64");
    line.setAttribute("x2", String(W - 64));
    line.setAttribute("y1", plot([0, y]).split(" ")[1]);
    line.setAttribute("y2", plot([0, y]).split(" ")[1]);
    line.setAttribute("stroke", "#eee8dc");
    grid.appendChild(line);
  }

  const axes = $<SVGGElement>("rot-axes");
  axes.replaceChildren();
  const h = document.createElementNS("http://www.w3.org/2000/svg", "line");
  const origin = plot([0, 0]).split(" ");
  h.setAttribute("x1", "64");
  h.setAttribute("x2", String(W - 64));
  h.setAttribute("y1", origin[1]);
  h.setAttribute("y2", origin[1]);
  h.setAttribute("stroke", "#b7a98e");
  h.setAttribute("stroke-dasharray", "6 4");
  axes.appendChild(h);
  const v = document.createElementNS("http://www.w3.org/2000/svg", "line");
  v.setAttribute("x1", origin[0]);
  v.setAttribute("x2", origin[0]);
  v.setAttribute("y1", "64");
  v.setAttribute("y2", String(H - 64));
  v.setAttribute("stroke", "#b7a98e");
  v.setAttribute("stroke-dasharray", "6 4");
  axes.appendChild(v);

  renderChain(screens, plot);
  const met = renderJoins(screens, plot);

  const labels = $<SVGGElement>("rot-labels");
  labels.replaceChildren();
  const title = document.createElementNS("http://www.w3.org/2000/svg", "text");
  title.setAttribute("x", "16");
  title.setAttribute("y", "26");
  title.setAttribute("font-family", "Helvetica, Arial, sans-serif");
  title.setAttribute("font-size", "16");
  title.setAttribute("fill", "#222");
  title.textContent = `Fig. C1 — chain ${rows.map((_, index) => letterOf(index)).join(", ")} on the ${lattice} lattice · ${repeats} repeat${repeats === 1 ? "" : "s"} · ${ringClosed ? "closed" : "open"}`;
  labels.appendChild(title);
  const legend = document.createElementNS("http://www.w3.org/2000/svg", "text");
  legend.setAttribute("x", "16");
  legend.setAttribute("y", String(H - 16));
  legend.setAttribute("font-family", "Helvetica, Arial, sans-serif");
  legend.setAttribute("font-size", "15");
  legend.setAttribute("fill", "#555");
  legend.textContent =
    "colour: the row (A, B, …) · dashed: a later repeat · red dot: a join that meets · hollow: a join that does not";
  labels.appendChild(legend);

  $("rot-join-note").textContent = `${screens.flat().length} curves · ${(met * 100).toFixed(1)}% of joins meet`;
}

function fit(screens: Point[][][]): (p: Point) => string {
  let minX = 0;
  let minY = 0;
  let maxX = 0;
  let maxY = 0;
  for (const repeat of screens) {
    for (const curve of repeat) {
      for (const p of curve) {
        minX = Math.min(minX, p[0]);
        minY = Math.min(minY, p[1]);
        maxX = Math.max(maxX, p[0]);
        maxY = Math.max(maxY, p[1]);
      }
    }
  }
  const spanX = Math.max(maxX - minX, 1e-6);
  const spanY = Math.max(maxY - minY, 1e-6);
  const scale = Math.min((W - 2 * PAD) / spanX, (H - 2 * PAD) / spanY);
  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;
  return (p: Point): string =>
    `${(W / 2 + (p[0] - cx) * scale).toFixed(2)} ${(H / 2 - (p[1] - cy) * scale).toFixed(2)}`;
}

async function draw(): Promise<void> {
  const token = ++drawToken;
  if (!rows.length) rows.push(defaultRow(0));
  const status = $("rot-pad-status");
  status.textContent = "loading the ten points…";
  try {
    const pointSets = await Promise.all(rows.map((row) => loadPoints(row.uid)));
    if (token !== drawToken) return;
    if (!facesSet) {
      rows.forEach((row, index) => {
        if (orientationTouched) return;
        const measured = orientationOf(samplesOf(pointSets[index]));
        if (measured !== "none") row.orientation = measured;
        row.reverse = false;
      });
      facesSet = true;
      renderTable();
    }
    const chainRows: ChainRow[] = rows.map((row, index) => ({
      uid: row.uid,
      name: row.name,
      points: pointSets[index],
      turn: row.turn,
      mode: row.mode,
      reverse: row.reverse,
    }));
    const chain = buildChain(lattice, chainRows, false);
    const closure = closureOf(chain);
    const wanted = $<HTMLSelectElement>("rot-repeat-count").value;
    const repeats = wanted === "auto" ? (closure.closed ? closure.repeats : 1) : Math.max(1, Math.min(12, Number(wanted) || 1));
    const ringClosed = closure.closed && repeats === closure.repeats;
    const repeated = repeatChain(chain, repeats);
    const exact = allInteger(repeated.flat(2));
    const project = (p: Point): Point =>
      lattice === "triangle" ? [p[0] - p[1] / 2, (Math.sqrt(3) / 2) * p[1]] : p;
    const screens = repeated.map((repeat) => repeat.map((curve) => curve.map(project)));
    const plot = fit(screens);

    $<SVGSVGElement>("rot-pad").setAttribute("viewBox", `0 0 ${W} ${H}`);
    renderFigure(screens, plot, repeats, ringClosed);

    $("rot-chain-text").textContent = rows
      .map((row, index) => `${letterOf(index)} ${row.name} ${row.turn}° ${row.mode}${row.reverse ? " (S/E)" : ""}`)
      .join(" · ");
    $("rot-net").textContent = `${fmt(closure.angle)}° · ×${fmt(closure.scale, 4)}`;
    $("rot-matrix").textContent = `[${chain.m[0]}, ${chain.m[1]}; ${chain.m[2]}, ${chain.m[3]}] / ${chain.d}`;
    $("rot-repeats").textContent = ringClosed
      ? `showing ${repeats} repeat${repeats === 1 ? "" : "s"} · closed`
      : closure.closed
        ? `showing ${repeats} repeat${repeats === 1 ? "" : "s"} · the chain closes at ${closure.repeats}`
        : `showing ${repeats} repeat${repeats === 1 ? "" : "s"} · open (net ${fmt(closure.angle)}°, ×${fmt(closure.scale, 4)})`;
    $("rot-facing").textContent = rows
      .map((row, index) => {
        const measured = orientationOf(samplesOf(pointSets[index]));
        return `${letterOf(index)} faces ${measured}${measured !== row.orientation ? ` (asked ${row.orientation})` : ""}`;
      })
      .join(" · ");
    $("rot-lattice-note").textContent =
      lattice === "triangle"
        ? "triangle: the curve is designed in (a, b); the picture is (a − b/2, √3/2 b), the triangular isometry"
        : "";

    last = {
      screens: screens.flat(),
      latticePoints: repeated.flat(),
      chain,
      closure,
      repeats,
      closed: ringClosed,
      exact,
    };
    window.rotatorState = () =>
      last
        ? {
            lattice,
            rows,
            screens: last.screens,
            latticePoints: last.latticePoints,
            repeats: last.repeats,
            closed: last.closed,
            angle: last.closure.angle,
            scale: last.closure.scale,
          }
        : null;
    status.textContent = exact
      ? ""
      : "rational points: a contract needs its expand; use the pair (the full step).";
    if (!nameTouched) {
      $<HTMLInputElement>("rot-save-name").value = `${rows[0].name}-${lattice === "triangle" ? "tri" : "chain"}`;
    }
  } catch (error) {
    status.textContent = String((error as Error).message || error);
  }
}

async function save(): Promise<void> {
  const button = $<HTMLButtonElement>("rot-save");
  const status = $("rot-save-status");
  if (!last) {
    status.textContent = "draw a chain first";
    return;
  }
  if (!last.exact) {
    status.textContent = "not saved: the points are rational; use the pair (the full step)";
    return;
  }
  button.disabled = true;
  status.textContent = "saving…";
  try {
    const response = await fetch("/api/rotator-lab", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        rings: last.screens,
        latticeRings: last.latticePoints,
        chain: rows.map((row) => ({
          uid: row.uid,
          name: row.name,
          turn: row.turn,
          mode: row.mode,
          reverse: row.reverse,
          orientation: row.orientation,
        })),
        lattice,
        repeats: last.repeats,
        angle: last.closure.angle,
        scale: last.closure.scale,
        closed: last.closed,
        name: $<HTMLInputElement>("rot-save-name").value.trim(),
        base: rows[0].uid,
        baseName: rows[0].name,
      }),
    });
    const body = (await response.json()) as { uid?: string; name?: string; url?: string; error?: string; warning?: string };
    if (!response.ok || !body.uid) throw new Error(body.error || `save failed: ${response.status}`);
    status.innerHTML = `saved: <a href="/rotator-lab/?chain=${body.uid}">${body.uid} · ${body.name}</a>${
      body.warning ? ` · ${body.warning}` : ""
    }`;
    nameTouched = true;
  } catch (error) {
    status.textContent = `not saved: ${String((error as Error).message || error)}`;
  } finally {
    button.disabled = false;
  }
}

function setLattice(next: Lattice): void {
  if (next === lattice) return;
  rowsByLattice[lattice] = rows;
  lattice = next;
  const kept = rowsByLattice[next];
  if (kept) {
    rows = kept;
    facesSet = true;
  } else {
    rows = initialRows(next);
    rowsByLattice[next] = rows;
    facesSet = false;
    orientationTouched = false;
  }
  document.querySelectorAll<HTMLButtonElement>("[data-lattice]").forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.lattice === next));
  });
  renderTable();
  void draw();
}

function loadSavedChain(uid: string): void {
  const record = saved.find((one) => one.uid === uid);
  if (!record || !record.chain.length) return;
  lattice = record.lattice;
  facesSet = true;
  document.querySelectorAll<HTMLButtonElement>("[data-lattice]").forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.lattice === lattice));
  });
  rowsByLattice[record.lattice] = rows;
  rows = record.chain.map((entry) => {
    const tile = tilesFor(lattice).find((one) => one.uid === entry.uid);
    return {
      uid: entry.uid,
      name: tile?.name || entry.name,
      orientation: entry.orientation === "left" ? "left" : "right",
      turn: Number(entry.turn) as Turn,
      mode: entry.mode as Mode,
      reverse: entry.reverse === true,
    };
  });
  rowsByLattice[lattice] = rows;
  syncRows();
  nameTouched = true;
  $<HTMLInputElement>("rot-save-name").value = `${record.name}-new`;
  renderTable();
  void draw();
}

document.addEventListener("DOMContentLoaded", () => {
  document.querySelectorAll<HTMLButtonElement>("[data-lattice]").forEach((button) => {
    button.addEventListener("click", () => setLattice(button.dataset.lattice === "triangle" ? "triangle" : "square"));
  });
  $<HTMLButtonElement>("rot-add").addEventListener("click", () => {
    rows.push(defaultRow(rows.length, lattice));
    renderTable();
    void draw();
  });
  $<HTMLButtonElement>("rot-draw").addEventListener("click", () => void draw());
  $<HTMLSelectElement>("rot-repeat-count").addEventListener("change", () => void draw());
  $<HTMLButtonElement>("rot-save").addEventListener("click", () => void save());
  $<HTMLInputElement>("rot-save-name").addEventListener("input", () => {
    nameTouched = true;
  });

  if (!squareTiles.length && !triangleTiles.length) {
    $("rot-pad-status").textContent = "no tiles yet: build one from /lace/ first";
    return;
  }
  rows = initialRows("square");
  rowsByLattice.square = rows;
  const wanted = new URLSearchParams(location.search).get("chain");
  if (wanted) loadSavedChain(wanted);
  else {
    renderTable();
    void draw();
  }
});
