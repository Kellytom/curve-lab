/**
 * rotator-lab.ts — the wiring for /rotator-lab/.
 *
 * The maths is lib/rotator.ts; the record plan is lib/rotator-record.ts. This
 * file reads the controls, fetches the ten points of each chosen 1200 tile from
 * /api/nonic-points, draws the ring, and posts the save. It carries no geometry
 * of its own.
 */

import { chainPathData, nonicAt } from "../lib/nonic-geometry.ts";
import {
  TURN_COPIES,
  chainPair,
  fiveGrid,
  legsOf,
  ringOf,
  turnPoint,
  type Point,
  type Ring,
  type Turn,
} from "../lib/rotator.ts";

type Tile = { uid: string; name: string };

type LabState = {
  copies: Point[][];
  splitAt: number;
  turn: Turn;
  place: boolean;
  translation: Point;
  exactPlacement: boolean;
  error: number;
  joins: number[];
  closed: boolean;
  base: Tile;
  second: Tile | null;
};

declare global {
  interface Window {
    rotatorState?: () => LabState | null;
  }
}

const $ = <T extends Element>(id: string): T => document.getElementById(id) as unknown as T;

const W = 1024;
const H = 729;
const PAD = 70;
const COLOURS = ["#1f3a5f", "#7a3b00", "#0f6b6b", "#8b2e5d", "#4a6b1f", "#5b2bd6", "#9a3b1f", "#2d5b7a"];

let state: LabState | null = null;
let nameTouched = false;

const tiles: Tile[] = (() => {
  const node = document.getElementById("rot-tiles");
  if (!node?.textContent) return [];
  try {
    const list = JSON.parse(node.textContent) as Tile[];
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
})();

window.rotatorState = () => state;

const fmt = (value: number, places = 3): string => value.toFixed(places);

const samplesOf = (points: Point[], n = 48): Point[] =>
  Array.from({ length: n + 1 }, (_, k) => nonicAt(points, k / n));

async function loadPoints(uid: string): Promise<Point[]> {
  const response = await fetch(`/api/nonic-points/${encodeURIComponent(uid)}`);
  const body = (await response.json()) as { points?: Point[]; error?: string };
  if (!response.ok || !Array.isArray(body.points) || body.points.length !== 10) {
    throw new Error(body.error || `${uid}: no ten points`);
  }
  return body.points;
}

function niceStep(span: number): number {
  const raw = span / 6;
  const power = 10 ** Math.floor(Math.log10(raw));
  for (const factor of [1, 2, 2.5, 5, 10]) {
    if (raw <= factor * power) return factor * power;
  }
  return 10 * power;
}

function drawRing(ring: Ring, turn: Turn, base: Tile, second: Tile | null): void {
  const svg = $<SVGSVGElement>("rot-pad");
  const group = $<SVGGElement>("rot-ring");
  const joinGroup = $<SVGGElement>("rot-joins");
  const gridGroup = $<SVGGElement>("rot-grid");
  const axisGroup = $<SVGGElement>("rot-axes");
  const labelGroup = $<SVGGElement>("rot-labels");
  group.replaceChildren();
  joinGroup.replaceChildren();
  gridGroup.replaceChildren();
  axisGroup.replaceChildren();
  labelGroup.replaceChildren();

  // bounds: every drawn copy and the origin, so the ring fits at any count
  let minX = 0;
  let minY = 0;
  let maxX = 0;
  let maxY = 0;
  for (const copy of ring.copies) {
    const parts = copy.length > 10 ? [copy.slice(0, 10), copy.slice(10)] : [copy];
    for (const part of parts) {
      for (const p of samplesOf(part)) {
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
  const px = (x: number): number => W / 2 + (x - cx) * scale;
  const py = (y: number): number => H / 2 - (y - cy) * scale;
  const plot = (p: Point): string => `${px(p[0]).toFixed(2)} ${py(p[1]).toFixed(2)}`;

  svg.setAttribute("viewBox", `0 0 ${W} ${H}`);

  // a light grid, stepped to the ring's size
  const step = niceStep(Math.max(spanX, spanY));
  const gx0 = Math.ceil(minX / step) * step;
  const gy0 = Math.ceil(minY / step) * step;
  for (let x = gx0; x <= maxX; x += step) {
    const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
    line.setAttribute("x1", String(px(x)));
    line.setAttribute("x2", String(px(x)));
    line.setAttribute("y1", String(py(minY)));
    line.setAttribute("y2", String(py(maxY)));
    line.setAttribute("stroke", "#eee8dc");
    line.setAttribute("stroke-width", "1");
    gridGroup.appendChild(line);
  }
  for (let y = gy0; y <= maxY; y += step) {
    const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
    line.setAttribute("x1", String(px(minX)));
    line.setAttribute("x2", String(px(maxX)));
    line.setAttribute("y1", String(py(y)));
    line.setAttribute("y2", String(py(y)));
    line.setAttribute("stroke", "#eee8dc");
    line.setAttribute("stroke-width", "1");
    gridGroup.appendChild(line);
  }

  // the two axes through the origin, y up
  const hAxis = document.createElementNS("http://www.w3.org/2000/svg", "line");
  hAxis.setAttribute("x1", String(px(minX)));
  hAxis.setAttribute("x2", String(px(maxX)));
  hAxis.setAttribute("y1", String(py(0)));
  hAxis.setAttribute("y2", String(py(0)));
  hAxis.setAttribute("stroke", "#b7a98e");
  hAxis.setAttribute("stroke-width", "1");
  hAxis.setAttribute("stroke-dasharray", "6 4");
  axisGroup.appendChild(hAxis);
  const vAxis = document.createElementNS("http://www.w3.org/2000/svg", "line");
  vAxis.setAttribute("x1", String(px(0)));
  vAxis.setAttribute("x2", String(px(0)));
  vAxis.setAttribute("y1", String(py(minY)));
  vAxis.setAttribute("y2", String(py(maxY)));
  vAxis.setAttribute("stroke", "#b7a98e");
  vAxis.setAttribute("stroke-width", "1");
  vAxis.setAttribute("stroke-dasharray", "6 4");
  axisGroup.appendChild(vAxis);

  // the copies: each part a cubic chain through the nonic's points
  ring.copies.forEach((copy, index) => {
    const colour = COLOURS[index % COLOURS.length];
    const parts = copy.length > 10 ? [copy.slice(0, 10), copy.slice(10)] : [copy];
    parts.forEach((part, partIndex) => {
      const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
      path.setAttribute("d", chainPathData(part, 9, plot));
      path.setAttribute("fill", "none");
      path.setAttribute("stroke", colour);
      path.setAttribute("stroke-width", partIndex === 0 ? "1.8" : "1.3");
      path.setAttribute("stroke-dasharray", partIndex === 0 ? "" : "5 4");
      path.setAttribute("class", "rot-copy");
      path.setAttribute("data-copy", String(index));
      path.setAttribute("data-part", String(partIndex));
      group.appendChild(path);
    });
  });

  // the joins: the end of each copy against the start of the next
  ring.copies.forEach((copy, index) => {
    const end = copy[copy.length - 1];
    const gap = ring.joins[index];
    const dot = document.createElementNS("http://www.w3.org/2000/svg", "circle");
    dot.setAttribute("cx", String(px(end[0])));
    dot.setAttribute("cy", String(py(end[1])));
    dot.setAttribute("r", gap < 0.5 ? "4" : "3");
    dot.setAttribute("fill", gap < 0.5 ? "#b03a2e" : "#ffffff");
    dot.setAttribute("stroke", "#b03a2e");
    dot.setAttribute("stroke-width", "1.4");
    dot.setAttribute("class", "rot-join");
    dot.setAttribute("data-gap", fmt(gap, 4));
    joinGroup.appendChild(dot);
  });

  // the first curve's legs: a dashed chord and its two ends
  const first = ring.copies[0];
  const firstStart = first[0];
  const firstEnd = first[9];
  const chord = document.createElementNS("http://www.w3.org/2000/svg", "line");
  chord.setAttribute("x1", String(px(firstStart[0])));
  chord.setAttribute("y1", String(py(firstStart[1])));
  chord.setAttribute("x2", String(px(firstEnd[0])));
  chord.setAttribute("y2", String(py(firstEnd[1])));
  chord.setAttribute("stroke", "#c0392b");
  chord.setAttribute("stroke-width", "1");
  chord.setAttribute("stroke-dasharray", "3 4");
  labelGroup.appendChild(chord);

  for (const [point, text, anchor] of [
    [firstStart, "leg 1", "end"],
    [firstEnd, "leg 2", "start"],
  ] as Array<[Point, string, string]>) {
    const label = document.createElementNS("http://www.w3.org/2000/svg", "text");
    label.setAttribute("x", String(px(point[0]) + (anchor === "end" ? -8 : 8)));
    label.setAttribute("y", String(py(point[1]) - 8));
    label.setAttribute("font-family", "Helvetica, Arial, sans-serif");
    label.setAttribute("font-size", "14");
    label.setAttribute("fill", "#c0392b");
    label.setAttribute("text-anchor", anchor);
    label.textContent = text;
    labelGroup.appendChild(label);
  }

  // the figure's own title and legend, inside the frame
  const title = document.createElementNS("http://www.w3.org/2000/svg", "text");
  title.setAttribute("x", "16");
  title.setAttribute("y", "26");
  title.setAttribute("font-family", "Helvetica, Arial, sans-serif");
  title.setAttribute("font-size", "16");
  title.setAttribute("fill", "#222");
  title.textContent = `Fig. R1 — ${ring.copies.length} ${turn === "quarter" ? "quarter-turn" : "45°"} ${ring.copies.length === 1 ? "copy" : "copies"} of ${base.name}${
    second ? ` chained with ${second.name}` : ""
  }`;
  labelGroup.appendChild(title);

  const legend = document.createElementNS("http://www.w3.org/2000/svg", "text");
  legend.setAttribute("x", "16");
  legend.setAttribute("y", String(H - 16));
  legend.setAttribute("font-family", "Helvetica, Arial, sans-serif");
  legend.setAttribute("font-size", "15");
  legend.setAttribute("fill", "#555");
  legend.textContent =
    "solid colour: each copy, turned from the one before · dashed: the second curve of the pair · red chord: the first copy's legs · red dot: a join that meets";
  labelGroup.appendChild(legend);
}

function setReadout(ring: Ring, turn: Turn, place: boolean, base: Tile, second: Tile | null): void {
  const legA = legsOf(ring.copies[0].slice(0, 10));
  const legB = ring.copies[0].length > 10 ? legsOf(ring.copies[0].slice(10)) : null;
  const sum = legA + (legB ?? 0);
  const a = fiveGrid(legA);
  const b = legB === null ? null : fiveGrid(legB);
  const total = fiveGrid(sum);
  const worst = Math.max(0, ...ring.joins);
  const ratio = ring.chords[0] > 1e-9 ? ring.chords[ring.chords.length - 1] / ring.chords[0] : 1;

  $("rot-leg-a").textContent = `${fmt(legA)} = ${a.multiple ? `${fmt(a.steps, 0)} × 5` : `${fmt(a.remainder)} off the 5 grid`}`;
  $("rot-leg-b").textContent = legB === null ? "none" : `${fmt(legB)} = ${b?.multiple ? `${fmt(b.steps, 0)} × 5` : `${fmt(b?.remainder ?? 0)} off the 5 grid`}`;
  $("rot-leg-sum").textContent = `${fmt(sum)} = ${total.multiple ? `${fmt(total.steps, 0)} × 5` : `${fmt(total.remainder)} off the 5 grid`}`;
  const outer = legsOf(ring.copies[0]);
  $("rot-outer").textContent =
    legB === null ? "the same as leg 1 for one curve" : `${fmt(outer)} — the pair's start to its end`;
  $("rot-turn-note").textContent = turn === "quarter" ? "90°: (x, y) → (−y, x)" : "45° expand: (x, y) → (x − y, x + y)";
  $("rot-error").textContent = `${fmt(ring.turnError, 6)} — each copy is the turn of the one before, point by point`;
  $("rot-place-note").textContent = place
    ? `(${fmt(ring.translation[0])}, ${fmt(ring.translation[1])}) — ${ring.exactPlacement ? "whole numbers" : "not whole; the turn itself is still exact"}`
    : "not placed: the copies turn about the origin";
  $("rot-join-note").textContent = `${fmt(worst, 6)} — ${ring.closed ? "every leg meets" : "the largest gap between neighbouring legs"}`;
  $("rot-closure").textContent = ring.closed
    ? `closed: yes — ${ring.copies.length} copies return to the first`
    : turn === "quarter"
      ? `open: ${ring.copies.length} copies do not close; four are needed for a quarter-turn ring`
      : `open: each copy is √2 larger (this walk ends ×${fmt(ratio, 3)}), so the ring cannot close`;
  $("rot-count-note").textContent = `${ring.copies.length} ${ring.copies.length === 1 ? "copy" : "copies"} · ${base.name}${second ? ` + ${second.name}` : ""}`;
}

async function draw(): Promise<void> {
  const uidA = $<HTMLSelectElement>("rot-curve-a").value;
  const uidB = $<HTMLSelectElement>("rot-curve-b").value;
  const turn: Turn = $<HTMLSelectElement>("rot-turn").value === "half" ? "half" : "quarter";
  const copies = Math.max(1, Math.min(12, Number($<HTMLInputElement>("rot-copies").value) || TURN_COPIES[turn]));
  const place = $<HTMLInputElement>("rot-place").checked;
  const base = tiles.find((tile) => tile.uid === uidA);
  const second = tiles.find((tile) => tile.uid === uidB) ?? null;
  const status = $("rot-pad-status");
  if (!base) {
    status.textContent = "pick a curve first";
    return;
  }

  status.textContent = "loading the ten points…";
  try {
    const pointsA = await loadPoints(base.uid);
    const pointsB = second ? await loadPoints(second.uid) : null;
    const chain = pointsB ? chainPair(pointsA, pointsB) : { points: pointsA, splitAt: 10 };
    const ring = ringOf(chain.points, turn, copies, place);
    const splitAt = chain.splitAt;
    state = {
      copies: ring.copies,
      splitAt,
      turn,
      place,
      translation: ring.translation,
      exactPlacement: ring.exactPlacement,
      error: ring.turnError,
      joins: ring.joins,
      closed: ring.closed,
      base,
      second,
    };
    drawRing(ring, turn, base, second);
    setReadout(ring, turn, place, base, second);
    status.textContent = "";
    if (!nameTouched) {
      $<HTMLInputElement>("rot-save-name").value = `${base.name}-${turn === "quarter" ? "ring" : "lace"}`;
    }
  } catch (error) {
    status.textContent = String((error as Error).message || error);
  }
}

function syncCopies(): void {
  const turn: Turn = $<HTMLSelectElement>("rot-turn").value === "half" ? "half" : "quarter";
  $<HTMLInputElement>("rot-copies").value = String(TURN_COPIES[turn]);
}

async function save(): Promise<void> {
  const button = $<HTMLButtonElement>("rot-save");
  const status = $("rot-save-status");
  if (!state) {
    status.textContent = "draw a ring first";
    return;
  }
  const name = $<HTMLInputElement>("rot-save-name").value.trim();
  button.disabled = true;
  status.textContent = "saving…";
  try {
    const response = await fetch("/api/rotator-lab", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        rings: state.copies,
        splitAt: state.splitAt,
        name,
        base: state.base.uid,
        baseName: state.base.name,
        second: state.second?.uid,
        secondName: state.second?.name,
        turn: state.turn,
        place: state.place,
        translation: state.translation,
        exactPlacement: state.exactPlacement,
      }),
    });
    const body = (await response.json()) as { uid?: string; name?: string; url?: string; error?: string; warning?: string };
    if (!response.ok || !body.uid) throw new Error(body.error || `save failed: ${response.status}`);
    status.innerHTML = `saved: <a href="/curves/${body.uid}">${body.uid} · ${body.name}</a>${
      body.warning ? ` · ${body.warning}` : ""
    }`;
    $<HTMLInputElement>("rot-save-name").value = body.name || name;
    nameTouched = true;
  } catch (error) {
    status.textContent = `not saved: ${String((error as Error).message || error)}`;
  } finally {
    button.disabled = false;
  }
}

function fillSelect(select: HTMLSelectElement, withNone: boolean): void {
  if (withNone) {
    const none = document.createElement("option");
    none.value = "";
    none.textContent = "none — one curve";
    select.appendChild(none);
  }
  for (const tile of tiles) {
    const option = document.createElement("option");
    option.value = tile.uid;
    option.textContent = `${tile.uid} · ${tile.name}`;
    select.appendChild(option);
  }
}

document.addEventListener("DOMContentLoaded", () => {
  const selectA = $<HTMLSelectElement>("rot-curve-a");
  const selectB = $<HTMLSelectElement>("rot-curve-b");
  if (!tiles.length) {
    $("rot-pad-status").textContent = "no 1200 tiles yet: build one from /lace/ first";
    return;
  }
  fillSelect(selectA, false);
  fillSelect(selectB, true);
  const first = tiles[0];
  selectA.value = first.uid;

  $<HTMLSelectElement>("rot-turn").addEventListener("change", () => {
    syncCopies();
    void draw();
  });
  $<HTMLInputElement>("rot-copies").addEventListener("change", () => void draw());
  $<HTMLInputElement>("rot-place").addEventListener("change", () => void draw());
  $<HTMLSelectElement>("rot-curve-a").addEventListener("change", () => void draw());
  $<HTMLSelectElement>("rot-curve-b").addEventListener("change", () => void draw());
  $<HTMLButtonElement>("rot-draw").addEventListener("click", () => void draw());
  $<HTMLInputElement>("rot-save-name").addEventListener("input", () => {
    nameTouched = true;
  });
  $<HTMLButtonElement>("rot-save").addEventListener("click", () => void save());

  void draw();
});

// the turn's own check: a quarter turn four times is the identity, shown once on load
const identity = [3.5, -2.25] as Point;
const four = turnPoint(turnPoint(turnPoint(turnPoint(identity, "quarter"), "quarter"), "quarter"), "quarter");
if (four[0] !== identity[0] || four[1] !== identity[1]) {
  console.error("the quarter turn is not the identity after four steps");
}
