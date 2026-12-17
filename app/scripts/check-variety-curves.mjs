// The main-curves /variety-curves/ page in a real browser: each study is a
// 2 pt main curve with 1 pt formula-varied outlier sides, intersections are
// checked (avoided or flagged), and the nine method cards sit above the rule
// with plain standard images below.
//
//   node app/scripts/check-variety-curves.mjs
//
// The Astro server must be up on :4321. A page error or failed assertion exits 1.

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

const checkOutlierFigure = async (scope, label) => {
  const main = scope.locator('[data-role="main-curve"]');
  const sides = scope.locator('[data-role="outlier-curve"]');
  const mainCount = await main.count();
  const sideCount = await sides.count();
  check(mainCount >= 1, `${label}: at least one main curve`);
  check(sideCount >= mainCount * 2, `${label}: two outlier sides per main curve (${sideCount})`);
  check(
    await main.evaluateAll((els) => els.every((el) => el.getAttribute("stroke-width") === "2")),
    `${label}: main curves are 2 pt`,
  );
  check(
    await sides.evaluateAll((els) => els.every((el) => el.getAttribute("stroke-width") === "1")),
    `${label}: outlier sides are 1 pt`,
  );
  const figure = scope.locator('svg[data-role="outlier-figure"]');
  check((await figure.count()) === 1, `${label}: one labelled outlier figure`);
  const intersections = Number((await figure.getAttribute("data-intersections")) ?? "-1");
  const flagged = (await figure.getAttribute("data-flagged")) === "true";
  check(intersections >= 0, `${label}: intersection count is recorded`);
  check(flagged === intersections > 0, `${label}: flag state matches intersection count`);
  const flagDots = await scope.locator('[data-role="intersection"]').count();
  check(flagDots === intersections, `${label}: red markers equal flagged intersections (${flagDots})`);
  check(
    ((await scope.locator('svg[data-role="outlier-figure"] text').last().textContent()) ?? "").includes(
      "main curve 2 pt",
    ),
    `${label}: figure note states the line-weight rule`,
  );
};

await checkOutlierFigure(page.locator("#variety-figure"), "main selected study");
check(
  /^study-variety-/.test((await page.locator("#variety-figure").getAttribute("data-study-uid")) ?? ""),
  "the main figure carries its loose Study row uid",
);
check(
  (await page
    .locator(
      '#variety-figure [data-role="vine-arcs"], #variety-figure [data-role="smooth-bezier"], #variety-figure [data-role="study-vine"], #variety-figure [data-role="clean-vine"]',
    )
    .count()) === 0,
  "no vine drawing remains in the main figure",
);

const sectionOrder = await page.evaluate(() => {
  const studies = document.querySelector(".variety-studies");
  const rule = document.querySelector(".variety-bottom-rule");
  const standard = document.querySelector(".variety-standard");
  if (!studies || !rule || !standard) return null;
  return {
    studiesBeforeRule: Boolean(studies.compareDocumentPosition(rule) & Node.DOCUMENT_POSITION_FOLLOWING),
    ruleBeforeStandard: Boolean(rule.compareDocumentPosition(standard) & Node.DOCUMENT_POSITION_FOLLOWING),
  };
});
check(sectionOrder?.studiesBeforeRule === true, "the variety studies section sits above the horizontal line");
check(sectionOrder?.ruleBeforeStandard === true, "the standard method images sit below the horizontal line");

const studyCards = page.locator(".variety-study-card");
check((await studyCards.count()) === 9, "nine method studies with outlier sides are above the line");
for (let i = 0; i < (await studyCards.count()); i++) {
  const card = studyCards.nth(i);
  check(
    /^study-variety-/.test((await card.getAttribute("data-study-uid")) ?? ""),
    `study card ${i + 1} carries its loose Study row uid`,
  );
  await checkOutlierFigure(card, `study card ${i + 1}`);
  const hasGeometry = (await card.locator("svg path").count()) > 0;
  const text = (await card.textContent()) ?? "";
  check(hasGeometry, `study card ${i + 1} draws geometry`);
  check(/(profile|bifurcation|catastrophe|chaos)/.test(text), `study card ${i + 1} names its family`);
}

const standardCards = page.locator(".variety-standard-card");
check((await standardCards.count()) === 9, "nine standard method images are copied below the line");
for (let i = 0; i < (await standardCards.count()); i++) {
  const card = standardCards.nth(i);
  const hasSvg = (await card.locator("svg").count()) === 1;
  const hasGeometry = (await card.locator("svg path, svg circle").count()) > 0;
  const text = (await card.textContent()) ?? "";
  check(hasSvg && hasGeometry, `standard study ${i + 1} below the line is a clean figure`);
  check(/(profile|bifurcation|catastrophe|chaos)/.test(text), `standard study ${i + 1} names its family`);
}

const methodOptions = await page
  .locator("#variety-method option")
  .evaluateAll((els) => els.map((el) => el.value));
check(methodOptions.length === 9, `main method selector offers nine studies (${methodOptions.length})`);
for (const id of methodOptions) {
  await page.selectOption("#variety-method", id);
  await page.waitForFunction(
    (methodId) => document.querySelector("#variety-figure")?.getAttribute("data-method") === methodId,
    id,
    { timeout: 10000 },
  );
  await checkOutlierFigure(page.locator("#variety-figure"), `selected ${id}`);
  check(
    /^study-variety-/.test((await page.locator("#variety-figure").getAttribute("data-study-uid")) ?? ""),
    `${id} carries its loose Study row uid`,
  );
  const formula = ((await page.locator("#variety-formula").textContent()) ?? "").trim();
  const readout = ((await page.locator("#variety-readout").textContent()) ?? "").trim();
  check(formula.length > 5, `${id} shows its formula`);
  check(readout.length > 5, `${id} shows its readout`);
  check(
    readout.includes("main curve 2 pt") && readout.includes("outlier sides 1 pt"),
    `${id} readout states the outlier rule`,
  );
}

for (const error of errors) failures.push(error);
await browser.close();
if (failures.length) {
  console.error(failures.map((f) => `FAIL - ${f}`).join("\n"));
  process.exit(1);
}
console.log(
  "ok   variety-curves: main curves 2 pt, formula outlier sides 1 pt, intersections checked, nine cards + standards",
);
