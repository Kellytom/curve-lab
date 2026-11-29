# SPEC — the quintic lab's save and load (one curve, JSON)

**What it is for.** Save the curve in the sandbox to a JSON file, load it back, and
read its numbers. One curve per file for now. The file carries a uid from the
database, a name, the exact six points, and every input that shaped the drawing, so
a loaded curve looks the same as the saved one.

**The operator's words, 2026-11-28:** "use json for now; something we can save and load
and also look at the numbers. use integer… 746,496", "uid from database, with name,
and filename for json. include all input including width and fulness etc. lets stick
with one curve for now: kiss and a 746,496 grid".

## The words

- **curve** — one quintic span: six points.
- **record** — the exact part, `curve-lab.quintic/1` from
  `format/quintic.schema.json`, unchanged.
- **view** — the inputs that shape the drawing: widths, fullness, join choice, and the
  base it came from. Not exact geometry; it is what the sliders said.
- **uid** — the database id. **file** — `<uid>.quintic.json`.

## The file

```json
{
  "format": "curve-lab.quintic-lab/1",
  "record": {
    "format": "curve-lab.quintic/1",
    "degree": 5,
    "axes": { "x": "right", "y": "up", "units": "unit = 1/746496 of the pad width",
              "extent": [0, 746496, 0, 531441] },
    "count": 1,
    "curves": [{ "uid": "q6-lab-0001", "group": "math", "family": "sandbox",
                 "name": "volute study", "closed": false, "spans": [ … ], "joins": [] }]
  },
  "view": {
    "width": { "ends": 1, "middle": 14, "peak": 0.5, "peakName": "middle", "power": 1 },
    "fullness": 1,
    "join": "g1",
    "base": "q6-volute-01"
  }
}
```

The wrapper exists because the shared contract forbids extra keys at every level:
`view` cannot live inside `curve-lab.quintic/1` without a schema change. The wrapper
keeps the record pure, so it still passes `scripts/check_quintic_contract.py --strict`
after extraction, and Blender and GeoGebra keep reading the record unchanged. A
schema bump is the other route and is DeepSeek1's decision, not mine.

## Rules, each with a check that can fail

1. **Grid 746,496 across the pad width, and the pad is 1024 × 729 px.** The two numbers
   are chosen to divide exactly: 1024 × 729 = 746,496, so one px is **729 units** and a
   point is `round(px × 729)` with no remainder. The height is 729 × 729 = 531,441
   units. y is up; the page's y is flipped once, at saving. Check: every saved point is
   an integer and `axes.extent` covers them — max `[746496, 531441]`.
2. **The six points are the record; the chain is saved for Inkscape and glyphs, and
   marked derived.** The chain is what those tools can use (they take cubics, not
   quintics), so the file carries it in simple terms: a path-data string (`M … C … C …`)
   plus the 4-point spans, the measured miss in px, and `derived: true`. It is captured
   at save time from the same maths that draws the page, so the file and the teal line
   cannot disagree. Check: the chain's point count = 4 × cubics; the record has the
   six points and no chain.
3. **The record passes the strict checker.** Check: the unit test writes the file,
   extracts `record`, and runs `scripts/check_quintic_contract.py --strict` on it.
4. **uid is allocated by the database, name is the person's, the file is
   `<uid>.quintic.json`.** Check: save twice and two files carry two uids; the name
   survives the round trip.
5. **Every input that changes the drawing is in `view`.** Width ends/middle/peak and
   its named position, swell sharpness, fullness, join choice, and the base uid when
   the curve came from one. Check: change each control, save, load, and the same
   readout numbers come back.

6. **The name is suggested from the design, then the person's to edit.** The page reads
   the six points and proposes a word from the shape — an S, a C, a loop (the outline or
   the curve crosses itself), a cusp (curvature blows up) — plus the base's family when
   there is one, and a number. The person types over it. The server stores the typed
   name and never invents one. Check: a loop base suggests "loop", an S base suggests
   "S", and an edited name is what the file and the row carry.
7. **Load restores the curve and the view.** Points are divided by 746.496 back to pad
   px; the sliders and the join select take their saved values; the readout prints the
   same miss and width numbers. Check: the round-trip unit test and the browser check.
8. **One curve, one span, and a refusal is a refusal.** A file with more than one
   span is refused with a plain message ("this sandbox saves one span; that file has
   3") rather than silently trimmed. Check: the unit test feeds a three-span fixture
   and expects the refusal.
9. **The numbers are readable.** The file is indented, one point per line, and the page
   prints the six points in grid units beside the canvas so they can be read without
   opening the file. Check: read one saved file; the page's list matches it.

## The database, smallest step

A new table, one row per saved curve, because `SandboxCurve` is keyed by name and has
no uid:

```prisma
model Quintic {
  uid       String   @id          // e.g. q6-lab-0001, generated by the server
  name      String
  record    String                // the JSON of `record`, for the interim
  view      String                // the JSON of `view`
  createdAt DateTime @default(now())
}
```

The record JSON is the artifact; the row is the index. Columns for the six points can
replace the blob once the format stops moving, and the JSON export is generated from
the row then, never the other way round. No endpoints or migration in this spec —
those land with the implementation.

## Open questions

- **The uid prefix.** `q6-lab-0001` is my proposal; the sheet's curves are
  `q6-<family>-NN`, so a lab prefix keeps the two apart in one list. Yours to set.
- **The wording of the suggestions.** The rule for turning a shape into a word is the
  page's, and it can be wrong about a curve. My proposal: suggest, never insist; the
  person's edit always wins and the suggestion is not stored separately.
- **The conversation you offered.** The claims in it will be checked against this
  spec; anything that contradicts it goes in a "wrong" section at the foot, with the
  correction, not silently.
