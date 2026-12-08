// The rating row on /cubic-chains/, checked in a real browser.
//
//   node app/scripts/check-figure-choice.mjs
//
// The operator, 2026-12-08: "add a star 1-10 and chosen button to the existing pages".
// The fault this guards is the one every desk has had: a button that highlights but
// never writes. The check clicks a star and the pick, reads the database row each
// time, reloads, and requires the page to open on the stored value. It removes the
// row it made, so the database is back where it started.
//
// The Astro server must be up on :4321.

import { chromium } from "playwright-core";
import { gotoStable } from "./lib/navigate.mjs";
import { createRequire } from "node:module";
import { writeFigureNotesMirror } from "../src/lib/figure-notes.ts";

const BASE = process.env.CURVE_LAB_URL || "http://127.0.0.1:4321";
const EXE = process.env.CHROME_PATH || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const require = createRequire(import.meta.url);
const ID = "14b";

async function withDb(fn) {
  const { PrismaClient } = require("@prisma/client");
  const prisma = new PrismaClient();
  try {
    return await fn(prisma);
  } finally {
    await prisma.$disconnect();
  }
}

const before = await withDb((prisma) => prisma.figureNote.findUnique({ where: { id: ID } }));

const browser = await chromium.launch({ executablePath: EXE });
const page = await browser.newPage({ viewport: { width: 1300, height: 900 } });
const errors = [];
page.on("pageerror", (error) => errors.push(String(error)));

const row = () => page.locator(`[data-figure-note][data-id="${ID}"]`);

/** wait until the database holds what the click promised (a status word is not proof) */
async function untilStored(check, what) {
  const started = Date.now();
  let last;
  while (Date.now() - started < 10000) {
    last = await withDb((prisma) => prisma.figureNote.findUnique({ where: { id: ID } }));
    if (check(last)) return last;
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  console.error(`FAIL ${what} did not reach the database: ${JSON.stringify(last)}`);
  process.exit(1);
}

await gotoStable(page, `${BASE}/cubic-chains/`, { waitUntil: "domcontentloaded" });
await row().waitFor({ timeout: 10000 });

const shape = await row().evaluate((host) => ({
  stars: host.querySelectorAll(".choice-star").length,
  none: !!host.querySelector(".choice-none"),
  chosen: !!host.querySelector(".choice-chosen"),
}));
if (shape.stars !== 10 || !shape.none || !shape.chosen) {
  console.error("FAIL the row is not ten stars, none and chosen:", JSON.stringify(shape));
  process.exit(1);
}

await row().locator('.choice-star[data-star="3"]').click();
await untilStored((n) => n?.stars === 3, "the rating");

await page.reload({ waitUntil: "domcontentloaded" });
await row().waitFor();
const painted = await row().locator('.choice-star[data-star="3"]').evaluate((e) => e.classList.contains("on"));
if (!painted) {
  console.error("FAIL the reload did not open on the saved rating");
  process.exit(1);
}

await row().locator(".choice-chosen").click();
await untilStored((n) => n?.chosen === true && n?.stars === 3, "the pick");

await row().locator(".choice-none").click();
await untilStored((n) => n?.stars === 0 && n?.chosen === true, '"none" clearing only the rating');

await browser.close();

// put the table back as it was: the check's row was not the operator's choice
await withDb(async (prisma) => {
  if (before) {
    await prisma.figureNote.update({
      where: { id: ID },
      data: { stars: before.stars, chosen: before.chosen, title: before.title },
    });
  } else {
    await prisma.figureNote.delete({ where: { id: ID } });
  }
});
await writeFigureNotesMirror();

if (errors.length) {
  console.error("FAIL page errors:", errors.join("; "));
  process.exit(1);
}
console.log("ok — ten stars, none and chosen; a click saves, survives a reload, and leaves the other field alone");
