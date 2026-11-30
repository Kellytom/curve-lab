# SPEC — photo reduction: mirror the Photos folders, reduce the copies, keep a manifest

Status: **spec, not built.** Written 2026-11-26 for the session after `/fhandoff`.
Owner of the first build: whoever picks up `next-fhandoff-int.md` first. Read this whole file
before running anything against the library.

The operator's words, 2026-11-26 (and a correction the next day: the tree mirrors the folder
**structure**, while the files are **a quarter to a half** the size — not a same-size mirror):

> "photos take up too much room. taking the photos and pngs on this macbook pro and reducing them
> by half or more… set up a file system to mirror the photos app folders, and begin to transfer
> copies in, keeping track of what has been transferred. some might be in the cloud and have to be
> downloaded… once they are reduced i will check them quickly using apple finder, then we can delete
> the originals."

## 1. What this does, in one paragraph

Read the album and folder names out of Photos, recreate that tree on disk under
`~/Pictures/photo-reduced/`, export each photo there one at a time, recompress it to **a quarter to a
half** of its bytes, record every asset in an append-only manifest, and leave the Photos library
untouched. The folder names are mirrored; the bytes are not.
The operator checks the copies in Finder. Only then are the Photos originals deleted, by the
operator, not by a script.

## 2. The facts this Mac gives us (measured today, not assumed)

| fact | value | where |
|---|---|---|
| library | `~/Pictures/Photos Library.photoslibrary` exists | `ls` |
| library contents | **not readable from the shell: `Operation not permitted`** | TCC protects it |
| **library size** | **182 GB** — measured 2026-11-27 in Finder → Get Info | the operator read it out |
| free space | **120.25 GB** (112 GiB) on the Data volume | `df`, `system_profiler` |
| disk in use | 499.96 GB capacity, about 380 GB used | `system_profiler SPStorageDataType` |
| video tool | `/usr/bin/avconvert` exists; **no ffmpeg, no HandBrake** | `command -v` |
| `sips` | `/usr/bin/sips`; reads and writes `heic`, `jpeg`, `png`, `tiff` | `sips --formats` |
| mozjpeg | `cjpeg`, `djpeg`, `jpegtran` in `/usr/local/bin` | `command -v` |
| pngquant / oxipng / optipng / zopflipng | all in `/usr/local/bin` | `command -v` |
| **not available** | `jpegoptim`, `heif-convert`, ImageMagick, `exiftool` | `command -v` |

Two consequences:

1. **The library cannot be read from the shell.** macOS TCC blocks it. The supported door is
   AppleScript into Photos, which also triggers iCloud downloads for cloud-only assets. Direct
   reading of `originals/` and `database/Photos.sqlite` needs Full Disk Access granted to the
   terminal app in System Settings → Privacy & Security.
2. **The library size is unknown**, because it cannot be measured until access is granted. Space is
   the first thing the next session must establish, before exporting anything.

### The reduction chain, measured

On a 1600 px project plate (172,823 bytes, line art — a hard case for JPEG):

| step | bytes | share of source |
|---|---|---|
| `sips -s format jpeg -s formatOptions 80` | 117,201 | 68 % |
| `sips … formatOptions 60` | 94,171 | 54 % |
| `djpeg … \| cjpeg -quality 80` (mozjpeg) | **85,322** | **49 %** |

**mozjpeg wins at equal quality.** Use it when `sips` cannot reach the target; use `sips` when
metadata fidelity matters, because `cjpeg` drops EXIF and orientation unless the date is restored.

A mistake to encode as a rule: `sips -Z 2400` on a 1600 px file made it **larger** (194,192
bytes). Never upscale; resize only when the long side is above the cap.

### The PNG half, using the setting this project already settled

The operator's "photos and pngs" is two toolchains, not one. For PNG the project already measured the
answer in `state/PNG-COMPRESSION-int.md`: **`pngquant --quality 70-95 --speed 1`**, which took the
plate set from 17.8 MB to 6.0 MB (112.7 s, about 0.28 s/plate) with a measured maximum pixel
difference recorded per plate. Do not re-litigate that setting; reuse it, and then run `oxipng -o 2
--strip safe` if the file is still large (it is lossless and this machine has it).

A PNG in the photo set is a screenshot or an exported graphic: it will usually beat 50 % on the first
pass, and it must never be converted to JPEG (line art shows ringing). Same manifest, same rules,
`engine: "pngquant"`.

### What 182 GB against 120 GB free means

**The mirror is of the folder structure, not of the bytes.** The operator's correction, 2026-11-27:
"it is not a mirror, it is 1/4 to 1/2 the size." The album and folder names are reproduced; the files
are **a quarter to a half** of their originals, so the reduced set is **45–91 GB**, not 182 GB.

That still does not fit as one staging job, so two rules hold:

1. **Stream, never stage.** Export one asset, reduce it, write it, delete the exported original. Peak
   extra space is one file plus the reduced set — never a second copy of the library.
2. **Batch by album, and let the operator delete between batches.** At the top of the range
   (91 GB) the peak is `380 GB used + 91 GB` ≈ 471 GB of 500 GB — under 30 GB spare, which is too
   thin for macOS and for iCloud downloads. At **a third** (≈ 61 GB) the peak is ≈ 441 GB, leaving
   ≈ 59 GB. So the default targets the **lower half of the range**: aim at a third, accept up to a
   half, and stop a batch that would push free space under 40 GB.
3. **The cloud is a space trap.** If this library is set to "Optimize Mac Storage", exporting a
   cloud-only original **downloads it into the library** and grows 182 GB while the run is going. The
   first session must read that setting before exporting anything, and a batch must be small enough
   that a download surge cannot fill the disk. If the library turns out to be optimised, say so and
   stop: the plan changes from "reduce the library" to "reduce it in cloud-sized batches".

### Videos are the unknown half of "half"

182 GB of photos and videos is not 182 GB of photos. A phone library commonly spends a fifth to a
third of its bytes on video, and those are the bytes hardest to halve. `avconvert` is present, so
video can be transcoded (HEVC preset), but that is a separate quality decision and a slower run.

**Measure the video share in the inventory**, before promising "half or more": if video is 40 % of
the bytes, the photo path alone cannot reach the target and the spec must say so with the number
rather than quietly missing it.

## 3. Decisions to take before the first export

Each has a recommendation; the operator may overrule.

| # | decision | recommendation | why |
|---|---|---|---|
| D1 | what "mirror the folders" means | **albums and folders as directories**, top-level folder as parent; anything in no album goes to `_by-year/YYYY/` | Photos' albums are the folders the operator sees; the library's own `originals/` is a hash tree with no names |
| D2 | export the **original** or the **edited** version | edited (the version they see) | `using originals true` exports the pre-edit file, which will not match the album on screen |
| D3 | output format | keep the source format: HEIC stays HEIC, JPEG stays JPEG; PNG stays PNG | converting HEIC→JPEG loses the format's size advantage; keeping it is smaller |
| D4 | the size target | **a quarter to a half of the original bytes — aim at a third**, long side ≤ 3000 px | the operator, 2026-11-27: "it is 1/4 to 1/2 the size"; a third fits the disk with 59 GB spare, a half does not |
| D5 | quality floor | JPEG/HEIC quality 80 with a 3000 px long side first; if that lands above a half, try 70 once; if it still does, keep the 80 copy and record `over-target` — never chase a number into visible mush | the quality is judged in Finder by the operator, not by the ratio |
| D6 | small files | anything already under 400 KB is **copied without re-encoding** and marked `skipped-small` | re-encoding a small file costs quality and saves nothing |
| D7 | Live Photos, videos | **measure first, then decide**: keep the still, record the `.MOV` as `skipped-video` until the inventory says what videos cost; then one decision for all of them (transcode with `avconvert` or keep) | the motion is not recoverable from the still, and video is the part that decides whether "half" is reachable |
| D8 | duplicates and bursts | one manifest row per Photos asset id; never merge | deleting a duplicate is the operator's call |

## 4. The pipeline

```
Photos library  --AppleScript export-->  staging/<album>/<file>
                                                |
                                         reduce (sips / cjpeg)
                                                |
                          ~/Pictures/photo-reduced/<album>/<file>
                                                |
                                     one manifest row (JSONL)
                                                |
                                    delete the staged file
```

**One asset at a time.** Never parallel: Photos is a single application, and a failure must cost
one file, not an album.

### Where things live

| path | what |
|---|---|
| `~/Pictures/photo-reduced/` | the mirror the operator browses in Finder |
| `~/Pictures/photo-reduced/manifest.jsonl` | **the record**: append-only, one row per asset |
| `~/Pictures/photo-reduced/_staging/` | one file at a time; emptied after each success |
| `state/PHOTO-REDUCTION-int.md` | progress notes for the next session (counts, blockers) |
| `state/PROBLEMS-photo-reduction-int.md` | every fault, the operator's words, and the guard |

### The manifest row

```json
{"asset_id":"…","album":"Holiday 2019","filename":"IMG_1234.HEIC","kind":"photo",
 "original_bytes":4821330,"reduced_bytes":1912044,"ratio":0.397,
 "out_path":"Holiday 2019/IMG_1234.HEIC","sha256":"…","width":4032,"height":3024,
 "taken_at":"2019-07-14T10:22:11Z","quality":80,"engine":"sips",
 "status":"reduced","error":null,"done_at":"2026-11-27T09:14:02Z"}
```

`status` is terminal for every value except `failed`. **Resume reads the manifest and skips every
asset id already present with a terminal status** — there is no second state file to drift.

Rules the writer must hold:
- **Append, never rewrite.** A row is a fact about one attempt; a retry adds a row.
- **Never overwrite a different file.** If `out_path` exists with a different `sha256`, stop and
  record `failed: collision`.
- **Never write inside `*.photoslibrary`.** It is Photos' file, not ours.
- **Never delete anything in Photos.** The operator deletes; that is the point of the Finder check.

## 5. The order of work, and the finish line for each step

| # | step | `Proves:` |
|---|---|---|
| 1 | **Grant access.** Automation for the terminal → Photos; optionally Full Disk Access to read the library directly | `osascript -e 'tell application "Photos" to get name'` returns `Photos` without a dialog |
| 2 | **Inventory.** Album names, asset counts, local versus cloud-only, and the true library size | a printed table: N albums, M assets, X GB local, Y assets needing download |
| 3 | **Pilot: one album of about 20 assets.** Export, reduce, manifest | 20 manifest rows; every file opens (`sips -g pixelWidth`); total bytes at least halved; the operator checks that album in Finder |
| 4 | **Full run**, album by album, resumable | manifest row count equals asset count; no `failed` rows left unexplained |
| 5 | **Hand back for deletion.** A per-album summary: bytes before, after, saved | the operator deletes in Photos; the reduced tree is the archive |

**Do not run step 4 before the operator has looked at step 3.** The pilot exists so a wrong quality
setting costs twenty photos, not a library.

## 6. Risks, and what the spec does about each

| risk | what happens | guard |
|---|---|---|
| **Space** — two copies will not fit | mirror plus reduced set exceeds 112 GiB | stream one file at a time and delete the staged original immediately; refuse to start an album if free space < 1.5 × its estimated output |
| **Cloud-only assets** | export stalls while iCloud downloads | export `using originals true`; run with Photos open; one asset at a time; log a `download-slow` note instead of hanging silently |
| **Metadata loss** | `cjpeg` drops EXIF and the capture date | use `sips` by default; when mozjpeg is used, write `taken_at` into the manifest and `touch -t` the file |
| **Orientation** | a rotated photo shows sideways | never strip EXIF with `jpegtran -copy none`; after any mozjpeg path, verify one rotated photo by eye in the pilot |
| **HEIC conversion** | sips may re-encode rather than pass through | keep the format (D3); verify the first HEIC in the pilot by opening it |
| **Live Photos** | the `.MOV` is lost when the still is kept | record `skipped-video` rows so nothing is silently dropped |
| **Duplicates** | the same photo appears twice | one row per asset id; never merge |
| **A partial run** | a crash mid-album leaves a half-filled folder | the manifest is the truth; a file with no row is staged, not kept, and is deleted on the next start |
| **Deleting too early** | the originals go before the check | no script deletes from Photos, ever |

## 7. What "done" means

- Every asset in the library has a manifest row, with a terminal status.
- Each reduced file opens, and its long side is ≤ 3000 px.
- Total bytes at least halved over the whole library.
- The operator has checked the tree in Finder and said so.
- The Photos originals are then deleted by the operator, and the reduced tree plus manifest is what
  remains.

## 8. The first action of the next session

Grant the permission, then measure the three numbers that decide everything — album counts, the video
share, and whether the library is optimised:

```sh
osascript -e 'tell application "Photos" to get name'
osascript -e 'tell application "Photos" to count (every media item)'
```

Then, before any export, run a dry inventory that prints album names and counts and writes nothing.
The library size is now known (182 GB); what is still unknown is **the video share**, **the asset
count**, and **whether the library is optimised for storage**. Those three set the batch size, and the
batch size is what keeps the peak under 120 GB.

## 9. Pilot results — 2026-11-27, the first real run

Access, counts and throughput, all measured today with `scripts/photo-reduce.ts`.

### Access works, and the route is AppleScript

`tell application "Photos"` answered without a prompt: **272 albums, 99,162 media items**. The
library is still unreadable from the shell (`Operation not permitted`), so AppleScript stays the door;
no Full Disk Access is needed for the run.

### Size and space

| fact | value |
|---|---|
| library | **182 GB** (Finder → Get Info) |
| free at start | 120.25 GB / 112 GiB |
| floor for a run | **5 GiB**, the operator's number (the earlier 40 GB suggestion is withdrawn) |

### Throughput — it is download-bound, not CPU-bound

| operation | measured |
|---|---|
| AppleScript export, local asset | 0.32 s |
| `sips -Z 3000 -s formatOptions 80` | 0.37 s |
| one exported + reduced **in a chunk of 5** | **1.1 s / asset** |
| one asset exported **per Apple event** | 10–11 s / asset |
| a **cloud-backed** album ("Hotels mexico") | **20–35 s / asset** |

Two conclusions, both arithmetic:

1. **Chunk the export.** Resolving `album "X"` by name on every item cost about 10× more than the
   work itself. The script now exports in chunks (`--chunk`, default 20); per-item export is not used.
2. **The library is partly cloud-backed, and that sets the run time.** At ~1 s an asset the 99,162
   items are about **28 hours**; at ~25 s an asset they are **29 days**. Any plan must first say
   which albums need download, and treat those separately — no floor on free space protects against
   a run that is slow rather than full.

### Resulting ratios (29 assets measured)

| | value |
|---|---|
| bytes in | 83.6 MB |
| bytes out | 19.5 MB |
| **ratio** | **23.3 %** — a quarter, the low end of the 1/4–1/2 target |
| files under 400 KB, copied un-re-encoded | **68 of 98** rows |

**The 3000 px cap does the work, not the quality.** At quality 90 the ratio was still 11–18 %; at
quality 80 with the cap it was 10–21 %. The resize, not the JPEG setting, is what reaches a quarter.
Raising `--max-long-side` to 4032 (no resize on a 12 MP photo) is the lever if a larger copy is
wanted; it has not been measured yet.

### Faults found by the pilot (each now guarded)

1. **The pipeline could inflate a file.** One 0.49 MB source produced a 9.74 MB output — 1969 %.
   Fixed: if the reduced file is not smaller, the original bytes are kept and the row says
   `skipped-larger`.
2. **Per-item export was 10× slower** than chunked export; fixed as above.
3. **Duplicate filenames inside an album** now get ` (2)`, ` (3)` rather than failing the second one.

### What is proved, and what is not

- Proved: the export door works, a chunk reduces at ~1 s per local asset, the manifest is written and
  resumes, and a quarter-size copy is reached.
- **Not proved:** the long side after reduction, on a photo the operator has looked at. That is the
  next check — open one reduced file in Finder and compare it with the same photo in Photos.

## 10. The database is the source of truth — 2026-11-27

Full Disk Access landed, and the library became readable. That changed the design, because the
database and AppleScript disagree sharply:

| | AppleScript | `database/Photos.sqlite` |
|---|---|---|
| albums | **272** | **8,557** |
| assets | 99,162 | **118,612** |
| assets in no album | not enumerable | **56,341** |
| album membership rows | — | 104,391 (copies across albums) |
| videos | — | 46 (2.0 GB) |
| `count of albums` | **times out at 120 s**, twice measured | instant |
| `every media item` | times out at 120 s | instant |

So an album-by-album export would have **missed half the library**, and AppleScript could not even
enumerate the albums reliably on this size.

**The new path.** `scripts/photo-db.ts` copies the database to the temp folder, joins assets to the
album that holds them (largest album wins, so a photo in several albums is filed once), and writes
`plan.jsonl`:

```
{ asset, src, album, date, kind, bytes }
```

`scripts/photo-reduce.ts --from-plan` then reduces straight out of `originals/` — no export, no
Photos app, no iCloud round trip.

**Measured at the plan (2026-11-27):**

| | value |
|---|---|
| readable assets | **112,095** |
| bytes by the size column | **125.0 GB** |
| missing from `originals/` (cloud-only, evicted) | **6,215** |
| destinations | 256 |
| largest | `_by-year/2023` 14,597 · `Twitter` 13,031 · `_by-year/2024` 10,233 |

**Duplicates are handled by content, not by name.** `hashes.jsonl` holds `{hash, kept path}` and is
appended whenever a copy is kept; the reducer loads it at start, so the same bytes in three albums
cost one file. 661 hashes recorded in the first minutes of the plan run.

**Speed:** about **0.8 s per asset** from disk — 112,095 assets is roughly **25 hours**, resumable,
stopping at the 5 GiB floor.

## 11. Two collections, one record — 2026-11-27

**Source A: the Mac's Photos library** (118,612 assets, 125 GB) — read from the database, plan-driven.
**Source B: the Android set, via Google Photos album downloads** (131 zips so far, names like
`Copy of Core`) — read with `--from-dir`, one zip at a time.

Both write the same `manifest.jsonl`, so a file's origin is a column, not a second system.

**Names from Google.** Every album download arrives as `Copy of <album>`; that prefix is Google's
habit, not a name, and is stripped before a file stem is built. A download labelled `.` has no name at
all, so its files fall back to `_by-year/YYYY`.

**The same picture in two albums** is stored once. `aliases.jsonl` holds, for every kept file, every
album and filename it answers to. Measured at 4,410 duplicate rows: 1,990 kept files carry more than
one name. This is the input a deliberate naming pass needs.

**The naming plan.** `scripts/photo-naming.ts` is read-only and writes `naming-plan.csv`:

| proposed rule | why |
|---|---|
| a real album beats `_by-year/YYYY` | an album is a name a person chose |
| shortest album wins | the least screen-derived, the most deliberate |
| keep the original filename when it says something (`IMG_1234`) | camera names are meaningful; UUIDs and bare numbers are not |
| proposal: `<album-slug>-<original stem>` | the album is readable without opening the folder |

Of **39,378** kept files, the plan proposes a new name for all of them, because the current names are
`album-0001-date` and the proposal adds the album slug in words.

**Applied 2026-11-29** by `scripts/photo-rename.ts` (the plan file stays as the proposal; the archive
is the answer). The plan was written 2026-11-27, before the batch grew the archive to 137,526 kept
files, so it names the 39,378 it knew and every other file keeps its name. The rules the applier
keeps are in `state/DESIGN-int.md` §The naming plan is applied once.

## 12. The public tier — grey 1200 px, 6 GB, one free bucket — 2026-11-28

The operator asked for a drastic reduction so the site can live on free storage. Measured on twelve
real files from the tree (average 222 KB each), not estimated:

| setting | avg | × 54,011 | fits |
|---|---|---|---|
| colour, the archive | 332 KB | 18.3 GB | needs paid storage |
| grey 1600 q75 | 190 KB | 10.5 GB | one 10 GB tier, barely |
| **grey 1200 q65 (the public tier)** | **111 KB** | **6.1 GB** | **one 10 GB free tier, with room** |
| grey 1000 HEIC q55 | 45 KB | 2.5 GB | even 5 GB tiers, worst compatibility |

`scripts/photo-derivatives.ts` writes `~/Pictures/photo-public/` — a **separate tree**, so a change of
mind about size or colour never rewrites the archive.

**Colour is kept where it is the reference, not the decoration.** `~/Pictures/photo-reduced/keep-colour.txt`
holds one glob per line, matched against the album and the path (`Grid art/*`, `*glass*`, `Core sel/*`);
a match is written colour at q75, everything else grey at q65 with the system grey profile. Add a line,
re-run, and only the affected files change.

**Why greyscale is safe here:** most of the collection is engraving, line art and woodcut, where colour
carries nothing. It is *not* safe for stained glass, paintings and illumination — that is what the
exception file is for.

**The public tier is 16-colour palette PNG, not grey JPEG** (operator, 2026-11-28: banding is acceptable).
Measured on the same 12 files: grey JPEG q65 111 KB, pngquant 16 colours 66 KB. Per class the gain is
uneven — on PNG sources it is −41 %, on JPEG sources +6 % — because palette PNG suits line art and
screenshots and bands on photographs. The operator accepted the banding for the size and for the
uniform format, so `--palette 16` is the default and the escape hatches are:
`keep-colour.txt` (colour q75) and `keep-full.txt` (a 2000 px q80 copy the page links to).

**Speed, measured:** `pngquant --speed 1` costs 1.9 s a file; `--speed 11` costs 0.41 s and produced a
*slightly smaller* file. `oxipng -o2` saved 2 KB for 0.4 s, so it is not used. The run is therefore
about 0.3 s a file, roughly five hours for 62,607 files.

**Site shape:** HTML on Cloudflare Pages (free), the palette images in one bucket (R2 or B2, inside the
free tier), the archive tree on disk and deposited to the Internet Archive. No sharding, no monthly bill.

**Progress:** the run is resumable, skips files already written, and stops at the 5 GiB floor. At about
0.2 s a file, 54,011 files is roughly three hours.

## 13. The site — static, relative links, no server — 2026-11-28

`scripts/photo-site.ts` builds the browsable archive **inside** `photo-public/_site/`, so every link
is relative: the same folder opens from a disk, from a bucket, or from a USB stick with no server and
no database.

```
photo-public/
  _site/index.html        the album list, one card each
  _site/<album>.html      one album, a grid
  _site/index.json        what search and filtering read
  _thumbs/<hash>.png      240 px, 16 colours, ~9 KB each
  <album>/<file>.png      the public copy
```

**Page weight is the design goal**, measured on the first build: a 240 px palette thumbnail averages
**9 KB**, so a 60-photo album is about **540 KB** of grid, and the 90 KB full copy is fetched only
when a picture is clicked. Without thumbnails the same page would be 5.4 MB.

**Measured on 290 files / 4 albums** (the first slice of the public tier): site HTML 84 KB total,
thumbnails 2.6 MB, heaviest album page 1.38 MB of thumbnails for 217 files.

**Measured 2026-11-29, the whole tier:** 137,375 files in 669 albums; **141,460 tiles, 1.2 GB**, about
13.7 KB a tile at 240 px JPEG q60 (sharp); the heaviest album page is **3.30 MB of thumbnails** over
240 pictures, and its HTML is 72 KB. The weight report now sums the tiles, not the full copies — it
said 73.60 MB for the same page while summing full files (register row 79).

Rebuild after the derivative run finishes; both are read-only over `photo-public` and safe to re-run.

**Thumbnails are filled by their own mode** (2026-11-29): `node scripts/photo-site.ts --thumbs-only`
writes the 240 px tiles, and `--shard i/n` splits that across parallel background runs. The decoder is
`sharp` in-process (about 0.4 s a file on this Mac), with `sips` as the fallback; a tile that cannot be
made is a grey box, never a link to the full file. A page build never makes a tile — it only links one
that exists, so a build stays quick while the cache fills.

## 14. Tags that travel with the picture — 2026-11-28

`scripts/photo-tag.ts` writes a **sidecar beside the file** — `IMG_1234.jpg.tags.json` — so the tag
goes wherever the photo goes: copy the folder, zip it, upload it, and the tag is still there. The
sidecar is the truth; `photo-reduced/tags.jsonl` is an index rebuilt from the sidecars, so the site
reads one file instead of sixty thousand.

**The vocabulary is fixed and lives in `photo-reduced/tags.json`**: curve, diagram, art, photo, text,
person, window, ornament, reference, reject. A tag outside it is refused unless `--force`, so the set
cannot sprawl into `Art`, `artwork` and `art work`.

```sh
node scripts/photo-tag.ts --list
node scripts/photo-tag.ts --add diagram --album "Grid art"
node scripts/photo-tag.ts --suggest --album "Grid art"   # proposes, writes nothing
node scripts/photo-tag.ts --set art,curve --file "…" --dry-run
```

**The site shows them:** chips at the top of an album filter the grid by tag, the text filter still
works, and each caption lists its tags. First pass tagged 844 pictures in `Grid art` as `diagram`.

**Pagination, because a page is a page:** albums are split at 240 pictures (`--per-page`), with
previous/next links. Before it, one album page was 5.5 MB of HTML; the largest is now 205 KB.

**A missing thumbnail shows a grey tile, never the full file.** Before that rule, one page linked 3.3 GB
of images while the thumbnail job caught up.

## 15. Tagging from a page — 2026-11-28

The static site cannot write a file, so `scripts/photo-tagger.ts` serves a local page at
**`http://127.0.0.1:8090/`** that can:

- pick an album (one album per page, 120 pictures at a time),
- click a picture, then click a tag in the bar — or press **1–9** — to toggle it,
- move with **n** / **p** (or the arrow keys),
- and it writes the same sidecar the command line writes, so both are the truth.

It is bound to `127.0.0.1` only and has no auth, because it is not on the network. The tag index is
loaded once at start and appended on each change; the static site picks the change up at its next
build.

Two faults found building it, both from doing the obvious thing:

1. **It rendered every picture in one page** — 137,000 figures — and read 137,000 sidecars to draw it,
   so the first request timed out. Now one album per page, from one index read.
2. **The album page was 200,000 pixels tall** before pagination at 120.

So the two doors, and when to use which:

| | command line | page |
|---|---|---|
| bulk, by pattern | `photo-tag.ts --add diagram --album "Grid art"` | — |
| judging one picture at a time | — | the page, at speed |
| the record | the sidecar | the same sidecar |
