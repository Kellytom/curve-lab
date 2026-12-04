// The rotator lab in a real browser: draw the ring, read the numbers, change the turn.
//
//   node app/scripts/check-rotator-lab.mjs
//
// The point-by-point proof is repeated here, from window.rotatorState(), so the
// page's own claim is not the evidence. The Astro server must be up on :4321.

import { chromium } from "playwright-core";
import { turnPoint } from "../src/lib/rotator.ts";
import { gotoStable } from "./lib/navigate.mjs";

const EXE = process.env.CHROME_PATH || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const URL = process.env.ROTATOR_LAB_URL || "http://127.0.0.1:4321/rotator-lab/";

const browser = await chromium.launch({ executablePath: EXE });
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
const errors = [];
page.on("pageerror", (error) => errors.push(`pageerror: ${error}`));
page.on("console", (message) => {
  if (message.type() === "error") errors.push(`console: ${message.text()}`);
});

const failures = [];
const check = (ok, what) => {
  if (!ok) failures.push(what);
};

await gotoStable(page, URL);
await page.waitForFunction(() => document.querySelectorAll("#rot-ring path").length >= 4, { timeout: 20000 });

const state = await page.evaluate(() => {
  const fn = window.rotatorState;
  return fn ? fn() : null;
});

check(Boolean(state), "the page exposes its ring state");
check((await page.locator("#rot-ring path").count()) === 4, "four copies are drawn at 90°");
check(((await page.locator("#rot-ring path").first().getAttribute("d")) || "").includes("C "), "a copy is a cubic chain, not a polyline");
check(/closed: yes/.test((await page.locator("#rot-closure").textContent()) || ""), "the readout says the ring closes");
check(/whole numbers|not whole/.test((await page.locator("#rot-place-note").textContent()) || ""), "the placement is printed");

if (state) {
  check(state.copies.length === 4, `${state.copies.length} copies in the state`);
  check(state.turn === "quarter", `the turn is ${state.turn}`);
  let worst = 0;
  for (let k = 0; k + 1 < state.copies.length; k += 1) {
    const next = state.copies[k].map((p) => turnPoint(p, state.turn));
    for (let i = 0; i < next.length; i += 1) {
      worst = Math.max(worst, Math.hypot(next[i][0] - state.copies[k + 1][i][0], next[i][1] - state.copies[k + 1][i][1]));
    }
  }
  check(worst < 1e-9, `copy k+1 is the turn of copy k, point by point (worst ${worst})`);
  check(state.joins.every((gap) => gap < 1e-9), `every join is closed (${state.joins.join(", ")})`);
}

// two curves: the pair is drawn as two parts per copy
await page.selectOption("#rot-curve-b", { index: 2 });
await page.waitForFunction(() => document.querySelectorAll("#rot-ring path").length === 8, { timeout: 20000 });
check(/ \+ /.test((await page.locator("#rot-count-note").textContent()) || ""), "the readout names both curves");

// the 45° turn: eight copies and an open ring
await page.selectOption("#rot-turn", "half");
await page.waitForFunction(() => document.querySelectorAll("#rot-ring path").length === 16, { timeout: 20000 });
check(/open:/.test((await page.locator("#rot-closure").textContent()) || ""), "45° says it is open");
check(/cannot close/.test((await page.locator("#rot-closure").textContent()) || ""), "45° says the walk cannot close");

check(errors.length === 0, `no page error (${errors.join("; ")})`);

await browser.close();
if (failures.length) {
  console.error(`FAIL ${failures.length} check(s):`);
  for (const failure of failures) console.error(`  - ${failure}`);
  process.exit(1);
}
console.log("ok   rotator lab: four exact quarter turns, the pair draws, 45° is open");
