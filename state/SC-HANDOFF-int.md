# SC-HANDOFF-int — the sidechat's handoff (DeepSeek2)

Verified: 2026-11-30. Written 2026-11-29 after the quintic block; this revision records
`gesture(control)` as landed (the pointer had not), adds the memory guard, trims to 120
lines. The sidechat = `deep2` = DeepSeek2; DeepSeek1 is the other, and the `f` files are not mine.

## 1. Where the work stands

1. **The lab page** (`/quintic-lab`): 1024 × 729 pad with pan, zoom, Fit, Reset; 20 base
   quintics; fullness as twelfths × times; widths, peak, sharpness, tolerance; join G1/G3
   with measured Δκ and the G3 cost; four mirrors, the drawn half being the fit; fitted inset;
   distilled curve; formula in ASCII and KaTeX; JSON with Copy, Download, Load. _Proved by_
   `node app/scripts/check-quintic-lab.mjs`, commits `5fb0c7fc`…`92c25fb4`.
2. **The save format** `curve-lab.quintic-lab/1` (record + view + formula), its load path and
   multi-span refusal. _Proved by_ the browser check and `state/SPEC-quintic-save-int.md`;
   commits `23b28c68`, `89c27b79`.
3. **The Inkscape importer reads the wrapper**: `load_sheet` accepts it (3 tests) and a real
   lab file passes through it (`tests/test_quintic_roundtrip.py`, 5 tests). Commit `5dc4dc03`.
4. **The lattice arithmetic**: `app/src/lib/quintic-lattice.ts` (`latticeHit`, `c3Continue`,
   `integerSteps`) and the CLIs `lattice-hits`, `display-grids`, `grid-of-curve`,
   `format-quintic`, `simplify-quintic`, `analyze-quintic`, `g3_two_cubics`; tests
   `tests/js/quintic-lattice.test.ts`. Commit `fb4ceb19`.
5. **The explainer** `docs/QUINTIC-EXPLAINED.md`, twin `/quintic-explained.html`, from
   `scripts/quintic_explained.py` (`--check` green).
6. **The programme documents**: `state/QUINTIC-MODEL-int.md` and `state/QUINTIC-TODO-int.md`
   (ranked by gain ÷ work). Commit `5dc4dc03`.
7. **Half-inch margins on every page**: `app/public/vendor/app-shell.css`. Commit `41d521e2`.
8. **The register row 77** and two netmon rows. Commits `cb83571e`, `20489763`, `8d7fefa2`.
9. **Autodraw (2026-11-29, operator: "make an autodraw mode for yourself … you put in the
   points not me … a 100 or so representative different curves")**:
   `scripts/autodraw-quintics.ts` writes 100 curves — 26 families, every base at eight
   fullnesses, mirrored in x and y, deduped by gesture + shape — to
   `app/public/quintic-autodraw/` (one `.quintic.json` each, plus `manifest.json`); the lab
   draws them as `?sheet` or `?autodraw=N`. **Order matters:** 38 constructed curves lead
   (loops by pattern; cusps and tight bends by solving B′(t₀)=0), then the families — never
   sample randomly. _Proved by_ `node --test tests/js/autodraw.test.ts` (4 pass) and a shot.
10. **`gesture(control)` landed 2026-11-29**: crossings, inflections, negative inflections,
    x/y turning counts, width, height, aspect in `app/src/lib/quintic-lab.ts`; 6 tests, all
    20 bases; `scripts/analyze-quintic.ts` imports the same zeros and counter. `c36ba7aa`.
11. **Not standing**: the database save (`Quintic` row, `/api/quintic`, a real uid), the GUI
    dialog, the GeoGebra paste, the fullness law, the wrapper decision. Untracked tree files
    are other sessions'.
12. **The s memory guard (this block)**: `scripts/sc_memory_check.mjs` and
    `tests/js/sc-memory.test.ts` — the pointer may not be older than the handoff, every file
    it names must predate the handoff's `Verified:` date, every named commit must exist, and
    `--dirty` refuses uncommitted work. It caught this pointer, still asking for `gesture`
    after it landed in `c36ba7aa`.

## 2. The operator's open asks, in order

1. **"the GUI has not been driven in Inkscape yet"** — draw a stroke, run _Extensions →
   Curve Lab → Quintic from Guide_, tick Live preview, drag Fullness, Apply; read
   `docs/QUINTIC-GUIDE.md` then `inkscape/quintic-guide.inx`.
2. **"install geogebra … paste"** — GeoGebra 6.0.937 is at `/Applications`; paste one
   `<guide>-geogebra.txt`. Open `inkscape/quintic_guide.py` (the export block).
3. **"we can try both methods and see which is the less distracting"** — both are on the page;
   draw with each and judge.
4. **"the sides are not the same for right side mirror"** — fixed: the drawn half is the fit,
   the other exact. Open `state/QUINTIC-TODO-int.md` row 4.
5. **"make sure the json copies the actual formulae"** — done: `formula` in the wrapper with
   text, LaTeX, 12-frame points, frame and error: `state/SPEC-quintic-save-int.md`.
6. **The senior's decisions**: the fullness law, the wrapper vs a schema bump, the database
   identity: `state/QUINTIC-MODEL-int.md` §Awaiting the senior.
7. **"integrate the septic theory into the quintic lab … without reinventing the wheel"**:
   `scripts/lib/degree-n.ts` (any degree, tested at 5), `scripts/septic-mirror-check.ts` and
   `scripts/mirror-two-quintics.ts` (a mirrored degree-n curve keeps **6** free numbers at every
   odd n; two quintics iff the s⁷ term of x and the s⁶ of y vanish). **The page shape is the senior's.**
8. **"the Z and S mirror"** — `z`, `s`, `diagonal` on the Mirror select: `state/SPEC-quintic-lab-int.md` §21.

## 3. Environment facts a fresh session must not rediscover

- **Node 24 is `~/node24/bin`** — put it on PATH before `node`, `npm` or any page check.
- **The dev server on 4321 is shared.** Another session's untracked pages can serve an Astro
  error overlay on a reload: `curl http://127.0.0.1:4321/quintic-lab` and reload. **The lab
  check needs a drawing first**: the mirror selects hide on a base, so it draws before selecting.
- **Three coordinate systems**: pad px, store units (72,900 per px, `STORE_PER_PX`), the
  12-frame. Never mix them: the record is in store units, the formula in the 12-frame.
- **KaTeX needs double backslashes** in a TS template literal: `\\quad`, `\\le`.
- **Fullness is p/12 × m**; the multiplier steps over 0; the extension clamps 0…1.
- **Inkscape headless**: `PYTHONPATH=/Applications/Inkscape.app/Contents/Resources/share/inkscape/extensions`
  and the bundled python; reinstall after an edit with `sh scripts/install_inkscape_quintic.sh`.
- **Git**: one committer; push after green, never force-push; `s` files mine, `f` not.
  **No `scripts/prepush.sh` for an engine-only change** (operator, 2026-11-29: "cut these
  times way down") — it ran >10 min printing nothing. `app/src/lib/` gate: the register, the
  JS suite, `npm --prefix app run check`; `--full` is for a Python or data change.
- **Multi-span work** (`scripts/quintic-connect.ts`, G3 joins) is separate; do not fold it in.

## 4. The one next action

**Parked by the operator, 2026-11-30: degree 7, after the OpenCode upgrade.** "i want to
step up to another level with this. 7th degree. save it for the next session after wer
upgrade opencode". The upgrade is running (V2); the operator has not yet said start.

The shape of the row, and the questions it opens (DeepSeek1's to settle, none mine):

- **Eight points, degree 7.** Every "six" in the page, the helper names and the save reader
  has to become a degree, not a constant. `COUNT` and `DEGREE` in `quintic-lab.ts` are the
  seed.
- **Record and schema.** `format/quintic.schema.json` pins `"degree": 5`; bump (`/2`) or
  reuse with a different degree is the senior's call, as with the wrapper.
- **The lattice.** A hit at t = p/q is a congruence mod q^d; at d = 7 that is q^7 against the
  store grid (74,649,600). Measure before promising.
- **Fit, fullness and the chain.** The reduction, least-squares fit and cubic chain assume
  five differences; each needs the degree generalised, and **the Inkscape extension** writes
  `"degree": 5` too and follows the schema decision.

Engine started; **`z`, `s` and `diagonal` all landed** on the lab's Mirror select (the operator's
"implement s1 and s2, use better names"), each proved by `app/scripts/check-quintic-lab.mjs`.

## 5. Two `Proves:` claims that did not reproduce, measured

- `q6-trefoil-01` crosses itself **0** times, not 1: three separate lobes, 4 y-turns, 3
  inflections. A trefoil _knot_ is a different curve.
- `q6-parabola-01` has **0** inflections, not 1: it is a quadratic in disguise, so the
  curvature keeps one sign.
- The loop does cross once with x turning back (0.241 out, 0.456 back) — that holds.

**Open for the senior:** a crossing trefoil is a new base curve and a design choice, not a
test. The register is green; the mailbox entry of 2026-11-29 carries the numbers and the two
analyzer bugs fixed (a root on a sample was skipped; the crossing finder used a 0.05 threshold).
