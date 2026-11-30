/**
 * photo-rename.ts — apply the naming plan to the archive, then point every index at
 * the new names in the same pass.
 *
 *   node scripts/photo-rename.ts            # dry run: what would move, and why
 *   node scripts/photo-rename.ts --write    # rename, repoint, and move the public tier
 *
 * What it touches, and why each one:
 *
 *   photo-reduced/<album>/<file>              the archive itself
 *   photo-reduced/manifest.jsonl               out_path, on every row that names a moved file
 *   photo-reduced/aliases.jsonl                p — every name a kept file answers to
 *   photo-reduced/hashes.jsonl                 p — the content hash → kept file index
 *   photo-reduced/tags.jsonl                   p — the tag index the site reads
 *   photo-reduced/duplicates.csv               kept_path — the review list
 *   photo-public/<album>/<file>                the public copy, same stem, its own extension
 *   photo-public/manifest.jsonl                src and out
 *   photo-public/_thumbs/<key>.jpg             the thumbnail cache, keyed by the public path
 *
 * The pre-rename manifest and alias index are kept as `*.pre-rename`, because the
 * manifest is the record and an edit to history has to leave the old value behind.
 * The naming plan itself is not rewritten: it is the proposal, and the archive is
 * now the answer.
 */

import { createHash } from "node:crypto";
import { copyFileSync, existsSync, readFileSync, renameSync, statSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import path from "node:path";
import { applyMoves, parseCsvLine, parsePlanCsv, planMoves, sidecarOf } from "./lib/photo-rename.ts";

const ARCHIVE = path.join(homedir(), "Pictures", "photo-reduced");
const PUBLIC = path.join(homedir(), "Pictures", "photo-public");
const PLAN = path.join(ARCHIVE, "naming-plan.csv");
const MANIFEST = path.join(ARCHIVE, "manifest.jsonl");
const ALIASES = path.join(ARCHIVE, "aliases.jsonl");
const HASHES = path.join(ARCHIVE, "hashes.jsonl");
const TAGS = path.join(ARCHIVE, "tags.jsonl");
const DUPLICATES = path.join(ARCHIVE, "duplicates.csv");
const PUBLIC_MANIFEST = path.join(PUBLIC, "manifest.jsonl");
const THUMBS = path.join(PUBLIC, "_thumbs");

const WRITE = process.argv.includes("--write");

const rows = parsePlanCsv(readFileSync(PLAN, "utf8"));
const { moves, unchanged, caseOnly } = planMoves(rows);

const missing = moves.filter((m) => !existsSync(path.join(ARCHIVE, m.from)));
const ready = moves.filter((m) => existsSync(path.join(ARCHIVE, m.from)));
const suffixed = ready.filter((m) => m.suffix > 0);

console.log(`plan rows                      ${rows.length}`);
console.log(`  keep their name              ${unchanged.length}`);
console.log(`  would move                   ${moves.length}`);
console.log(`    of those, not on disk      ${missing.length}`);
console.log(`    of those, made unique      ${suffixed.length}`);
console.log(`    of those, case-only        ${caseOnly}`);
for (const m of suffixed.slice(0, 8)) console.log(`      ${m.from}  →  ${path.basename(m.to)}`);
for (const m of missing.slice(0, 8)) console.log(`      (skipped, not on disk) ${m.from}`);

if (!WRITE) {
  console.log("\ndry run — nothing renamed. Re-run with --write to apply.");
  process.exit(0);
}

if (!ready.length) {
  console.log("\nnothing to rename: the plan is already applied");
  process.exit(0);
}

/* ---------- the bytes ---------- */

const { applied, skipped, pathMap } = applyMoves(ready, { root: ARCHIVE });
console.log(`\nrenamed ${applied.length} files, skipped ${skipped.length}`);
console.log(
  `sidecars moved with their files: ${applied.filter((m) => existsSync(path.join(ARCHIVE, sidecarOf(m.to)))).length}`,
);

/* ---------- one rewrite helper ---------- */

function rewriteLines(file: string, field: string | null, map: Map<string, string>, keep = true): number {
  if (!existsSync(file)) return 0;
  const lines = readFileSync(file, "utf8").split("\n");
  let changed = 0;
  const out = lines.map((line) => {
    if (!line.trim()) return line;
    if (field === null) return line;
    let obj: Record<string, unknown>;
    try {
      obj = JSON.parse(line);
    } catch {
      return line;
    }
    const value = obj[field];
    if (typeof value !== "string") return line;
    const next = map.get(value);
    if (!next) return line;
    obj[field] = next;
    changed += 1;
    return JSON.stringify(obj);
  });
  if (!changed) return 0;
  if (keep) {
    const backup = `${file}.pre-rename`;
    if (!existsSync(backup)) copyFileSync(file, backup);
  }
  const tmp = `${file}.__rewrite`;
  writeFileSync(tmp, out.join("\n"));
  renameSync(tmp, file);
  return changed;
}

const manifestChanged = rewriteLines(MANIFEST, "out_path", pathMap);
const aliasChanged = rewriteLines(ALIASES, "p", pathMap);
const hashChanged = rewriteLines(HASHES, "p", pathMap);
const tagChanged = rewriteLines(TAGS, "p", pathMap);
console.log(
  `repointed: manifest ${manifestChanged}, aliases ${aliasChanged}, hashes ${hashChanged}, tags ${tagChanged}`,
);

/* ---------- the duplicate review list ---------- */

if (existsSync(DUPLICATES)) {
  const lines = readFileSync(DUPLICATES, "utf8").split("\n");
  let changed = 0;
  const out = lines.map((line, i) => {
    if (!line.trim() || i === 0) return line;
    const cells = parseCsvLine(line);
    const next = map(cells[0] ?? "");
    if (!next) return line;
    cells[0] = next;
    changed += 1;
    return cells
      .map((c) => (c.includes(",") || c.includes('"') ? `"${c.replace(/"/g, '""')}"` : c))
      .join(",");
  });
  if (changed) {
    copyFileSync(DUPLICATES, `${DUPLICATES}.pre-rename`);
    const tmp = `${DUPLICATES}.__rewrite`;
    writeFileSync(tmp, out.join("\n"));
    renameSync(tmp, DUPLICATES);
  }
  console.log(`duplicates.csv: ${changed} rows repointed`);
  function map(p: string): string | undefined {
    return pathMap.get(p);
  }
}

/* ---------- the public tier ---------- */

let publicMoved = 0;
let thumbsMoved = 0;
const thumbKey = (publicPath: string) => createHash("sha1").update(publicPath).digest("hex").slice(0, 16);

if (existsSync(PUBLIC_MANIFEST)) {
  const lines = readFileSync(PUBLIC_MANIFEST, "utf8").split("\n");
  const out = lines.map((line) => {
    if (!line.trim()) return line;
    let obj: { src?: string; out?: string };
    try {
      obj = JSON.parse(line);
    } catch {
      return line;
    }
    if (!obj.src || !obj.out) return line;
    const next = pathMap.get(obj.src);
    if (!next) return line;
    const oldOut = obj.out;
    const ext = path.posix.extname(oldOut);
    const newOut = path.posix.join(
      path.posix.dirname(oldOut),
      `${path.posix.basename(next, path.posix.extname(next))}${ext}`,
    );
    const oldFull = path.join(PUBLIC, oldOut);
    const newFull = path.join(PUBLIC, newOut);
    if (existsSync(oldFull) && oldFull !== newFull) {
      if (!existsSync(newFull)) {
        renameSync(oldFull, newFull);
        publicMoved += 1;
      }
    }
    const oldThumb = path.join(THUMBS, `${thumbKey(oldOut)}.jpg`);
    const newThumb = path.join(THUMBS, `${thumbKey(newOut)}.jpg`);
    if (existsSync(oldThumb) && !existsSync(newThumb)) {
      renameSync(oldThumb, newThumb);
      thumbsMoved += 1;
    }
    return JSON.stringify({ ...obj, src: next, out: newOut });
  });
  copyFileSync(PUBLIC_MANIFEST, `${PUBLIC_MANIFEST}.pre-rename`);
  const tmp = `${PUBLIC_MANIFEST}.__rewrite`;
  writeFileSync(tmp, out.join("\n"));
  renameSync(tmp, PUBLIC_MANIFEST);
  console.log(`public tier: ${publicMoved} copies renamed, ${thumbsMoved} thumbnails re-keyed`);
}

const bytes = applied.reduce((n, m) => {
  const p = path.join(ARCHIVE, m.to);
  return n + (existsSync(p) ? statSync(p).size : 0);
}, 0);
console.log(`\n${applied.length} files moved (${(bytes / 1e9).toFixed(2)} GB in place)`);
console.log("next: node scripts/photo-site.ts, then node scripts/verify-photos.ts");
