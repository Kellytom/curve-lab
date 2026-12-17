// Register the active variety-curve method studies as Study rows.
//
//   node scripts/register_variety_studies.mjs --write
//   node scripts/register_variety_studies.mjs            # report only
//
// A variety method is a study-page curve, not a collection curve: it lives on
// /variety-curves/ only, so it gets a Study row with its own uid, page and
// status. The row is a loose link: the formula and readout are copied into the
// note as JSON so the database remains readable without importing the page's
// TypeScript module. Removing a study from buildVarietyStudies() removes its
// Study row on the next --write.

import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
process.env.DATABASE_URL ||= `file:${path.join(ROOT, "app", "prisma", "dev.db")}`;
const { prisma } = await import("../app/src/lib/db.js");
const { buildVarietyStudies } = await import("../app/src/lib/variety-studies.ts");

const write = process.argv.includes("--write");
const PAGE = "/variety-curves/";
const studies = buildVarietyStudies();
const wanted = studies.map((study) => ({
  uid: study.studyUid,
  name: study.preset.name,
  page: PAGE,
  status: "in-progress",
  pngIgnored: true,
  note: JSON.stringify({
    kind: study.preset.kind,
    caption: study.preset.caption,
    formula: study.preset.formula,
    readout: study.outlierReadout,
    source: "app/src/lib/variety-studies.ts",
    vinePage: "/variety-vine/",
    outward: study.outlierDeltaPercent,
    intersections: study.outlierIntersections,
    coupling: "loose study row; no Curve foreign key",
  }),
}));
const existing = await prisma.study.findMany({
  where: { OR: [{ page: PAGE }, { uid: { startsWith: "study-variety-" } }] },
});
const byUid = new Map(existing.map((row) => [row.uid, row]));
const wantedUids = new Set(wanted.map((row) => row.uid));
const missing = wanted.filter((row) => !byUid.has(row.uid));
const changed = wanted.filter((row) => {
  const old = byUid.get(row.uid);
  if (!old) return false;
  return (
    old.name !== row.name ||
    old.page !== row.page ||
    old.status !== row.status ||
    old.pngIgnored !== row.pngIgnored ||
    old.note !== row.note
  );
});
const stale = existing.filter((row) => !wantedUids.has(row.uid));

console.log(
  `variety studies: ${wanted.length} active, ${missing.length} missing, ` +
    `${changed.length} changed, ${stale.length} stale`,
);
for (const row of missing) console.log(`  missing ${row.uid} · ${row.name}`);
for (const row of stale) console.log(`  stale   ${row.uid} · ${row.name}`);

if (!write) {
  if (missing.length || changed.length || stale.length) process.exitCode = 1;
  await prisma.$disconnect();
} else {
  for (const row of [...missing, ...changed]) {
    await prisma.study.upsert({ where: { uid: row.uid }, create: row, update: row });
  }
  for (const row of stale) await prisma.study.delete({ where: { uid: row.uid } });
  console.log(`variety studies: wrote ${missing.length + changed.length}, removed ${stale.length}`);
  await prisma.$disconnect();
}
