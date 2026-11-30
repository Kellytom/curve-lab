/**
 * The site builder, on a throwaway tree.
 *
 * Three faults this guards, all found on 2026-11-29 after the naming pass:
 *
 *   - `--thumbs-only` built no thumbnails at all: pages were skipped in that mode, and
 *     only the page builder ever called the thumbnail writer, so 127,000 pictures had
 *     no 240 px tile and every grid was grey;
 *   - a thumbnail that failed linked the FULL file (one page once served 3.3 GB);
 *   - a `--shard` run, used to fill the cache in parallel, wrote `index.json` with a
 *     quarter of the files in it.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const REPO = fileURLToPath(new URL("../..", import.meta.url));
const SCRIPT = path.join(REPO, "scripts", "photo-site.ts");
const key = (out: string) => createHash("sha1").update(out).digest("hex").slice(0, 16);

async function tree(files: string[]): Promise<{ publicRoot: string; archiveRoot: string }> {
  const base = mkdtempSync(path.join(tmpdir(), "photo-site-"));
  const publicRoot = path.join(base, "photo-public");
  const archiveRoot = path.join(base, "photo-reduced");
  mkdirSync(path.join(publicRoot, "Album"), { recursive: true });
  mkdirSync(archiveRoot, { recursive: true });
  const rows: string[] = [];
  for (const out of files) {
    const full = path.join(publicRoot, out);
    mkdirSync(path.dirname(full), { recursive: true });
    await sharp({ create: { width: 400, height: 300, channels: 3, background: "#888" } })
      .png()
      .toFile(full);
    rows.push(JSON.stringify({ src: out, out, bytes: statSync(full).size, colour: false }));
  }
  writeFileSync(path.join(publicRoot, "manifest.jsonl"), `${rows.join("\n")}\n`);
  return { publicRoot, archiveRoot };
}

function run(publicRoot: string, archiveRoot: string, args: string[]) {
  const result = spawnSync(process.execPath, [SCRIPT, ...args], {
    cwd: REPO,
    encoding: "utf8",
    env: { ...process.env, PHOTO_PUBLIC: publicRoot, PHOTO_ARCHIVE: archiveRoot },
  });
  assert.equal(result.status, 0, `site builder failed: ${result.stderr.slice(-400)}`);
  return result.stdout;
}

test("a thumbs-only run writes the tile the grid names", async () => {
  const { publicRoot, archiveRoot } = await tree(["Album/a.png"]);
  run(publicRoot, archiveRoot, ["--thumbs-only"]);
  const tile = path.join(publicRoot, "_thumbs", `${key("Album/a.png")}.jpg`);
  assert.ok(existsSync(tile), "no thumbnail was written by --thumbs-only");
  const meta = await sharp(tile).metadata();
  assert.ok((meta.width ?? 0) <= 240 && (meta.height ?? 0) <= 240, "the tile is not 240 px");
});

test("a built page links the thumbnail, never the full file", async () => {
  const { publicRoot, archiveRoot } = await tree(["Album/a.png"]);
  run(publicRoot, archiveRoot, ["--thumbs-only"]);
  run(publicRoot, archiveRoot, []);
  const page = readFileSync(path.join(publicRoot, "_site", "album.html"), "utf8");
  assert.match(page, new RegExp(`_thumbs/${key("Album/a.png")}\\.jpg`));
  assert.doesNotMatch(page, /src="\.\.\/Album\/a\.png"/, "the page linked the full file");
});

test("a picture with no tile is a grey tile, not the full file", async () => {
  const { publicRoot, archiveRoot } = await tree(["Album/a.png"]);
  run(publicRoot, archiveRoot, []); // no cache filled
  const page = readFileSync(path.join(publicRoot, "_site", "album.html"), "utf8");
  assert.match(page, /background:#eee/, "the missing tile is not drawn as a grey box");
  assert.doesNotMatch(page, /src="\.\.\/Album\/a\.png"/, "the page fell back to the full file");
});

test("a shard run fills tiles and leaves index.json alone", async () => {
  const { publicRoot, archiveRoot } = await tree(["Album/a.png", "Album/b.png"]);
  mkdirSync(path.join(publicRoot, "_site"), { recursive: true });
  const index = JSON.stringify({ albums: [], files: 999 }, null, 1);
  writeFileSync(path.join(publicRoot, "_site", "index.json"), index);
  run(publicRoot, archiveRoot, ["--shard", "0/2"]);
  assert.equal(readFileSync(path.join(publicRoot, "_site", "index.json"), "utf8"), index);
  assert.ok(existsSync(path.join(publicRoot, "_thumbs", `${key("Album/a.png")}.jpg`)));
});
