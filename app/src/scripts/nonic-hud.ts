/**
 * The point HUD on /nonic-lab/: a 13 by 13 grid, middle exact.
 *
 * The operator, 2026-12-01: "a 12 by 12 point input (or 13 by 13 so the middle is
 * exact), similar to the input when opening an android phone ... arrow keys, the
 * beginning point is the middle ... hit enter, arrow to the next point, hit enter
 * ... if more points are put in than the nonic holds, the last point drops off".
 *
 * The HUD owns only the grid and the choices. The curve is drawn by the lab: this
 * file sends it a `nonic:control` event with the chosen points in pad coordinates.
 */

const GRID = 13; // 13 dots across, so dot 6 is the middle
const PER_ROW = 20; // viewBox units between dots
const ORIGIN = 10;
const COUNT = 10; // a nonic holds ten points

const svg = document.getElementById("ql-hud") as SVGSVGElement | null;
const lines = document.getElementById("ql-hud-lines");
const chosenLayer = document.getElementById("ql-hud-chosen");
const cursor = document.getElementById("ql-hud-cursor") as SVGCircleElement | null;

if (svg && lines && chosenLayer && cursor) {
  let at: [number, number] = [6, 6]; // the middle, exactly
  const chosen: Array<[number, number]> = [];

  const put = (c: number, r: number) => {
    const last = chosen[chosen.length - 1];
    if (last && last[0] === c && last[1] === r) return;
    chosen.push([c, r]);
    while (chosen.length > COUNT) chosen.shift();
    paint();
    send();
  };

  const paint = () => {
    lines.replaceChildren();
    chosenLayer.replaceChildren();
    if (chosen.length > 1) {
      const path = document.createElementNS("http://www.w3.org/2000/svg", "polyline");
      path.setAttribute(
        "points",
        chosen.map(([c, r]) => `${ORIGIN + c * PER_ROW},${ORIGIN + r * PER_ROW}`).join(" "),
      );
      path.setAttribute("fill", "none");
      path.setAttribute("stroke", "#7a3b00");
      path.setAttribute("stroke-width", "1.6");
      path.setAttribute("stroke-linejoin", "round");
      lines.append(path);
    }
    chosen.forEach(([c, r], index) => {
      const dot = document.createElementNS("http://www.w3.org/2000/svg", "circle");
      dot.setAttribute("cx", String(ORIGIN + c * PER_ROW));
      dot.setAttribute("cy", String(ORIGIN + r * PER_ROW));
      dot.setAttribute("r", index === chosen.length - 1 ? "4" : "2.6");
      dot.setAttribute("fill", index === chosen.length - 1 ? "#9a3b2a" : "#7a3b00");
      chosenLayer.append(dot);
    });
    cursor.setAttribute("cx", String(ORIGIN + at[0] * PER_ROW));
    cursor.setAttribute("cy", String(ORIGIN + at[1] * PER_ROW));
  };

  const send = () => {
    if (chosen.length < 2) return;
    // the grid onto the pad's own viewBox, with a margin at each edge
    const left = 90, right = 1024 - 90, top = 70, bottom = 729 - 70;
    const points = chosen.map(([c, r]) => [
      left + (c / (GRID - 1)) * (right - left),
      top + (r / (GRID - 1)) * (bottom - top),
    ]);
    window.dispatchEvent(new CustomEvent("nonic:control", { detail: points }));
  };

  const snap = (event: PointerEvent): [number, number] => {
    const rect = svg.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 260;
    const y = ((event.clientY - rect.top) / rect.height) * 260;
    const c = Math.max(0, Math.min(GRID - 1, Math.round((x - ORIGIN) / PER_ROW)));
    const r = Math.max(0, Math.min(GRID - 1, Math.round((y - ORIGIN) / PER_ROW)));
    return [c, r];
  };

  let pressing = false;
  svg.addEventListener("pointerdown", (event) => {
    pressing = true;
    svg.focus();
    const [c, r] = snap(event);
    at = [c, r];
    put(c, r);
    event.preventDefault();
  });
  svg.addEventListener("pointermove", (event) => {
    if (!pressing) return;
    const [c, r] = snap(event);
    if (c === at[0] && r === at[1]) return;
    at = [c, r];
    put(c, r);
  });
  svg.addEventListener("pointerup", () => {
    pressing = false;
  });
  svg.addEventListener("pointerleave", () => {
    pressing = false;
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
    if (event.key === "Backspace" || event.key === "Delete") {
      event.preventDefault();
      chosen.pop();
      paint();
      send();
      return;
    }
    if (event.key === "Escape") {
      event.preventDefault();
      chosen.length = 0;
      paint();
      send();
    }
  });

  paint();
}
