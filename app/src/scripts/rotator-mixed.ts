/**
 * rotator-mixed.ts — the wiring for /rotator-mixed/.
 *
 * The maths is lib/mixed.ts: the 60° stable chain, the 30° expand/contract pair, and the
 * 15° two-layer (square 45° + triangular 30°). This file reads the curve and the step,
 * fetches the ten points, draws every copy and prints the net matrix per layer. It carries
 * no geometry.
 */

import { chainPathData, nonicAt } from "../lib/nonic-geometry.ts";
import { mixedOf, type MixedLayer, type MixedStep } from "../lib/mixed.ts";
import { letterOf, orientationOf, type Point } from "../lib/chain.ts";

type Curve = { uid: string; name: string };

const $ = <T extends Element>(id: string): T => document.getElementById(id) as unknown as T;

const W = 1024;
const H = 729;
const PAD = 70;

const curves = (() => {
  const node = document.getElementById("mix-curves");
  if (!node?.textContent) return [] as Curve[];
  try {
    return JSON.parse(node.textContent) as Curve[];
  } catch {
    return [] as Curve[];
  }
})();

const cache = new Map<string, Point[]>();
const fmt = (value: number, places = 3): string => value.toFixed(places);

type CopyRow = { index: number; angle: number; reverse: boolean; name: string };
let copyRows: CopyRow[] = [];
let copyKey = "";

const samplesOf = (points: Point[], n = 48): Point[] =>
  Array.from({ length: n + 1 }, (_, k) => nonicAt(points, k / n));

function cell(): HTMLTableCellElement {
  return document.createElement("td");
}

function makeSelect(options: Array<{ value: string; text: string }>, value: string, onChange: (next: string) => void): HTMLSelectElement {
  const select = document.createElement("select");
  for (const option of options) {
    const element = document.createElement("option");
    element.value = option.value;
    element.textContent = option.text;
    if (option.value === value) element.selected = true;
    select.appendChild(element);
  }
  select.addEventListener("change", () => onChange(select.value));
  return select;
}

function renderCurvesTable(copies: Point[][], curve: Curve, step: MixedStep): void {
  const body = $<HTMLTableSectionElement>("mix-curves-body");
  body.replaceChildren();
  const size = step === "15" ? "×√6" : "1";
  copies.forEach((screen, index) => {
    const row = copyRows[index];
    if (!row) return;
    const ordered = row.reverse ? [...screen].reverse() : screen;
    const measured = orientationOf(samplesOf(ordered));
    const tr = document.createElement("tr");

    const letter = cell();
    letter.className = "mix-letter";
    letter.textContent = letterOf(index);
    tr.appendChild(letter);

    const base = cell();
    base.textContent = `${curve.uid} · ${curve.name}`;
    tr.appendChild(base);

    const named = cell();
    const nameBox = document.createElement("input");
    nameBox.type = "text";
    nameBox.value = row.name;
    nameBox.setAttribute("aria-label", `name of curve ${letterOf(index)}`);
    nameBox.addEventListener("input", () => {
      row.name = nameBox.value;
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
        measured === "left" ? "left" : "right",
        (value) => {
          row.reverse = (measured === "left" ? "left" : "right") !== value;
          renderCurvesTable(copies, curve, step);
          void draw();
        },
      ),
    );
    tr.appendChild(face);

    const turn = cell();
    turn.className = "mix-angle";
    turn.textContent = `${row.angle}°`;
    tr.appendChild(turn);

    const sizeCell = cell();
    sizeCell.textContent = size;
    tr.appendChild(sizeCell);

    const seam = cell();
    const reverse = document.createElement("input");
    reverse.type = "checkbox";
    reverse.checked = row.reverse;
    reverse.setAttribute("aria-label", `reverse curve ${letterOf(index)}`);
    reverse.addEventListener("change", () => {
      row.reverse = reverse.checked;
      renderCurvesTable(copies, curve, step);
      void draw();
    });
    seam.appendChild(reverse);
    tr.appendChild(seam);

    body.appendChild(tr);
  });
  $("mix-curves-note").textContent = `${copies.length} curves · the base is ${curve.name}; the name, faces and S/E are editable.`;
}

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

const project = (p: Point, layer: MixedLayer): Point =>
  layer.projection === "triangle" ? [p[0] - p[1] / 2, (Math.sqrt(3) / 2) * p[1]] : p;

function niceStep(span: number): number {
  const raw = span / 6;
  const power = 10 ** Math.floor(Math.log10(raw));
  for (const factor of [1, 2, 2.5, 5, 10]) {
    if (raw <= factor * power) return factor * power;
  }
  return 10 * power;
}

function fit(screens: Point[][][]): (p: Point) => string {
  let minX = 0;
  let minY = 0;
  let maxX = 0;
  let maxY = 0;
  for (const layer of screens) {
    for (const curve of layer) {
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

function drawAxes(plot: (p: Point) => string, screens: Point[][][]): void {
  const grid = $<SVGGElement>("mix-grid");
  grid.replaceChildren();
  let minX = 0;
  let minY = 0;
  let maxX = 0;
  let maxY = 0;
  for (const layer of screens) {
    for (const curve of layer) {
      for (const p of curve) {
        minX = Math.min(minX, p[0]);
        minY = Math.min(minY, p[1]);
        maxX = Math.max(maxX, p[0]);
        maxY = Math.max(maxY, p[1]);
      }
    }
  }
  const step = niceStep(Math.max(maxX - minX, maxY - minY));
  for (let x = Math.ceil(minX / step) * step; x <= maxX; x += step) {
    const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
    const sx = plot([x, 0]).split(" ")[0];
    line.setAttribute("x1", sx);
    line.setAttribute("x2", sx);
    line.setAttribute("y1", "64");
    line.setAttribute("y2", String(H - 64));
    line.setAttribute("stroke", "#eee8dc");
    grid.appendChild(line);
  }
  for (let y = Math.ceil(minY / step) * step; y <= maxY; y += step) {
    const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
    const sy = plot([0, y]).split(" ")[1];
    line.setAttribute("x1", "64");
    line.setAttribute("x2", String(W - 64));
    line.setAttribute("y1", sy);
    line.setAttribute("y2", sy);
    line.setAttribute("stroke", "#eee8dc");
    grid.appendChild(line);
  }

  const axes = $<SVGGElement>("mix-axes");
  axes.replaceChildren();
  const origin = plot([0, 0]).split(" ");
  for (const [x1, x2, y1, y2] of [
    [64, W - 64, origin[1], origin[1]],
    [origin[0], origin[0], 64, H - 64],
  ]) {
    const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
    line.setAttribute("x1", String(x1));
    line.setAttribute("x2", String(x2));
    line.setAttribute("y1", String(y1));
    line.setAttribute("y2", String(y2));
    line.setAttribute("stroke", "#b7a98e");
    line.setAttribute("stroke-dasharray", "6 4");
    axes.appendChild(line);
  }
}

async function draw(): Promise<void> {
  const uid = $<HTMLSelectElement>("mix-curve").value;
  const step = $<HTMLSelectElement>("mix-step").value as MixedStep;
  const curve = curves.find((one) => one.uid === uid);
  const status = $("mix-status");
  if (!curve) {
    status.textContent = "pick a curve";
    return;
  }
  status.textContent = "loading the ten points…";
  try {
    const points = await loadPoints(curve.uid);
    const mixed = mixedOf(points, step);

    // A sheared step exposes one base curve; its copies are the same-size 30° rotations.
    // The layered steps expose one or two chains of copies in their own bases.
    let screens: Point[][][];
    let layerNames: string[];
    if (mixed.sheared) {
      const sheared = mixed.sheared;
      const base = sheared.base.map(([a, b]) => [a - b / 2, (Math.sqrt(3) / 2) * b] as Point);
      screens = [
        Array.from({ length: sheared.copies }, (_, k) => {
          const angle = (k * sheared.degrees * Math.PI) / 180;
          const c = Math.cos(angle);
          const s = Math.sin(angle);
          return base.map(([x, y]) => [x * c - y * s, x * s + y * c] as Point);
        }),
      ];
      layerNames = ["triangle"];
    } else {
      screens = mixed.layers.map((layer) => layer.copies.map((copy) => copy.map((p) => project(p, layer))));
      layerNames = mixed.layers.map((layer) => layer.name);
    }
    const plot = fit(screens);
    const flatCopies = screens.flat();
    const key = `${step}:${curve.uid}`;
    if (key !== copyKey) {
      copyKey = key;
      const angleStep = step === "60" ? 60 : step === "30" ? 30 : 15;
      copyRows = flatCopies.map((_, index) => ({
        index,
        angle: index * angleStep,
        reverse: false,
        name: `${curve.name}-${letterOf(index)}`,
      }));
    }

    const ring = $<SVGGElement>("mix-ring");
    ring.replaceChildren();
    screens.forEach((copies, layerIndex) => {
      const colour = layerNames[layerIndex] === "square" ? "#1f3a5f" : "#7a3b00";
      copies.forEach((screen, copyIndex) => {
        const row = copyRows[copyIndex];
        const ordered = row?.reverse ? [...screen].reverse() : screen;
        const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
        path.setAttribute("d", chainPathData(ordered, 9, plot));
        path.setAttribute("fill", "none");
        path.setAttribute("stroke", colour);
        path.setAttribute("stroke-width", layerIndex === 0 ? "1.6" : "1.3");
        path.setAttribute("stroke-opacity", String(0.45 + 0.55 * (1 - copyIndex / Math.max(1, copies.length))));
        path.setAttribute("stroke-dasharray", layerNames[layerIndex] === "square" ? "5 4" : "");
        path.setAttribute("class", "mix-copy");
        ring.appendChild(path);
      });
    });

    drawAxes(plot, screens);

    const labels = $<SVGGElement>("mix-labels");
    labels.replaceChildren();
    const title = document.createElementNS("http://www.w3.org/2000/svg", "text");
    title.setAttribute("x", "16");
    title.setAttribute("y", "26");
    title.setAttribute("font-family", "Helvetica, Arial, sans-serif");
    title.setAttribute("font-size", "16");
    title.setAttribute("fill", "#222");
    const copies = screens.reduce((n, layer) => n + layer.length, 0);
    const suffix =
      step === "30"
        ? " · 90° − 30E − 30C · equal size"
        : step === "15"
          ? " · 90° − 45° − 30° · equal size"
          : " · equal";
    title.textContent = `Fig. M1 — ${step}° · ${curve.name} · ${copies} copies${suffix}`;
    labels.appendChild(title);
    const legend = document.createElementNS("http://www.w3.org/2000/svg", "text");
    legend.setAttribute("x", "16");
    legend.setAttribute("y", String(H - 16));
    legend.setAttribute("font-family", "Helvetica, Arial, sans-serif");
    legend.setAttribute("font-size", "15");
    legend.setAttribute("fill", "#555");
    legend.textContent =
      step === "30"
        ? "brown: the sheared 30° base at 30° intervals · 12 equal copies · 90° − 30E − 30C"
        : step === "15"
          ? "brown: the sheared 15° base at 15° intervals · 20 equal copies · 90° − 45° − 30°"
          : "brown: triangular 60° layer · six equal copies";
    labels.appendChild(legend);

    $("mix-step-note").textContent =
      step === "60"
        ? `60° stable · 6 copies · 1:1`
        : step === "30"
          ? `30° = 90° − 30E − 30C · 12 equal copies · the base is sheared`
          : `15° = 90° − 45° − 30° · 20 equal copies · the base is sheared and ×√6`;
    $("mix-layers").textContent = mixed.sheared
      ? `sheared: ${mixed.sheared.copies} copies at ${mixed.sheared.degrees}° · [${mixed.sheared.matrix[0]}, ${mixed.sheared.matrix[1]}; ${mixed.sheared.matrix[2]}, ${mixed.sheared.matrix[3]}] / ${mixed.sheared.divisor} · ${step === "30" ? "90° − 30E − 30C" : "90° − 45° − 30°"}`
      : mixed.layers
          .map(
            (layer) =>
              `${layer.name}: ${layer.copies.length} copies · ${fmt(layer.angle)}° ×${fmt(layer.scale, 4)} · [${layer.matrix[0]}, ${layer.matrix[1]}; ${layer.matrix[2]}, ${layer.matrix[3]}] / ${layer.divisor}`,
          )
          .join(" · ");
    $("mix-exact").textContent = mixed.sheared
      ? `the base is whole-number; the ${mixed.sheared.copies} copies are equal-size rotations`
      : mixed.layers.every((layer) => layer.exact)
        ? "every copy is a whole-number point"
        : "rational points: a contract needs its expand";
    $("mix-note").textContent = mixed.note;
    renderCurvesTable(flatCopies, curve, step);
    status.textContent = "";
  } catch (error) {
    status.textContent = String((error as Error).message || error);
  }
}

document.addEventListener("DOMContentLoaded", () => {
  const select = $<HTMLSelectElement>("mix-curve");
  for (const curve of curves) {
    const option = document.createElement("option");
    option.value = curve.uid;
    option.textContent = `${curve.uid} · ${curve.name}`;
    select.appendChild(option);
  }
  if (!curves.length) {
    $("mix-status").textContent = "no tiles yet: build one from /lace/ first";
    return;
  }
  select.value = curves[0].uid;
  select.addEventListener("change", () => void draw());
  $<HTMLSelectElement>("mix-step").addEventListener("change", () => void draw());
  $<HTMLButtonElement>("mix-draw").addEventListener("click", () => void draw());
  void draw();
});
