/**
 * rotator-mixed.ts — the wiring for /rotator-mixed/.
 *
 * The maths is lib/mixed.ts: the 60° stable chain, the 30° expand/contract pair, and the
 * 15° two-layer (square 45° + triangular 30°). This file reads the curve and the step,
 * fetches the ten points, draws every copy and prints the net matrix per layer. It carries
 * no geometry.
 */

import { chainPathData } from "../lib/nonic-geometry.ts";
import { mixedOf, type MixedLayer, type MixedStep } from "../lib/mixed.ts";
import type { Point } from "../lib/chain.ts";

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
    const screens = mixed.layers.map((layer) => layer.copies.map((copy) => copy.map((p) => project(p, layer))));
    const plot = fit(screens);

    const ring = $<SVGGElement>("mix-ring");
    ring.replaceChildren();
    mixed.layers.forEach((layer, layerIndex) => {
      const colour = layer.name === "square" ? "#1f3a5f" : "#7a3b00";
      layer.copies.forEach((copy, copyIndex) => {
        const screen = screens[layerIndex][copyIndex];
        const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
        path.setAttribute("d", chainPathData(screen, 9, plot));
        path.setAttribute("fill", "none");
        path.setAttribute("stroke", colour);
        path.setAttribute("stroke-width", layerIndex === 0 ? "1.6" : "1.3");
        path.setAttribute("stroke-opacity", String(0.45 + 0.55 * (1 - copyIndex / Math.max(1, layer.copies.length))));
        path.setAttribute("stroke-dasharray", layer.name === "square" ? "5 4" : "");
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
    const copies = mixed.layers.reduce((n, layer) => n + layer.copies.length, 0);
    title.textContent = `Fig. M1 — ${step}° · ${curve.name} · ${copies} copies${mixed.layers.length > 1 ? " · two layers" : ""}`;
    labels.appendChild(title);
    const legend = document.createElementNS("http://www.w3.org/2000/svg", "text");
    legend.setAttribute("x", "16");
    legend.setAttribute("y", String(H - 16));
    legend.setAttribute("font-family", "Helvetica, Arial, sans-serif");
    legend.setAttribute("font-size", "15");
    legend.setAttribute("fill", "#555");
    legend.textContent =
      mixed.layers.length > 1
        ? "blue dashed: square 45° layer · brown: triangular 30° layer · 15° = 45° − 30°"
        : `brown: triangular ${step}° layer · every copy is the integer matrix at its step`;
    labels.appendChild(legend);

    $("mix-step-note").textContent =
      step === "60"
        ? `60° stable · 6 copies · 1:1`
        : step === "30"
          ? `30° expand + contract · 12 copies · alternate ×√3 and ×1`
          : `15° = 45° − 30° · 8 square + 12 triangular copies`;
    $("mix-layers").textContent = mixed.layers
      .map(
        (layer) =>
          `${layer.name}: ${layer.copies.length} copies · ${fmt(layer.angle)}° ×${fmt(layer.scale, 4)} · [${layer.matrix[0]}, ${layer.matrix[1]}; ${layer.matrix[2]}, ${layer.matrix[3]}] / ${layer.divisor}`,
      )
      .join(" · ");
    const exact = mixed.layers.every((layer) => layer.exact);
    $("mix-exact").textContent = exact
      ? "every copy is a whole-number point"
      : "rational points: a contract needs its expand";
    $("mix-note").textContent = mixed.note;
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
