/**
 * The point HUD on /nonic-lab/: a 13 by 13 grid, drawn isometrically.
 *
 * The operator, 2026-12-01: "make the hud isometric ... i will be able to see the
 * next point overlapping the previous points because it show isometrically. then
 * the isometric drawing will collapse down to 2 dimensions and be correct".
 *
 * So the grid is a floor seen in isometric projection, and each chosen point is
 * lifted by its place in the order. Two points on the same cell are therefore
 * visible one above the other, and the pad receives only the floor coordinates —
 * the isometric view collapses to the flat curve.
 *
 *   arrows           move the cursor on the floor
 *   Enter            add at the cursor
 *   [ and ]          select the previous / next point
 *   Shift + arrows   move the selected point on the floor
 *   Backspace        remove the selected point (or the last)
 *   Esc              deselect, then clear
 *   click / drag     add / move; Alt+click adds a second point on a taken cell
 */
import { remember as rememberMove } from "./nonic-history.ts";

(() => {


const COUNT = 10; // a nonic holds ten points

// The floor, in isometric projection. The operator, 2026-12-01: "should be
// isometric just like before ... just allow plain zoom (integer moves, eg 6x6,
// 12x12, 15x15, etc)". So the number of cells across is a whole number set by
// the slider, and the floor is scaled to fill the box at every size.
let GRID = 16; // cells across; 16 is the size it opens at (coarse enough to click)
const OX = 150;
const OY = 86;
let A = 9.5; // half a cell along x
let B = 5.5; // half a cell along y
let RISE = 7; // how far each point is lifted by its order, in drawing units

/** Fit the floor to the 300 by 320 box for a whole number of cells across. */
const resize = (size: number): void => {
  GRID = Math.max(3, Math.min(21, Math.round(size)));
  A = 114 / (GRID - 1);
  B = 66 / (GRID - 1);
  RISE = 84 / (GRID - 1);
};

// the standard hue cycle: red, yellow, green, cyan, blue, magenta at S 100%, L 50%
const HUES = [0, 60, 120, 180, 240, 300];
// pastel: the same order, softer, so the lines sit on the cream ground without shouting
const hueOf = (index: number): string => `hsl(${HUES[index % HUES.length]} 68% 70%)`;
const edgeOf = (index: number): string => `hsl(${HUES[index % HUES.length]} 62% 44%)`;

// the floor onto the pad: 50 px a cell, both ways, centred. The size follows the
// zoom, so these are functions of the current number of cells, never constants.
// The floor's cell size follows the curve: the ten points are spread over the floor at
// every zoom, so a coarse floor has big cells and a fine one small cells (operator,
// 2026-12-03: "21 × 21 is too fine to adjust in the HUD").
let cellPx = 50;
const cell = (): number => cellPx;
const side = (): number => cell() * (GRID - 1);
// The floor's centre, in the pad's own space. It opens on the pad's middle and the
// "adjust zoom" button moves it to the middle of the ten points.
let centreX = 512;
let centreY = 364.5;
/** The curve's spread, which the floor is laid over; the points are passed in. */
const spread = (points: Array<[number, number]>): number => {
  if (!points || points.length === 0) return 500;
  const xs = points.map(([x]) => x);
  const ys = points.map(([, y]) => y);
  return Math.max(120, Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) * 1.1);
};

const left = (): number => centreX - side() / 2;
const top = (): number => centreY - side() / 2;

const svg = document.getElementById("ql-hud") as SVGSVGElement | null;
const lines = document.getElementById("ql-hud-lines");
const chosenLayer = document.getElementById("ql-hud-chosen");
const dotsLayer = document.getElementById("ql-hud-dots");
const cursor = document.getElementById("ql-hud-cursor") as SVGCircleElement | null;
const note = document.getElementById("ql-hud-note");

if (svg && lines && chosenLayer && dotsLayer && cursor) {
  let at: [number, number] = [6, 6];
  const chosen: Array<[number, number]> = [];
  let selected: number | null = null;
  let dragging: number | null = null;

  // The pad's points, in its own space, as last sent. The floor is a view of them:
  // a drag here snaps to a cell, and an edit anywhere else moves the dots here.
  let lastPoints: Array<[number, number]> | null = null;

  /** Which points fall outside the floor, by index, for the cells across. */
  let outside: boolean[] = [];

  /** The cell a pad point sits on, plus whether it is off the floor. */
  const cellsFrom = (points: Array<[number, number]>): Array<[number, number]> => {
    cellPx = spread(points) / (GRID - 1);
    outside = points.map(([x, y]) => {
      const c = Math.round((x - left()) / cell());
      const r = Math.round((729 - y - top()) / cell());
      return c < 0 || c > GRID - 1 || r < 0 || r > GRID - 1;
    });
    return points.map(([x, y], i) => [
      outside[i] ? Math.max(0, Math.min(GRID - 1, Math.round((x - left()) / cell()))) : Math.round((x - left()) / cell()),
      outside[i] ? Math.max(0, Math.min(GRID - 1, Math.round((729 - y - top()) / cell()))) : Math.round((729 - y - top()) / cell()),
    ]);
  };

  window.addEventListener("nonic:show", (event) => {
    const detail = (event as CustomEvent<Array<[number, number]>>).detail;
    if (!Array.isArray(detail) || detail.length < 2) return;
    lastPoints = detail.map(([x, y]) => [x, y]);
    chosen.length = 0;
    chosen.push(...cellsFrom(lastPoints));
    if (selected !== null && selected >= chosen.length) selected = null;
    paint();
  });

  const place = (c: number, r: number, lift = 0): [number, number] => [
    OX + (c - r) * A,
    OY + (c + r) * B - lift,
  ];
  const liftOf = (index: number) => index * RISE;

  const floor = (): string => {
    const parts: string[] = [];
    for (let i = 0; i < GRID; i += 1) {
      const [x0, y0] = place(0, i);
      const [x1, y1] = place(GRID - 1, i);
      parts.push(`<line x1="${x0}" y1="${y0}" x2="${x1}" y2="${y1}" stroke="#e8dfcd" stroke-width="0.6"/>`);
      const [u0, v0] = place(i, 0);
      const [u1, v1] = place(i, GRID - 1);
      parts.push(`<line x1="${u0}" y1="${v0}" x2="${u1}" y2="${v1}" stroke="#e8dfcd" stroke-width="0.6"/>`);
    }
    for (let c = 0; c < GRID; c += 1) {
      for (let r = 0; r < GRID; r += 1) {
        const [x, y] = place(c, r);
        parts.push(`<circle cx="${x}" cy="${y}" r="1.3" fill="#c8bda6"/>`);
      }
    }
    return parts.join("");
  };
  dotsLayer.innerHTML = floor();
  const zoom = document.getElementById("ql-hud-zoom") as HTMLInputElement | null;
  const fitButton = document.getElementById("ql-hud-fit") as HTMLButtonElement | null;
  const zoomNote = document.getElementById("ql-hud-zoom-note");
  if (zoom) {
    zoom.value = String(GRID);
    zoom.addEventListener("input", () => {
      resize(Number(zoom.value) || 13);
      // the floor changes size, so every point is placed again from the pad's numbers
      chosen.length = 0;
      if (lastPoints) chosen.push(...cellsFrom(lastPoints));
      at = [
        Math.max(0, Math.min(GRID - 1, at[0])),
        Math.max(0, Math.min(GRID - 1, at[1])),
      ];
      dotsLayer.innerHTML = floor();
      if (zoomNote) zoomNote.textContent = `${GRID} × ${GRID}`;
      paint();
    });
  }
  if (zoomNote) zoomNote.textContent = `${GRID} × ${GRID}`;

  const say = () => {
    if (!note) return;
    if (selected === null) {
      note.textContent = chosen.length ? `${chosen.length} of ${COUNT} points` : "no points yet";
      return;
    }
    const [c, r] = chosen[selected];
    const names = ["red", "yellow", "green", "cyan", "blue", "magenta"];
    note.textContent = `point ${selected + 1} (${names[selected % 6]}) at (${c}, ${r}), lifted ${selected}`;
  };

  const paint = () => {
    lines.replaceChildren();
    chosenLayer.replaceChildren();
    // one segment at a time, coloured by the point it runs to
    for (let index = 1; index < chosen.length; index += 1) {
      const [x0, y0] = place(chosen[index - 1][0], chosen[index - 1][1], liftOf(index - 1));
      const [x1, y1] = place(chosen[index][0], chosen[index][1], liftOf(index));
      const segment = document.createElementNS("http://www.w3.org/2000/svg", "line");
      segment.setAttribute("x1", String(x0));
      segment.setAttribute("y1", String(y0));
      segment.setAttribute("x2", String(x1));
      segment.setAttribute("y2", String(y1));
      segment.setAttribute("stroke", hueOf(index - 1));
      // a step that leaves or re-enters the floor is a step to a point you cannot see
      segment.setAttribute("stroke-dasharray", outside[index - 1] || outside[index] ? "3 3" : "");
      segment.setAttribute("stroke-width", "3");
      segment.setAttribute("stroke-linecap", "round");
      lines.append(segment);
    }
    chosen.forEach(([c, r], index) => {
      const [fx, fy] = place(c, r); // the floor dot
      const [x, y] = place(c, r, liftOf(index)); // the lifted point
      const drop = document.createElementNS("http://www.w3.org/2000/svg", "line");
      drop.setAttribute("x1", String(x));
      drop.setAttribute("y1", String(y));
      drop.setAttribute("x2", String(fx));
      drop.setAttribute("y2", String(fy));
      drop.setAttribute("stroke", "#c8bda6");
      drop.setAttribute("stroke-width", "0.6");
      chosenLayer.append(drop);
      const dot = document.createElementNS("http://www.w3.org/2000/svg", "circle");
      dot.setAttribute("cx", String(x));
      dot.setAttribute("cy", String(y));
      dot.setAttribute("r", index === selected ? "6" : "4.4");
      dot.setAttribute("fill", outside[index] ? "none" : hueOf(index));
      dot.setAttribute("stroke", index === selected ? "#2e2413" : edgeOf(index));
      dot.setAttribute("stroke-width", index === selected ? "1.8" : "1");
      // a point off the floor sits on the edge, hollow and dotted, so it is not lost
      dot.setAttribute("stroke-dasharray", outside[index] ? "2 2" : "");
      chosenLayer.append(dot);
    });
    const [cx, cy] = place(at[0], at[1]);
    cursor.setAttribute("cx", String(cx));
    cursor.setAttribute("cy", String(cy));
    say();
  };

  const send = () => {
    if (chosen.length < 2) return;
    // the floor collapses to the pad: x right, y down the page in the model's y-up frame
    const points = chosen.map(([c, r]) => [left() + c * cell(), 729 - (top() + r * cell())]);
    window.dispatchEvent(new CustomEvent("nonic:control", { detail: points }));
  };

  const put = (c: number, r: number) => {
    rememberMove(lastPoints);
    chosen.push([c, r]);
    while (chosen.length > COUNT) {
      chosen.shift();
      if (selected !== null) selected = Math.max(0, selected - 1);
    }
    selected = chosen.length - 1;
    paint();
    send();
  };

  /** Undo the isometric projection: which floor cell is under this event. */
  const snap = (event: PointerEvent | MouseEvent): [number, number] => {
    const rect = svg.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 300;
    const y = ((event.clientY - rect.top) / rect.height) * 320;
    const a = (x - OX) / A;
    const b = (y - OY) / B;
    const c = Math.round((a + b) / 2);
    const r = Math.round((b - a) / 2);
    return [Math.max(0, Math.min(GRID - 1, c)), Math.max(0, Math.min(GRID - 1, r))];
  };

  const grabbed = (event: PointerEvent | MouseEvent): number | null => {
    const rect = svg.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 300;
    const y = ((event.clientY - rect.top) / rect.height) * 320;
    let best: number | null = null;
    let near = 14;
    chosen.forEach(([c, r], index) => {
      const [px, py] = place(c, r, liftOf(index));
      const d = Math.hypot(px - x, py - y);
      if (d < near) {
        near = d;
        best = index;
      }
    });
    return best;
  };

  svg.addEventListener("pointerdown", (event) => {
    svg.focus();
    at = snap(event);
    const hit = grabbed(event);
    if (hit !== null && event.altKey) {
      put(at[0], at[1]);
      dragging = null;
    } else if (hit !== null) {
      selected = hit;
      dragging = hit;
      rememberMove(lastPoints);
    } else {
      put(at[0], at[1]);
      dragging = null;
    }
    paint();
    event.preventDefault();
  });

  svg.addEventListener("pointermove", (event) => {
    if (dragging === null) return;
    const [c, r] = snap(event);
    const point = chosen[dragging];
    if (point[0] === c && point[1] === r) return;
    point[0] = c;
    point[1] = r;
    at = [c, r];
    paint();
    send();
  });
  svg.addEventListener("pointerup", () => {
    dragging = null;
  });
  svg.addEventListener("pointerleave", () => {
    dragging = null;
  });
  svg.addEventListener("dblclick", (event) => {
    const hit = grabbed(event);
    if (hit === null) return;
    rememberMove(lastPoints);
    chosen.splice(hit, 1);
    selected = chosen.length ? Math.min(hit, chosen.length - 1) : null;
    paint();
    send();
  });

  svg.addEventListener("keydown", (event) => {
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [-1, 0],
      ArrowRight: [1, 0],
      ArrowUp: [0, -1],
      ArrowDown: [0, 1],
    };
    const move = moves[event.key];
    if (move) {
      event.preventDefault();
      if (event.shiftKey && selected !== null) {
        const point = chosen[selected];
        point[0] = Math.max(0, Math.min(GRID - 1, point[0] + move[0]));
        point[1] = Math.max(0, Math.min(GRID - 1, point[1] + move[1]));
        at = [point[0], point[1]];
        paint();
        send();
        return;
      }
      at = [
        Math.max(0, Math.min(GRID - 1, at[0] + move[0])),
        Math.max(0, Math.min(GRID - 1, at[1] + move[1])),
      ];
      paint();
      return;
    }
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      put(at[0], at[1]);
      return;
    }
    if (event.key === "[" || event.key === "]") {
      event.preventDefault();
      if (chosen.length === 0) return;
      const step = event.key === "]" ? 1 : -1;
      selected = selected === null
        ? (step > 0 ? 0 : chosen.length - 1)
        : (selected + step + chosen.length) % chosen.length;
      at = [chosen[selected][0], chosen[selected][1]];
      paint();
      return;
    }
    if (event.key === "Backspace" || event.key === "Delete") {
      event.preventDefault();
      rememberMove(lastPoints);
      if (selected !== null && chosen.length) {
        chosen.splice(selected, 1);
        selected = chosen.length ? Math.min(selected, chosen.length - 1) : null;
      } else {
        chosen.pop();
      }
      paint();
      send();
      return;
    }
    if (event.key === "Escape") {
      event.preventDefault();
      if (selected !== null) selected = null;
      else chosen.length = 0;
      paint();
      send();
    }
  });

  // "adjust zoom": the smallest floor that holds all ten points, centred on them.
  // Operator, 2026-12-01: "sometimes the point goes off the side hud ... put an adjust
  // zoom button to bring it back."
  fitButton?.addEventListener("click", () => {
    if (!lastPoints || lastPoints.length === 0) return;
    const xs = lastPoints.map(([x]) => x);
    const ys = lastPoints.map(([, y]) => y);
    const loX = Math.min(...xs);
    const hiX = Math.max(...xs);
    const loY = Math.min(...ys);
    const hiY = Math.max(...ys);
    centreX = (loX + hiX) / 2;
    centreY = (loY + hiY) / 2;
    resize(16);
    if (zoom) zoom.value = String(GRID);
    if (zoomNote) zoomNote.textContent = `${GRID} × ${GRID}`;
    chosen.length = 0;
    chosen.push(...cellsFrom(lastPoints));
    at = [Math.max(0, Math.min(GRID - 1, at[0])), Math.max(0, Math.min(GRID - 1, at[1]))];
    dotsLayer.innerHTML = floor();
    paint();
  });

  paint();
}
})();
