// The two sliders on /picks/.
//
// "if it helps to be interactive that is ok, but i would keep it simple; one or
// two sliders ..." (operator, 2026-12-01).
//
// Everything is computed at build time: the figure knows its own data bounds,
// plot rectangle and axis domains, and hands them over as data attributes. The
// browser only evaluates two small polynomials and moves a marker, so nothing
// here can disagree with the drawing.

interface Polys {
  x: number[];
  y: number[];
  sx?: number[];
  sy?: number[];
}

interface Chart {
  rect: [number, number, number, number];
  domain: [number, number];
}

const evaluate = (poly: number[], t: number): number => {
  let value = 0;
  for (let k = poly.length - 1; k >= 0; k -= 1) value = value * t + poly[k];
  return value;
};

const map = (domain: [number, number], range: [number, number], value: number): number => {
  const [d0, d1] = domain;
  const [r0, r1] = range;
  if (d1 === d0) return (r0 + r1) / 2;
  return r0 + ((value - d0) / (d1 - d0)) * (r1 - r0);
};

function json<T>(block: HTMLElement, name: string, fallback: T): T {
  const raw = block.dataset[name];
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function marker(block: HTMLElement, name: string): SVGElement | null {
  return block.querySelector<SVGElement>(`[data-mark="${name}"]`);
}

function readout(block: HTMLElement, name: string): HTMLElement | null {
  return block.querySelector<HTMLElement>(`[data-readout="${name}"]`);
}

function movePen(block: HTMLElement, t: number): void {
  const polys = json<Polys>(block, "polys", { x: [0, 1], y: [0] });
  const bounds = json<[number, number, number, number]>(block, "bounds", [0, 1, 0, 1]);
  const rect = json<[number, number, number, number]>(block, "rect", [0, 0, 100, 100]);
  const x = evaluate(polys.x, t);
  const y = evaluate(polys.y, t);
  const px = map([bounds[0], bounds[1]], [rect[0], rect[0] + rect[2]], x);
  const py = map([bounds[2], bounds[3]], [rect[1] + rect[3], rect[1]], y);
  const ring = marker(block, "pen");
  ring?.setAttribute("cx", px.toFixed(2));
  ring?.setAttribute("cy", py.toFixed(2));
  const output = readout(block, "pen");
  if (output) output.textContent = `t = ${t.toFixed(2)} · x = ${x.toFixed(3)} · y = ${y.toFixed(3)}`;
}

function moveSpeeds(block: HTMLElement, t: number): void {
  const polys = json<Polys>(block, "polys", { x: [0], y: [0], sx: [0], sy: [0] });
  const curve = json<{ bounds: [number, number, number, number]; rect: [number, number, number, number] }>(
    block,
    "curve",
    { bounds: [0, 1, 0, 1], rect: [0, 0, 100, 100] },
  );
  const charts = json<Chart[]>(block, "charts", []);
  const speeds = [evaluate(polys.sx ?? [0], t), evaluate(polys.sy ?? [0], t)];

  charts.forEach((chart, index) => {
    const [left, top, width, height] = chart.rect;
    const px = left + t * width;
    const py = map(chart.domain, [top + height, top], speeds[index]);
    const line = marker(block, index === 0 ? "x-line" : "y-line");
    line?.setAttribute("x1", px.toFixed(2));
    line?.setAttribute("x2", px.toFixed(2));
    const dot = marker(block, index === 0 ? "x-dot" : "y-dot");
    dot?.setAttribute("cx", px.toFixed(2));
    dot?.setAttribute("cy", py.toFixed(2));
  });

  const x = evaluate(polys.x, t);
  const y = evaluate(polys.y, t);
  const [bx0, bx1, by0, by1] = curve.bounds;
  const [rx, ry, rw, rh] = curve.rect;
  const ring = marker(block, "pen");
  ring?.setAttribute("cx", map([bx0, bx1], [rx, rx + rw], x).toFixed(2));
  ring?.setAttribute("cy", map([by0, by1], [ry + rh, ry], y).toFixed(2));

  const output = readout(block, "speeds");
  if (output) {
    output.textContent = `t = ${t.toFixed(2)} · x′(t) = ${speeds[0].toFixed(2)} · y′(t) = ${speeds[1].toFixed(2)}`;
  }
}

for (const block of document.querySelectorAll<HTMLElement>("[data-pk]")) {
  const input = block.querySelector<HTMLInputElement>('input[type="range"]');
  const kind = block.dataset.pk;
  const apply = (): void => {
    const t = Number(input?.value ?? 0) / 100;
    if (kind === "speeds") moveSpeeds(block, t);
    else movePen(block, t);
  };
  input?.addEventListener("input", apply);
  apply();
}
