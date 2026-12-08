import assert from "node:assert/strict";
import test from "node:test";
import { toFigureNote, validateFigureNotes } from "../src/lib/figure-notes.ts";

const good = { id: "14b", page: "/cubic-chains/", title: "Fig. 14b — the station quartic with 7·U6" };

test("a bad id, page or rating is refused before the database sees it", () => {
  assert.throws(() => validateFigureNotes({ figures: [{ ...good, id: "14 B" }] }), /id/);
  assert.throws(() => validateFigureNotes({ figures: [{ ...good, id: "../14b" }] }), /id/);
  assert.throws(() => validateFigureNotes({ figures: [{ ...good, page: "cubic-chains" }] }), /page/);
  assert.throws(() => validateFigureNotes({ figures: [{ ...good, stars: 11 }] }), /stars|number|less/i);
  assert.throws(() => validateFigureNotes({ figures: [{ ...good, title: "" }] }), /title/);
  assert.throws(() => validateFigureNotes({ figures: [] }));
});

test("a good note passes and keeps its fields", () => {
  const [note] = validateFigureNotes({
    figures: [{ ...good, stars: 7, chosen: true, source: "out/chebyshev/14b.json" }],
  });
  assert.equal(note.id, "14b");
  assert.equal(note.page, "/cubic-chains/");
  assert.equal(note.stars, 7);
  assert.equal(note.chosen, true);
  assert.equal(note.source, "out/chebyshev/14b.json");
});

test("a star click carries no chosen field, so the pick survives it", () => {
  const [note] = validateFigureNotes({ figures: [{ ...good, stars: 3 }] });
  assert.equal(note.stars, 3);
  assert.equal("chosen" in note, false);
});

test("the row keeps only what it has", () => {
  const row = {
    id: "14b",
    page: "/cubic-chains/",
    title: "Fig. 14b",
    stars: 0,
    chosen: false,
    source: null,
    note: null,
    updatedAt: new Date("2026-12-08T19:00:00Z"),
  };
  const note = toFigureNote(row);
  assert.equal(note.stars, 0);
  assert.equal(note.chosen, false);
  assert.equal("source" in note, false);
  assert.equal(note.updated, "2026-12-08T19:00:00.000Z");
});
