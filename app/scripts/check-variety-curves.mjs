// The variety-curves desk in a real browser: pastel circular arcs following an
// invisible cubic guide, arc centres and angles marked, and every dropdown
// redraws the figure.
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
check((await guide.count()) === 1, "the fitted cubic guide exists");
check((await guide.getAttribute("stroke")) === "none", "the cubic guide is invisible");

const arcDs = (role) =>
  page
    .locator(`#variety-figure [data-role="${role}"] path`)
    .evaluateAll((els) => els.map((el) => el.getAttribute("d") || "").join("|"));
const mainPaths = page.locator('#variety-figure [data-role="vine-arcs"] path');
const branchPaths = page.locator('#variety-figure [data-role="branch-arcs"] path');
const mainCount = await mainPaths.count();
const branchCount = await branchPaths.count();
check(mainCount >= 30 && mainCount <= 48, `main stem has the increased arc count (${mainCount})`);
check(branchCount > 0, "branches have pastel arc paths");
check(
  await mainPaths.evaluateAll((els) =>
    els.every(
      (el) =>
        / A[0-9.]+ [0-9.]+ 0 [01] [01] /.test(el.getAttribute("d") || "") &&
        !/ C/.test(el.getAttribute("d") || ""),
    ),
  ),
  "every main arc uses circular arc commands only",
);
check(
  await branchPaths.evaluateAll((els) =>
    els.every(
      (el) =>
        / A[0-9.]+ [0-9.]+ 0 [01] [01] /.test(el.getAttribute("d") || "") &&
        !/ C/.test(el.getAttribute("d") || ""),
    ),
  ),
  "every branch arc uses circular arc commands only",
);
const arcGroups = page.locator('#variety-figure [data-role="arc"]');
const arcTotal = mainCount + branchCount;
check((await arcGroups.count()) === arcTotal, "one arc group per visible arc");
check(
  (await page.locator("#variety-figure svg title").count()) >= arcTotal,
  "each arc has a centre/angle title",
);
const labels = await page
  .locator("#variety-figure svg text")
  .evaluateAll((els) => els.map((el) => el.textContent || "").filter((t) => t.includes("°")));
check(labels.length >= arcTotal, "each arc has an angle label in degrees");
check(
  await page.evaluate(() => {
    const svg = document.querySelector("#variety-figure svg")?.getBoundingClientRect();
    if (!svg) return false;
    const els = [...document.querySelectorAll('#variety-figure [data-role="arc"] path')];
    return els.every((el) => {
      const r = el.getBoundingClientRect();
      return (
        r.width > 0 &&
        r.height > 0 &&
        r.left >= svg.left - 2 &&
        r.top >= svg.top - 2 &&
        r.right <= svg.right + 2 &&
        r.bottom <= svg.bottom + 2
      );
    });
  }),
  "all visible arc paths stay inside the figure box",
);
const colours = await page
  .locator('#variety-figure [data-role="arc"] path')
  .evaluateAll((els) => new Set(els.map((el) => el.getAttribute("stroke"))).size);
check(colours >= 6, `pastel palette is used (${colours} colours)`);

const smoothGroup = page.locator('#variety-figure [data-role="smooth-bezier"]');
const smoothMain = page.locator('#variety-figure [data-role="smooth-main"]');
const smoothBranches = page.locator('#variety-figure [data-role="smooth-branches"]');
check((await smoothGroup.count()) === 1, "the second smooth cubic Bézier chain exists");
check(
  (await smoothMain.count()) === 1 && (await smoothBranches.count()) === 1,
  "both smooth main and branch chains exist",
);
const smoothStroke = await smoothGroup.getAttribute("stroke");
check(smoothStroke === "#274690", "the smooth cubic chain uses its distinct dark-blue colour");
const smoothPull = (role) => page.locator(`#variety-figure [data-role="${role}"]`).getAttribute("d");
const smoothMainD = (await smoothPull("smooth-main")) ?? "";
const smoothBranchD = (await smoothPull("smooth-branches")) ?? "";
check(
  / C[0-9.]+ [0-9.]+ [0-9.]+ [0-9.]+ [0-9.]+ [0-9.]+/.test(smoothMainD),
  "smooth main chain uses cubic Bézier commands",
);
check(!/ A/.test(smoothMainD), "smooth main chain uses no arc commands");
check(
  / C[0-9.]+ [0-9.]+ [0-9.]+ [0-9.]+ [0-9.]+ [0-9.]+/.test(smoothBranchD),
  "smooth branches use cubic Bézier commands",
);
check(
  ((await page.locator("#variety-status").textContent()) ?? "").includes(
    "smooth cubic Bézier spans fitted to the arcs",
  ),
  "the status readout names the smooth cubic chain",
);
check(
  (await page.locator('#variety-figure [data-role="frame"]').count()) === 1,
  "the frame rectangle is drawn",
);
check(
  (await page.locator('#variety-figure [data-role="leaves"]').getAttribute("data-leaf-count")) === "5",
  "each branch has a leaf decoration",
);
check(
  (await page.locator("#variety-reproduction-figure svg").count()) === 1 &&
    (await page.locator('#variety-reproduction-figure [data-role="arc"]').count()) === arcTotal,
  "the bottom educational figure reproduces the whole annotated SVG",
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
check((await studyCards.count()) === 10, "ten method studies are shown above the line");
for (let i = 0; i < (await studyCards.count()); i++) {
  const card = studyCards.nth(i);
  const id = (await card.getAttribute("data-study-id")) ?? "";
  const hasSvg = (await card.locator("svg").count()) === 1;
  const hasAngles = (await card.locator('[data-role="arc"]').count()) > 0;
  const hasGeometry = (await card.locator("svg path, svg circle").count()) > 0;
  const hasVine = (await card.locator('[data-role="study-vine"], [data-role="clean-vine"]').count()) > 0;
  const hasLeaves = (await card.locator('[data-role="leaves"]').count()) > 0;
  const text = (await card.textContent()) ?? "";
  check(
    hasSvg && hasGeometry && !hasAngles && hasVine && hasLeaves,
    `study ${i + 1} above the line is a clean vine figure`,
  );
  check(/(profile|bifurcation|catastrophe|chaos|shape)/.test(text), `study ${i + 1} names its family`);
  if (id !== "method-profile") {
    const guides = card.locator('path[data-role="guide"]');
    const guideCount = await guides.count();
    const hidden = await guides.evaluateAll((els) => els.every((el) => el.getAttribute("stroke") === "none"));
    check(guideCount >= 1 && hidden, `study ${i + 1} keeps its base curve as a hidden guide underneath`);
  }
}

const standardCards = page.locator(".variety-standard-card");
check((await standardCards.count()) === 10, "ten standard method images are copied below the line");
for (let i = 0; i < (await standardCards.count()); i++) {
  const card = standardCards.nth(i);
  const hasSvg = (await card.locator("svg").count()) === 1;
  const hasGeometry = (await card.locator("svg path, svg circle").count()) > 0;
  const hasAngles = (await card.locator('[data-role="arc"]').count()) > 0;
  const text = (await card.textContent()) ?? "";
  check(
    hasSvg && hasGeometry && !hasAngles,
    `standard study ${i + 1} below the line is a clean method figure`,
  );
  check(
    /(profile|bifurcation|catastrophe|chaos|shape)/.test(text),
    `standard study ${i + 1} names its family`,
  );
}
check(
  ((await page.locator("#variety-status").textContent()) ?? "").includes("frame x [-30, 630]"),
  "the status readout names the frame limits",
);

const statusBefore = (await page.locator("#variety-status").textContent()) ?? "";
check(/circle arcs/.test(statusBefore), "the status readout names the circle arcs");
check(
  /within-2-percent/.test((await page.locator("#variety-status").getAttribute("data-fit")) ?? ""),
  "the default fit is within 2%",
);

const mainBefore = await arcDs("vine-arcs");
const branchBefore = await arcDs("branch-arcs");
for (const [id, value] of [
  ["#variety-rise", "1500"],
  ["#variety-crest", "4"],
  ["#variety-fall", "-1600"],
  ["#variety-recovery", "800"],
]) {
  await page.selectOption(id, value);
  await page.waitForFunction(
    ({ old }) => {
      const ds = [...document.querySelectorAll('#variety-figure [data-role="vine-arcs"] path')]
        .map((el) => el.getAttribute("d") || "")
        .join("|");
      return ds !== old;
    },
    { old: mainBefore },
    { timeout: 10000 },
  );
  check((await arcDs("vine-arcs")) !== mainBefore, `${id} redraws the visible arc vine`);
  check((await arcDs("branch-arcs")) !== branchBefore, `${id} redraws the visible arc branches`);
}
check(((await smoothPull("smooth-main")) ?? "") !== smoothMainD, "controls redraw the smooth cubic chain");
check(
  ((await smoothPull("smooth-branches")) ?? "") !== smoothBranchD,
  "controls redraw the smooth branch chain",
);

const branchBeforeFrame = await arcDs("branch-arcs");
await page.locator("#variety-frame-top").evaluate((el) => {
  el.value = "350";
  el.dispatchEvent(new Event("input", { bubbles: true }));
});
await page.waitForFunction(
  (old) => {
    const ds = [...document.querySelectorAll('#variety-figure [data-role="branch-arcs"] path')]
      .map((el) => el.getAttribute("d") || "")
      .join("|");
    return ds !== old;
  },
  branchBeforeFrame,
  { timeout: 10000 },
);
check(
  ((await page.locator("#variety-status").textContent()) ?? "").includes("frame x [-30, 630] z [0, 350]"),
  "moving the frame slider updates the frame limits and branches",
);

await page.click("#variety-reset");
await page.waitForFunction(
  (old) => {
    const ds = [...document.querySelectorAll('#variety-figure [data-role="vine-arcs"] path')]
      .map((el) => el.getAttribute("d") || "")
      .join("|");
    return ds === old;
  },
  mainBefore,
  { timeout: 10000 },
);
check(
  ((await page.locator("#variety-status").textContent()) ?? "").startsWith(
    "rise 1200 · crest weight 8 · fall -1200",
  ),
  "reset restores the default curve",
);

const methodOptions = await page
  .locator("#variety-method option")
  .evaluateAll((els) => els.map((el) => el.value));
const methodIds = methodOptions.filter((value) => value.startsWith("method-"));
check(methodIds.length === 10, `method-family selector offers all ten studies (${methodIds.length})`);
for (const id of methodIds) {
  await page.selectOption("#variety-method", id);
  await page.waitForFunction(
    (methodId) => document.querySelector("#variety-figure")?.getAttribute("data-method") === methodId,
    id,
    { timeout: 10000 },
  );
  check((await page.locator("#variety-figure svg").count()) === 1, `${id} draws one main clean figure`);
  check(
    (await page.locator('#variety-figure [data-role="arc"]').count()) === 0,
    `${id} main figure is clean (no pastel arcs or angle labels)`,
  );
  check(
    (await page.locator("#variety-figure path, #variety-figure circle").count()) > 0,
    `${id} main figure draws geometry`,
  );
  const formula = ((await page.locator("#variety-formula").textContent()) ?? "").trim();
  const readout = ((await page.locator("#variety-readout").textContent()) ?? "").trim();
  check(formula.length > 5, `${id} shows its formula`);
  check(readout.length > 5, `${id} shows its readout`);
  check(await page.locator("#variety-method-info").isVisible(), `${id} shows the formula/readout panel`);
}
await page.selectOption("#variety-method", "method-shapes");
await page.waitForFunction(
  () => document.querySelector("#variety-figure")?.getAttribute("data-method") === "method-shapes",
  undefined,
  { timeout: 10000 },
);
await page.click("#variety-reset");
await page.waitForFunction(
  () => document.querySelector("#variety-figure")?.getAttribute("data-method") === "desk",
  undefined,
  { timeout: 10000 },
);
check(
  (await page.locator('#variety-figure [data-role="arc"]').count()) > 0,
  "reset returns from a method study to the annotated desk curve",
);
check(
  await page.locator("#variety-method-info").isHidden(),
  "the method formula/readout panel hides again for the desk curve",
);

for (const error of errors) failures.push(error);
await browser.close();
if (failures.length) {
  console.error(failures.map((f) => `FAIL - ${f}`).join("\n"));
  process.exit(1);
}
console.log(
  "ok   variety-curves: pastel arcs, smooth cubic chain, centres/angles, frame sliders and all controls redraw",
);
