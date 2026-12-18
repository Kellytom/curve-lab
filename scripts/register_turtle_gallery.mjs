// Register the twenty turtle archetype gallery scripts as saved TurtleCurve
// records so each is available through the saved-record dropdown and the JSON
// API as well as the built-in gallery cards on /variety-turtle/.
//
//   node scripts/register_turtle_gallery.mjs --write
//   node scripts/register_turtle_gallery.mjs            # report only

import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
process.env.DATABASE_URL ||= `file:${path.join(ROOT, "app", "prisma", "dev.db")}`;
const { prisma } = await import("../app/src/lib/db.js");
const { TURTLE_GALLERY } = await import("../app/src/lib/turtle-gallery.ts");
const { buildTurtle, turtleRecordPayload } = await import("../app/src/lib/turtle-path.ts");

const write = process.argv.includes("--write");
const wanted = TURTLE_GALLERY.map((example) => {
  const result = buildTurtle(example.script, { excludeFitFamilies: example.excludeFitFamilies });
  if (!result.ok) throw new Error(`${example.uid}: ${result.errors[0]?.message ?? "invalid script"}`);
  const payload = turtleRecordPayload(result, {
    script: example.script,
    sourceSentence: example.sourceSentence,
  });
  return {
    uid: example.uid,
    name: example.name,
    sourceSentence: example.sourceSentence,
    script: example.script,
    commands: JSON.stringify({ tableVersion: result.tableVersion, lines: result.lines }),
    highLevel: JSON.stringify(payload.highLevel),
    companions: JSON.stringify(payload.companions),
    status: "archetype",
  };
});
const existing = await prisma.turtleCurve.findMany({
  where: { uid: { startsWith: "study-variety-turtle-" } },
});
const byUid = new Map(existing.map((row) => [row.uid, row]));
const missing = wanted.filter((row) => !byUid.has(row.uid));
const changed = wanted.filter((row) => {
  const old = byUid.get(row.uid);
  if (!old) return false;
  return (
    old.name !== row.name ||
    old.sourceSentence !== row.sourceSentence ||
    old.script !== row.script ||
    old.commands !== row.commands ||
    old.highLevel !== row.highLevel ||
    old.companions !== row.companions ||
    old.status !== row.status
  );
});

console.log(
  `turtle gallery: ${wanted.length} archetypes, ${missing.length} missing, ${changed.length} changed`,
);
for (const row of missing) console.log(`  missing ${row.uid} · ${row.name}`);

if (!write) {
  if (missing.length || changed.length) process.exitCode = 1;
  await prisma.$disconnect();
} else {
  for (const row of [...missing, ...changed]) {
    await prisma.turtleCurve.upsert({ where: { uid: row.uid }, create: row, update: row });
  }
  console.log(`turtle gallery: wrote ${missing.length + changed.length} TurtleCurve row(s)`);
  await prisma.$disconnect();
}
