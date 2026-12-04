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
check((await page.locator("#mix-curves-body tr").count()) === 6, "the individual-curves table has the six copies");
check((await page.locator("#mix-curves-body .mix-letter").allTextContents()).join("") === "ABCDEF", "the table letters are A–F");

await page.selectOption("#mix-step", "30");
await page.waitForFunction(() => document.querySelectorAll("#mix-ring path").length === 12, { timeout: 20000 });
check(/30/.test((await page.locator("#mix-step-note").textContent()) || ""), "the step reads 30°");
check((await page.locator("#mix-ring path").count()) === 12, "30° draws the twelve equal sheared copies");
check(/alternate/.test((await page.locator("#mix-step-note").textContent()) || ""), "30° states the alternating sizes");
check(/triangle/.test((await page.locator("#mix-layers").textContent()) || ""), "the 30° is the triangular layer");
check((await page.locator("#mix-curves-body tr").count()) === 12, "the table has the twelve 30° copies");
check(/150/.test((await page.locator("#mix-step-note").textContent()) || ""), "30° states the 150° join");

await page.selectOption("#mix-step", "15");
await page.waitForFunction(() => document.querySelectorAll("#mix-ring path").length === 20, { timeout: 20000 });
check(/15/.test((await page.locator("#mix-step-note").textContent()) || ""), "the step reads 15°");
check((await page.locator("#mix-ring path").count()) === 20, "15° draws the two layers");
check(/square/.test((await page.locator("#mix-layers").textContent()) || ""), "the 15° square layer is named");
check(/triangle/.test((await page.locator("#mix-layers").textContent()) || ""), "the 15° triangular layer is named");
check((await page.locator("#mix-curves-body tr").count()) === 20, "the table has the twenty 15° copies");
check(/135/.test((await page.locator("#mix-step-note").textContent()) || ""), "15° states the 135°/150° joins");
const first = page.locator("#mix-ring path").first();
const before = await first.getAttribute("d");
await page.locator("#mix-curves-body tr").first().locator('input[type="checkbox"]').check();
await page.waitForFunction(
  (previous) => document.querySelector("#mix-ring path")?.getAttribute("d") !== previous,
  before,
  { timeout: 10000 },
);
check((await first.getAttribute("d")) !== before, "the S/E checkbox reverses the copy");

// the frozen experiment keeps the same page without the table
await gotoStable(page, process.env.MIXED_EXP_URL || "http://127.0.0.1:4321/rotator-mixed-exp/");
await page.waitForFunction(() => document.querySelectorAll("#mix-ring path").length === 6, { timeout: 20000 });
check((await page.locator("#mix-curves-body tr").count()) === 0, "the experiment is the frozen copy without the table");
check(errors.length === 0, `no page error (${errors.join("; ")})`);
await browser.close();
if (failures.length) {
  console.error(`FAIL ${failures.length} check(s):`);
  for (const failure of failures) console.error(`  - ${failure}`);
  process.exit(1);
}
console.log("ok   mixed lab: 60/30/15 end to end, the individual table, the reverse, the frozen experiment");
