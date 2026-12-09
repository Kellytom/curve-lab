// Take the generated speed-curve description out of the database notes.
//
// The operator, 2026-12-08: "root out all the generators from all the template pages if you have
// to ... how can we document something if it is not understood!" 212 notes held a generated
// sentence that presented a curve by its speed rows — "Its speed is u = […]; the position is the
// integral of (u²−v², 2uv)" — and the plates page printed it under every plate, so fixing the
// generator changed nothing visible. The curve's formula is the record (`Note.formula`, a JSON
// slot) and the description now leads with it; this script removes only the old generated block,
// keeping every word the operator wrote.
//
//   npm --prefix app exec -- node app/scripts/clean-generated-notes.mjs           # report
//   npm --prefix app exec -- node app/scripts/clean-generated-notes.mjs --write   # clean + mirror
import { copyFileSync, existsSync, writeFileSync } from "node:fs";
import path from "node:path";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const ROOT = path.resolve(import.meta.dirname, "..", "..");
const MIRROR = path.join(ROOT, "workbench", "curve-notes.json");
const BACKUP = path.join(ROOT, "workbench", "curve-notes.before-generated-clean.json");

/** the generated block, from the first sentence through the plate's turn (and the rail notice) */
const stripGenerated = (note) => {
  if (!note || !/Its speed is u = /.test(note)) return note;
  let rest = note;
  // drop "<name> (<uid>) is an exact parametric curve ... The plate turns it N° exactly."
  const turn = rest.indexOf("The plate turns it");
  if (turn !== -1) {
    const end = rest.indexOf(".", rest.indexOf("exactly", turn));
    if (end !== -1) rest = rest.slice(end + 1).trim();
  }
  // drop the rail-crossing sentence, which the plate prints from cuts.json anyway
  rest = rest.replace(/^The outside rail crosses itself \d+ time\(s\); each crossing is a future cut point\.\s*/i, "");
  rest = rest.replace(/^Note:\s*/i, "").trim();
  return rest;
};

const notes = await prisma.note.findMany();
const changed = notes
  .map((note) => ({ note, cleaned: stripGenerated(note.note || "") }))
  .filter(({ note, cleaned }) => (note.note || "") !== cleaned);

if (!process.argv.includes("--write")) {
  console.log(`${changed.length} note(s) carry the generated speed text; --write removes it`);
  for (const { note, cleaned } of changed.slice(0, 5)) {
    console.log(`  ${note.uid}: ${JSON.stringify((note.note || "").slice(0, 80))} -> ${JSON.stringify(cleaned)}`);
  }
  await prisma.$disconnect();
  process.exit(0);
}

if (existsSync(MIRROR)) copyFileSync(MIRROR, BACKUP);
await prisma.$transaction(
  changed.map(({ note, cleaned }) =>
    prisma.note.update({ where: { uid: note.uid }, data: { note: cleaned || null } }),
  ),
);
// the mirror the pages and a lost database read: same shape as app/src/lib/curve-notes.ts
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
        note: row.note,
        updated: row.updatedAt ? row.updatedAt.toISOString() : undefined,
      })),
    },
    null,
    1,
  )}\n`,
);
console.log(`cleaned ${changed.length} note(s); mirror rewritten, previous copy at ${path.relative(ROOT, BACKUP)}`);
await prisma.$disconnect();
