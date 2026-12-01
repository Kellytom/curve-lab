/**
 * The point HUD on /nonic-lab/: a 13 by 13 grid, middle exact.
 *
 * Input, as the operator asked (2026-12-01): "the beginning point is the middle,
 * hit enter, arrow to the next point, hit enter ... if more points are put in than
 * the nonic holds, the last point drops off". Editing, plainly:
 *
 *   click an empty dot      add the next point
 *   drag a chosen dot       move it
 *   double-click a dot      remove it
 *   arrows                  move the cursor
 *   Enter                   add at the cursor
 *   [ and ]                 select the previous / next chosen point
 *   Shift + arrows          move the selected point one dot
 *   Backspace               remove the selected point (or the last, if none)
 *   Esc                     deselect, then clear
 *
 * The curve is drawn by the lab: this file sends it a `nonic:control` event with
 * the chosen points in pad coordinates.
 */

const GRID = 13; // 13 dots across, so dot 6 is the middle
const PER_ROW = 20; // viewBox units between dots
const ORIGIN = 10;
const COUNT = 10; // a nonic holds ten points
const HIT = 13; // how close a click must be to grab a chosen dot

// The grid lands on the pad at 50 px a cell, both ways: a square on the HUD is a
// square on the drawing. 12 cells is 600 px, centred in the 1024 by 729 pad.
const CELL = 50;
const SIDE = CELL * (GRID - 1);
const LEFT = (1024 - SIDE) / 2;
const TOP = Math.floor((729 - SIDE) / 2);

const svg = document.getElementById("ql-hud") as SVGSVGElement | null;
const lines = document.getElementById("ql-hud-lines");
const chosenLayer = document.getElementById("ql-hud-chosen");
const cursor = document.getElementById("ql-hud-cursor") as SVGCircleElement | null;
const note = document.getElementById("ql-hud-note");

if (svg && lines && chosenLayer && cursor) {
  let at: [number, number] = [6, 6]; // the cursor, starting at the middle
  const chosen: Array<[number, number]> = [];
  let selected: number | null = null;
  let dragging: number | null = null;

  const spot = (c: number, r: number): [number, number] => [ORIGIN + c * PER_ROW, ORIGIN + r * PER_ROW];

  const say = () => {
    if (!note) return;
    if (selected === null) {
      note.textContent = chosen.length ? `${chosen.length} of ${COUNT} points` : "no points yet";
      return;
    }
    const [c, r] = chosen[selected];
    note.textContent = `point ${selected + 1} at (${c}, ${r})`;
  };

  const put = (c: number, r: number) => {
    // any point may sit on any other: overlaps are part of the design, so a new
    // point is never refused for being where an old one is
    chosen.push([c, r]);
    while (chosen.length > COUNT) {
      chosen.shift();
      if (selected !== null) selected = Math.max(0, selected - 1);
    }
    selected = chosen.length - 1;
    paint();
    send();
  };

  const paint = () => {
    lines.replaceChildren();
    chosenLayer.replaceChildren();
    if (chosen.length > 1) {
      const path = document.createElementNS("http://www.w3.org/2000/svg", "polyline");
      path.setAttribute("points", chosen.map(([c, r]) => spot(c, r).join(",")).join(" "));
      path.setAttribute("fill", "none");
      path.setAttribute("stroke", "#7a3b00");
      path.setAttribute("stroke-width", "1.6");
      path.setAttribute("stroke-linejoin", "round");
      lines.append(path);
    }
    chosen.forEach(([c, r], index) => {
      const [x, y] = spot(c, r);
      const dot = document.createElementNS("http://www.w3.org/2000/svg", "circle");
      dot.setAttribute("cx", String(x));
      dot.setAttribute("cy", String(y));
      dot.setAttribute("r", index === selected ? "5.5" : "3");
      dot.setAttribute("fill", index === selected ? "#9a3b2a" : "#7a3b00");
      chosenLayer.append(dot);
    });
    const [cx, cy] = spot(at[0], at[1]);
    cursor.setAttribute("cx", String(cx));
    cursor.setAttribute("cy", String(cy));
    say();
  };

  const send = () => {
    if (chosen.length < 2) return;
    const points = chosen.map(([c, r]) => [LEFT + c * CELL, TOP + r * CELL]);
    window.dispatchEvent(new CustomEvent("nonic:control", { detail: points }));
  };

  const snap = (event: PointerEvent | MouseEvent): [number, number] => {
    const rect = svg.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 260;
    const y = ((event.clientY - rect.top) / rect.height) * 260;
    return [
      Math.max(0, Math.min(GRID - 1, Math.round((x - ORIGIN) / PER_ROW))),
      Math.max(0, Math.min(GRID - 1, Math.round((y - ORIGIN) / PER_ROW))),
    ];
  };

  /** The chosen point under this event, if the click is close enough to grab it. */
  const grabbed = (event: PointerEvent | MouseEvent): number | null => {
    const rect = svg.getBoundingClientRect();
    const scale = 260 / rect.width;
    const x = (event.clientX - rect.left) * scale;
    const y = (event.clientY - rect.top) * scale;
    let best: number | null = null;
    let near = HIT;
    chosen.forEach(([c, r], index) => {
      const [px, py] = spot(c, r);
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
      // Alt on a dot puts a second point on the same dot
      put(at[0], at[1]);
      dragging = null;
    } else if (hit !== null) {
      selected = hit;
      dragging = hit;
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
      if (selected !== null) {
        selected = null;
      } else {
        chosen.length = 0;
      }
      paint();
      send();
    }
  });

  paint();
}
