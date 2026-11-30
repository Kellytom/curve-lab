/**
 * The naming plan, applied to real bytes in a throwaway folder.
 *
 * The faults these guard are the ones a 39,000-file rename can have silently:
 * two rows wanting one name (APFS is case-insensitive), a file that keeps its name
 * being taken by a renamed neighbour, a swap where each name is the other's source,
 * and a sidecar left behind pointing at a name that no longer exists.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import {
  applyMoves,
  parsePlanCsv,
  planMoves,
  proposedPath,
  sidecarOf,
  type PlanRow,
} from "../../scripts/lib/photo-rename.ts";

const row = (keptPath: string, currentName: string, proposedName: string): PlanRow => ({
  keptPath,
  currentName,
  bestAlbum: "Grid art",
  originalName: "",
  proposedName,
  aliases: 1,
});

const dir = () => mkdtempSync(path.join(tmpdir(), "photo-rename-"));

test("a plan row survives a comma and a doubled quote in an album name", () => {
  const csv = [
    '"kept_path","current_name","best_album","original_name","proposed_name","aliases"',
    '"Grid art/a, b.png","a, b.png","Grid ""art""","a, b","grid-art-a-b.png","2"',
  ].join("\n");
  const [only] = parsePlanCsv(csv);
  assert.equal(only.keptPath, "Grid art/a, b.png");
  assert.equal(only.bestAlbum, 'Grid ""art""'.replace(/""/g, '"'));
  assert.equal(only.proposedName, "grid-art-a-b.png");
  assert.equal(only.aliases, 2);
});

test("two rows wanting one name get -2, -3, and the order is the plan's order", () => {
  const rows = [
    row("Album/a.png", "a.png", "album-same.png"),
    row("Album/b.png", "b.png", "album-same.png"),
    row("Album/c.png", "c.png", "album-same.png"),
  ];
  const { moves } = planMoves(rows);
  assert.deepEqual(
    moves.map((m) => m.to),
    ["Album/album-same.png", "Album/album-same-2.png", "Album/album-same-3.png"],
  );
  assert.deepEqual(
    moves.map((m) => m.suffix),
    [0, 2, 3],
  );
});

test("a file that keeps its name keeps it: a renamed neighbour gets -2 instead", () => {
  const rows = [row("Album/keep.png", "keep.png", "keep.png"), row("Album/x.png", "x.png", "keep.png")];
  const { moves, unchanged } = planMoves(rows);
  assert.equal(unchanged.length, 1);
  assert.equal(moves.length, 1);
  assert.equal(moves[0].to, "Album/keep-2.png");
});

test("a case-only difference is still a rename, and it is counted", () => {
  const { moves, caseOnly } = planMoves([row("Album/IMG_1.png", "IMG_1.png", "img_1.png")]);
  assert.equal(moves.length, 1);
  assert.equal(caseOnly, 1);
});

test("the sidecar name is the file's name plus .tags.json", () => {
  assert.equal(sidecarOf("Grid art/a.png"), "Grid art/a.png.tags.json");
});

test("applyMoves moves the file and its sidecar, and returns one path map", () => {
  const root = dir();
  mkdirSync(path.join(root, "Album"));
  writeFileSync(path.join(root, "Album/a.png"), "pixels");
  writeFileSync(path.join(root, sidecarOf("Album/a.png")), '{"p":"Album/a.png","tags":["art"]}');

  const rows = [row("Album/a.png", "a.png", "album-a.png")];
  const { applied, skipped, pathMap } = applyMoves(planMoves(rows).moves, { root });

  assert.equal(skipped.length, 0);
  assert.equal(applied[0].to, "Album/album-a.png");
  assert.equal(readFileSync(path.join(root, "Album/album-a.png"), "utf8"), "pixels");
  assert.equal(
    readFileSync(path.join(root, sidecarOf("Album/album-a.png")), "utf8"),
    '{"p":"Album/a.png","tags":["art"]}',
  );
  assert.equal(pathMap.get("Album/a.png"), "Album/album-a.png");
});

test("a swap renames both files and loses neither", () => {
  const root = dir();
  mkdirSync(path.join(root, "Album"));
  writeFileSync(path.join(root, "Album/a.png"), "A");
  writeFileSync(path.join(root, "Album/b.png"), "B");

  const rows = [row("Album/a.png", "a.png", "b.png"), row("Album/b.png", "b.png", "a.png")];
  const { pathMap } = applyMoves(planMoves(rows).moves, { root });

  assert.equal(readFileSync(path.join(root, "Album/b.png"), "utf8"), "A");
  assert.equal(readFileSync(path.join(root, "Album/a.png"), "utf8"), "B");
  assert.equal(pathMap.get("Album/a.png"), "Album/b.png");
  assert.equal(pathMap.get("Album/b.png"), "Album/a.png");
});

test("a file already renamed is skipped, never thrown, and is not in the map", () => {
  const root = dir();
  mkdirSync(path.join(root, "Album"));
  const rows = [row("Album/gone.png", "gone.png", "album-gone.png")];
  const { applied, skipped, pathMap } = applyMoves(planMoves(rows).moves, { root });
  assert.equal(applied.length, 0);
  assert.deepEqual(skipped, ["Album/gone.png"]);
  assert.equal(pathMap.size, 0);
});

test("a file the plan did not name is never overwritten", () => {
  const root = dir();
  mkdirSync(path.join(root, "Album"));
  writeFileSync(path.join(root, "Album/a.png"), "planned");
  writeFileSync(path.join(root, "Album/album-a.png"), "someone else's");

  const { applied } = applyMoves(planMoves([row("Album/a.png", "a.png", "album-a.png")]).moves, { root });
  assert.equal(applied[0].to, "Album/album-a-2.png");
  assert.equal(readFileSync(path.join(root, "Album/album-a.png"), "utf8"), "someone else's");
  assert.equal(readFileSync(path.join(root, "Album/album-a-2.png"), "utf8"), "planned");
});

test("the proposed path keeps the folder and changes only the filename", () => {
  assert.equal(
    proposedPath(row("Grid art/deep/a.png", "a.png", "grid-art-a.png")),
    "Grid art/deep/grid-art-a.png",
  );
});
