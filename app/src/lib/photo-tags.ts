/**
 * photo-tags.ts — the tagging logic, with no page and no server in it.
 *
 * The page (`src/pages/tag/`) and the endpoint (`src/pages/api/tag.ts`) are wiring.
 * Everything that decides *what a tag is* lives here, so it can be tested without a
 * browser: the vocabulary, the sidecar beside the picture, and the index the site
 * reads.
 *
 * The sidecar is the truth — `IMG_1234.jpg.tags.json` sits next to the picture and
 * travels with it. `tags.jsonl` is a cache rebuilt from the sidecars.
 */

import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { homedir } from "node:os";
import path from "node:path";

export const REDUCED = path.join(homedir(), "Pictures", "photo-reduced");
export const PUBLIC = path.join(homedir(), "Pictures", "photo-public");
export const VOCABULARY = path.join(REDUCED, "tags.json");
export const INDEX = path.join(REDUCED, "tags.jsonl");

export type VocabEntry = { tag: string; note: string };

export type Picture = {
  src: string;
  out: string;
  bytes: number;
  colour: boolean;
  tags: string[];
  /** A display name typed by the operator; the file keeps its machine name. */
  name: string;
};

export function vocabulary(): VocabEntry[] {
  const parsed = JSON.parse(readFileSync(VOCABULARY, "utf8")) as { tags: VocabEntry[] };
  return parsed.tags;
}

/** Every tag ever written, by source path. Read once per process. */
export function tagIndex(): Map<string, string[]> {
  const map = new Map<string, string[]>();
  if (!existsSync(INDEX)) return map;
  for (const line of readFileSync(INDEX, "utf8").split("\n")) {
    if (!line.trim()) continue;
    try {
      const row = JSON.parse(line) as { p: string; tags: string[] };
      map.set(row.p, row.tags);
    } catch {
      /* a torn line is skipped, not a reason to stop */
    }
  }
  return map;
}

export const sidecarPath = (src: string): string => path.join(REDUCED, `${src}.tags.json`);

/* ---------- macOS Finder tags ----------
   Finder keeps tags in the extended attribute `com.apple.metadata:_kMDItemUserTags`
   as a binary plist: an array of strings. Writing it means the operator sees our
   tags in Finder and can filter by them, and Spotlight indexes them. Built as an
   XML plist and converted by `plutil`, because a binary plist by hand is not worth
   the risk. Best effort: a file system without xattrs simply does nothing. */

const FINGER_TAGS = "com.apple.metadata:_kMDItemUserTags";

export function writeFinderTags(file: string, tags: string[]): boolean {
  if (!existsSync(file)) return false;
  if (tags.length === 0) {
    try {
      execFileSync("xattr", ["-d", FINGER_TAGS, file], { stdio: "ignore" });
    } catch {
      /* nothing to remove */
    }
    return true;
  }
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><array>${tags.map((t) => `<string>${t}</string>`).join("")}</array></plist>`;
  const tmp = path.join(tmpdir(), `tags-${process.pid}.plist`);
  writeFileSync(tmp, xml);
  try {
    execFileSync("plutil", ["-convert", "binary1", tmp], { stdio: "ignore" });
    const hex = readFileSync(tmp).toString("hex");
    execFileSync("xattr", ["-wx", FINGER_TAGS, hex, file], { stdio: "ignore" });
    return true;
  } catch {
    return false;
  } finally {
    rmSync(tmp, { force: true });
  }
}

export function nameOf(src: string): string {
  const p = sidecarPath(src);
  if (!existsSync(p)) return "";
  try {
    return (JSON.parse(readFileSync(p, "utf8")) as { name?: string }).name ?? "";
  } catch {
    return "";
  }
}

export function tagsOf(src: string, index?: Map<string, string[]>): string[] {
  const cached = index?.get(src);
  if (cached) return cached;
  const p = sidecarPath(src);
  if (!existsSync(p)) return [];
  try {
    return (JSON.parse(readFileSync(p, "utf8")) as { tags?: string[] }).tags ?? [];
  } catch {
    return [];
  }
}

/** Write the sidecar and append the index. Returns what was stored. */
export function setTags(src: string, tags: string[], name?: string): string[] {
  const allowed = new Set(vocabulary().map((v) => v.tag));
  const sorted = [...new Set(tags.map((t) => t.trim().toLowerCase()).filter(Boolean))].sort();
  // A custom tag is allowed, and adopted into the vocabulary so the next page shows it.
  const fresh = sorted.filter((t) => !allowed.has(t));
  if (fresh.length) addToVocabulary(fresh);
  const p = sidecarPath(src);
  mkdirSync(path.dirname(p), { recursive: true });
  writeFileSync(
    p,
    `${JSON.stringify({ tags: sorted, updated: new Date().toISOString(), by: "astro" }, null, 1)}\n`,
  );
  const line = `${JSON.stringify({ p: src, tags: sorted })}\n`;
  writeFileSync(INDEX, existsSync(INDEX) ? readFileSync(INDEX, "utf8") + line : line);
  return sorted;
}

/** Toggle one tag on one picture. */
export function toggleTag(src: string, tag: string, on: boolean): string[] {
  const current = tagsOf(src);
  return setTags(src, on ? [...current, tag] : current.filter((t) => t !== tag));
}

/** Add a word the operator typed to the vocabulary file, with a note saying where it came from. */
function addToVocabulary(tags: string[]): void {
  if (!existsSync(VOCABULARY)) return;
  try {
    const parsed = JSON.parse(readFileSync(VOCABULARY, "utf8")) as { tags: { tag: string; note: string }[] };
    for (const tag of tags) {
      if (!parsed.tags.some((t) => t.tag === tag)) parsed.tags.push({ tag, note: "added from the tag page" });
    }
    writeFileSync(VOCABULARY, `${JSON.stringify(parsed, null, 1)}\n`);
  } catch {
    /* a broken vocabulary is not a reason to refuse the tag */
  }
}

/** Albums, largest first, from the public manifest. */
export function albums(): { album: string; files: number }[] {
  const counts = new Map<string, number>();
  const manifest = path.join(PUBLIC, "manifest.jsonl");
  if (!existsSync(manifest)) return [];
  for (const line of readFileSync(manifest, "utf8").split("\n")) {
    if (!line.trim()) continue;
    try {
      const row = JSON.parse(line) as { out: string };
      const album = row.out.split("/")[0] ?? "_";
      counts.set(album, (counts.get(album) ?? 0) + 1);
    } catch {
      /* torn line */
    }
  }
  return [...counts.entries()].map(([album, files]) => ({ album, files })).sort((a, b) => b.files - a.files);
}

/** One album's pictures, with their tags, for the page. */
export function pictures(album: string): Picture[] {
  const manifest = path.join(PUBLIC, "manifest.jsonl");
  if (!existsSync(manifest)) return [];
  const index = tagIndex();
  const rows: Picture[] = [];
  for (const line of readFileSync(manifest, "utf8").split("\n")) {
    if (!line.trim()) continue;
    try {
      const row = JSON.parse(line) as { src: string; out: string; bytes: number; colour: boolean };
      if (!row.out.startsWith(`${album}/`)) continue;
      rows.push({ ...row, tags: tagsOf(row.src, index), name: nameOf(row.src) });
    } catch {
      /* torn line */
    }
  }
  return rows.sort((a, b) => a.out.localeCompare(b.out));
}

/** Which sidecars exist, for the counts on the index. */
export function taggedCount(): number {
  let n = 0;
  const walk = (dir: string): void => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (entry.name.startsWith("_") || entry.name.startsWith(".")) continue;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.name.endsWith(".tags.json")) n += 1;
    }
  };
  if (existsSync(REDUCED)) walk(REDUCED);
  return n;
}
