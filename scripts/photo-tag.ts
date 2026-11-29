/**
 * photo-tag.ts — tags that travel with the picture.
 *
 *   node scripts/photo-tag.ts --list
 *   node scripts/photo-tag.ts --add curve --album "Grid art"
 *   node scripts/photo-tag.ts --add diagram --match "*.png" --album Lunes
 *   node scripts/photo-tag.ts --remove photo --file "Lunes/lunes-0001-2024-12-02.jpg"
 *   node scripts/photo-tag.ts --set art,curve --file "…" --dry-run
 *   node scripts/photo-tag.ts --suggest --album "Grid art"    # propose, never write
 *
 * Two records, on purpose:
 *
 *   1. **A sidecar beside the file** — `IMG_1234.jpg.tags.json` in the same folder.
 *      It travels with the photo: copy the folder, zip it, move it to a bucket, and
 *      the tags go too. This is the truth.
 *   2. **An index** — `photo-reduced/tags.jsonl`, rebuilt from the sidecars, so the
 *      site build reads one file instead of sixty thousand.
 *
 * Tags are lower-case words from `photo-reduced/tags.json`, which holds the
 * vocabulary and the reason for each: `curve`, `diagram`, `art`, `photo`, `text`,
 * `person`, `window`, `ornament`. A tag outside the vocabulary is refused unless
 * `--force`, so the set cannot sprawl into `Art`, `artwork` and `art work`.
 */

import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import path from "node:path";

const ROOT = path.join(homedir(), "Pictures", "photo-reduced");
const PUBLIC = path.join(homedir(), "Pictures", "photo-public");
const VOCAB = path.join(ROOT, "tags.json");
const INDEX = path.join(ROOT, "tags.jsonl");

const argv = process.argv.slice(2);
const flag = (name: string, fallback?: string): string | undefined => {
  const i = argv.indexOf(name);
  return i >= 0 && argv[i + 1] && !argv[i + 1].startsWith("--") ? argv[i + 1] : fallback;
};
const has = (name: string) => argv.includes(name);

const listOf = (name: string): string[] =>
  (flag(name) ?? "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);

/* ---------- the vocabulary ---------- */

type Vocab = { tags: { tag: string; note: string }[] };

function loadVocab(): Set<string> {
  if (!existsSync(VOCAB)) {
    mkdirSync(path.dirname(VOCAB), { recursive: true });
    writeFileSync(
      VOCAB,
      `${JSON.stringify(
        {
          note: "The tag vocabulary. Add a word here before using it; the tool refuses others so the set cannot sprawl.",
          tags: [
            { tag: "curve", note: "a drawn curve, spiral, scroll or constructed line" },
            { tag: "diagram", note: "a technical drawing, plan, geometry or measurement" },
            { tag: "art", note: "a work of art: painting, drawing, engraving, illumination" },
            { tag: "photo", note: "a photograph of a real thing" },
            { tag: "text", note: "a page of words, a document, a screenshot of writing" },
            { tag: "person", note: "a face or figure is the subject" },
            { tag: "window", note: "stained glass or an architectural opening" },
            { tag: "ornament", note: "decoration: acanthus, fleur, arabesque, tracery" },
            { tag: "reference", note: "kept as a source to copy from, not as a finished design" },
            { tag: "reject", note: "checked and not wanted; safe to delete after a look" },
          ],
        },
        null,
        1,
      )}\n`,
    );
  }
  const parsed = JSON.parse(readFileSync(VOCAB, "utf8")) as Vocab;
  return new Set(parsed.tags.map((t) => t.tag));
}

/* ---------- walking ---------- */

type Hit = { rel: string; album: string; name: string };

function walk(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith("_") || entry.name.startsWith(".")) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full));
    else if (/\.(png|jpe?g|webp|gif|heic|tiff?)$/i.test(entry.name)) out.push(full);
  }
  return out;
}

/** `*` and `?` only; a glob library for this would be a dependency for four characters. */
function globToRegExp(glob: string): RegExp {
  const escaped = glob
    .replace(/[.+^${}()|[\]\\]/g, "\\$&")
    .replace(/\*/g, ".*")
    .replace(/\?/g, ".");
  return new RegExp(`^${escaped}$`, "i");
}

function select(): Hit[] {
  const album = flag("--album");
  const match = flag("--match");
  const file = flag("--file");
  const all = walk(ROOT).map((full) => {
    const rel = path.relative(ROOT, full);
    return { rel, album: rel.split(path.sep)[0], name: path.basename(full) };
  });
  return all.filter(
    (h) =>
      (!album || h.album === album) &&
      (!file || h.rel === file) &&
      (!match || globToRegExp(match).test(h.name) || globToRegExp(match).test(h.rel)),
  );
}

/* ---------- the sidecar ---------- */

type Sidecar = { tags: string[]; updated: string; by: string };

const sidecarPath = (rel: string) => path.join(ROOT, `${rel}.tags.json`);

function readTags(rel: string): string[] {
  const p = sidecarPath(rel);
  if (!existsSync(p)) return [];
  try {
    return (JSON.parse(readFileSync(p, "utf8")) as Sidecar).tags ?? [];
  } catch {
    return [];
  }
}

function writeTags(rel: string, tags: string[], dryRun: boolean): void {
  const sorted = [...new Set(tags)].sort();
  if (dryRun) return;
  const p = sidecarPath(rel);
  writeFileSync(
    p,
    `${JSON.stringify({ tags: sorted, updated: new Date().toISOString(), by: "photo-tag" }, null, 1)}\n`,
  );
}

/* ---------- the index ---------- */

function rebuildIndex(): { files: number; tagged: number } {
  const hits = walk(ROOT);
  let tagged = 0;
  const lines: string[] = [];
  for (const full of hits) {
    const rel = path.relative(ROOT, full).split(path.sep).join("/");
    const tags = readTags(rel.split("/").join(path.sep));
    if (tags.length) {
      tagged += 1;
      lines.push(JSON.stringify({ p: rel, tags }));
    }
  }
  writeFileSync(INDEX, `${lines.join("\n")}\n`);
  return { files: hits.length, tagged };
}

/* ---------- a proposal, never a write ---------- */

function suggest(hit: Hit): string[] {
  const full = path.join(ROOT, hit.rel);
  const ext = path.extname(hit.name).toLowerCase();
  const size = statSync(full).size;
  const tags: string[] = [];
  if (ext === ".png" && size < 120_000) tags.push("diagram");
  if (ext === ".png" && size >= 120_000) tags.push("art");
  if ((ext === ".jpg" || ext === ".jpeg") && size > 400_000) tags.push("photo");
  if ((ext === ".jpg" || ext === ".jpeg") && size <= 400_000) tags.push("art");
  if (/text|page|book|scan|pdf/i.test(hit.name)) tags.push("text");
  if (/glass|window|stain/i.test(hit.rel)) tags.push("window");
  return [...new Set(tags)];
}

/* ---------- run ---------- */

const vocab = loadVocab();
const add = listOf("--add");
const remove = listOf("--remove");
const set = listOf("--set");
const dryRun = has("--dry-run");
const force = has("--force");

for (const t of [...add, ...remove, ...set]) {
  if (!vocab.has(t) && !force) {
    console.error(
      `"${t}" is not in the vocabulary (${[...vocab].join(", ")}). Add it to ${VOCAB}, or pass --force.`,
    );
    process.exit(2);
  }
}

const hits = select();

if (has("--list")) {
  const counts = new Map<string, number>();
  for (const hit of hits) for (const t of readTags(hit.rel)) counts.set(t, (counts.get(t) ?? 0) + 1);
  console.log(`${hits.length} pictures under ${hits[0]?.album ?? "all albums"}`);
  if (counts.size === 0) console.log("  no tags yet");
  for (const [t, n] of [...counts.entries()].sort((a, b) => b[1] - a[1]))
    console.log(`  ${String(n).padStart(6)}  ${t}`);
  process.exit(0);
}

if (has("--suggest")) {
  for (const hit of hits.slice(0, 40)) {
    const proposed = suggest(hit);
    if (proposed.length) console.log(`${proposed.join(",").padEnd(18)} ${hit.rel}`);
  }
  console.log(`\n${hits.length} pictures considered; nothing written. Use --set or --add to keep a tag.`);
  process.exit(0);
}

if (!add.length && !remove.length && !set.length) {
  console.error("nothing to do: use --add, --remove, --set, --list or --suggest");
  process.exit(2);
}

let changed = 0;
for (const hit of hits) {
  const before = readTags(hit.rel);
  const after = set.length ? set : [...before.filter((t) => !remove.includes(t)), ...add];
  const same = after.length === before.length && after.every((t) => before.includes(t));
  if (same) continue;
  writeTags(hit.rel, after, dryRun);
  changed += 1;
  console.log(`${dryRun ? "would tag" : "tagged"} ${hit.rel} -> ${after.join(", ") || "(none)"}`);
}

const summary = rebuildIndex();
console.log(
  `\n${changed} ${dryRun ? "would change" : "changed"}; ${summary.tagged} of ${summary.files} pictures carry tags`,
);
console.log(`sidecars live beside the files; index at ${INDEX}`);
