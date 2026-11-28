# PORT-LINUX — what it would take to move curve-lab to Linux

Written 2026-11-28. The question: code only, with sample pictures and all the curves, how far does the
project travel? Answer first: **most of it travels unchanged, the photo pipeline needs its macOS tool
swapped for a Linux one, and the AppleScript door is dropped — not rewritten.** Estimate: **one to two
days**, no architectural change.

## What already moves without a line changed

| piece | why it is portable |
|---|---|
| **Node 24 + TypeScript** (`scripts/*.ts`, `tests/js/*.test.ts`) | same runtime, same files; nothing imports a macOS API |
| **Python** (`curve_lab/`, `scripts/*.py`, `tests/`) | standard library and maths only |
| **Astro app** (`app/`) | `npm ci`, `prisma generate`, `npm run build` |
| **The data** | SQLite (`dev.db`), JSONL manifests, SVG, PNG, JPEG — all portable |
| **The curves** | text records + SVG figures; the archive is copied, not converted |
| **The archive and public tier** | plain folders; `manifest.jsonl` is the index |

## What must be swapped

Measured by grep over the source (ignoring `node_modules`, `.venv`, `app/dist`):

| macOS thing | files | Linux replacement |
|---|---|---|
| **`sips`** (resize, format, greyscale) | 7: `photo-reduce.ts`, `photo-derivatives.ts`, `photo-gallery.ts`, `photo-site.ts`, `lib/photo-process.ts`, `print_plates.mjs`, `book_export.mjs` | **ImageMagick**: `magick in -resize 1200x1200 -colorspace Gray -quality 65 out.jpg`; or `libvips` (`vipsthumbnail`) for speed |
| **`osascript`** (Photos.app) | 3: `photo-reduce.ts` (`--run`), `netmon/daemon.ts`, `set_window_geometry.py` | **drop the Photos door** — `photo-db.ts` already reads `Photos.sqlite` and `originals/` with `sqlite3` and plain paths; netmon and window geometry are Mac-only toys |
| **`avconvert`** (video presets) | 2: `photo-process.ts`, `photo-reduce.ts` | **ffmpeg**: `ffmpeg -i in.mov -c:v libx265 -crf 28 out.mov` |
| **`pbcopy`** | 2 | `xclip -selection clipboard` or `wl-copy` |
| **`open -a`** | 1 | `xdg-open` |
| **hardcoded `/Users/thomaskelly`** | **1** (`scripts/said.py`) | `Path.home()` — the other 49 hits were `app/dist` build output |
| **Homebrew limits in `AGENTS.md`** | docs | becomes "use the distro package, or the vendor binary" |

The greyscale step needs one line of care: on macOS it used the ColorSync profile
`Generic Gray Gamma 2.2`. On Linux, ImageMagick's `-colorspace Gray` lands close enough for the public
tier; if exact tone matters, use `-profile` with an sRGB→Gray ICC file.

**HEIC is the one real risk.** `sips` reads and writes HEIC because macOS ships the codec. On Linux you
need `libheif` (`heif-convert`) or ImageMagick built with the heif delegate, and `apt install
libheif-examples` is the usual route. Without it, 3,135 HEIC originals in the archive cannot be
converted — they can still be copied and served as-is.

## What cannot move, and does not need to

- **Photos.app and its AppleScript.** macOS only. The database route replaces it: copy
  `Photos Library.photoslibrary` to the Linux box, run `photo-db.ts`, and the plan is built with
  `sqlite3` and `fs` alone.
- **The library's iCloud downloads.** They must happen on the Mac before the copy.

## What to carry across

| what | size |
|---|---|
| the repository (code, records, docs, `.git`) | about 1 GB with history; the source alone is tens of MB |
| the curves: 412 records, figures, plates | a few hundred MB, of which a *sample* is a few MB |
| a sample of photographs | 20 files ≈ 5 MB; the public tier of the whole set is about 6 GB |

**"Code only, sample pictures, all the curves" is well under 100 MB**, and the whole archive is 44 GB
on top if wanted.

## The checklist, in order

1. `git clone` on the Linux box; `npm ci` in `app/`; `npx prisma generate`; `npx prisma db push`.
2. `python3 -m venv .venv`; `pip install -r requirements.txt` if one exists, else the imports the tests
   name; `node --test tests/*.test.ts` and `.venv/bin/python -m unittest discover tests`.
3. Replace `sips` in the seven files with `magick`; keep the **same output names and sizes**, then run
   the parity check: one source image through both platforms and compare dimensions, bytes and a
   side-by-side look.
4. Point `PHOTO_ROOT`-style constants at the copied library; run `photo-db.ts`, then `photo-reduce.ts`
   on twenty files.
5. `apt install libheif-examples ffmpeg pngquant oxipng` — the four external tools the pipeline needs.
6. Playwright: `npx playwright install --with-deps` for `scripts/shot.mjs` and the browser checks.

## The honest summary

**Two days, seven files of image code, one dropped integration (Photos.app), and one codec to install.**
The curves, the app, the data and the archive are already portable; the macOS dependency is confined to
the photograph pipeline, which was written last and is the least entangled part of the project.
