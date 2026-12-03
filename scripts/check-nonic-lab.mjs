// The nonic lab's drag must end when the pointer is released.
//
// Operator, 2026-12-01: "clicking on a point in the main display causes havoc
// because in the macbook touchpad, it never lets go... the point keeps following
// the cursor no matter what."  The cause: `stop()` returned before clearing
// `draggingPoint`, because `drawing` is false during a point drag.
//
//   node scripts/check-nonic-lab.mjs
//
// It drags a pad control point, releases, then moves the pointer with no button
// held and fails if the point followed. It also checks that the drag moved the
// point at all, so a click that missed cannot pass as a fix.

import { chromium } from "playwright-core";

const URL = process.env.NONIC_URL || "http://127.0.0.1:4321/nonic-lab/";
const browser = await chromium.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" });
const page = await browser.newPage({ viewport: { width: 1400, height: 1200 } });
const errors = [];
page.on("pageerror", (error) => errors.push(String(error)));

let failed = 0;
const check = (ok, message) => {
  console.log(`${ok ? "ok  " : "FAIL"} ${message}`);
  if (!ok) failed += 1;
};

try {
  await page.goto(URL, { waitUntil: "networkidle" });
  await page.selectOption("#ql-chosen", "c-0022");
  await page.waitForTimeout(800);

  const points = () => page.evaluate(() =>
    [...document.querySelectorAll("#ql-points circle")].map((c) => [Number(c.getAttribute("cx")), Number(c.getAttribute("cy"))]));
  const first = await points();
  check(first.length === 10, "ten control points are on the pad");

  const pad = await page.locator("#ql-pad").boundingBox();
  const boxOf = async (selector, index) => {
    const box = await page.locator(selector).nth(index).boundingBox();
    return [box.x + box.width / 2, box.y + box.height / 2];
  };
  const [sx, sy] = await boxOf("#ql-points circle", 1);

  await page.mouse.move(sx, sy);
  await page.mouse.down();
  await page.mouse.move(sx + 25, sy + 10, { steps: 4 });
  await page.mouse.up();
  await page.waitForTimeout(300);
  const dropped = await points();

  await page.mouse.move(sx + 300, sy + 200, { steps: 10 });
  await page.waitForTimeout(300);
  const free = await points();

  const moved = Math.hypot(dropped[1][0] - first[1][0], dropped[1][1] - first[1][1]) > 5;
  check(moved, "the drag moved the point while the button was down");
  const followed = Math.hypot(free[1][0] - dropped[1][0], free[1][1] - dropped[1][1]) > 0.01;
  check(!followed, "after release the point stays put while the pointer moves");
  check(errors.length === 0, `no page errors${errors.length ? `: ${errors[0]}` : ""}`);

  const hud = await page.evaluate(() => document.querySelectorAll("#ql-hud-chosen circle").length);
  const grid = await page.evaluate(() => document.querySelectorAll("#ql-grid63-points circle").length);
  check(hud === 10 && grid === 10, `the hud and the grid both show the ten points (${hud}, ${grid})`);

  // The influence: selecting a point must draw its stem from that dot, show the stretch
  // it shapes, and leave the ten points where they were. A bare click on empty space must
  // keep the curve and clear the stem.
  const dotsNow = () => page.evaluate(() =>
    [...document.querySelectorAll("#ql-points circle")].map((c) => [Number(c.getAttribute("cx")), Number(c.getAttribute("cy"))]));
  const stemNow = () => page.evaluate(() => {
    const lines = document.querySelectorAll("#ql-stems line");
    const s = lines[lines.length - 1];
    if (!s) return [0, 0];
    return [s.getAttribute("x1"), s.getAttribute("y1")].map(Number);
  });
  const padBox = await page.locator("#ql-pad").boundingBox();
  // start from no lines at all, so the count below is about the two points chosen here
  await page.mouse.click(padBox.x + 500, padBox.y + 640);
  await page.waitForTimeout(400);
  const beforeSelect = await dotsNow();
  const middle = beforeSelect[4];
  const middleAt = await boxOf("#ql-points circle", 4);
  await page.mouse.click(middleAt[0], middleAt[1]);
  await page.waitForTimeout(400);
  const stem = await stemNow();
  const window = await page.evaluate(() => (document.querySelector("#ql-influences path")?.getAttribute("d") || "").length);
  const afterSelect = await dotsNow();
  check(Math.abs(stem[0] - middle[0]) < 1.5 && Math.abs(stem[1] - middle[1]) < 1.5, "the stem starts on the selected dot");
  check(window > 100, "the stretch the point shapes is drawn");
  check(afterSelect.length === 10 && afterSelect.every((p, i) => p.join() === beforeSelect[i].join()),
    "selecting a point does not move the ten points");

  // choosing a second point keeps the first one's lines (fresh page: deterministic counts)
  await page.goto(URL, { waitUntil: "networkidle" });
  await page.selectOption("#ql-chosen", "c-0022");
  await page.waitForTimeout(800);
  const padBox2 = await page.locator("#ql-pad").boundingBox();
  await page.mouse.click(padBox2.x + 500, padBox2.y + 640);
  await page.waitForTimeout(300);
  const firstAt = await boxOf("#ql-points circle", 4);
  await page.mouse.click(firstAt[0], firstAt[1]);
  await page.waitForTimeout(300);
  const second = beforeSelect[2];
  const secondAt = await boxOf("#ql-points circle", 2);
  await page.mouse.click(secondAt[0], secondAt[1]);
  await page.waitForTimeout(400);
  const kept = await page.evaluate(() => ({
    stems: document.querySelectorAll("#ql-stems line").length,
    windows: document.querySelectorAll("#ql-influences path").length,
  }));
  // every point has a thin stem by default (8 interior points), and each chosen one
  // adds a thick window; two chosen points means two windows over the same eight stems
  check(kept.windows === 2 && kept.stems >= 8, `choosing another point keeps both windows (${kept.stems} stems, ${kept.windows} windows)`);

  // two points on one spot: the underneath one is drawn bigger, so both are seen
  // (fresh page again, so the two dots are far apart and the click cannot miss)
  await page.goto(URL, { waitUntil: "networkidle" });
  await page.selectOption("#ql-chosen", "c-0001");
  await page.waitForTimeout(800);
  const gridBox = await page.locator("#ql-grid63").boundingBox();
  const gridDot = (i) => page.evaluate((i) => {
    const c = document.querySelectorAll("#ql-grid63-points circle")[i];
    return [Number(c.getAttribute("cx")), Number(c.getAttribute("cy"))];
  }, i);
  const clickGrid = async (i) => {
    const box = await page.locator("#ql-grid63-points circle").nth(i).boundingBox();
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await page.waitForTimeout(300);
  };
  await clickGrid(0);
  const x1 = await page.inputValue("#ql-grid63-x");
  const y1 = await page.inputValue("#ql-grid63-y");
  await clickGrid(1);
  await page.fill("#ql-grid63-x", x1);
  await page.press("#ql-grid63-x", "Enter");
  await page.fill("#ql-grid63-y", y1);
  await page.press("#ql-grid63-y", "Enter");
  await page.waitForTimeout(500);
  const stack = await page.evaluate(() => ({
    pad: [...document.querySelectorAll("#ql-points circle")].slice(0, 2).map((c) => Number(c.getAttribute("r"))),
    grid: [...document.querySelectorAll("#ql-grid63-points circle")].slice(0, 2).map((c) => Number(c.getAttribute("r"))),
  }));
  check(stack.pad[0] > stack.pad[1], `a stacked point is bigger underneath on the pad (${stack.pad.join(" vs ")})`);
  check(stack.grid[0] > stack.grid[1], `a stacked point is bigger underneath on the 63 grid (${stack.grid.join(" vs ")})`);

  // undo puts a move back
  const beforeUndo = await page.evaluate(() =>
    [...document.querySelectorAll("#ql-points circle")].map((c) => [Math.round(Number(c.getAttribute("cx"))), Math.round(Number(c.getAttribute("cy")))]));
  const [uxu, uyu] = await boxOf("#ql-points circle", 3);
  await page.mouse.move(uxu, uyu);
  await page.mouse.down();
  await page.mouse.move(uxu + 40, uyu + 15, { steps: 5 });
  await page.mouse.up();
  await page.waitForTimeout(400);
  const movedNow = await page.evaluate(() =>
    [...document.querySelectorAll("#ql-points circle")].map((c) => [Math.round(Number(c.getAttribute("cx"))), Math.round(Number(c.getAttribute("cy")))]));
  await page.click("#ql-undo");
  await page.waitForTimeout(500);
  const undone = await page.evaluate(() =>
    [...document.querySelectorAll("#ql-points circle")].map((c) => [Math.round(Number(c.getAttribute("cx"))), Math.round(Number(c.getAttribute("cy")))]));
  check(movedNow[3].join() !== beforeUndo[3].join(), "a drag moves a point");
  check(undone[3].join() === beforeUndo[3].join(), "undo puts the point back");

  // clicking an empty place in the 63 grid adds a point and drops the first
  const gridBefore = await page.evaluate(() =>
    [...document.querySelectorAll("#ql-grid63-points circle")].map((c) => [Number(c.getAttribute("cx")).toFixed(1), Number(c.getAttribute("cy")).toFixed(1)]));
  const gridAdd = await page.locator("#ql-grid63").boundingBox();
  await page.mouse.click(gridAdd.x + ((31.5 * 10 - -28) / 658) * gridAdd.width, gridAdd.y + ((320 - 16 * 10) / 344) * gridAdd.height);
  await page.waitForTimeout(500);
  const gridAfterAdd = await page.evaluate(() =>
    [...document.querySelectorAll("#ql-grid63-points circle")].map((c) => [Number(c.getAttribute("cx")).toFixed(1), Number(c.getAttribute("cy")).toFixed(1)]));
  check(gridAfterAdd.length === 10, "adding an eleventh point keeps ten");
  check(gridAfterAdd[0].join() === gridBefore[1].join(), "the first point is dropped when one is added");
  await page.click("#ql-undo");
  await page.waitForTimeout(400);

  await page.mouse.click(padBox.x + 500, padBox.y + 640);
  await page.waitForTimeout(500);
  const afterEmpty = await dotsNow();
  const stemAfter = await stemNow();
  check(afterEmpty.length === 10, "a bare click on empty space keeps the curve");
  const windowsAfter = await page.evaluate(() => document.querySelectorAll("#ql-influences path").length);
  check(windowsAfter === 0, "a bare click on empty space clears the chosen windows");
} finally {
  await browser.close();
}

console.log(failed ? `\n${failed} check(s) failed` : "\nall checks passed");
process.exit(failed ? 1 : 0);
