# SPEC-photos-int — the photo archive page (`/photos`)

## What the page is for

One page that answers "what is the photo side of this project, and what is its state?" without
opening a terminal. It is written for the operator first and a stranger second: plain English, the
numbers measured, the faults named, and the two things that wait on a decision at the end.

It is **not** the site: the browsable archive is `photo-public/_site`, which is static and outside the
repo. This page explains that site and links to it.

Source of truth for the words: `state/SPEC-photo-reduction-int.md`. If the page and that file
disagree, the file wins and the page is wrong.

## What it owns

- the words **archive**, **public tier**, **site**, **tile** — defined on first use;
- the measured numbers, each with the row or command it came from;
- the faults of the photo work and the test that guards each;
- the two open decisions, stated as questions, not guessed.

## Inherited invariants (from the prime-mover and plate pages)

1. **Half an inch of margin, every side, at every type size** — from the shell, never re-declared
   (the first rule, operator, 2026-11-28/29). The margin is `max(12px, 3.125vw)`: a viewport fraction,
   so browser zoom grows the type and leaves the margin where it is.
2. **A number in a report is measured, not recalled**, and it carries its unit.
3. **One page, one `<main id="main">`**, one header from the shell, and the page never links to
   itself.
4. **A figure is named before it is drawn**; every figure is labelled inside — a number, a title,
   axis labels and units, a legend.
5. **Palette PNG is the public tier; the archive is colour.** The page says which copy is the record.
6. **No dead controls.** The page has no controls; its only links are to the site, the plan files and
   the specs.

## Layout, top to bottom

| # | block | must contain |
|---|---|---|
| 1 | what this is | one paragraph: three trees, one manifest, the site is a rendering |
| 2 | the numbers, now | a table: rows, bytes, files, albums, tiles, pages — each with its source |
| 3 | Fig. P1 · the pipeline | the six stages from `Photos.sqlite` and the zips to publish, labelled |
| 4 | Fig. P2 · what each tier weighs | two bars, **linear** from 0 to 45 GB, values printed; the site's 44 MB of pages is not a bar (operator, 2026-11-30: "right now the bars are not to scale") |
| 5 | one file, one row | the manifest row, field by field, and the status counts |
| 6 | the naming rule | the rule, three worked examples, 39,378 applied and 55,899 waiting |
| 7 | tags that travel | the sidecar, the Finder tag, the index, the ten-word vocabulary |
| 8 | the site | structure, page weight, tiles, pagination, the tag filter |
| 9 | faults and their guards | one row per fault, the test that keeps it fixed |
| 10 | what waits on the operator | the second plan, the bucket, the deposit (and why it is blocked) |

## Checks that can fail

- `node app/scripts/check-pages.mjs /photos` — 200, one `main`, one header, no self-link.
- A browser read of `main`'s computed style: `padding-left` is 3.125% of the viewport (48 px on a
  1536 px window), at every zoom level, not 0 and not a page's own value.
- The page's numbers equal the manifest and the site's own build output; a stale number is a fault.
- `grep` the page for a link to itself (`href="/photos"`) — none.
