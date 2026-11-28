# ARCHIVE — what exists, where every copy lives, and how to read it without me

Written 2026-11-28. This file exists so the collection survives the author, the machines and the
companies. It is deliberately short and in plain English.

## What the collection is

Two things, kept apart on purpose:

| | what | where |
|---|---|---|
| **the curves** | 412 stored curve records, their figures and plates, plus the generator that makes them | the `curve-lab` git repository |
| **the photographs** | the reference images, reduced once and again for the web | `~/Pictures/photo-reduced` and `~/Pictures/photo-public` |

They are separate because they have different sizes, different formats and different lifetimes. The
curves are text and small vector files. The photographs are gigabytes of pixels.

## The photographs — three copies, three kinds

| copy | what it is | state |
|---|---|---|
| **archive** | `~/Pictures/photo-reduced/` — 43.9 GB, colour, full size, one manifest | on this machine |
| **public** | `~/Pictures/photo-public/` — ~6 GB, 1200 px, 16-colour, the website's images | on this machine |
| **cold** | a `.tar` of the archive plus its `manifest.jsonl`, deposited with the Internet Archive | **not yet made** |

The two also differ in what they *are*: the archive is the record, the public tier is a rendering of
it. The public tier can be rebuilt from the archive at any time, so it is never the copy that matters.

## The four rules that make it survive

1. **Plain formats only.** JPEG, PNG, JSONL, HTML, SVG. No database is needed to read any of it; the
   manifest is one JSON object per line and can be read with `less`.
2. **The manifest is the index.** Every file has a row: where it came from, where it went, its size,
   its sha256, whether it is a duplicate. If the folder structure is lost, the manifest rebuilds it.
3. **A copy that needs no server.** `~/Pictures/photo-public/_site/` uses relative links and opens by
   double-clicking `index.html`. A USB stick with that folder is a working archive.
4. **Two providers or none.** The website may live on a bucket; the collection never does. A bucket is
   a delivery van, not a vault.

## How to read it in twenty years

- **The photographs**: open `photo-public/_site/index.html`. No software but a browser.
- **The catalogue**: `photo-reduced/manifest.jsonl`, one line per file. `grep`, `less`, a spreadsheet.
- **The duplicates**: `photo-reduced/duplicates.csv` says which files are the same picture under two
  names; `aliases.jsonl` lists every name each kept file answers to.
- **The naming proposals**: `photo-reduced/naming-plan.csv`, written but never applied.
- **The curves**: clone the repository, `README.md`, then `docs/`.

## How to rebuild the public tier from the archive

```sh
cd curve-lab
~/node24/bin/node scripts/photo-derivatives.ts    # 1200 px, 16 colours
~/node24/bin/node scripts/photo-site.ts           # pages and thumbnails
```

Both are resumable. Expect about 0.3 s a file, six hours for the current 64,000.

## What is still owed

- [ ] the cold deposit: a tar of the archive, checksummed, uploaded to the Internet Archive
- [ ] the bucket chosen and the public tier published
- [ ] the names applied (`naming-plan.csv`) and the duplicates resolved
- [ ] one copy of everything on a disk that lives somewhere else

## The one-line version

**The files are plain, the manifest is the index, the site works from a disk, and a paid host is
optional.** Nothing else in this project needs to be true for the collection to survive.
