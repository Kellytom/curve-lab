// The mixed display in a real browser: 60° gives six copies, 30° twelve, 15° two layers.
//
//   node app/scripts/check-rotator-mixed.mjs
//
// The Astro server must be up on :4321. A page error or a failed assertion exits 1.

import { chromium } from "playwright-core";
import { gotoStable } from "./lib/navigate.mjs";

const EXE = process.env.CHROME_PATH || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const URL = process.env.MIXED_LAB_URL || "http://127.0.0.1:4321/rotator-mixed/";

const browser = await chromium.launch({ executablePath: EXE });
const page = await browser.newPage({ viewport: { width: 1440, height: 1100 } });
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
await page.waitForFunction(() => document.querySelectorAll("#mix-ring path").length === 6, { timeout: 20000 });
check(/60/.test((await page.locator("#mix-step-note").textContent()) || ""), "the default step is 60°");
check((await page.locator("#mix-ring path").count()) === 6, "60° draws six copies");
check(/whole-number/.test((await page.locator("#mix-exact").textContent()) || ""), "the copies are whole-number points");

await page.selectOption("#mix-step", "30");
await page.waitForFunction(() => document.querySelectorAll("#mix-ring path").length === 12, { timeout: 20000 });
check(/30/.test((await page.locator("#mix-step-note").textContent()) || ""), "the step reads 30°");
check((await page.locator("#mix-ring path").count()) === 12, "30° draws the twelve equal sheared copies");
check(/equal/.test((await page.locator("#mix-step-note").textContent()) || ""), "30° states the equal copies");
check(/sheared/.test((await page.locator("#mix-layers").textContent()) || ""), "the 30° is the sheared base");

await page.selectOption("#mix-step", "15");
await page.waitForFunction(() => document.querySelectorAll("#mix-ring path").length === 20, { timeout: 20000 });
check(/15/.test((await page.locator("#mix-step-note").textContent()) || ""), "the step reads 15°");
check((await page.locator("#mix-ring path").count()) === 20, "15° draws the two layers");
check(/sheared/.test((await page.locator("#mix-layers").textContent()) || ""), "the 15° is the sheared base");

check(errors.length === 0, `no page error (${errors.join("; ")})`);
await browser.close();
if (failures.length) {
  console.error(`FAIL ${failures.length} check(s):`);
  for (const failure of failures) console.error(`  - ${failure}`);
  process.exit(1);
}
console.log("ok   mixed lab: 60° six equal, 30° twelve sheared, 15° twenty sheared, all whole-number bases");
