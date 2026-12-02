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
  const [x, y] = first[1];
  const sx = pad.x + (x / 1024) * pad.width;
  const sy = pad.y + (y / 729) * pad.height;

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
} finally {
  await browser.close();
}

console.log(failed ? `\n${failed} check(s) failed` : "\nall checks passed");
process.exit(failed ? 1 : 0);
