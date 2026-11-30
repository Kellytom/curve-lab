// The autodraw mode in a real browser: one sheet, one curve, and the stepping.
//
//   node app/scripts/check-autodraw.mjs
//
// Guard for the fault of 2026-11-29: the pad fitted itself to the base parabola
// before the manifest arrived, so the 100-curve sheet was drawn at ~7.8× and fell
// off the pad — a blank sheet, on the operator's browser but not in a screenshot
// taken at the right moment. The checks below fail if the view is not the whole
// pad, if the sheet has fewer than 100 curves, or if the sheet's ink leaves the pad.

import { readFileSync } from "node:fs";
import { chromium } from "playwright-core";
import { gotoStable } from "./lib/navigate.mjs";

const EXE = process.env.CHROME_PATH || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const BASE = process.env.CURVE_LAB_URL || "http://127.0.0.1:4321";
const manifest = JSON.parse(readFileSync(new URL("../public/quintic-autodraw/manifest.json", import.meta.url), "utf8"));
const count = manifest.curves.length;

const browser = await chromium.launch({ executablePath: EXE });
const failures = [];
const check = (ok, what) => {
  if (!ok) failures.push(what);
};

{
  const page = await browser.newPage({ viewport: { width: 1400, height: 1000 } });
  const errors = [];
  page.on("pageerror", (error) => errors.push(`pageerror: ${error}`));
  await gotoStable(page, `${BASE}/quintic-lab?sheet`);
  // the manifest is fetched after load, so wait for the readout that only the sheet writes
  await page.waitForFunction(
    () => (document.getElementById("ql-readout")?.textContent ?? "").includes("autodraw curves"),
    { timeout: 15000 },
  ).catch(() => {});
  const sheet = await page.evaluate(() => {
    const spine = document.getElementById("ql-spine");
    const pad = document.getElementById("ql-pad");
    const box = spine.getBoundingClientRect();
    const padBox = pad.getBoundingClientRect();
    return {
      transform: document.getElementById("ql-view").getAttribute("transform"),
      subpaths: (spine.getAttribute("d") ?? "").split("M").length - 1,
      readout: document.getElementById("ql-readout").textContent ?? "",
      inside: box.left >= padBox.left - 2 && box.right <= padBox.right + 2 &&
        box.top >= padBox.top - 2 && box.bottom <= padBox.bottom + 2,
      spineBox: [box.left, box.top, box.right, box.bottom],
      padBox: [padBox.left, padBox.top, padBox.right, padBox.bottom],
    };
  });
  check(sheet.transform === "translate(0 0) scale(1)", `sheet view is not the whole pad: ${sheet.transform}`);
  check(sheet.subpaths === count, `sheet has ${sheet.subpaths} curves, not ${count}`);
  check(sheet.readout.includes(`${count} autodraw curves`), `readout: ${sheet.readout}`);
  check(sheet.inside, `sheet ink leaves the pad: ${JSON.stringify(sheet.spineBox)} vs ${JSON.stringify(sheet.padBox)}`);
  check(errors.length === 0, errors.join("; "));
  await page.close();
}

{
  // the operator's ratings and settings survive a reload (2026-11-30: "the stars
// keep getting lost on page update")
{
  const page = await browser.newPage({ viewport: { width: 1400, height: 1000 } });
  await gotoStable(page, `${BASE}/quintic-lab?autodraw=4`);
  await page.waitForTimeout(800);
  await page.selectOption("#ql-manual", "6");
  await page.click("#ql-rate");
  await page.click("#ql-territory");
  await page.waitForTimeout(300);
  await page.reload({ waitUntil: "networkidle" });
  await page.waitForTimeout(1200);
  const mine = (await page.locator("#ql-mine-rating").textContent())?.trim();
  const fill = ((await page.locator("#ql-enclosed").getAttribute("d")) ?? "").length;
  check(mine === "mine 6", `the rating did not survive the reload: ${mine}`);
  check(fill > 0, "the territory setting did not survive the reload");
  await page.close();
}

// the operator's own path: a plain page, no URL, no tap on the pad — one click
  const page = await browser.newPage({ viewport: { width: 1400, height: 1000 } });
  const errors = [];
  page.on("pageerror", (error) => errors.push(`pageerror: ${error}`));
  await gotoStable(page, `${BASE}/quintic-lab`);
  await page.waitForTimeout(500);
  check(await page.locator("#ql-autodraw-start").isVisible(), "the autodraw button is not visible on a plain page");
  await page.click("#ql-autodraw-start");
  await page.waitForFunction(
    () => (document.getElementById("ql-load-status")?.textContent ?? "").startsWith(`autodraw 1/`),
    { timeout: 15000 },
  ).catch(() => {});
  const afterStart = await page.locator("#ql-load-status").textContent();
  check((afterStart ?? "").startsWith(`autodraw 1/${count}`), `after the autodraw button: ${afterStart}`);
  check(await page.locator("#ql-next").isVisible(), "the stepper did not appear");
  const pos = await page.locator("#ql-autodraw-pos").textContent();
  check((pos ?? "").includes(`1/${count}`), `position readout: ${pos}`);
  // the stars sit beside the name, where they cannot be read past
  check((pos ?? "").includes("\u2605"), `no stars beside the name: ${pos}`);
  const curve = (await page.locator("#ql-spine").getAttribute("d")) ?? "";
  check(curve.length > 100, "the button drew nothing");
  // and the sheet button works from the same page
  await page.click("#ql-autodraw-sheet");
  await page.waitForFunction(
    () => (document.getElementById("ql-readout")?.textContent ?? "").includes("autodraw curves"),
    { timeout: 10000 },
  ).catch(() => {});
  check(await page.evaluate(() => (document.getElementById("ql-view").getAttribute("transform") === "translate(0 0) scale(1)")), "the sheet button left the view zoomed");
  check(errors.length === 0, errors.join("; "));
  await page.close();
}

{
  const page = await browser.newPage({ viewport: { width: 1400, height: 1000 } });
  await gotoStable(page, `${BASE}/quintic-lab?autodraw=0`);
  await page.waitForFunction(
    () => (document.getElementById("ql-load-status")?.textContent ?? "").startsWith(`autodraw 1/`),
    { timeout: 15000 },
  ).catch(() => {});
  const first = await page.locator("#ql-load-status").textContent();
  check((first ?? "").startsWith(`autodraw 1/${count}`), `first status: ${first}`);
  check(await page.locator("#ql-next").isVisible(), "the Next button is hidden");
  await page.click("#ql-next");
  await page.waitForFunction(
    () => (document.getElementById("ql-load-status")?.textContent ?? "").startsWith("autodraw 2/"),
    { timeout: 5000 },
  ).catch(() => {});
  const second = await page.locator("#ql-load-status").textContent();
  check((second ?? "").startsWith(`autodraw 2/${count}`), `after Next: ${second}`);
  await page.click("#ql-prev");
  await page.waitForTimeout(300);
  const back = await page.locator("#ql-load-status").textContent();
  check((back ?? "").startsWith(`autodraw 1/${count}`), `after Previous: ${back}`);
  const spine = (await page.locator("#ql-spine").getAttribute("d")) ?? "";
  check(spine.length > 100, "the single curve drew nothing");
  // territory is off by default and one button turns it on
  check(((await page.locator("#ql-enclosed").getAttribute("d")) ?? "") === "",
    "the territory fill is visible before the button is pressed");
  await page.click("#ql-territory");
  await page.waitForTimeout(200);
  check(((await page.locator("#ql-enclosed").getAttribute("d")) ?? "").length > 100,
    "the territory button drew no fill");
  await page.click("#ql-territory");
  await page.waitForTimeout(200);
  check(((await page.locator("#ql-enclosed").getAttribute("d")) ?? "") === "",
    "the territory button does not hide the fill again");
  await page.close();
}

await browser.close();
if (failures.length) {
  for (const failure of failures) console.error(`FAIL ${failure}`);
  process.exit(1);
}
console.log(`ok   autodraw: sheet at 1:1 with ${count} curves, single curve steps with the buttons`);
