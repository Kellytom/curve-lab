// The rotator lab in a real browser: the lettered chain draws, repeats and switches lattice.
//
//   node app/scripts/check-rotator-lab.mjs
//
// The point of the check is that the page's own state is read back and measured:
// the chain closes, the repeat count is the one it reports, and the triangle
// display uses its own lattice. A page error or a failed assertion exits 1.

import { chromium } from "playwright-core";
import { gotoStable } from "./lib/navigate.mjs";

const EXE = process.env.CHROME_PATH || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const URL = process.env.ROTATOR_LAB_URL || "http://127.0.0.1:4321/rotator-lab/";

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
await page.waitForFunction(() => document.querySelectorAll("#rot-ring path").length >= 8, { timeout: 20000 });

const readState = async () =>
  page.evaluate(() => {
    const fn = window.rotatorState;
    return fn ? fn() : null;
  });

const square = await readState();
check(Boolean(square), "the page exposes its chain state");
check((await page.locator("#rot-chain-body tr").count()) === 2, "the table has two rows, A and B");
check((await page.locator("#rot-chain-body .rot-letter").allTextContents()).join("") === "AB", "the letters are A and B");
check((await page.locator("#rot-ring path").count()) === 8, "four repeats of two curves are drawn");
check(/closed/.test((await page.locator("#rot-repeats").textContent()) || ""), "the readout says the chain closes");
check(/90\.000/.test((await page.locator("#rot-net").textContent()) || ""), "the net turn is 90°");
check(/A wave/.test((await page.locator("#rot-chain-text").textContent()) || ""), "the chain text names A's curve");

if (square) {
  check(square.rows.length === 2, `${square.rows.length} rows in the state`);
  check(square.repeats === 4, `${square.repeats} repeats`);
  check(square.closed === true, "the chain is closed");
  check(square.screens.length === 8, `${square.screens.length} placed curves`);
}

// the triangle display maps the pair 45 expand / 45 contract to 30 expand / 30 contract
await page.click('[data-lattice="triangle"]');
await page.waitForFunction(() => document.querySelectorAll("#rot-ring path").length === 12, { timeout: 20000 });
const triangle = await readState();
check(Boolean(triangle), "the triangle state is exposed");
if (triangle) {
  check(triangle.lattice === "triangle", `the lattice is ${triangle.lattice}`);
  check(triangle.rows[0].turn === 30, `row A's turn is ${triangle.rows[0].turn}`);
  check(triangle.repeats === 6, `${triangle.repeats} repeats`);
  check(triangle.closed === true, "the triangle chain is closed");
  check(Math.abs(triangle.angle - 60) < 1e-6, `the net turn is ${triangle.angle}`);
}
check(/triangle/.test((await page.locator("#rot-lattice-note").textContent()) || ""), "the triangle note is shown");

// a third row is added and the chain still draws
await page.click("#rot-add");
await page.waitForFunction(() => document.querySelectorAll("#rot-chain-body tr").length === 3, { timeout: 10000 });
await page.waitForFunction(() => document.querySelectorAll("#rot-ring path").length >= 3, { timeout: 20000 });
check((await page.locator("#rot-ring path").count()) >= 3, "a third curve is drawn");

// an open chain is a serious option: it is drawn and indicated, not refused
await page.locator("#rot-chain-body tr").nth(1).locator("select").nth(3).selectOption("expand");
await page.waitForFunction(() => /open/.test(document.getElementById("rot-repeats")?.textContent || ""), { timeout: 20000 });
const open = await readState();
check(open !== null && open.closed === false, "the open chain is not claimed as closed");
check(/\bopen\b/.test((await page.locator("#rot-repeats").textContent()) || ""), "the readout says open");
check(/open/.test((await page.locator("#rot-labels text").first().textContent()) || ""), "the figure title says open");
await page.selectOption("#rot-repeat-count", "3");
await page.waitForFunction(() => document.querySelectorAll("#rot-ring path").length === 9, { timeout: 20000 });
check(/showing 3 repeats · open/.test((await page.locator("#rot-repeats").textContent()) || ""), "three repeats of an open chain are drawn and stated");

check(errors.length === 0, `no page error (${errors.join("; ")})`);

await browser.close();
if (failures.length) {
  console.error(`FAIL ${failures.length} check(s):`);
  for (const failure of failures) console.error(`  - ${failure}`);
  process.exit(1);
}
console.log("ok   rotator lab: A/B chain closes, triangle uses 30°/60°, an open chain is drawn and indicated");
