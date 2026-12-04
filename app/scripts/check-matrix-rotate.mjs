// The /matrix-rotate/ figure in a real browser: two triangles, labelled to ±100, and the
// arithmetic below them. Run `node app/scripts/check-matrix-rotate.mjs` with Astro on :4321.
//
// A page error or a failed assertion exits 1.

import { chromium } from "playwright-core";
import { gotoStable } from "./lib/navigate.mjs";

const EXE = process.env.CHROME_PATH || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const URL = process.env.MATRIX_ROTATE_URL || "http://127.0.0.1:4321/matrix-rotate/";

const browser = await chromium.launch({ executablePath: EXE });
const page = await browser.newPage({ viewport: { width: 1536, height: 1100 } });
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

const found = await page.evaluate(() => {
  const points = (id) =>
    (document.querySelector(id)?.getAttribute("data-points") || "")
      .trim()
      .split(/\s+/)
      .filter(Boolean);
  const texts = [...document.querySelectorAll("#mr-plot text")].map((node) => ({
    text: node.textContent.trim(),
    axis: node.getAttribute("data-axis"),
    x: node.getBoundingClientRect().x,
    y: node.getBoundingClientRect().y,
  }));
  const body = document.body.innerText;
  return {
    a: points("#mr-triangle-a"),
    b: points("#mr-triangle-b"),
    texts,
    body,
    matrix: document.querySelector(".mr-matrix")?.textContent.replace(/\s+/g, " ").trim(),
    iform: document.querySelector(".mr-iform")?.textContent.trim(),
  };
});

const near = (point, [x, y]) => {
  const [px, py] = point.split(",").map(Number);
  return px === x && py === y;
};

check(found.a.length === 3, `the first triangle has ${found.a.length} vertices, not 3`);
check(found.b.length === 3, `the image has ${found.b.length} vertices, not 3`);
check(
  found.a.every((p, i) => near(p, [[6, 0], [12, 0], [9, 4]][i])),
  "the first triangle is not (6,0), (12,0), (9,4) in screen order",
);
check(
  found.b.every((p, i) => near(p, [[18, 24], [36, 48], [11, 48]][i])),
  "the image is not (18,24), (36,48), (11,48)",
);

for (const label of ["(6, 0)", "(12, 0)", "(9, 4)", "(18, 24)", "(36, 48)", "(11, 48)"]) {
  check(found.texts.some((one) => one.text === label), `no vertex label ${label}`);
}
check(found.texts.some((one) => one.text === "-100"), "no -100 tick");
check(found.texts.some((one) => one.text === "100"), "no 100 tick");

// y is positive up: the +100 tick must sit above the -100 tick on the screen
const high = found.texts.find((one) => one.text === "100" && one.axis === "y");
const low = found.texts.find((one) => one.text === "-100" && one.axis === "y");
check(high && low && high.y < low.y, "the +100 tick is not above the -100 tick");

check(/the triangle ×1/.test(found.body), "the legend does not name the triangle");
check(/five times the size/.test(found.body), "the legend does not name the size");
check(/3 \+ 4/.test(found.iform || ""), "the multiplier is not written in i form");
check(/−4/.test(found.matrix || "") && /3/.test(found.matrix || ""), "the matrix block is wrong");
check(/25/.test(found.body), "the determinant 25 is not printed");
check(/4\/3/.test(found.body), "the exact turn tan 4/3 is not printed");
check(/3I \+ 4J/.test(found.body), "the matrix is not written as 3I + 4J");
check(!/53\.\d+/.test(found.body), "a rounded decimal angle appeared");
check(errors.length === 0, `page errors: ${errors.slice(0, 3).join(" | ")}`);

await browser.close();

if (failures.length) {
  console.error(failures.map((line) => `FAIL ${line}`).join("\n"));
  process.exit(1);
}
console.log("ok matrix-rotate — two triangles, axes to ±100, y up, the i form and the matrix");
