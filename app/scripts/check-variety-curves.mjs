// The variety-curves desk in a real browser: the visible vine is circular arcs
// following an invisible cubic guide, and every dropdown redraws the figure.
//
//   node app/scripts/check-variety-curves.mjs
//
// The Astro server must be up on :4321. A page error or a failed assertion exits 1.

import { chromium } from "playwright-core";
import { gotoStable } from "./lib/navigate.mjs";

const EXE = process.env.CHROME_PATH || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const URL = process.env.VARIETY_CURVES_URL || "http://127.0.0.1:4321/variety-curves/";

const browser = await chromium.launch({ executablePath: EXE });
const context = await browser.newContext({ viewport: { width: 1440, height: 1100 } });
const page = await context.newPage();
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
await page.waitForSelector("#variety-figure svg", { timeout: 20000 });

const guide = page.locator('#variety-figure path[data-role="guide"]');
const main = page.locator('#variety-figure path[data-role="vine-arcs"]');
const branches = page.locator('#variety-figure path[data-role="branch-arcs"]');
check((await guide.count()) === 1, "the fitted cubic guide exists");
check((await main.count()) === 1, "the main visible vine path exists");
check((await branches.count()) === 1, "the branch visible path exists");
const guideStroke = await guide.getAttribute("stroke");
check(guideStroke === "none", "the cubic guide is invisible");
const mainPath = (await main.getAttribute("d")) ?? "";
const branchPath = (await branches.getAttribute("d")) ?? "";
check(/ A[0-9.]+ [0-9.]+ 0 [01] [01] /.test(mainPath), "the main vine uses circular arc commands");
check(!/ C/.test(mainPath), "the visible main vine carries no cubic Bézier commands");
check(/ A[0-9.]+ [0-9.]+ 0 [01] [01] /.test(branchPath), "the branches use circular arc commands");
check(!/ C/.test(branchPath), "the visible branches carry no cubic Bézier commands");

const svgBox = await page.locator("#variety-figure svg").boundingBox();
const mainBox = await main.boundingBox();
const branchBox = await branches.boundingBox();
const inside = (inner, outer) =>
  Boolean(
    inner &&
      outer &&
      inner.x >= outer.x - 2 &&
      inner.y >= outer.y - 2 &&
      inner.x + inner.width <= outer.x + outer.width + 2 &&
      inner.y + inner.height <= outer.y + outer.height + 2,
  );
check(inside(mainBox, svgBox), "the visible main arc vine stays inside the figure box");
check(inside(branchBox, svgBox), "the visible branch arcs stay inside the figure box");

const statusBefore = (await page.locator("#variety-status").textContent()) ?? "";
check(/circle arcs/.test(statusBefore), "the status readout names the circle arcs");
check(
  /within-2-percent/.test((await page.locator("#variety-status").getAttribute("data-fit")) ?? ""),
  "the default fit is within 2%",
);

for (const [id, value] of [
  ["#variety-rise", "1500"],
  ["#variety-crest", "8"],
  ["#variety-fall", "-1600"],
  ["#variety-recovery", "800"],
]) {
  const before = (await main.getAttribute("d")) ?? "";
  const branchBefore = (await branches.getAttribute("d")) ?? "";
  await page.selectOption(id, value);
  await page.waitForFunction(
    ({ selector, old }) => document.querySelector(selector)?.getAttribute("d") !== old,
    { selector: '#variety-figure path[data-role="vine-arcs"]', old: before },
    { timeout: 10000 },
  );
  const after = (await main.getAttribute("d")) ?? "";
  const branchAfter = (await branches.getAttribute("d")) ?? "";
  check(after !== before, `${id} redraws the visible arc vine`);
  check(branchAfter !== branchBefore, `${id} redraws the visible arc branches`);
}

await page.click("#variety-reset");
await page.waitForFunction(
  (old) => document.querySelector('#variety-figure path[data-role="vine-arcs"]')?.getAttribute("d") === old,
  mainPath,
  { timeout: 10000 },
);
check(
  ((await page.locator("#variety-status").textContent()) ?? "").startsWith(
    "rise 1200 · crest weight 1 · fall -1200",
  ),
  "reset restores the default curve",
);

for (const error of errors) failures.push(error);
await browser.close();
if (failures.length) {
  console.error(failures.map((f) => `FAIL - ${f}`).join("\n"));
  process.exit(1);
}
console.log("ok   variety-curves: invisible cubic guide, visible arc vine, all controls redraw");
