/**
 * exp-drive.ts — the desk for the three drivers.
 *
 * A curve is built the sandbox way: choose the flat spots (the roots of q), the
 * amplitude that scales q, and the shape of p. The speed is w = p + iq, the
 * curve is r′ = w² integrated. The readout shows the crossings and the total
 * tangent turn, which are the two numbers that say what you made.
 *
 * Saving is the desk's own: a name, the three drivers and the measured numbers go
 * to /api/exp-driven, which writes exp/driven.json. /exp/ renders that file.
 */
import { qAxis, speedCurve, figure, angleFigure, measure, parseRat , loopRuns } from "../lib/exp-family.ts";

interface Preset {
  name: string;
  roots: string;
  amp: number;
  p: number;
}

interface Driven {
  uid: string;
  name: string;
  roots: string;
  amp: number;
  p: string[];
  pName: string;
  degree: number;
  crossings: number;
  net: number;
  total: number;
  speed: number;
  swingMin?: number;
  swingMax?: number;
}

const P_CHOICES: Record<string, string[]> = {
  "constant 1": ["1"],
  "c-0057's parabola": ["7", "-25", "25"],
  "wide parabola": ["1", "-1", "1"],
  "with a root at 1/2": ["1", "-2"],
  "with a root at 1": ["1", "-1"],
};

const PRESETS: Preset[] = [
  { name: "c-0057 set", roots: "1/12, 1/3, 1/2, 2/3, 11/12", amp: 2592, p: 1 },
  { name: "the 3282", roots: "1/12, 1/3, 1/2, 2/3, 11/12", amp: 3282, p: 1 },
  { name: "3 flat spots", roots: "1/6, 1/2, 5/6", amp: 300, p: 0 },
  { name: "4 flat spots", roots: "1/8, 3/8, 5/8, 7/8", amp: 900, p: 0 },
  { name: "the 310", roots: "1/8, 3/8, 5/8, 7/8", amp: 310, p: 0 },
  { name: "sandbox knot", roots: "1/9, 1/2, 1/2, 1/2, 8/9", amp: 900, p: 0 },
  { name: "flat stroke", roots: "1/2, 1/2, 1/2, 1/2, 1/2", amp: 900, p: 0 },
  { name: "your find", roots: "1/7, 1/5, 1/2, 4/5, 6/7", amp: 2592, p: 1 },
];

const host = document.getElementById("drv");
if (host) {
  const rootsEl = document.getElementById("drv-roots") as HTMLInputElement;
  const ampEl = document.getElementById("drv-amp") as HTMLInputElement;
  const ampOut = document.getElementById("drv-amp-out")!;
  const pEl = document.getElementById("drv-p") as HTMLSelectElement;
  const pathEl = document.getElementById("drv-path") as unknown as SVGPathElement;
  const dotsEl = document.getElementById("drv-dots") as unknown as SVGGElement;
  const angleEl = document.getElementById("drv-angle") as unknown as SVGPathElement;
  const readEl = document.getElementById("drv-read")!;
  const presetEl = document.getElementById("drv-presets")!;
  const errEl = document.getElementById("drv-error")!;
  const nameEl = document.getElementById("drv-name") as HTMLInputElement | null;
  const saveEl = document.getElementById("drv-save");
  const saveMsg = document.getElementById("drv-save-msg");
  const savedEl = document.getElementById("drv-saved");
  const targetEl = document.getElementById("drv-target") as HTMLInputElement | null;
  const targetOut = document.getElementById("drv-target-out");
  const rangeMin = document.getElementById("drv-range-min") as HTMLInputElement | null;
  const rangeMax = document.getElementById("drv-range-max") as HTMLInputElement | null;
  const rangeCurrent = document.getElementById("drv-range-current");
  const rangeSave = document.getElementById("drv-range-save");
  const rangeMsg = document.getElementById("drv-range-msg");
  const rangeShown = document.getElementById("drv-range-shown");
  let loadedUid: string | null = null;
  const balanceEl = document.getElementById("drv-balance");

  // what the last draw measured, so a save stores exactly what was shown
  let last: { roots: string; amp: number; pRows: string[]; pName: string; stats: Driven } | null = null;

  for (const preset of PRESETS) {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = preset.name;
    b.addEventListener("click", () => {
      rootsEl.value = preset.roots;
      ampEl.value = String(preset.amp);
      pEl.selectedIndex = preset.p;
      draw();
    });
    presetEl.append(b);
  }

  const box = { width: 640, height: 440 };

  // The amplitude is not arbitrary. The swing at a point is 2·atan(q/p), so the
  // ratio q/p is what matters; q = amplitude · Π(t − r), so the amplitude is
  //   tan(swing/2) · max|p| / max|Π(t − r)|.
  const monicMax = (roots: string[]): number => {
    let poly = [1];
    for (const r of roots) {
      const v = Number(parseRat(r).n) / Number(parseRat(r).d);
      const next = new Array(poly.length + 1).fill(0);
      for (let i = 0; i < poly.length; i++) {
        next[i] += poly[i] * -v;
        next[i + 1] += poly[i];
      }
      poly = next;
    }
    let mx = 0;
    for (let i = 0; i <= 2000; i++) {
      const t = i / 2000;
      let v = 0;
      for (let k = poly.length - 1; k >= 0; k--) v = v * t + poly[k];
      mx = Math.max(mx, Math.abs(v));
    }
    return mx;
  };

  const applyBalance = () => {
    const roots = rootsEl.value.split(/[, ]+/).map((s) => s.trim()).filter(Boolean);
    try {
      for (const r of roots) parseRat(r);
    } catch {
      errEl.textContent = "roots must be fractions like 1/3, or decimals like 0.25";
      return;
    }
    if (!roots.length) return;
    const M = monicMax(roots);
    if (!M) return;
    const pRows = (P_CHOICES[pEl.value] ?? ["1"]).map((s) => Number(s));
    let pMax = 0;
    for (let i = 0; i <= 2000; i++) {
      const t = i / 2000;
      let v = 0;
      for (let k = pRows.length - 1; k >= 0; k--) v = v * t + pRows[k];
      pMax = Math.max(pMax, Math.abs(v));
    }
    const target = Number(targetEl?.value ?? 145);
    const k = (Math.tan((target * Math.PI) / 360) * pMax) / M;
    ampEl.value = String(Math.max(1, Math.round(k)));
    draw();
  };

  // the swing slider is live: every move re-balances the amplitude
  const setTarget = (value: number) => {
    if (!targetEl) return;
    const v = Math.max(Number(targetEl.min || 30), Math.min(Number(targetEl.max || 179), value));
    targetEl.value = String(v);
    if (targetOut) targetOut.textContent = `${v}°`;
    applyBalance();
  };

  targetEl?.addEventListener("input", () => {
    if (targetOut) targetOut.textContent = `${targetEl.value}°`;
    applyBalance();
  });

  // fine steps: one degree at a time, for finding the two good ones
  document.getElementById("drv-target-dec")?.addEventListener("click", () => {
    setTarget(Number(targetEl?.value ?? 145) - 1);
  });
  document.getElementById("drv-target-inc")?.addEventListener("click", () => {
    setTarget(Number(targetEl?.value ?? 145) + 1);
  });

  balanceEl?.addEventListener("click", applyBalance);

  const draw = () => {
    errEl.textContent = "";
    const roots = rootsEl.value
      .split(/[, ]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    let q: string[];
    try {
      for (const r of roots) parseRat(r);
      q = qAxis(roots, Number(ampEl.value));
    } catch {
      errEl.textContent = "roots must be fractions like 1/3, or decimals like 0.25";
      return;
    }
    if (!q.length) {
      errEl.textContent = "give at least one flat spot";
      return;
    }
    ampOut.textContent = String(Math.round(Number(ampEl.value)));

    const pName = pEl.value;
    const pRows = P_CHOICES[pName] ?? ["1"];
    const curve = speedCurve(pRows, q);
    const m = measure(curve);
    const f = figure(curve, box.width, box.height);
    const ang = angleFigure(curve, 640, 96);

    pathEl.setAttribute("d", f.path);
    dotsEl.replaceChildren(
      ...f.dots.map((d) => {
        const c = document.createElementNS("http://www.w3.org/2000/svg", "circle");
        c.setAttribute("cx", String(d.x));
        c.setAttribute("cy", String(d.y));
        c.setAttribute("r", "4.5");
        c.setAttribute("fill", "#b03030");
        return c;
      }),
    );
    angleEl.setAttribute("d", ang.path);

    const loops = loopRuns(curve, 0.6, 3000, roots);
    const loopText = loops.length
      ? `${loops.length} loop${loops.length > 1 ? "s" : ""} (radius ${loops
          .map((l) => (Number.isFinite(l.radius) ? l.radius.toFixed(2) : "∞"))
          .join(", ")})`
      : "no loop run over a half turn";

    readEl.textContent =
      `degree ${m.degree} · ${m.crossings} crossings · ` +
      `net ${ang.turns.toFixed(2)} turns · total ${ang.variation.toFixed(2)} turns · ` +
      `speed max/min ${m.speedMaxMin.toFixed(0)}× · ${loopText}`;

    last = {
      roots: roots.join(", "),
      amp: Number(ampEl.value),
      pRows,
      pName,
      stats: {
        uid: "",
        name: "",
        roots: roots.join(", "),
        amp: Number(ampEl.value),
        p: pRows,
        pName,
        degree: m.degree,
        crossings: m.crossings,
        net: Number(ang.turns.toFixed(2)),
        total: Number(ang.variation.toFixed(2)),
        speed: Math.round(m.speedMaxMin),
      },
    };
  };

  const showRange = (uid: string | null, name: string, min?: number, max?: number) => {
    loadedUid = uid;
    if (rangeMin) rangeMin.value = min !== undefined ? String(min) : "";
    if (rangeMax) rangeMax.value = max !== undefined ? String(max) : "";
    if (rangeShown) {
      rangeShown.textContent =
        uid && min !== undefined && max !== undefined
          ? `saved range for ${name}: ${min}°–${max}°`
          : uid
            ? `saved curve ${name}: no range set yet`
            : "";
    }
  };

  rangeCurrent?.addEventListener("click", () => {
    const v = String(Math.round(Number(targetEl?.value ?? 145)));
    if (rangeMin) rangeMin.value = v;
    if (rangeMax) rangeMax.value = v;
    if (rangeMsg) rangeMsg.textContent = "";
  });

  rangeSave?.addEventListener("click", async () => {
    if (!loadedUid) {
      if (rangeMsg) rangeMsg.textContent = "load a saved curve first";
      return;
    }
    const min = Number(rangeMin?.value);
    const max = Number(rangeMax?.value);
    if (!Number.isFinite(min) || !Number.isFinite(max) || min > max) {
      if (rangeMsg) rangeMsg.textContent = "give a range with the low end first";
      return;
    }
    if (rangeMsg) rangeMsg.textContent = "saving…";
    try {
      const res = await fetch("/api/exp-driven", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ uid: loadedUid, swingMin: min, swingMax: max }),
      });
      const body = await res.json();
      if (!res.ok) {
        if (rangeMsg) rangeMsg.textContent = body.error ?? "not saved";
        return;
      }
      if (rangeMsg) rangeMsg.textContent = `range saved: ${min}°–${max}°`;
      if (rangeShown) rangeShown.textContent = `saved range for ${body.name}: ${min}°–${max}°`;
      refresh();
    } catch {
      if (rangeMsg) rangeMsg.textContent = "not saved: the store did not answer";
    }
  });

  const refresh = async () => {
    if (!savedEl) return;
    let list: Driven[] = [];
    try {
      const res = await fetch("/api/exp-driven", { cache: "no-store" });
      if (res.ok) list = await res.json();
    } catch {
      savedEl.textContent = "the saved list could not be read";
      return;
    }
    if (!list.length) {
      savedEl.textContent = "nothing saved yet";
      return;
    }
    savedEl.replaceChildren(
      ...list.map((row) => {
        const line = document.createElement("div");
        line.className = "drv-saved-row";
        const name = document.createElement("span");
        name.className = "drv-saved-name";
        name.textContent = row.name;
        const meta = document.createElement("span");
        meta.className = "drv-saved-meta";
        meta.textContent =
          `${row.crossings} crossings · ${row.total} turns` +
          (row.swingMin !== undefined && row.swingMax !== undefined
            ? ` · range ${row.swingMin}°–${row.swingMax}°`
            : "") +
          ` · ${row.roots}`;
        const load = document.createElement("button");
        load.type = "button";
        load.textContent = "load";
        load.addEventListener("click", () => {
          rootsEl.value = row.roots;
          ampEl.value = String(row.amp);
          const idx = [...pEl.options].findIndex((o) => o.text === row.pName);
          pEl.selectedIndex = idx >= 0 ? idx : 0;
          showRange(row.uid, row.name, row.swingMin, row.swingMax);
          if (rangeMsg) rangeMsg.textContent = "";
          draw();
        });
        const del = document.createElement("button");
        del.type = "button";
        del.textContent = "×";
        del.title = "remove this curve from the list";
        del.addEventListener("click", async () => {
          try {
            await fetch(`/api/exp-driven?uid=${encodeURIComponent(row.uid)}`, { method: "DELETE" });
          } catch {
            /* leave the list as it is */
          }
          refresh();
        });
        line.append(name, meta, load, del);
        return line;
      }),
    );
  };

  saveEl?.addEventListener("click", async () => {
    if (!last || !nameEl) return;
    const name = nameEl.value.trim();
    if (!name) {
      if (saveMsg) saveMsg.textContent = "give the curve a name first";
      return;
    }
    if (saveMsg) saveMsg.textContent = "saving…";
    try {
      const res = await fetch("/api/exp-driven", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          ...last.stats,
          name,
          swingMin: rangeMin?.value ? Number(rangeMin.value) : undefined,
          swingMax: rangeMax?.value ? Number(rangeMax.value) : undefined,
        }),
      });
      const body = await res.json();
      if (!res.ok) {
        if (saveMsg) saveMsg.textContent = body.error ?? "not saved";
        return;
      }
      if (saveMsg) saveMsg.textContent = `saved as ${body.name}`;
      showRange(body.uid, body.name, body.swingMin, body.swingMax);
      nameEl.value = "";
      refresh();
    } catch {
      if (saveMsg) saveMsg.textContent = "not saved: the store did not answer";
    }
  });

  // any button with data-copy copies the text of the element it names
  for (const button of document.querySelectorAll<HTMLElement>("[data-copy]")) {
    button.addEventListener("click", async () => {
      const target = document.querySelector(button.dataset.copy ?? "");
      if (!target) return;
      const text = target.textContent ?? "";
      try {
        await navigator.clipboard.writeText(text);
        button.textContent = "copied";
      } catch {
        button.textContent = "select it";
      }
      setTimeout(() => {
        button.textContent = button.classList.contains("drv-copy-all") ? "copy all as JSON" : "copy";
      }, 1200);
    });
  }

  let frame = 0;
  const schedule = () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(draw);
  };
  rootsEl.addEventListener("input", schedule);
  ampEl.addEventListener("input", schedule);
  pEl.addEventListener("change", schedule);
  draw();
  refresh();
}
