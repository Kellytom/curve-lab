// The vine desk in a real browser: controls redraw, formats/entry change, desk I/O works.
//
//   node app/scripts/check-vine.mjs
//
// The Astro server must be up on :4321. A page error or a failed assertion exits 1.

import { chromium } from "playwright-core";
import { gotoStable } from "./lib/navigate.mjs";

const EXE = process.env.CHROME_PATH || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const URL = process.env.VINE_URL || "http://127.0.0.1:4321/vine/";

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

const svgBox = () => page.locator("#vine-figure svg").getAttribute("viewBox");
const svgOuter = () => page.locator("#vine-figure svg").evaluate((el) => el.outerHTML);
const pathCount = () => page.locator("#vine-figure svg path").count();
const waitBox = (box) =>
  page.waitForFunction(
    (wanted) => document.querySelector("#vine-figure svg")?.getAttribute("viewBox") === wanted,
    box,
    { timeout: 10000 },
  );

await gotoStable(page, URL);
await page.evaluate(() => localStorage.clear());
await page.reload({ waitUntil: "domcontentloaded" });
await page.waitForSelector("#vine-figure svg", { timeout: 20000 });

check((await svgBox()) === "0 0 432 648", "the default is tall 432 × 648 pt");
const svgText = await svgOuter();
check(svgText.includes('stroke-width="2"'), "every ink group uses 2 pt lines");
check(/width="432pt" height="648pt"/.test(svgText), "the SVG states its physical size in points");
const colours = [...svgText.matchAll(/#[0-9a-f]{3,6}/gi)].map((m) => m[0].toLowerCase());
check(
  colours.every((c) => c === "#000" || c === "#ffffff"),
  "black and white only",
);
check((await pathCount()) === 3, "default has stem, branches and leaf outline paths");
check(
  /clear: no collisions/.test((await page.locator("#vine-status").textContent()) || ""),
  "the default is clear",
);
check(
  /2 pt lines/.test((await page.locator("#vine-state").textContent()) || ""),
  "the state box names 2 pt lines",
);

// the desk layout: figure left of the controls on a wide window
const fig = await page.locator(".vine-figure").boundingBox();
const form = await page.locator("#vine-form").boundingBox();
check(
  Boolean(fig && form && fig.x < form.x && fig.width > 300),
  "the figure holds the left, controls the right",
);

// theory controls: exact bifurcation, cusp path, chaos experiment and catastrophe switch
const readout = async (id) => (await page.locator(`#${id}`).textContent()) || "";
check(
  /λ = 1\/4/.test(await readout("vine-bif-readout")) &&
    /exact rational fixed points: 1\/2/.test(await readout("vine-bif-readout")),
  "the bifurcation readout starts at the exact rational merge λ = 1/4",
);
await page.selectOption("#vine-bif-lambda", "below");
check(
  /1\/4, 3\/4/.test(await readout("vine-bif-readout")),
  "choosing λ = 3/16 gives the exact rational branches 1/4 and 3/4",
);
await page.selectOption("#vine-bif-lambda", "above");
check(
  /no real fixed branch/.test(await readout("vine-bif-readout")),
  "above the threshold the bifurcation readout reports no real branch",
);
check(
  (await page.locator('[data-bif-preset="above"]').getAttribute("data-active")) === "true",
  "the chosen bifurcation preset is marked active",
);

check(/S-cliff/.test(await readout("vine-cusp-readout")), "the cusp path starts at the crossing cliff");
await page.selectOption("#vine-cusp-path", "glide");
check(
  /never crosses 0/.test(await readout("vine-cusp-readout")),
  "the glide cusp path reports no a = 0 crossing",
);
await page.selectOption("#vine-cusp-path", "swift");
check(
  /u = 1\/5/.test(await readout("vine-cusp-readout")),
  "the swift rational step reaches the cusp crossing at u = 1/5",
);

check(
  /grows to 0\.402/.test(await readout("vine-chaos-readout")) &&
    /sampled doubles/.test(await readout("vine-chaos-readout")),
  "the chaos experiment reports the exact separation growth and the labelled sampled attractor",
);
await page.selectOption("#vine-chaos-r", "calm");
check(
  /shrinks/.test(await readout("vine-chaos-readout")),
  "changing r to 2 reports the separation shrinking",
);
check(
  /0\.5000 … 0\.5000/.test(await readout("vine-chaos-readout")),
  "r = 2 collapses the sampled attractor window to the fixed point 1/2",
);

check(
  /CURL regime/.test(await readout("vine-cat-readout")),
  "the catastrophe readout starts in the curl regime",
);
const potentialBefore = await page.locator("#vine-cat-potential").innerHTML();
await page.selectOption("#vine-cat-preset", "branch");
check(
  /BRANCH regime/.test(await readout("vine-cat-readout")),
  "choosing the branch preset switches the regime to BRANCH",
);
check(
  (await page.locator('[data-cat-preset="branch"]').getAttribute("data-active")) === "true",
  "the chosen catastrophe preset is marked active",
);
check(
  (await page.locator("#vine-cat-potential").innerHTML()) !== potentialBefore,
  "the cusp potential figure redraws when the regime switches",
);
await page.selectOption("#vine-cat-preset", "curl");

// the Gaussian-rational Möbius warp changes the figure and stays clear
check((await page.locator("#vine-warp").inputValue()) === "none", "the default has no warp");
const plainPath = await page.locator("#vine-figure svg path").first().getAttribute("d");
await page.selectOption("#vine-warp", "gentle");
await page.waitForFunction(
  () => /Möbius p = 0 \+ 5000i/.test(document.querySelector("#vine-figure svg")?.textContent || ""),
  { timeout: 10000 },
);
await page.waitForFunction(
  () => /clear: no collisions/.test(document.querySelector("#vine-status")?.textContent || ""),
  { timeout: 10000 },
);
check(
  (await page.locator("#vine-figure svg path").first().getAttribute("d")) !== plainPath,
  "the warp changes the drawn vine",
);
check(
  /Gaussian rational warp/.test(await page.locator("#vine-figure svg").textContent()),
  "the warped figure names the complex-rational warp",
);
await page.selectOption("#vine-warp", "none");
await page.waitForFunction(
  () => !/Möbius/.test(document.querySelector("#vine-figure svg")?.textContent || ""),
  { timeout: 10000 },
);

// format and entry
await page.selectOption("#vine-format", "square");
await waitBox("0 0 540 540");
check(/width="540pt" height="540pt"/.test(await svgOuter()), "square is 540 × 540 pt");
await page.selectOption("#vine-entry", "left");
await page.waitForFunction(
  () => /from the left/.test(document.querySelector("#vine-figure svg")?.textContent || ""),
  { timeout: 10000 },
);
check(
  /from the left/.test(await page.locator("#vine-figure svg").textContent()),
  "left entry is named in the figure",
);
check((await svgBox()) === "0 0 540 540", "entry keeps the chosen rectangle");

// leaves off and construction dots on
const beforeLeaves = await pathCount();
await page.uncheck("#vine-leaves");
await page.waitForFunction(
  (n) => document.querySelectorAll("#vine-figure svg path").length === n,
  beforeLeaves - 1,
  { timeout: 10000 },
);
check((await pathCount()) === 2, "turning leaves off removes the outline path");
const berryCircles = await page.locator("#vine-figure svg circle").count();
check(berryCircles === 6, `the default has one berry circle per volute (${berryCircles})`);
await page.uncheck("#vine-berries");
await page.waitForFunction(() => document.querySelectorAll("#vine-figure svg circle").length === 0, {
  timeout: 10000,
});
check(
  (await page.locator("#vine-figure svg circle").count()) === 0,
  "turning berries off removes their circles",
);
await page.check("#vine-stations");
await page.waitForFunction(() => document.querySelectorAll("#vine-figure svg circle").length > 0, {
  timeout: 10000,
});
check((await page.locator("#vine-figure svg circle").count()) > 0, "construction dots appear when asked");

// reload: the desk remembers the settings
await page.selectOption("#vine-warp", "steady");
await page.waitForFunction(
  () => /Möbius p = 0 \+ 3000i/.test(document.querySelector("#vine-figure svg")?.textContent || ""),
  { timeout: 10000 },
);
await page.reload({ waitUntil: "domcontentloaded" });
await page.waitForSelector("#vine-figure svg", { timeout: 20000 });
await waitBox("0 0 540 540");
check((await page.locator("#vine-format").inputValue()) === "square", "format survives a reload");
check((await page.locator("#vine-entry").inputValue()) === "left", "entry survives a reload");
check(!(await page.locator("#vine-leaves").isChecked()), "leaves toggle survives a reload");
check(!(await page.locator("#vine-berries").isChecked()), "berries toggle survives a reload");
check(await page.locator("#vine-stations").isChecked(), "stations toggle survives a reload");
check((await page.locator("#vine-warp").inputValue()) === "steady", "warp preset survives a reload");
check(
  /Möbius p = 0 \+ 3000i/.test(await page.locator("#vine-figure svg").textContent()),
  "the restored warp is drawn",
);
check(
  /restored the desk/.test((await page.locator("#vine-load-status").textContent()) || ""),
  "the reload says it restored the desk",
);

// JSON text and load
await page.fill("#vine-name", "loaded-vine");
const sample = {
  format: "curve-lab.vine/1",
  name: "loaded-vine",
  view: { format: "wide", entry: "right" },
  options: {
    curlDetail: 1,
    curlShrink: [3, 4],
    curlScale: 95,
    leaves: true,
    berries: true,
    stations: false,
    warp: "bold",
  },
};
await page.setInputFiles("#vine-load-file", {
  name: "sample.vine.json",
  mimeType: "application/json",
  buffer: Buffer.from(JSON.stringify(sample)),
});
await waitBox("0 0 648 432");
check((await page.locator("#vine-format").inputValue()) === "wide", "loading a file sets the format");
check((await page.locator("#vine-entry").inputValue()) === "right", "loading a file sets the entry");
check((await page.locator("#vine-warp").inputValue()) === "bold", "loading a file sets the warp");
check((await page.locator("#vine-shrink").inputValue()) === "3/4", "loading a file sets the shrink");
check((await page.locator("#vine-curl").textContent()) === "95%", "loading a file sets the curl scale");
check(
  /loaded loaded-vine/.test((await page.locator("#vine-load-status").textContent()) || ""),
  "the load status names the curve",
);
check(
  /"format": "curve-lab\.vine\/1"/.test(await page.locator("#vine-json").inputValue()),
  "the JSON box names the file format",
);

// reset returns to the first vine
await page.click("#vine-reset");
await waitBox("0 0 432 648");
check((await page.locator("#vine-format").inputValue()) === "tall", "reset returns tall");
check((await page.locator("#vine-entry").inputValue()) === "bottom", "reset returns bottom");
check((await page.locator("#vine-warp").inputValue()) === "none", "reset turns the warp off");
check(await page.locator("#vine-berries").isChecked(), "reset turns berries back on");
check((await page.locator("#vine-name").inputValue()) === "vine-1", "reset returns the default name");
check(
  /clear: no collisions/.test((await page.locator("#vine-status").textContent()) || ""),
  "reset keeps the vine clear",
);

// Previous/Next deterministically cycles clear Halton variants with varied shapes
const baseVariantPath = await page.locator("#vine-figure svg path").first().getAttribute("d");
const baseVariantD = await page.locator("#vine-figure svg path").nth(1).getAttribute("d");
await page.click("#vine-variant-next");
await page.waitForFunction(
  () => /Halton iteration [1-9]/.test(document.querySelector("#vine-variant-readout")?.textContent || ""),
  { timeout: 10000 },
);
const nextVariantPath = await page.locator("#vine-figure svg path").first().getAttribute("d");
const nextVariantD = await page.locator("#vine-figure svg path").nth(1).getAttribute("d");
check(nextVariantPath !== baseVariantPath || nextVariantD !== baseVariantD, "Next changes the drawn vine");
check(
  /gallery \d+\/\d+/.test((await page.locator("#vine-variant-readout").textContent()) || ""),
  "the variant readout names its gallery position",
);
const stateText = (await page.locator("#vine-state").textContent()) || "";
const leafBerryMatch = /leaves (\d+) · berries (\d+)/.exec(stateText);
check(
  Boolean(leafBerryMatch) && leafBerryMatch[1] === leafBerryMatch[2] && Number(leafBerryMatch[1]) >= 6,
  `a cycled variant has matching leaf and berry counts (${stateText})`,
);
const berryCount = Number(leafBerryMatch?.[2] ?? 0);
check(
  /clear: no collisions/.test((await page.locator("#vine-status").textContent()) || ""),
  "a cycled variant is clear",
);
check(
  (await page.locator("#vine-figure svg circle").count()) === berryCount,
  "a cycled variant has one berry circle per volute",
);
check(
  /2 pt lines/.test(stateText) && /variant [1-9]/.test(stateText),
  "a cycled variant names its iteration",
);
const nextIteration = /Halton iteration (\d+)/.exec(
  (await page.locator("#vine-variant-readout").textContent()) || "",
)?.[1];
await page.reload({ waitUntil: "domcontentloaded" });
await page.waitForSelector("#vine-figure svg", { timeout: 20000 });
check(
  ((await page.locator("#vine-variant-readout").textContent()) || "").includes(
    `Halton iteration ${nextIteration}`,
  ),
  "the chosen variant iteration survives a reload",
);
check(
  (await page.locator("#vine-figure svg path").nth(1).getAttribute("d")) === nextVariantD,
  "the reloaded page redraws the same variant",
);
const afterReloadIteration = nextIteration;
await page.click("#vine-variant-prev");
await page.waitForFunction(
  (old) =>
    !new RegExp(`Halton iteration ${old}(\\s|$)`).test(
      document.querySelector("#vine-variant-readout")?.textContent || "",
    ),
  afterReloadIteration,
  { timeout: 10000 },
);
check(
  (await page.locator("#vine-figure svg path").nth(1).getAttribute("d")) === baseVariantD,
  "Previous returns to the original vine",
);

check(errors.length === 0, `no page error (${errors.join("; ")})`);
await browser.close();
if (failures.length) {
  console.error(`FAIL ${failures.length} check(s):`);
  for (const failure of failures) console.error(`  - ${failure}`);
  process.exit(1);
}
console.log("ok   vine desk: 2 pt black-and-white, tall/wide/square, bottom/left/right, desk I/O, reset");
