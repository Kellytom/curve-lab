/**
 * photo-tagger.ts — a page for tagging, on localhost, that writes the sidecars.
 *
 *   node scripts/photo-tagger.ts            # http://127.0.0.1:8090
 *   node scripts/photo-tagger.ts --port 8091
 *
 * The static site under `_site/` is read-only: a browser cannot write a file, so
 * `photo-tag.ts` is a command line. This is the same job with a page: the grid, the
 * tag buttons, and one endpoint that writes `IMG_1234.jpg.tags.json` beside the
 * picture — the same sidecar the command line writes, so both stay the truth.
 *
 * Bound to 127.0.0.1 only. No auth, because it is not on the network.
 *
 * Keys: click a tag to toggle it. `n`/`p` (or arrows) move between pictures,
 * `1`–`9` toggle the tags in the bar, `d` marks `diagram`, `a` marks `art`.
 */

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { homedir } from "node:os";
import path from "node:path";

const ROOT = path.join(homedir(), "Pictures", "photo-reduced");
const PUBLIC = path.join(homedir(), "Pictures", "photo-public");
const MANIFEST = path.join(ROOT, "manifest.jsonl");
const PUBLIC_MANIFEST = path.join(PUBLIC, "manifest.jsonl");
const VOCAB_FILE = path.join(ROOT, "tags.json");
const TAGS_INDEX = path.join(ROOT, "tags.jsonl");

const argv = process.argv.slice(2);
const portArg = argv.indexOf("--port");
const PORT = portArg >= 0 ? Number(argv[portArg + 1]) || 8090 : 8090;
const HOST = "127.0.0.1";

/* ---------- the vocabulary ---------- */

const vocab = (() => {
  const parsed = JSON.parse(readFileSync(VOCAB_FILE, "utf8")) as { tags: { tag: string; note: string }[] };
  return parsed.tags;
})();
const allowed = new Set(vocab.map((v) => v.tag));

/* ---------- what the page needs ---------- */

type PublicRow = { src: string; out: string; bytes: number; colour: boolean };

const publicRows: PublicRow[] = readFileSync(PUBLIC_MANIFEST, "utf8")
  .split("\n")
  .filter(Boolean)
  .flatMap((line) => {
    try {
      return [JSON.parse(line) as PublicRow];
    } catch {
      return [];
    }
  });

const byAlbum = new Map<string, PublicRow[]>();
for (const row of publicRows) {
  const album = row.out.split("/")[0] ?? "_";
  const list = byAlbum.get(album) ?? [];
  list.push(row);
  byAlbum.set(album, list);
}

/** A sidecar beside the archive file, keyed by the path the site already uses. */
const sidecar = (src: string) => path.join(ROOT, `${src}.tags.json`);

const tagCache = new Map<string, string[]>();
if (existsSync(TAGS_INDEX)) {
  for (const line of readFileSync(TAGS_INDEX, "utf8").split("\n")) {
    if (!line.trim()) continue;
    try {
      const row = JSON.parse(line) as { p: string; tags: string[] };
      tagCache.set(row.p, row.tags);
    } catch {
      /* torn line */
    }
  }
}

function tagsOf(src: string): string[] {
  return tagCache.get(src) ?? [];
}

function writeTags(src: string, tags: string[]): string[] {
  const sorted = [...new Set(tags.filter((t) => allowed.has(t)))].sort();
  const p = sidecar(src);
  mkdirSync(path.dirname(p), { recursive: true });
  writeFileSync(p, `${JSON.stringify({ tags: sorted, updated: new Date().toISOString(), by: "photo-tagger" }, null, 1)}\n`);
  // the index is append-only here; the site takes the last line per path
  tagCache.set(src, sorted);
  const line = `${JSON.stringify({ p: src, tags: sorted })}\n`;
  writeFileSync(TAGS_INDEX, existsSync(TAGS_INDEX) ? readFileSync(TAGS_INDEX, "utf8") + line : line);
  return sorted;
}

const slug = (text: string) =>
  text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "album";

/* ---------- the page ---------- */

const CSS = `
body{font:14px/1.4 -apple-system,system-ui,sans-serif;margin:0;padding:0.5in;background:#fafafa;color:#111}
h1{font-size:1.2rem;margin:0 0 .5rem}
a{color:#123a63}
.bar{position:sticky;top:0;background:#fafafa;padding:.4rem 0;border-bottom:1px solid #e3e3e3;z-index:2;display:flex;gap:.35rem;flex-wrap:wrap;align-items:center}
.tag{padding:.2rem .55rem;border:1px solid #ccc;background:#fff;border-radius:999px;font:inherit;cursor:pointer}
.tag.on{background:#123a63;color:#fff;border-color:#123a63}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:.8rem;margin-top:1rem}
figure{margin:0;background:#fff;border:1px solid #e3e3e3;border-radius:6px;overflow:hidden}
figure.focus{outline:2px solid #123a63}
img{display:block;width:100%;height:150px;object-fit:contain;background:#eee}
figcaption{padding:.3rem .45rem;font-size:12px}
figcaption b{display:block;font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.t{color:#123a63}
`;

const page = (only: string | null, from: number) => `<!doctype html><meta charset="utf-8">
<title>tag the pictures</title><meta name="viewport" content="width=device-width,initial-scale=1">
<style>${CSS}</style>
<h1>Tag the pictures</h1>
<p>Albums: ${[...byAlbum.keys()].sort().map((a) => `<a href="/?album=${encodeURIComponent(a)}">${a}</a>`).join(" · ")}</p>
${
    only
      ? ""
      : `<p style="color:#666">Choose an album above; each one is its own page.</p>`
  }
${[...byAlbum.entries()]
  .filter(([album]) => (only ? album === only : false))
  .sort((a, b) => a[0].localeCompare(b[0]))
  .map(([album, all]) => {
    const list = all.slice(from, from + 120);
    const figures = list
      .map((row) => {
        const src = row.src;
        const tags = tagsOf(src);
        const name = row.out.split("/").slice(1).join("/");
        return `<figure data-src="${src.replace(/"/g, "&quot;")}" data-tags="${tags.join(" ")}">
<img loading="lazy" src="/img/${encodeURIComponent(row.out)}" alt="">
<figcaption><b>${name}</b><span class="t">${tags.join(" ") || "—"}</span></figcaption></figure>`;
      })
      .join("\n");
    return `<h2 id="${slug(album)}">${album} <span style="color:#777;font-weight:400">${all.length} pictures${
      all.length > 120 ? ` · showing ${from + 1}–${Math.min(from + 120, all.length)}` : ""
    }</span></h2>
${all.length > 120 ? `<p>${from > 0 ? `<a href="/?album=${encodeURIComponent(album)}&from=${Math.max(0, from - 120)}">← previous</a>` : ""}
${from + 120 < all.length ? ` <a href="/?album=${encodeURIComponent(album)}&from=${from + 120}">next →</a>` : ""}</p>` : ""}
<div class="grid">${figures}</div>`;
  })
  .join("\n")}
<div class="bar" id="bar">
  ${vocab.map((v, i) => `<button class="tag" data-tag="${v.tag}" title="${v.note.replace(/"/g, "&quot;")}">${i + 1} ${v.tag}</button>`).join(" ")}
</div>
<script>
const bar=document.getElementById('bar');
bar.style.position='fixed'; bar.style.bottom='0'; bar.style.left='0'; bar.style.right='0';
bar.style.padding='.5rem .75rem'; bar.style.background='#fff'; bar.style.borderTop='1px solid #ddd';
document.body.style.paddingBottom='4rem';
let focus=null;
const figures=[...document.querySelectorAll('figure')];
function paint(f){
  for(const x of figures) x.classList.toggle('focus', x===f);
  const tags=(f.dataset.tags||'').split(' ').filter(Boolean);
  for(const b of bar.querySelectorAll('.tag')) b.classList.toggle('on', tags.includes(b.dataset.tag));
  f.scrollIntoView({block:'center',behavior:'smooth'});
}
function setFocus(f){ focus=f; if(f) paint(f); }
for(const f of figures) f.addEventListener('click', async (e)=>{
  setFocus(f);
  if(e.target.closest('img')) return;
});
async function toggle(tag, f){
  if(!f) return;
  const tags=(f.dataset.tags||'').split(' ').filter(Boolean);
  const on=!tags.includes(tag);
  const next=on?[...tags,tag]:tags.filter(t=>t!==tag);
  f.dataset.tags=next.sort().join(' ');
  f.querySelector('.t').textContent=next.sort().join(' ')||'—';
  paint(f);
  await fetch('/api/tag',{method:'POST',headers:{'content-type':'application/json'},
    body:JSON.stringify({src:f.dataset.src, tag, on})});
}
for(const b of bar.querySelectorAll('.tag')) b.addEventListener('click',()=>toggle(b.dataset.tag, focus));
document.addEventListener('keydown',(e)=>{
  if(e.key==='n'||e.key==='ArrowRight'){const i=figures.indexOf(focus);setFocus(figures[Math.min(figures.length-1,i+1)]||figures[0]);}
  else if(e.key==='p'||e.key==='ArrowLeft'){const i=figures.indexOf(focus);setFocus(figures[Math.max(0,i-1)]||figures[0]);}
  else if(e.key>='1'&&e.key<='9'){const b=bar.querySelectorAll('.tag')[Number(e.key)-1];if(b)toggle(b.dataset.tag,focus);}
});
</script>`;

/* ---------- the server ---------- */

const server = createServer((req, res) => {
  const url = new URL(req.url ?? "/", `http://${HOST}:${PORT}`);

  if (req.method === "GET" && url.pathname === "/") {
    res.writeHead(200, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" });
    res.end(page(url.searchParams.get("album"), Number(url.searchParams.get("from") ?? "0") || 0));
    return;
  }

  if (req.method === "GET" && url.pathname.startsWith("/img/")) {
    const rel = decodeURIComponent(url.pathname.slice(5));
    const full = path.join(PUBLIC, rel);
    if (!full.startsWith(PUBLIC) || !existsSync(full)) {
      res.writeHead(404);
      res.end("no");
      return;
    }
    res.writeHead(200, { "content-type": rel.endsWith(".png") ? "image/png" : "image/jpeg" });
    res.end(readFileSync(full));
    return;
  }

  if (req.method === "POST" && url.pathname === "/api/tag") {
    let body = "";
    req.on("data", (c) => (body += c));
    req.on("end", () => {
      try {
        const { src, tag, on } = JSON.parse(body) as { src: string; tag: string; on: boolean };
        if (!allowed.has(tag)) throw new Error(`"${tag}" is not in the vocabulary`);
        const current = tagsOf(src);
        const next = on ? [...current, tag] : current.filter((t) => t !== tag);
        const saved = writeTags(src, next);
        res.writeHead(200, { "content-type": "application/json" });
        res.end(JSON.stringify({ src, tags: saved }));
      } catch (error) {
        res.writeHead(400, { "content-type": "application/json" });
        res.end(JSON.stringify({ error: (error as Error).message }));
      }
    });
    return;
  }

  res.writeHead(404);
  res.end("not found");
});

server.listen(PORT, HOST, () => {
  console.log(`tagging page: http://${HOST}:${PORT}/`);
  console.log(`${publicRows.length} pictures in ${byAlbum.size} albums; ${vocab.length} tags in the bar`);
  console.log("writes the sidecars beside the pictures, the same files the command line writes");
});
