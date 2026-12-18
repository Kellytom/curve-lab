// The variety-turtle page in a real browser: sentence translation, numbered
// script editing, redraw, show/hide side curves and problems, error display and
// save/load through the database API.
//
//   node app/scripts/check-variety-turtle.mjs
//
// The Astro server must be up on :4321.

import { chromium } from "playwright-core";
import { gotoStable } from "./lib/navigate.mjs";

const EXE = process.env.CHROME_PATH || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const URL = process.env.VARIETY_TURTLE_URL || "http://127.0.0.1:4321/variety-turtle/";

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
await page.waitForSelector("#turtle-figure svg", { timeout: 20000 });

check(
  (await page
    .locator('#turtle-figure [data-role="turtle-main-frame"], #turtle-figure [data-role="turtle-main"]')
    .count()) === 1,
  "the main high-level curve group exists",
);
check(
  await page
    .locator('#turtle-figure [data-role="turtle-main"]')
    .evaluate((el) => el.getAttribute("stroke-width") === "2"),
  "the main high-level curve is 2 pt",
);
check(
  (await page.locator('#turtle-figure [data-role="turtle-companion-left"]').count()) === 1 &&
    (await page.locator('#turtle-figure [data-role="turtle-companion-right"]').count()) === 1,
  "both companion side curves exist",
);
check(
  await page
    .locator('#turtle-figure [data-role="turtle-companions"]')
    .evaluate((el) => el.getAttribute("stroke-width") === "1"),
  "companion side curves are 1 pt",
);
for (const role of [
  "turtle-x-axis",
  "turtle-lead-in-flourish",
  "turtle-end-flourish",
  "turtle-markers",
  "turtle-problems",
  "turtle-variety-fit",
  "turtle-variety-fit-path",
]) {
  check((await page.locator(`#turtle-figure [data-role="${role}"]`).count()) >= 1, `${role} is drawn`);
}
check(
  ((await page.locator("#turtle-fit-info").textContent()) ?? "").includes("grey fit:"),
  "the grey fit is an actual variety formula with residual",
);
const figureBox = await page.locator("#turtle-figure").boundingBox();
const fitBox = await page.locator("#turtle-fit-explanation").boundingBox();
check(
  Boolean(figureBox && fitBox && fitBox.y >= figureBox.y + figureBox.height - 1),
  "the fitted formula and explanation sit below the illustration",
);
const fitText = (await page.locator("#turtle-fit-explanation").textContent()) ?? "";
check(fitText.includes("catastrophe cliff"), "the formula explanation names the sharp-drop variety family");
check(/rough fit/.test(fitText), "the explanation says the fit is rough, not exact");
check(/sharp drop/.test(fitText), "the explanation mentions the sharp drop");
check(
  fitText.includes("left side") && fitText.includes("right side"),
  "both side formulas with parameters are listed",
);
const dropMatch = /steepest drop slope ([0-9.]+)/.exec(fitText);
check(
  Boolean(dropMatch) && Number(dropMatch[1]) > 20,
  `the fitted formula reports a sharp drop slope (${dropMatch?.[1]})`,
);
check(
  ((await page.locator("#turtle-line-numbers").textContent()) ?? "").split("\n").length === 11,
  "the script editor shows numbered lines for all 11 example lines",
);
const statusText = (await page.locator("#turtle-status").textContent()) ?? "";
check(/closed on x-axis/.test(statusText), "readout says the example is closed on x-axis");
check(/internal corners?/.test(statusText), "readout names internal corners");
const problemCount = await page.locator('#turtle-figure [data-role="turtle-problem"]').count();
check(problemCount >= 1, `the example reports its geometric problems (${problemCount})`);
check(
  ((await page.locator("#turtle-toggle-problems").textContent()) ?? "").includes(
    `show problems (${problemCount})`,
  ),
  "the problems button shows the problem count",
);

// Archetype gallery: 20 valid cards, each with a method/fit readout; loading one
// loads its numbered script and redraws its branch traces in the main figure.
check((await page.locator(".turtle-gallery-card").count()) === 20, "the archetype gallery has twenty cards");
check(
  (await page.locator(".turtle-gallery-card .turtle-gallery-figure svg").count()) === 20,
  "every gallery card draws its curve",
);
check(
  (await page.locator(".turtle-gallery-card .turtle-gallery-method").count()) === 20 &&
    (await page.locator(".turtle-gallery-card .turtle-gallery-meta").allTextContents()).every((text) =>
      text.includes("fit"),
    ),
  "every gallery card names its method and fitted formula",
);
await page.locator('.turtle-gallery-load[data-gallery-uid="study-variety-turtle-0007"]').click();
await page.waitForFunction(
  () => document.querySelector("#turtle-script")?.value?.includes("fork levels 4"),
  undefined,
  { timeout: 10000 },
);
check(
  (await page.locator('#turtle-figure [data-role="turtle-branch-path"]').count()) >= 1,
  "loading a fork archetype draws branch traces in the main figure",
);
check(
  ((await page.locator("#turtle-message").textContent()) ?? "").includes("loaded archetype 0007"),
  "the gallery load button names the loaded archetype",
);
await page.click("#turtle-reset");
await page.waitForFunction(
  () => document.querySelector("#turtle-script")?.value?.includes("forward 1 E"),
  undefined,
  { timeout: 10000 },
);
check(
  (await page.locator('#turtle-figure [data-role="turtle-branch-path"]').count()) === 0,
  "reset restores the branch-free worked example",
);

// Show/hide side curves
check(
  await page
    .locator('#turtle-figure [data-role="turtle-companions"]')
    .evaluate((el) => getComputedStyle(el).display !== "none"),
  "side curves start visible",
);
await page.click("#turtle-toggle-sides");
check(
  await page
    .locator('#turtle-figure [data-role="turtle-companions"]')
    .evaluate((el) => getComputedStyle(el).display === "none"),
  "the show/hide side curves button hides the companion curves",
);
check(
  ((await page.locator("#turtle-toggle-sides").textContent()) ?? "").includes("show side curves"),
  "the side button label updates",
);
await page.click("#turtle-toggle-sides");
check(
  await page
    .locator('#turtle-figure [data-role="turtle-companions"]')
    .evaluate((el) => getComputedStyle(el).display !== "none"),
  "the side curves come back on the second click",
);

// Left/right width variables change the fitted formula sides
const leftBefore = await page.locator('#turtle-figure [data-role="turtle-companion-left"]').getAttribute("d");
await page.fill("#turtle-left-width", "0.25");
await page.locator("#turtle-left-width").press("Tab");
await page.waitForFunction(
  (old) =>
    document.querySelector('#turtle-figure [data-role="turtle-companion-left"]')?.getAttribute("d") !== old,
  leftBefore,
  { timeout: 10000 },
);
check(
  ((await page.locator("#turtle-fit-info").textContent()) ?? "").includes("left"),
  "the fitted-info line reports the side widths",
);
check(
  ((await page.locator("#turtle-fit-info").textContent()) ?? "").includes("0.25"),
  "changing the left width input updates the fit readout",
);
check(
  ((await page.locator("#turtle-fit-sides").textContent()) ?? "").includes("left side (width 0.25)"),
  "changing the left width input updates the side formula below the figure",
);
await page.fill("#turtle-left-width", "0.5");
await page.locator("#turtle-left-width").press("Tab");

// Show/hide problems
check(await page.locator("#turtle-problems-panel").isHidden(), "the problems panel starts hidden");
check(
  await page
    .locator('#turtle-figure [data-role="turtle-problems"]')
    .evaluate((el) => getComputedStyle(el).display === "none"),
  "problem markers start hidden",
);
await page.click("#turtle-toggle-problems");
check(await page.locator("#turtle-problems-panel").isVisible(), "the problems button shows the panel");
check(
  await page
    .locator('#turtle-figure [data-role="turtle-problems"]')
    .evaluate((el) => getComputedStyle(el).display !== "none"),
  "the problems button shows the markers",
);
check((await page.locator("#turtle-problems-list li").count()) >= 1, "the problems panel lists the problems");
await page.click("#turtle-toggle-problems");
check(await page.locator("#turtle-problems-panel").isHidden(), "the problems panel hides again");

check(
  (await page.locator('#turtle-figure [data-role="turtle-point"]').count()) >= 20,
  "many selectable points are drawn on the curve",
);
const linePoint = page.locator(
  '#turtle-figure [data-role="turtle-point"][data-line="2"][data-point-role="end"]',
);
await linePoint.click({ force: true });
check((await linePoint.getAttribute("data-selected")) === "true", "clicking a point selects it");
check(
  ((await page.locator("#turtle-point-info").textContent()) ?? "").includes("selected line 2"),
  "the selected point editor names line 2",
);
await page.keyboard.press("ArrowRight");
await page.waitForFunction(
  () => document.querySelector("#turtle-script")?.value?.split("\n")[1] === "forward 2 E",
  undefined,
  { timeout: 10000 },
);
check(true, "ArrowRight moves the selected line point and rewrites line 2");

const arcPoint = page.locator(
  '#turtle-figure [data-role="turtle-point"][data-line="4"][data-point-id$="-f50"]',
);
const arcBox = await arcPoint.boundingBox();
check(Boolean(arcBox), "the arc midpoint has a clickable box");
if (arcBox) {
  await page.mouse.click(arcBox.x + arcBox.width / 2, arcBox.y + arcBox.height / 2);
}
check((await arcPoint.getAttribute("data-selected")) === "true", "an arc midpoint is selectable");
const radiusBefore = await page.inputValue("#turtle-point-radius");
await page.keyboard.press("ArrowUp");
await page.waitForFunction(
  (old) => {
    const input = document.querySelector("#turtle-point-radius");
    return Boolean(input && Number(input.value) > 0 && input.value !== old);
  },
  radiusBefore,
  { timeout: 10000 },
);
check(
  Number(await page.inputValue("#turtle-point-radius")) < Number(radiusBefore),
  "ArrowUp on an arc point makes more curve (smaller radius)",
);
const scriptBeforeRadius = await page.inputValue("#turtle-script");
await page.fill("#turtle-point-radius", "5");
await page.locator("#turtle-point-radius").press("Tab");
await page.waitForFunction(
  () => document.querySelector("#turtle-script")?.value?.split("\n")[3]?.includes("radius 5"),
  undefined,
  { timeout: 10000 },
);
check(
  scriptBeforeRadius !== (await page.inputValue("#turtle-script")),
  "the radius input box rewrites the numbered command line",
);
const scriptBeforeMore = await page.inputValue("#turtle-script");
await page.click("#turtle-point-more");
await page.waitForFunction(
  (old) => document.querySelector("#turtle-script")?.value !== old,
  scriptBeforeMore,
  { timeout: 10000 },
);
check(true, "more curve rewrites the command line");

await page.click("#turtle-reset");
await page.waitForSelector("#turtle-figure svg", { timeout: 10000 });
check(
  (await page.locator('#turtle-figure [data-role="turtle-point"][data-selected="true"]').count()) === 0,
  "reset clears the selected point",
);

// Sentence translation fills the numbered script deterministically
await page.fill(
  "#turtle-sentence",
  "begin/forward 1 unit E, arc up to 80 degrees 1 unit, continue shallow curve left 2 units for s curve, continue 2 units shallow curve right, arc right to 0 degrees 2 units, sharp drop S 1 unit, continue shallow curve to around 280 degrees left 4 units, end with left arc to 0 degrees",
);
await page.click("#turtle-translate");
await page.waitForFunction(
  () => document.querySelector("#turtle-script")?.value?.includes("arc left to 80° radius 1"),
  undefined,
  { timeout: 10000 },
);
check(
  ((await page.locator("#turtle-translate-status").textContent()) ?? "").includes("turtle-tables/1"),
  "the translation names its table version",
);
const translated = await page.inputValue("#turtle-script");
check(
  translated.includes("curve left by 15° radius 2"),
  "the sentence translation uses the resolved 15° shallow default",
);
check(
  translated.includes("arc left to 0° on x-axis"),
  "the sentence translation closes explicitly on x-axis",
);

// Edit the numbered script and see the path redraw
const mainBefore = await page.locator('#turtle-figure [data-role="turtle-main-path"]').getAttribute("d");
const edited = translated.replace("arc left to 80° radius 1", "arc left to 80° radius 5");
await page.fill("#turtle-script", edited);
await page.waitForFunction(
  (old) => document.querySelector('#turtle-figure [data-role="turtle-main-path"]')?.getAttribute("d") !== old,
  mainBefore,
  { timeout: 10000 },
);
check(true, "editing a line redraws the high-level curve");

// Bad command shows line-numbered errors and draws nothing
await page.fill("#turtle-script", "begin\nforward 1 E\nbogus command\nend");
await page.waitForFunction(() => document.querySelector("#turtle-errors")?.hidden === false, undefined, {
  timeout: 10000,
});
check((await page.locator("#turtle-figure svg").count()) === 0, "an invalid script draws nothing");
const errorText = (await page.locator("#turtle-errors").textContent()) ?? "";
check(/line 3/.test(errorText), "the error names line 3");

// Reset restores the example; lattice button scales it
await page.click("#turtle-reset");
await page.waitForSelector("#turtle-figure svg", { timeout: 10000 });
check(
  (await page.inputValue("#turtle-script")).includes("arc left to 80° radius 1"),
  "reset restores the example script",
);
await page.click("#turtle-lattice");
await page.waitForFunction(
  () => document.querySelector("#turtle-script")?.value?.includes("radius 5"),
  undefined,
  { timeout: 10000 },
);
check(
  (await page.inputValue("#turtle-script")).includes("forward 5 E"),
  "the lattice button scales moves ×5",
);

// Save through the database API and load it back; clean the check row afterwards
const recordName = `check turtle ${Date.now()}`;
await page.fill("#turtle-name", recordName);
await page.click("#turtle-save");
await page.waitForFunction(
  () => /saved study-variety-turtle-/.test(document.querySelector("#turtle-message")?.textContent ?? ""),
  undefined,
  { timeout: 10000 },
);
const savedMessage = (await page.locator("#turtle-message").textContent()) ?? "";
const uidMatch = /saved (study-variety-turtle-[0-9]+)/.exec(savedMessage);
check(Boolean(uidMatch), "the save returns a stable turtle record uid");
const uid = uidMatch?.[1] ?? "";
if (uid) {
  const api = await page.evaluate(async (recordUid) => {
    const response = await fetch("/api/turtle-curves/");
    const data = await response.json();
    return data.rows?.find((row) => row.uid === recordUid) ?? null;
  }, uid);
  check(api?.format === "curve-lab.turtle-curve/1", "the saved JSON record is available through the API");
  check(Array.isArray(api?.lines) && api.lines.length >= 11, "the saved JSON carries line-numbered commands");
  check(api?.highLevel?.end?.closed === true, "the saved JSON carries the closed high-level curve");
  check(
    api?.companions?.law === "variety-formula",
    "the saved JSON carries the fitted-formula companion data",
  );
  check(
    api?.companions?.leftWidth === 0.5 && api?.companions?.rightWidth === 0.5,
    "the saved JSON carries both side widths",
  );
  check(
    api?.varietyFit?.familyId === "catastrophe-cliff" &&
      Number.isFinite(api?.varietyFit?.residual) &&
      api?.varietyFit?.maxDropSlope > 20,
    "the saved JSON carries the fitted variety formula and its sharp-drop slope",
  );
  await page.selectOption("#turtle-saved", uid);
  await page.fill("#turtle-script", "begin\nend");
  await page.click("#turtle-load");
  await page.waitForFunction(
    (want) => document.querySelector("#turtle-script")?.value?.includes(want),
    "forward 5 E",
    { timeout: 10000 },
  );
  check(true, "loading a saved record restores its numbered script");
  await page.evaluate(async (recordUid) => {
    await fetch(`/api/turtle-curves/?uid=${encodeURIComponent(recordUid)}`, { method: "DELETE" });
  }, uid);
}

for (const error of errors) failures.push(error);
await browser.close();
if (failures.length) {
  console.error(failures.map((failure) => `FAIL - ${failure}`).join("\n"));
  process.exit(1);
}
console.log(
  "ok   variety-turtle: rational fractions, whole high-level curve, companion sides show/hide, problems show/hide, sentence translation, line errors, save/load/JSON",
);
