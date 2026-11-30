/**
 * photo-site.ts — the static site: albums, pages, thumbnails, and a search index.
 *
 *   node scripts/photo-site.ts                # build from what photo-public has
 *   node scripts/photo-site.ts --thumbs-only  # just fill the thumbnail cache
 *
 * Reads ~/Pictures/photo-public/manifest.jsonl and writes a site **inside** that
 * folder, at `_site/`, so every link is relative and the whole thing can be zipped,
 * moved to a bucket, or opened from a USB stick with no server:
 *
 *   photo-public/
 *     _site/index.html            the album list
 *     _site/<album>.html          one album
 *     _site/index.json            what search and filtering read
 *     _thumbs/<hash>.png          240 px, for the grid
 *     <album>/<file>.png          the full public copy
 *
 * Page weight is the thing being designed. A 60-photo album at 90 KB a file would
 * be 5.4 MB; with 240 px thumbnails it is under 1 MB, and the full copy is only
 * fetched when someone clicks.
 */

import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import path from "node:path";
import sharp from "sharp";

// `PHOTO_PUBLIC` and `PHOTO_ARCHIVE` let a test build a throwaway tree; the defaults
// are the two folders this Mac uses.
const ROOT = process.env.PHOTO_PUBLIC ?? path.join(homedir(), "Pictures", "photo-public");
const MANIFEST = path.join(ROOT, "manifest.jsonl");
const SITE = path.join(ROOT, "_site");
const THUMBS = path.join(ROOT, "_thumbs");
const TAGS = path.join(
  process.env.PHOTO_ARCHIVE ?? path.join(homedir(), "Pictures", "photo-reduced"),
  "tags.jsonl",
);
const THUMB_PX = 240;
const perPageArg = process.argv.indexOf("--per-page");
const PER_PAGE = perPageArg >= 0 ? Number(process.argv[perPageArg + 1]) || 240 : 240;

const argv = process.argv.slice(2);
const THUMBS_ONLY = argv.includes("--thumbs-only");

/** `--shard 0/4` fills a quarter of the thumbnail cache; used by parallel background runs. */
const shardAt = argv.indexOf("--shard");
const [SHARD_INDEX, SHARD_COUNT] = shardAt >= 0 ? argv[shardAt + 1].split("/").map(Number) : [0, 1];
const SHARDED = SHARD_COUNT > 1 && Number.isFinite(SHARD_INDEX);
const thumbsOnly = THUMBS_ONLY || SHARDED;

type Item = { src: string; out: string; bytes: number; colour: boolean };

if (!existsSync(MANIFEST)) {
  console.error(`no manifest at ${MANIFEST} — run photo-derivatives.ts first`);
  process.exit(2);
}

const items: Item[] = readFileSync(MANIFEST, "utf8")
  .split("\n")
  .filter(Boolean)
  .flatMap((line) => {
    try {
      return [JSON.parse(line) as Item];
    } catch {
      return [];
    }
  })
  .filter((it) => existsSync(path.join(ROOT, it.out)))
  .filter((_, i) => (SHARDED ? i % SHARD_COUNT === SHARD_INDEX : true));

const tagOf = new Map<string, string[]>();
if (existsSync(TAGS)) {
  for (const line of readFileSync(TAGS, "utf8").split("\n")) {
    if (!line.trim()) continue;
    try {
      const row = JSON.parse(line) as { p: string; tags: string[] };
      tagOf.set(row.p, row.tags);
    } catch {
      /* torn line */
    }
  }
}
console.log(`${tagOf.size} of ${items.length} pictures carry tags`);

mkdirSync(SITE, { recursive: true });
mkdirSync(THUMBS, { recursive: true });

/* ---------- thumbnails ---------- */

let thumbMade = 0;
const thumbPath = (item: Item) =>
  path.join(THUMBS, `${createHash("sha1").update(item.out).digest("hex").slice(0, 16)}.jpg`);

/** The grid's own link: the cached thumbnail when it is fresh, else nothing (a grey tile). */
function thumbOf(item: Item): string {
  const out = thumbPath(item);
  const full = path.join(ROOT, item.out);
  if (existsSync(out) && existsSync(full) && statSync(out).mtimeMs >= statSync(full).mtimeMs) {
    return `../_thumbs/${path.basename(out)}`;
  }
  return "";
}

/**
 * Write one thumbnail. `sharp` is in-process (about 20 ms a file); `sips` forks a
 * process for the same picture (about 500 ms), so it is the fallback for a format
 * sharp cannot read, and a second failure is a grey tile, never the full file —
 * one page once linked 3.3 GB of images while the cache caught up (SPEC §14).
 */
async function makeThumb(item: Item): Promise<boolean> {
  const out = thumbPath(item);
  const full = path.join(ROOT, item.out);
  if (existsSync(out) && statSync(out).mtimeMs >= statSync(full).mtimeMs) return false;
  try {
    await sharp(full)
      .rotate()
      .resize(THUMB_PX, THUMB_PX, { fit: "inside" })
      .jpeg({ quality: 60 })
      .toFile(out);
    thumbMade += 1;
    return true;
  } catch {
    try {
      execFileSync(
        "sips",
        ["-Z", String(THUMB_PX), "-s", "format", "jpeg", "-s", "formatOptions", "60", full, "--out", out],
        { stdio: "ignore" },
      );
      thumbMade += 1;
      return true;
    } catch {
      return false;
    }
  }
}

if (thumbsOnly) {
  let done = 0;
  let skipped = 0;
  for (const item of items) {
    if (await makeThumb(item)) done += 1;
    else skipped += 1;
    if ((done + skipped) % 2000 === 0) console.log(`  ${done + skipped}/${items.length} · ${done} written`);
  }
  console.log(
    `${items.length} pictures in this shard, ${thumbMade} thumbnails made, ${skipped} already had one or failed`,
  );
  process.exit(0);
}

/* ---------- group ---------- */

const byAlbum = new Map<string, Item[]>();
for (const item of items) {
  const album = item.out.split("/")[0] ?? "_";
  const list = byAlbum.get(album) ?? [];
  list.push(item);
  byAlbum.set(album, list);
}

const slug = (text: string) =>
  text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || "album";

const kb = (n: number) => (n / 1024).toFixed(0);
const mb = (n: number) => (n / 1e6).toFixed(2);
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");

/** `_by-year/2002` is the sink for photos in no album; show it as the year alone. */
const displayName = (album: string) => album.replace(/^_by-year\//, "");

const CSS = `
:root{--ink:#111;--dim:#666;--line:#e3e3e3;--bg:#fafafa}
*{box-sizing:border-box}
body{margin:0;padding:1.5rem 2rem 4rem;font:14px/1.45 -apple-system,system-ui,sans-serif;color:var(--ink);background:var(--bg)}
h1{font-size:1.35rem;margin:0 0 .2rem}
p.sub{color:var(--dim);margin:0 0 1.5rem}
nav{position:sticky;top:0;background:var(--bg);padding:.4rem 0 1rem;border-bottom:1px solid var(--line);margin-bottom:1rem}
a{color:#123a63}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:.9rem}
.albums{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:1rem}
figure{margin:0;background:#fff;border:1px solid var(--line);border-radius:6px;overflow:hidden}
figure img{display:block;width:100%;height:160px;object-fit:cover;background:#eee}
figcaption{padding:.35rem .5rem;font-size:12px;color:var(--dim);display:flex;justify-content:space-between;gap:.5rem}
figcaption b{color:var(--ink);font-weight:500;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.card{padding:.7rem .8rem;background:#fff;border:1px solid var(--line);border-radius:8px}
.card b{display:block;font-size:1rem;margin-bottom:.15rem}
.card span{color:var(--dim);font-size:12px}
`;

/* ---------- an album page ---------- */

function albumPage(
  album: string,
  list: Item[],
  part: number,
  parts: number,
): { file: string; html: string; weight: number } {
  const sorted = [...list].sort((a, b) => a.out.localeCompare(b.out));
  let weight = 0;
  const figures = sorted
    .map((item) => {
      const t = thumbOf(item);
      const name = item.out.split("/").slice(1).join("/");
      const tags = tagOf.get(item.src) ?? [];
      // Only a real thumbnail counts: an empty path resolves to the folder itself, and
      // statSync on that reported an album at 73.6 MB when it was 240 grey tiles.
      weight +=
        t && existsSync(path.join(ROOT, t.replace("../", "")))
          ? statSync(path.join(ROOT, t.replace("../", ""))).size
          : 0;
      const picture = t
        ? `<img loading="lazy" src="${encodeURI(t)}" alt="${esc(name)}">`
        : `<span style="display:block;height:160px;background:#eee"></span>`;
      return `<figure data-tags="${esc(tags.join(" "))}"><a href="../${encodeURI(item.out)}" target="_blank">${picture}</a>
<figcaption><b>${esc(name)}</b><span>${kb(item.bytes)} KB${item.colour ? " · colour" : ""}${
        tags.length ? " · " + tags.join(", ") : ""
      }</span></figcaption></figure>`;
    })
    .join("\n");

  const bytes = list.reduce((n, i) => n + i.bytes, 0);
  const albumTags = [...new Set(list.flatMap((i) => tagOf.get(i.src) ?? []))].sort();
  const file = parts > 1 ? `${slug(album)}-${part + 1}.html` : `${slug(album)}.html`;
  const html = `<!doctype html><meta charset="utf-8"><title>${esc(displayName(album))}</title>
<meta name="viewport" content="width=device-width,initial-scale=1">
<style>${CSS}</style>
<p><a href="index.html">← all albums</a>${
    parts > 1
      ? ` · page ${part + 1} of ${parts} · ${part > 0 ? `<a href="${slug(album)}-${part}.html">previous</a>` : ""}${
          part < parts - 1 ? ` <a href="${slug(album)}-${part + 2}.html">next</a>` : ""
        }`
      : ""
  }</p>
<h1>${esc(displayName(album))}${parts > 1 ? ` <span style="color:#666;font-weight:400;font-size:.9rem">${part + 1}/${parts}</span>` : ""}</h1>
<p class="sub">${list.length} files${parts > 1 ? ` on this page of ${parts}` : ""} · ${mb(bytes)} MB · click a picture for the full copy</p>
<input id="q" placeholder="filter by name…" autocomplete="off"
  style="width:100%;max-width:28rem;padding:.5rem .7rem;margin-bottom:1rem;border:1px solid #ccc;border-radius:6px;font:inherit">
<div id="tagbar" style="margin-bottom:1rem;font-size:12px">${
    albumTags.length
      ? `<b style="margin-right:.5rem">tags:</b>` +
        albumTags.map((t) => `<button class="tag" data-tag="${t}">${t}</button>`).join(" ")
      : ""
  }</div>
<div class="grid" id="g">${figures}</div>
<style>.tag{margin-right:.35rem;padding:.15rem .5rem;border:1px solid #ccc;background:#fff;border-radius:999px;font:inherit;cursor:pointer}
.tag.on{background:#123a63;color:#fff;border-color:#123a63}</style>
<script>
let activeTag = null;
const tagButtons = [...document.querySelectorAll('.tag')];
const q=document.getElementById('q'), figs=[...document.querySelectorAll('#g figure')];
function apply(){
  const v=q.value.trim().toLowerCase();
  let shown=0;
  for(const f of figs){
    const text=f.textContent.toLowerCase();
    const tags=(f.dataset.tags||'').split(' ').filter(Boolean);
    const hit=(!v||text.includes(v))&&(!activeTag||tags.includes(activeTag));
    f.style.display=hit?'':'none'; if(hit)shown++;
  }
  document.querySelector('p.sub').textContent=shown+' of '+figs.length+' files shown'+(activeTag?' · tag '+activeTag:'');
}
for(const b of tagButtons) b.addEventListener('click',()=>{
  const t=b.dataset.tag; activeTag = activeTag===t?null:t;
  for(const x of tagButtons) x.classList.toggle('on', x.dataset.tag===activeTag);
  apply();
});
let t;q.addEventListener('input',()=>{clearTimeout(t);t=setTimeout(()=>{
  apply();
},120)});
apply();
</script>
`;
  return { file, html, weight };
}

/* ---------- build ---------- */

const pages: { file: string; html: string; weight: number }[] = [];
const index: { album: string; page: string; files: number; bytes: number; year: string }[] = [];

/** A year for grouping: `_by-year/2019`, or a 4-digit year anywhere in the album name. */
const yearOf = (album: string): string => {
  const m = /_by-year\/(\d{4})/.exec(album) ?? /\b(19\d{2}|20\d{2})\b/.exec(album);
  return m ? m[1] : "undated";
};

for (const [album, list] of [...byAlbum.entries()].sort((a, b) => b[1].length - a[1].length)) {
  const parts = Math.max(1, Math.ceil(list.length / PER_PAGE));
  for (let part = 0; part < parts; part += 1) {
    const slice = list.slice(part * PER_PAGE, (part + 1) * PER_PAGE);
    const page = albumPage(album, slice, part, parts);
    // `page.weight` stays what `albumPage` summed — the tiles the grid fetches. Summing
    // the full copies here reported an album of 240 tiles as 73.60 MB (register row 79).
    pages.push(page);
  }
  index.push({
    album,
    page: parts > 1 ? `${slug(album)}-1.html` : `${slug(album)}.html`,
    files: list.length,
    bytes: list.reduce((n, i) => n + i.bytes, 0),
    year: yearOf(album),
  });
}

// A shard run must not write the index: it holds a quarter of the files.
if (!SHARDED) {
  writeFileSync(
    path.join(SITE, "index.json"),
    `${JSON.stringify({ albums: index, files: items.length }, null, 1)}\n`,
  );
}

if (!thumbsOnly) {
  for (const page of pages) writeFileSync(path.join(SITE, page.file), page.html);

  const cardOf = (row: (typeof index)[number]) => {
    const cover = byAlbum.get(row.album)?.[0];
    const t = thumbOf(cover);
    return `<div class="card"><a href="${row.page}"><img loading="lazy" src="${encodeURI(t)}" alt="" style="width:100%;height:140px;object-fit:cover;border-radius:4px;margin-bottom:.5rem"></a>
<b><a href="${row.page}">${esc(displayName(row.album))}</a></b><span>${row.files} files · ${mb(row.bytes)} MB</span></div>`;
  };

  const years = [...new Set(index.map((r) => r.year))].sort((a, b) =>
    a === "undated" ? 1 : b === "undated" ? -1 : b.localeCompare(a),
  );
  const nav = years.map((y) => `<a href="#y-${y}">${y}</a>`).join(" · ");
  const cards = years
    .map((y) => {
      const rows = index.filter((r) => r.year === y).sort((a, b) => b.files - a.files);
      const total = rows.reduce((n, r) => n + r.bytes, 0);
      return `<h2 id="y-${y}" style="margin:2rem 0 .8rem;font-size:1.05rem">${y}<span style="color:#666;font-weight:400;font-size:.85rem;margin-left:.6rem">${rows.length} albums · ${mb(total)} MB</span></h2>
<div class="albums">${rows.map(cardOf).join("\n")}</div>`;
    })
    .join("\n");

  const totalBytes = items.reduce((n, i) => n + i.bytes, 0);
  writeFileSync(
    path.join(SITE, "index.html"),
    `<!doctype html><meta charset="utf-8"><title>photo archive</title>
<meta name="viewport" content="width=device-width,initial-scale=1">
<style>${CSS}</style>
<h1>Photo archive</h1>
<p class="sub">${items.length} files in ${index.length} albums · ${mb(totalBytes)} MB · static HTML, no server, no database</p>
<input id="q" placeholder="filter albums…" autocomplete="off"
  style="width:100%;max-width:28rem;padding:.5rem .7rem;margin-bottom:1.2rem;border:1px solid #ccc;border-radius:6px;font:inherit">
<nav style="font-size:13px">${nav}</nav>
<div id="a">${cards}</div>
<script>
const q=document.getElementById('q'), cards=[...document.querySelectorAll('#a .card')];
let t;q.addEventListener('input',()=>{clearTimeout(t);t=setTimeout(()=>{
  const v=q.value.trim().toLowerCase();
  for(const c of cards){c.style.display=(!v||c.textContent.toLowerCase().includes(v))?'':'none';}
},120)});
</script>
`,
  );
}

const heaviest = pages
  .map((p) => ({ file: p.file, weight: p.weight }))
  .sort((a, b) => b.weight - a.weight)[0];
console.log(`${items.length} files, ${byAlbum.size} albums`);
console.log(`${thumbsOnly ? "thumbnails only" : "pages written"} to ${SITE}`);
console.log(`thumbnails made this run: ${thumbMade}`);
if (heaviest) console.log(`heaviest album page of thumbnails: ${mb(heaviest.weight)} MB (${heaviest.file})`);
