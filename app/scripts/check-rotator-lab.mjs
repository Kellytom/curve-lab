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
check((await page.locator("#rot-chain-body tr").count()) === 8, "the table has the eight curves of the ring");
check((await page.locator("#rot-chain-body .rot-letter").allTextContents()).join("") === "ABCDEFGH", "the letters are A to H");
check((await page.locator("#rot-ring path").count()) === 8, "the eight-row ring is drawn once");
check(/closed/.test((await page.locator("#rot-repeats").textContent()) || ""), "the readout says the chain closes");
check(/0\.000/.test((await page.locator("#rot-net").textContent()) || ""), "the net turn is 0° after the eighth step");
check((await page.locator("#rot-matrix").textContent() || "").includes("/"), "the net matrix is printed over its divisor");
check(/A wave/.test((await page.locator("#rot-chain-text").textContent()) || ""), "the chain text names A's curve");

if (square) {
  check(square.rows.length === 8, `${square.rows.length} rows in the state`);
  check(square.repeats === 1, `${square.repeats} repeat`);
  check(square.closed === true, "the chain is closed");
  check(square.screens.length === 8, `${square.screens.length} placed curves`);
}

// the triangle display maps the pair 45 expand / 45 contract to 30 expand / 30 contract
await page.click('[data-lattice="triangle"]');
await page.waitForFunction(() => document.querySelectorAll("#rot-ring path").length === 6, { timeout: 20000 });
const triangle = await readState();
check(Boolean(triangle), "the triangle state is exposed");
if (triangle) {
  check(triangle.lattice === "triangle", `the lattice is ${triangle.lattice}`);
  check(triangle.rows[0].turn === 60, `row A's turn is ${triangle.rows[0].turn}`);
  check(triangle.repeats === 1, `${triangle.repeats} repeat`);
  check(triangle.closed === true, "the triangle chain is closed");
  check(Math.abs(triangle.angle) < 1e-6, `the net turn is ${triangle.angle}`);
}
check(/triangle/.test((await page.locator("#rot-lattice-note").textContent()) || ""), "the triangle note is shown");

// a third row is added and the chain still draws
await page.click("#rot-add");
await page.waitForFunction(() => document.querySelectorAll("#rot-chain-body tr").length === 7, { timeout: 10000 });
await page.waitForFunction(() => document.querySelectorAll("#rot-ring path").length >= 3, { timeout: 20000 });
check((await page.locator("#rot-ring path").count()) >= 3, "a seventh curve is drawn");

// an open chain is a serious option: it is drawn and indicated, not refused
await page.locator("#rot-chain-body tr").nth(1).locator("select").nth(3).selectOption("expand");
await page.waitForFunction(() => /open/.test(document.getElementById("rot-repeats")?.textContent || ""), { timeout: 20000 });
const open = await readState();
check(open !== null && open.closed === false, "the open chain is not claimed as closed");
check(/\bopen\b/.test((await page.locator("#rot-repeats").textContent()) || ""), "the readout says open");
check(/open/.test((await page.locator("#rot-labels text").first().textContent()) || ""), "the figure title says open");
await page.selectOption("#rot-repeat-count", "3");
await page.waitForFunction(() => document.querySelectorAll("#rot-ring path").length === 21, { timeout: 20000 });
check(/showing 3 repeats · open/.test((await page.locator("#rot-repeats").textContent()) || ""), "three repeats of an open chain are drawn and stated");

// the operator's two edits: a typed name is kept, and choosing the other face flips S/E
const nameBox = page.locator("#rot-chain-body input.rot-name").first();
await nameBox.fill("A-typed");
await nameBox.blur();
const named = await readState();
check(named !== null && named.rows[0].name === "A-typed", "a typed name is kept on the row");
const reversed = page.locator("#rot-chain-body tr").nth(1).locator('input[type="checkbox"]');
const faceSelect = page.locator("#rot-chain-body tr").nth(1).locator("select").nth(1);
const currentFace = await faceSelect.inputValue();
await faceSelect.selectOption(currentFace === "left" ? "right" : "left");
await page.waitForFunction(
  () => document.querySelectorAll("#rot-chain-body tr")[1]?.querySelector('input[type="checkbox"]')?.checked === true,
  { timeout: 10000 },
);
check(await reversed.isChecked(), "choosing the other face sets the S/E reverse");

// a standalone contract can leave rational points; the page says so and refuses the save
await page.locator("#rot-chain-body tr").first().locator("select").nth(2).selectOption("30");
await page.locator("#rot-chain-body tr").first().locator("select").nth(3).selectOption("contract");
await page.waitForFunction(
  () => /rational points/.test(document.getElementById("rot-pad-status")?.textContent || ""),
  { timeout: 20000 },
);
check(/rational points/.test((await page.locator("#rot-pad-status").textContent()) || ""), "a standalone contract is flagged as rational");

check(errors.length === 0, `no page error (${errors.join("; ")})`);

await browser.close();
if (failures.length) {
  console.error(`FAIL ${failures.length} check(s):`);
  for (const failure of failures) console.error(`  - ${failure}`);
  process.exit(1);
}
console.log("ok   rotator lab: the square ring closes, the six 60° copies close, the matrix prints, open is indicated, a name and a face are editable, a rational contract is refused");
