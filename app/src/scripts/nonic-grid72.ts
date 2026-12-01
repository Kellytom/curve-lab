/**
 * The 72 by 72 design grid under the curve on /nonic-lab/.
 *
 * The operator, 2026-12-01: "place a bigger hud below the curve. it might be 72x72
 * ... analyze the control points for the added curves to see how we can add them to
 * the hud. If, for example, the distance between the beginning and ending points for
 * the legs can be reduced to 72, good. if there is an existing grid, we will build on
 * that."
 *
 * So this is a design grid, not the curve's own exact grid: a control point is placed
 * on a cell, and the pad position is that cell's place. Dragging snaps to the cell, so
 * every design made here has whole-number coordinates on 72.
 */
(() => {


const GRID = 72;
// the outer cell is margin, not input: a point on it would have its dot cut by the frame
const MIN = 1;
const MAX = GRID - 1;
const CELL72 = 10; // drawing units per cell; the viewBox is 720
const WIDTH = 1024;
const HEIGHT = 729;

const svg = document.getElementById("ql-grid72") as SVGSVGElement | null;
const gridLines = document.getElementById("ql-grid72-lines");
const points = document.getElementById("ql-grid72-points");

if (svg && gridLines && points) {
  const grid: string[] = [];
  // the margin band, drawn under the lines
  grid.push(
    `<rect x="0" y="0" width="${GRID * CELL72}" height="${CELL72}" fill="#f4eeda"/>`,
    `<rect x="0" y="${(GRID - 1) * CELL72}" width="${GRID * CELL72}" height="${CELL72}" fill="#f4eeda"/>`,
    `<rect x="0" y="0" width="${CELL72}" height="${GRID * CELL72}" fill="#f4eeda"/>`,
    `<rect x="${(GRID - 1) * CELL72}" y="0" width="${CELL72}" height="${GRID * CELL72}" fill="#f4eeda"/>`,
  );
  for (let i = 0; i <= GRID; i += 1) {
    const at = i * CELL72;
    grid.push(
      `<line x1="0" y1="${at}" x2="${GRID * CELL72}" y2="${at}" stroke="${i % 12 === 0 ? "#cfc2a4" : "#eee5d2"}" stroke-width="${i % 12 === 0 ? 1 : 0.6}"/>`,
      `<line x1="${at}" y1="0" x2="${at}" y2="${GRID * CELL72}" stroke="${i % 12 === 0 ? "#cfc2a4" : "#eee5d2"}" stroke-width="${i % 12 === 0 ? 1 : 0.6}"/>`,
    );
  }
  gridLines.innerHTML = grid.join("");

  /** Where a pad point sits on the 72 grid, to the nearest cell. */
  const cellOf = (x: number, y: number): [number, number] => [
    Math.max(MIN, Math.min(MAX, Math.round((x / WIDTH) * GRID))),
    Math.max(MIN, Math.min(MAX, Math.round((1 - y / HEIGHT) * GRID))),
  ];
  const place = ([c, r]: [number, number]): [number, number] => [
    (c / GRID) * WIDTH,
    (1 - r / GRID) * HEIGHT,
  ];

  const draw = (control: Array<[number, number]>) => {
    points.replaceChildren();
    control.forEach(([x, y], index) => {
      const [c, r] = cellOf(x, y);
      const dot = document.createElementNS("http://www.w3.org/2000/svg", "circle");
      dot.setAttribute("cx", String(c * CELL72));
      dot.setAttribute("cy", String(r * CELL72));
      dot.setAttribute("r", "4.5");
      dot.setAttribute("fill", "hsl(" + [0, 60, 120, 180, 240, 300][index % 6] + " 68% 70%)");
      dot.setAttribute("stroke", "#7a3b00");
      dot.setAttribute("stroke-width", "0.8");
      points.append(dot);
    });
  };

  let control: Array<[number, number]> | null = null;
  let dragging: number | null = null;

  const render = () => {
    if (control) draw(control);
  };

  window.addEventListener("nonic:show", (event) => {
    const detail = (event as CustomEvent<Array<[number, number]>>).detail;
    if (!Array.isArray(detail) || detail.length < 2) return;
    control = detail.map(([x, y]) => [x, y]);
    render();
  });

  const snapped = (event: PointerEvent): [number, number] => {
    const rect = svg.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * (GRID * CELL72);
    const y = ((event.clientY - rect.top) / rect.height) * (GRID * CELL72);
    return [
      Math.max(MIN, Math.min(MAX, Math.round(x / CELL72))),
      Math.max(MIN, Math.min(MAX, Math.round(y / CELL72))),
    ];
  };

  const nearest = (cell: [number, number]): number | null => {
    if (!control) return null;
    let best: number | null = null;
    let near = 3; // cells
    control.forEach(([x, y], index) => {
      const [c, r] = cellOf(x, y);
      const d = Math.hypot(c - cell[0], r - cell[1]);
      if (d < near) {
        near = d;
        best = index;
      }
    });
    return best;
  };

  svg.addEventListener("pointerdown", (event) => {
    const cell = snapped(event);
    const hit = nearest(cell);
    if (hit === null || !control) return;
    dragging = hit;
    svg.setPointerCapture(event.pointerId);
    event.preventDefault();
  });
  svg.addEventListener("pointermove", (event) => {
    if (dragging === null || !control) return;
    const [c, r] = snapped(event);
    control[dragging] = place([c, r]);
    render();
    // the pad follows: the ten points are the curve
    window.dispatchEvent(new CustomEvent("nonic:points", { detail: control }));
  });
  svg.addEventListener("pointerup", () => {
    dragging = null;
  });
}
})();
