// The variety-turtle page in a real browser: sentence translation, numbered
// script editing, redraw, show/hide side curves, error display, gallery load and
// save/load-as-new-dropdown through the database API.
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
  "turtle-markers",
  "turtle-problems",
  "turtle-variety-fit",
  "turtle-variety-fit-path",
]) {
  check((await page.locator(`#turtle-figure [data-role="${role}"]`).count()) >= 1, `${role} is drawn`);
}
check(
  (await page.locator('#turtle-figure [data-role="turtle-lead-in-flourish"]').count()) === 0 &&
    (await page.locator('#turtle-figure [data-role="turtle-end-flourish"]').count()) === 0,
  "the two serif tails at the beginning and end are gone",
);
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
check(problemCount === 0, `the worked example has no problem markers (${problemCount})`);
check(
  await page.locator("#turtle-toggle-problems").isHidden(),
  "the problems button is hidden when there are none",
);
check(
  ((await page.locator("#turtle-readout").textContent()) ?? "").includes("crossing"),
  "companion crossings are still counted in the readout",
);

// Gallery: 47 cards in four groups, formulas below every curve, colored branches,
// 0023 family variations, edit copies 0024–0044; loading one redraws the desk.
check((await page.locator(".turtle-gallery-card").count()) === 47, "the gallery has forty-seven cards");
check(
  (await page.locator(".turtle-gallery-family").count()) === 4,
  "the gallery has reference, family 1, family 2 and edit-copy groups",
);
check(
  (await page.locator('.turtle-gallery-family[data-family="family-1"] .turtle-gallery-card').count()) ===
    21 &&
    (await page.locator('.turtle-gallery-family[data-family="family-2"] .turtle-gallery-card').count()) ===
      4 &&
    (await page.locator('.turtle-gallery-family[data-family="edits"] .turtle-gallery-card').count()) === 21,
  "family 1 has 21 cards, family 2 has 4 and the edit copies have 21",
);
check(
  (await page.locator(".turtle-gallery-card .turtle-gallery-figure svg").count()) === 47 &&
    (await page.locator(".turtle-gallery-card .turtle-gallery-formula").count()) === 47,
  "every gallery card draws its curve and prints its fitted formula",
);
check(
  (
    (await page
      .locator('.turtle-gallery-family[data-family="family-1"] .turtle-gallery-family-description')
      .textContent()) ?? ""
  ).includes("grey variety"),
  "family 1 describes the grey variety curves once for the whole family",
);
check(
  (await page
    .locator(
      '.turtle-gallery-card[data-gallery-uid="study-variety-turtle-0002"] [data-role="turtle-variety-fit"]',
    )
    .count()) === 1 &&
    (await page
      .locator(
        '.turtle-gallery-card[data-gallery-uid="study-variety-turtle-0002"] [data-role="turtle-main-path"]',
      )
      .count()) === 0 &&
    (await page
      .locator(
        '.turtle-gallery-card[data-gallery-uid="study-variety-turtle-0002"] [data-role="turtle-companions"]',
      )
      .count()) === 0,
  "family 1 cards show only the grey variety curve",
);
check(
  (await page
    .locator(
      '.turtle-gallery-card[data-gallery-uid="study-variety-turtle-0023"] [data-role="turtle-variety-fit"]',
    )
    .count()) === 1 &&
    (await page
      .locator(
        '.turtle-gallery-card[data-gallery-uid="study-variety-turtle-0023"] [data-role="turtle-main-path"]',
      )
      .count()) === 1 &&
    (await page
      .locator(
        '.turtle-gallery-card[data-gallery-uid="study-variety-turtle-0023"] [data-role="turtle-companions"]',
      )
      .count()) === 0,
  "family 2 cards show the variety curve and complementary turtle curve",
);
check(
  (await page
    .locator(
      '.turtle-gallery-card[data-gallery-uid="study-variety-turtle-0024"] [data-role="turtle-main-path"]',
    )
    .count()) === 1 &&
    (await page
      .locator(
        '.turtle-gallery-card[data-gallery-uid="study-variety-turtle-0024"] [data-role="turtle-variety-fit"]',
      )
      .count()) === 1 &&
    (await page
      .locator(
        '.turtle-gallery-card[data-gallery-uid="study-variety-turtle-0024"] [data-role="turtle-companions"]',
      )
      .count()) === 1 &&
    (await page
      .locator(
        '.turtle-gallery-card[data-gallery-uid="study-variety-turtle-0024"] [data-role="turtle-branch-path"]',
      )
      .count()) >= 1,
  "edit copy 0024 preserves the full original view with branches, grey fit and companion sides",
);
const branchColors = async (uid) =>
  page
    .locator(`.turtle-gallery-card[data-gallery-uid="${uid}"] [data-role="turtle-branch-path"]`)
    .evaluateAll((paths) => paths.map((path) => path.getAttribute("stroke")));
const forkColors = await branchColors("study-variety-turtle-0029");
check(
  new Set(forkColors).size === 2 && forkColors.includes("#8ab8d9") && forkColors.includes("#e7a977"),
  "the binary fork uses two complementary pastel colors",
);
const multiColors = await branchColors("study-variety-turtle-0035");
check(new Set(multiColors).size >= 3, "three or more branch directions use the pastel palette");
check(
  (await page.locator('.turtle-gallery-card[data-gallery-uid="study-variety-turtle-0024"]').count()) === 1 &&
    (await page.locator('.turtle-gallery-card[data-gallery-uid="study-variety-turtle-0044"]').count()) === 1,
  "edit copies 0024 and 0044 are at the end of the gallery",
);
const formula23 = page.locator(
  '.turtle-gallery-card[data-gallery-uid="study-variety-turtle-0023"] .turtle-gallery-formula',
);
const formula23Text = (await formula23.textContent()) ?? "";
const formula23Box = await formula23.boundingBox();
const figure23Box = await page
  .locator('.turtle-gallery-card[data-gallery-uid="study-variety-turtle-0023"] .turtle-gallery-figure svg')
  .boundingBox();
check(
  formula23Text.includes("Q(r) = 12 − 7r + 7r²") &&
    formula23Text.includes("x = 24τ²/Q(τ)") &&
    formula23Text.includes("x = [24 − 14t + 50t²]/Q(t)"),
  "card 0023 prints the simplified integer convexity-rule formula",
);
check(
  Boolean(formula23Box && figure23Box && formula23Box.y >= figure23Box.y + figure23Box.height - 1),
  "card 0023 formula sits in text below its curve",
);
const params23Text =
  (await page
    .locator('.turtle-gallery-card[data-gallery-uid="study-variety-turtle-0023"] .turtle-gallery-params')
    .textContent()) ?? "";
check(
  params23Text.includes("wall = 0.3333") &&
    params23Text.includes("u1 = 0.4") &&
    params23Text.includes("u2 = 0.4") &&
    params23Text.includes("convex-cliff"),
  "card 0023 lists the fitted convex-cliff parameters below its curve",
);
check(
  (await page.locator("#cusp-geometry .turtle-cusp-figure img").count()) === 3,
  "the variety-turtle page shows the three cusp geometry figures",
);
const cuspImageState = await page
  .locator("#cusp-geometry .turtle-cusp-figure img")
  .evaluateAll((imgs) => imgs.map((img) => ({ ok: img.complete && img.naturalWidth > 0, src: img.getAttribute("src") })));
check(cuspImageState.every((img) => img.ok), "every cusp figure image loads");
const cuspSvgTexts = await Promise.all(
  cuspImageState.map((img) => page.evaluate((src) => fetch(src).then((response) => response.text()), img.src)),
);
check(
  cuspSvgTexts.every((svg) => !/<line\b|<polyline\b|d="[^"]*\bL\d/.test(svg)),
  "cusp SVG figures use cubic Béziers, never line-segment paths",
);
check(
  (await page.locator('.turtle-gallery-card[data-gallery-uid="study-variety-turtle-0023b"]').count()) === 1 &&
    (await page.locator('.turtle-gallery-card[data-gallery-uid="study-variety-turtle-0023c"]').count()) ===
      1 &&
    (await page.locator('.turtle-gallery-card[data-gallery-uid="study-variety-turtle-0023d"]').count()) === 1,
  "family 2 adds variations 0023b, 0023c and 0023d of 0023",
);
await page.locator('.turtle-gallery-load[data-gallery-uid="study-variety-turtle-0007"]').click();
await page.waitForFunction(
  () => document.querySelector("#turtle-script")?.value?.includes("fork levels 4"),
  undefined,
  { timeout: 10000 },
);
check(
  (await page.locator('#turtle-figure [data-role="turtle-branch-path"]').count()) >= 2,
  "loading a fork archetype draws colored branch traces in the main figure",
);
check(
  ((await page.locator("#turtle-message").textContent()) ?? "").includes("loaded archetype 0007"),
  "the gallery load button names the loaded archetype",
);
await page.click("#turtle-reset");
await page.waitForFunction(
  () => document.querySelector("#turtle-script")?.value?.includes("forward 5 E"),
  undefined,
  { timeout: 10000 },
);
check(
  (await page.locator('#turtle-figure [data-role="turtle-branch-path"]').count()) === 0,
  "reset restores the branch-free worked example",
);
await page.locator('.turtle-gallery-load[data-gallery-uid="study-variety-turtle-0023"]').click();
await page.waitForFunction(
  () => document.querySelector("#turtle-fit-formula")?.textContent?.includes("Q(r) = 12 − 7r + 7r²"),
  undefined,
  { timeout: 10000 },
);
check(
  ((await page.locator("#turtle-fit-explain").textContent()) ?? "").includes("convexity rule"),
  "loading 0023 puts its simplified convex-cliff formula and explanation below the main curve",
);
await page.click("#turtle-reset");
await page.waitForFunction(
  () => document.querySelector("#turtle-script")?.value?.includes("forward 5 E"),
  undefined,
  { timeout: 10000 },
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

check(await page.locator("#turtle-problems-panel").isHidden(), "the problems panel stays hidden");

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
  () => document.querySelector("#turtle-script")?.value?.split("\n")[1] === "forward 6 E",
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
  "begin/forward 5 units E, arc up to 80 degrees 5 units, continue shallow curve left 10 units for s curve, continue 10 units shallow curve right, arc right to 0 degrees 10 units, sharp drop S 5 units, continue shallow curve to around 280 degrees left 20 units, end with left arc to 0 degrees",
);
await page.click("#turtle-translate");
await page.waitForFunction(
  () => document.querySelector("#turtle-script")?.value?.includes("arc left to 80° radius 5"),
  undefined,
  { timeout: 10000 },
);
check(
  ((await page.locator("#turtle-translate-status").textContent()) ?? "").includes("turtle-tables/1"),
  "the translation names its table version",
);
const translated = await page.inputValue("#turtle-script");
check(
  translated.includes("curve left by 15° radius 10"),
  "the sentence translation uses the resolved 15° shallow default on the lattice",
);
check(
  translated.includes("arc left to 0° on x-axis"),
  "the sentence translation closes explicitly on x-axis",
);

// Edit the numbered script and see the path redraw
const mainBefore = await page.locator('#turtle-figure [data-role="turtle-main-path"]').getAttribute("d");
const edited = translated.replace("arc left to 80° radius 5", "arc left to 80° radius 25");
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

// Reset restores the 5/10/20 example; lattice button scales it ×5 again
await page.click("#turtle-reset");
await page.waitForSelector("#turtle-figure svg", { timeout: 10000 });
check(
  (await page.inputValue("#turtle-script")).includes("arc left to 80° radius 5"),
  "reset restores the 5/10/20 example script",
);
await page.click("#turtle-lattice");
await page.waitForFunction(
  () => document.querySelector("#turtle-script")?.value?.includes("forward 25 E"),
  undefined,
  { timeout: 10000 },
);
check(
  (await page.inputValue("#turtle-script")).includes("forward 25 E"),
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
  check(api?.companions?.problems?.length === 0, "the saved JSON carries no problem entries for crossings");
  check(
    (await page.locator(`#turtle-saved option[value="${uid}"]`).count()) === 1 &&
      (await page.inputValue("#turtle-saved")) === uid,
    "a saved curve is in the dropdown and selected",
  );
  // Modify it and save again: the new record gets a new uid and both stay in the dropdown.
  const copyName = `${recordName} copy`;
  await page.fill("#turtle-name", copyName);
  const modifiedScript = "begin\nforward 5 E\narc left to 80° radius 5\narc left to 0° on x-axis\nend";
  await page.fill("#turtle-script", modifiedScript);
  await page.click("#turtle-save");
  await page.waitForFunction(
    (name) => {
      const text = document.querySelector("#turtle-message")?.textContent ?? "";
      return text.includes(`saved study-variety-turtle-`) && text.includes(name);
    },
    copyName,
    { timeout: 10000 },
  );
  const secondMessage = (await page.locator("#turtle-message").textContent()) ?? "";
  const secondMatch = /saved (study-variety-turtle-[0-9]+)/.exec(secondMessage);
  const secondUid = secondMatch?.[1] ?? "";
  check(Boolean(secondUid) && secondUid !== uid, "modifying a saved curve and saving makes a second record");
  check(
    Boolean(secondUid) &&
      (await page.locator(`#turtle-saved option[value="${uid}"]`).count()) === 1 &&
      (await page.locator(`#turtle-saved option[value="${secondUid}"]`).count()) === 1,
    "both saved curves are in the dropdown so either can be modified again",
  );
  await page.selectOption("#turtle-saved", uid);
  await page.waitForFunction(
    (want) => document.querySelector("#turtle-script")?.value?.includes(want),
    "forward 25 E",
    { timeout: 10000 },
  );
  check(true, "choosing a saved curve in the dropdown loads its script for editing");
  for (const recordUid of [uid, secondUid].filter(Boolean)) {
    await page.evaluate(async (value) => {
      await fetch(`/api/turtle-curves/?uid=${encodeURIComponent(value)}`, { method: "DELETE" });
    }, recordUid);
  }
}

for (const error of errors) failures.push(error);
await browser.close();
if (failures.length) {
  console.error(failures.map((failure) => `FAIL - ${failure}`).join("\n"));
  process.exit(1);
}
console.log(
  "ok   variety-turtle: rational fractions, whole high-level curve, no serif tails, crossings not problems, 5/10 lattice example, 47-card family gallery with colored branches, copies 0024-0044, 0023 variations and simplified formula below curves, sentence translation, line errors, saved-curve dropdown/copy/JSON",
);
