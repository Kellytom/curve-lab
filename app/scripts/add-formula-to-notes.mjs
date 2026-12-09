// Put every curve's printed formula into its database note.
//
// The operator, 2026-12-08: "do all the database entries of the curves have their corresponding
// formulae? dont forget to add them..." The Note row has a `formula` slot; 272 of 441 were empty,
// so the page had to compute the formula on every request and a reader of the database saw none.
// The formula is the curve (x(t), y(t), origin) and `data/curves.json` already holds it computed
// exactly by app/src/lib/formula.js for every record. This copies it into the slot, never the
// speed rows: the rows are the derivative and carry their own warning.
//
//   cd app && node scripts/add-formula-to-notes.mjs           # report
//   cd app && node scripts/add-formula-to-notes.mjs --write   # fill the slot + rewrite the mirror
//
// Run it after adding curves; a note saved from a page never clears the slot.
import { copyFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const ROOT = path.resolve(import.meta.dirname, "..", "..");
const EXPORT = path.join(ROOT, "data", "curves.json");
const MIRROR = path.join(ROOT, "workbench", "curve-notes.json");
const BACKUP = path.join(ROOT, "workbench", "curve-notes.before-formula.json");

const rows = JSON.parse(readFileSync(EXPORT, "utf8")).rows ?? [];
const formulaOf = new Map();
for (const row of rows) {
  const formula = row.formula;
  if (formula && formula.plain) formulaOf.set(row.uid, JSON.stringify(formula));
}

const notes = await prisma.note.findMany();
const todo = notes
  .map((note) => ({ note, formula: formulaOf.get(note.uid) }))
  .filter(({ note, formula }) => formula && note.formula !== formula);

const missing = notes.filter((note) => !formulaOf.has(note.uid)).map((note) => note.uid);

if (!process.argv.includes("--write")) {
  console.log(`${notes.length} notes: ${notes.length - todo.length - missing.length} already carry the formula, ` +
    `${todo.length} to fill, ${missing.length} with none in data/curves.json`);
  if (missing.length) console.log(`  no formula to copy: ${missing.slice(0, 12).join(" ")}`);
  await prisma.$disconnect();
  process.exit(todo.length || missing.length ? 0 : 0);
}

if (existsSync(MIRROR)) copyFileSync(MIRROR, BACKUP);
await prisma.$transaction(
  todo.map(({ note, formula }) => prisma.note.update({ where: { uid: note.uid }, data: { formula } })),
);
const all = await prisma.note.findMany({ orderBy: { uid: "asc" } });
writeFileSync(
  MIRROR,
  `${JSON.stringify(
    {
      format: "curve-lab.curve-notes/1",
      curves: all.map((row) => ({
        uid: row.uid,
        name: row.name,
        importance: row.importance,
        rotation: row.rotation,
        pieces: row.pieces,
        chosen: row.chosen,
        widthPct: row.widthPct,
        plus: row.plus,
        minus: row.minus,
        profile: row.profile,
        formula: row.formula,
        note: row.note,
        updated: row.updatedAt ? row.updatedAt.toISOString() : undefined,
      })),
    },
    null,
    1,
  )}\n`,
);
console.log(`filled ${todo.length} note(s); ${missing.length} had no formula to copy; mirror rewritten`);
await prisma.$disconnect();
