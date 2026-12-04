// "add a 1200 tile" on /lace/.
//
// Takes the curve's ten points from /api/nonic-points/<uid>, puts the control box on a
// 1200-wide lattice of 12 cells, snaps the columns to half cells and the rows to half
// rows, centres the curve on 0 0, and saves it as a new record named `<name>-1200`.
//
// The arithmetic is the same as scripts/lace_list.py and the six tiles made by hand:
//
//   scale  = 1200 / (control box width)
//   centre = the middle of the DRAWN curve, so the curve lands on 0 0
//   snap   = x to 50 (half a 100 cell); y to half a row (H/12 / 2)
//
// Nothing here decides the shape; the snap is the only change, and the curve's move is
// reported beside the button.

type Point = [number, number];

const bezier = (points: Point[], t: number): Point => {
  const n = points.length - 1;
  const choose = (a: number, b: number): number => {
    if (b < 0 || b > a) return 0;
    let c = 1;
    for (let i = 0; i < b; i += 1) c = (c * (a - i)) / (i + 1);
    return c;
  };
  let x = 0;
  let y = 0;
  for (let i = 0; i <= n; i += 1) {
    const w = choose(n, i) * t ** i * (1 - t) ** (n - i);
    x += points[i][0] * w;
    y += points[i][1] * w;
  }
  return [x, y];
};

const samples = (points: Point[], n = 200): Point[] =>
  Array.from({ length: n + 1 }, (_, k) => bezier(points, k / n));

/** The 1200 tile: scaled, snapped, centred. */
const tileOf = (points: Point[]): { points: Point[]; move: number } => {
  const drawn = samples(points);
  const xs = drawn.map((p) => p[0]);
  const ys = drawn.map((p) => p[1]);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
  const cy = (Math.min(...ys) + Math.max(...ys)) / 2;
  const gx = points.map((p) => p[0]);
  const s = 1200 / Math.max(Math.max(...gx) - Math.min(...gx), 1e-9);
  const moved = points.map(([x, y]) => [(x - cx) * s, (y - cy) * s] as Point);
  const height = Math.max(...moved.map((p) => p[1])) - Math.min(...moved.map((p) => p[1]));
  const half = height / 12 / 2;
  const snapped = moved.map(([x, y]) => [Math.round(x / 50) * 50, Math.round(y / half) * half] as Point);
  let move = 0;
  const before = samples(moved);
  const after = samples(snapped);
  for (let k = 0; k < before.length; k += 1) {
    move = Math.max(move, Math.hypot(before[k][0] - after[k][0], before[k][1] - after[k][1]));
  }
  return { points: snapped, move };
};

document.addEventListener("click", async (event) => {
  const button = (event.target as HTMLElement | null)?.closest("button[data-add]") as HTMLButtonElement | null;
  if (!button) return;
  const uid = button.dataset.add || "";
  const name = button.dataset.name || uid;
  const line = button.closest(".lace-tile");
  button.disabled = true;
  button.textContent = "working…";
  try {
    const response = await fetch(`/api/nonic-points/${encodeURIComponent(uid)}`);
    const body = (await response.json()) as { points?: Point[]; error?: string };
    if (!response.ok || !Array.isArray(body.points) || body.points.length !== 10) {
      throw new Error(body.error || `${uid}: no ten points`);
    }
    const tile = tileOf(body.points);
    const save = await fetch("/api/nonic-lab", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        points: tile.points.map(([x, y]) => [Math.round(x * 100) / 100, Math.round(y * 100) / 100]),
        name: `${name}-1200`,
        base: uid,
        baseName: name,
      }),
    });
    const saved = (await save.json()) as { uid?: string; name?: string; error?: string };
    if (!save.ok || !saved.uid) throw new Error(saved.error || `save failed: ${save.status}`);
    if (line) {
      line.innerHTML = `<a href="/nonic-lab/?uid=${saved.uid}">${saved.name}</a>
        <span class="ok"> · saved, curve moved ${tile.move.toFixed(1)} px</span>`;
    }
  } catch (error) {
    if (line) line.innerHTML = `<span class="bad">${String((error as Error).message || error)}</span>`;
    button.disabled = false;
    button.textContent = "try again";
  }
});
