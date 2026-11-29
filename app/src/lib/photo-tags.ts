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

import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import path from "node:path";

export const REDUCED = path.join(homedir(), "Pictures", "photo-reduced");
export const PUBLIC = path.join(homedir(), "Pictures", "photo-public");
export const VOCABULARY = path.join(REDUCED, "tags.json");
export const INDEX = path.join(REDUCED, "tags.jsonl");

export type VocabEntry = { tag: string; note: string };

export type Picture = { src: string; out: string; bytes: number; colour: boolean; tags: string[] };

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
export function setTags(src: string, tags: string[]): string[] {
  const allowed = new Set(vocabulary().map((v) => v.tag));
  const sorted = [...new Set(tags.filter((t) => allowed.has(t)))].sort();
  if (sorted.length !== new Set(tags).size) {
    const refused = tags.filter((t) => !allowed.has(t));
    if (refused.length) throw new Error(`not in the vocabulary: ${refused.join(", ")}`);
  }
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
      rows.push({ ...row, tags: tagsOf(row.src, index) });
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
