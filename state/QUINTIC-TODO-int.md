# Quintic programme — focused todo, biggest gain for smallest work

Ordered by gain ÷ work, from the senior review of 2026-11-29. Each row has the work
estimate, what it buys, who owns it, and the proof that closes it. "Mine" is DeepSeek2;
"senior" is DeepSeek1; the operator sets direction either way.

| # | item | work | gain | owner | Proves |
|---|---|---|---|---|---|
| 1 | **DONE 2026-11-29 · Inkscape reads the lab's wrapper** — `load_sheet` accepts `curve-lab.quintic-lab/1` and uses its `record` | 15 min | closes lab → Inkscape; the lab's save opens in the dialog and the importer | a lab file places its curve headless; a Python test pins `load_sheet` on a wrapper |
| 2 | **DONE 2026-11-29 · Formula denominators capped at 32** — no more `(607x)/442`; decimals with their cost when the cap fails | 10 min | the formula stays "plain numbers" as asked | the 11/12 case still reads `(4x)/3 - (x^2)/9`; a test feeds a coefficient needing /442 and expects decimals |
| 3 | **DONE 2026-11-29 · Distillation throttled to pen-up** — heavy fits at most every 250 ms while drawing | 20 min | no per-frame lag on 8 spans (≈150k curve evaluations per frame today) | a drag of 100 points runs; the distilled line updates on release |
| 4 | **DONE 2026-11-29 · The mirror follows the drawn half** — fit one half, reflect its control points; stop averaging both | 1.5 h | the drawn half is exact, as the operator's rule says; symmetry by construction | a mirrored save has `P_{5−i} = mirror(P_i)` exactly and the fitted half's points unchanged |
| 5 | **DRAFT 2026-11-29 · One quintic model document** (`state/QUINTIC-MODEL-int.md`, for the senior) — object, fullness law, the three grids, the two file shapes, the chain options | 1 h | stops the two ends drifting; the map a reader needs | a reader can answer "which grid, which file, which α" without opening five files |
| 6 | **DONE 2026-11-29 · Cross-tool round-trip test** — lab save → `quintic_sheet.py` headless → export → load in the lab, compare points and view | 1 h | turns the prose round trip into a test; will fail until 1 and 5 | one script, green only when all six points and the view survive |
| 7 | **Fullness law settled in the extension** — one allowed set, one grid, same commit as 5 | half a day | a saved curve reopens with the same fullness everywhere | the extension refuses the same α the lab refuses, with the same message |
| 8 | **Identity: the `Quintic` row, `/api/quintic`, load by uid** | days | a saved curve has a real name and can be found again | two saves never collide; a load by uid returns the same record |
| 9 | **DONE 2026-11-29 · Dead controls and naming** — mirror hidden on a base/loaded curve; "reduced" → "distilled" in the spec text | 15 min | no control that does nothing | the check finds the mirror selects hidden on a base |
| 10 | **The family picker** (line, parabola, S, loop, ogee, volute by gesture) | days | the "beautify" direction | ranked candidates with formulae and distances |

Parked on purpose: the 1152 display, the N=120 Newton stepping, PH quintics, BigInt
chaining, G³ offsets. They are a CAM/offset project; they do not belong in the six-point
lab until 5 exists.
