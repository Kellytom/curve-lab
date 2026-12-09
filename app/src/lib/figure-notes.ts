// The operator's rating and pick on a figure that is not a catalogue curve: an
// exported cubic chain, a Chebyshev construction, a study panel. It lives in SQLite
// through Prisma with the other human decisions, and is mirrored to
// workbench/figure-notes.json so a lost database can be rebuilt.
//
// The operator, 2026-12-08: "now we have to store the information for all the curves
// i choose in the database. easiest would be to add a star 1-10 and chosen button to
// the existing pages i think..."
//
// A save is one transaction; a bad id, page or rating is refused before the write.

import { copyFileSync, existsSync, writeFileSync } from "node:fs";
import path from "node:path";
import { z } from "zod";
import { prisma } from "./db.js";
import { repoRoot } from "./gallery.js";

const Figure = z.object({
  // a stable slug: 14b, g3pair, cheb-high-15. No spaces, no path separators.
  id: z.string().regex(/^[a-z0-9][a-z0-9-]*$/, "id must be a lowercase slug such as 14b"),
  // where it was rated; a path, so /cubic-chains/ or /chebyshev-search/
  page: z.string().regex(/^\/[a-z0-9/-]*$/, "page must be a path such as /cubic-chains/"),
  title: z.string().trim().min(1).max(160),
  // 0 is none, 1..10 is the rating
  stars: z.number().int().min(0).max(10).optional(),
  chosen: z.boolean().optional(),
  // the figure's own record: a path, or a survey candidate's roots spec (a few hundred bytes)
  source: z.string().max(1000).optional(),
  note: z.string().max(500).optional(),
});

const Payload = z.object({ figures: z.array(Figure).min(1) });

export function toFigureNote(row: any): any {
  return {
    id: row.id,
    page: row.page,
    title: row.title,
    stars: row.stars,
    chosen: row.chosen,
    ...(row.source ? { source: row.source } : {}),
    ...(row.note ? { note: row.note } : {}),
    updated: row.updatedAt?.toISOString?.() || undefined,
  };
}

export function validateFigureNotes(payload: any): any[] {
  return Payload.parse(payload).figures;
}

export async function readFigureNotes(): Promise<{ figures: any[] }> {
  const rows = await prisma.figureNote.findMany({ orderBy: [{ page: "asc" }, { id: "asc" }] });
  return { figures: rows.map(toFigureNote) };
}

export async function saveFigureNotes(payload: any): Promise<{ saved: number }> {
  const incoming = validateFigureNotes(payload);
  await prisma.$transaction(
    incoming.map((figure) =>
      prisma.figureNote.upsert({
        where: { id: figure.id },
        create: {
          id: figure.id,
          page: figure.page,
          title: figure.title,
          stars: figure.stars ?? 0,
          chosen: figure.chosen ?? false,
          source: figure.source ?? null,
          note: figure.note ?? null,
        },
        // a star click sends only `stars`, a pick sends only `chosen`: the other
        // field survives because an undefined value is not written
        update: {
          page: figure.page,
          title: figure.title,
          ...(figure.stars !== undefined ? { stars: figure.stars } : {}),
          ...(figure.chosen !== undefined ? { chosen: figure.chosen } : {}),
          ...(figure.source !== undefined ? { source: figure.source } : {}),
          ...(figure.note !== undefined ? { note: figure.note } : {}),
        },
      }),
    ),
  );
  await writeFigureNotesMirror();
  return { saved: incoming.length };
}

/**
 * The readable mirror, the same rule as the curve notes: a lost database still
 * leaves a file a person can open, and the previous copy is kept. Also called after
 * a check restores its own test row, so the file cannot outlive the database.
 */
export async function writeFigureNotesMirror(): Promise<void> {
  const rows = await prisma.figureNote.findMany({ orderBy: [{ page: "asc" }, { id: "asc" }] });
  const dir = path.join(repoRoot(), "workbench");
  const file = path.join(dir, "figure-notes.json");
  if (existsSync(file)) copyFileSync(file, path.join(dir, "figure-notes.backup.json"));
  writeFileSync(
    file,
    JSON.stringify({ format: "curve-lab.figure-notes/1", figures: rows.map(toFigureNote) }, null, 1) + "\n",
  );
}
