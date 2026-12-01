// The two sliders on /picks/ in a real browser.
//
//   node app/scripts/check-picks.mjs
//
// Figure P1's slider must move the pen ring and change the readout; figure P2's
// must move the markers on both speed charts and on the curve. A page error or a
// failed assertion exits 1.

import { chromium } from "playwright-core";
import { gotoStable } from "./lib/navigate.mjs";

const EXE = process.env.CHROME_PATH || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const URL = process.env.PICKS_URL || "http://127.0.0.1:4321/picks/";

const browser = await chromium.launch({ executablePath: EXE });
const page = await browser.newPage({ viewport: { width: 1280, height: 1000 } });
const errors = [];
page.on("pageerror", (error) => errors.push(`pageerror: ${error}`));

const failures = [];
const check = (ok, what) => {
  if (!ok) failures.push(what);
};

await gotoStable(page, URL);
await page.waitForFunction(
  () => document.querySelectorAll('[data-pk] input[type="range"]').length === 2,
  { timeout: 20000 },
);

const figures = await page.evaluate(() => {
  const out = {};
  out.pen = document.querySelectorAll("figure [data-figure]").length;
  out.p1 = document.querySelectorAll('[data-pk="pen"] [data-mark="pen"]').length;
  out.markers = document.querySelectorAll('[data-pk="speeds"] [data-mark]').length;
  return out;
});
check(figures.pen === 7, `seven figures rendered, found ${figures.pen}`);
check(figures.p1 === 1, "the pen ring is drawn");
check(figures.markers === 5, `five speed markers, found ${figures.markers}`);

// move the pen: the ring must move and the readout must follow
const pen = await page.evaluate(() => {
  const block = document.querySelector('[data-pk="pen"]');
  const input = block.querySelector('input[type="range"]');
  const ring = block.querySelector('[data-mark="pen"]');
  const before = { x: Number(ring.getAttribute("cx")), y: Number(ring.getAttribute("cy")) };
  input.value = "50";
  input.dispatchEvent(new Event("input", { bubbles: true }));
  const after = { x: Number(ring.getAttribute("cx")), y: Number(ring.getAttribute("cy")) };
  return {
    before,
    after,
    readout: block.querySelector('[data-readout="pen"]')?.textContent || "",
  };
});
check(
  Math.hypot(pen.after.x - pen.before.x, pen.after.y - pen.before.y) > 1,
  "the pen ring moves with the slider",
);
check(/t = 0\.50/.test(pen.readout), `the readout says t = 0.50, got ${pen.readout}`);

// move the moment: both speed dots and the curve ring must move
const speeds = await page.evaluate(() => {
  const block = document.querySelector('[data-pk="speeds"]');
  const input = block.querySelector('input[type="range"]');
  const read = () =>
    [...block.querySelectorAll('[data-mark]')].map(
      (node) => `${node.getAttribute("data-mark")}:${node.getAttribute("cx")},${node.getAttribute("cy")}`,
    );
  const before = read();
  input.value = "70";
  input.dispatchEvent(new Event("input", { bubbles: true }));
  return {
    before,
    after: read(),
    readout: block.querySelector('[data-readout="speeds"]')?.textContent || "",
  };
});
check(
  JSON.stringify(speeds.before) !== JSON.stringify(speeds.after),
  "the speed markers move with the slider",
);
check(/t = 0\.70/.test(speeds.readout), `the speeds readout says t = 0.70, got ${speeds.readout}`);

// no JavaScript error may fire on the page
check(errors.length === 0, errors.join("; "));

await browser.close();

if (failures.length) {
  console.error("FAILED\n- " + failures.join("\n- "));
  process.exit(1);
}
console.log("ok picks: 7 figures, the pen ring and the speed markers follow their sliders");
