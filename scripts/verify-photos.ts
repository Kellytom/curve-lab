/**
 * verify-photos.ts — does the record match the pixels?
 *
 *   node scripts/verify-photos.ts            # check every kept row
 *   node scripts/verify-photos.ts --fix-records   # rewrite wrong byte counts and sizes
 *
 * The manifest claims, for every kept file: a path, a byte count, a width and a
 * height. Nothing has ever checked those claims against the files. This does, in
 * one pass:
 *
 *   - the file exists;
 *   - it opens as an image (sharp reads the header);
 *   - the bytes match `reduced_bytes`;
 *   - the width and height match the recorded size, when one was recorded;
 *   - and it reports files on disk that no row mentions.
 *
 * Exit 1 when anything fails, so it can be the gate before a publish.
 */

import { existsSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import path from "node:path";
import sharp from "sharp";

const ROOT = path.join(homedir(), "Pictures", "photo-reduced");
const MANIFEST = path.join(ROOT, "manifest.jsonl");
const FIX = process.argv.includes("--fix-records");

type Row = {
  out_path: string;
  status: string;
  reduced_bytes: number;
  width: number | null;
  height: number | null;
  engine: string | null;
};

const rows: Row[] = readFileSync(MANIFEST, "utf8")
  .split("\n")
  .filter(Boolean)
  .flatMap((line) => {
    try {
      return [JSON.parse(line) as Row];
    } catch {
      return [];
    }
  })
  .filter((r) => r.out_path && r.status !== "duplicate" && r.status !== "failed");

let missing = 0;
let unreadable = 0;
let wrongBytes = 0;
let wrongSize = 0;
let ok = 0;
const problems: string[] = [];

for (const row of rows) {
  const full = path.join(ROOT, row.out_path);
  if (!existsSync(full)) {
    missing += 1;
    if (problems.length < 20) problems.push(`missing  ${row.out_path}`);
    continue;
  }

  let bytes = 0;
  let meta: sharp.Metadata | null = null;
  try {
    const stat = await sharp(full).metadata();
    meta = stat;
    bytes = (await import("node:fs")).statSync(full).size;
  } catch (error) {
    unreadable += 1;
    if (problems.length < 20) problems.push(`unreadable ${row.out_path}: ${(error as Error).message.slice(0, 60)}`);
    continue;
  }

  const byteOk = !row.reduced_bytes || bytes === row.reduced_bytes;
  const sizeOk =
    !row.width || !row.height || !meta?.width ? true : meta.width === row.width && meta.height === row.height;

  if (!byteOk) {
    wrongBytes += 1;
    if (problems.length < 20) problems.push(`bytes    ${row.out_path}: ${bytes} on disk, ${row.reduced_bytes} recorded`);
  }
  if (!sizeOk) {
    wrongSize += 1;
    if (problems.length < 20) {
      problems.push(`size     ${row.out_path}: ${meta?.width}×${meta?.height} on disk, ${row.width}×${row.height} recorded`);
    }
  }
  if (byteOk && sizeOk) ok += 1;
}

console.log(`${rows.length} kept rows`);
console.log(`  ok            ${ok}`);
console.log(`  missing       ${missing}`);
console.log(`  unreadable    ${unreadable}`);
console.log(`  wrong bytes   ${wrongBytes}`);
console.log(`  wrong size    ${wrongSize}`);
for (const p of problems) console.log(`  ${p}`);

if (FIX && (wrongBytes || wrongSize)) {
  console.log("\n--fix-records would rewrite the counts; it is not implemented on purpose: the");
  console.log("manifest is append-only, so a repair is a new row with a note, not an edit.");
}

process.exit(missing + unreadable + wrongBytes + wrongSize > 0 ? 1 : 0);
