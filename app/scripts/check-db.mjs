// Prove the database matches the JSON index: one curve per uid, one set per
// curve, and a note row for every curve.
//
//   cd app && node scripts/check-db.mjs

import { readFileSync } from "node:fs";
import path from "node:path";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const ROOT = path.resolve(import.meta.dirname, "..", "..");
const registry = JSON.parse(readFileSync(path.join(ROOT, "workbench", "curve-registry.json"), "utf8"));

const counts = {
  curves: await prisma.curve.count(),
  notes: await prisma.note.count(),
  sets: await prisma.curveSet.count(),
  stars: await prisma.star.count(),
  plateStars: await prisma.plateStar.count(),
  users: await prisma.user.count(),
};
const expected = {
  curves: registry.curves.length,
  notes: registry.curves.length,
  sets: (registry.sets || []).length,
};
console.log("database", counts);
console.log("expected", expected);

const orphans = await prisma.note.count({ where: { curve: null } });
const nameless = await prisma.curve.count({ where: { name: "" } });
// The curve is its formula: every note carries it in the `formula` slot (x(t), y(t), origin).
// The speed rows are the derivative and are not a substitute (AGENTS.md THE SECOND RULE).
const notes = await prisma.note.findMany({ select: { uid: true, formula: true } });
const withoutFormula = notes.filter((note) => {
  try {
    return !JSON.parse(String(note.formula || "")).plain;
  } catch {
    return true;
  }
});
const core = { curves: counts.curves, notes: counts.notes, sets: counts.sets };
if (JSON.stringify(core) !== JSON.stringify(expected) || orphans || nameless || withoutFormula.length) {
  console.error("mismatch", {
    orphans,
    nameless,
    withoutFormula: withoutFormula.map((note) => note.uid).slice(0, 12),
  });
  process.exitCode = 1;
} else {
  console.log(`database matches the registry; all ${counts.notes} notes carry their formula`);
}
await prisma.$disconnect();
