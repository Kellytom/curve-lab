## 6. A new mirror mode did nothing until the pen drew again (2026-11-30)

The operator: "implement s1 and s2, use better names, and i will play with them".
He would press a mode on a drawing already on the pad — and the pad would keep
the old figure. The mirror select only ran `schedule()`, which re-fits the stroke
that was already composed; nothing recomposed it, so a newly chosen mode looked
dead. The old browser check hid this because it always selected a mode *before*
drawing.

**Fix.** `compose()` runs on a mirror or method change, so the stroke is rebuilt
from the pen points at once. **Guard.** `app/scripts/check-quintic-lab.mjs`
selects `z`, `s` and `diagonal` on a stroke already drawn and requires the guide
to change: `z` reaches left of the first point, `s` right of the last (same
stroke, opposite pivots), `diagonal` draws a 45° line and no axis is drawn for the
turns. Register row 85.

## 4. The drawn chain met at a kink, and G3 is not free (2026-11-28)

The operator: "make sure that if the two beziers connect at the middle have g3
continuity". The chain was not drawn at all (only the sampled spine), and the
function that measured it, `cubicChain`, interpolates four stations per span: two
neighbours share a point with *different tangents*, so the joins were G0 — a kink if
it were drawn.

**Fix.** The page now draws the chain in teal, built by `hermiteChain` (the exact end
tangents), so every join is G1; `joinReport` prints the worst turn, `Δκ` and `Δκ′`.

**The G3 part, measured.** `node scripts/g3_two_cubics.ts` solves the two join handles
for G2 + G3 on all 20 bases. The residual reaches 1e-13, but the pair leaves the
curve: 0 px on the parabola and bowl (degree-elevated cubics), 0.44 px on the rise,
0.55 px on the c-curve, **149,628 px** on the s-curve, **3.6 million px** on the
trefoil. So G3 is opt-in, not the default: a *Join* select offers the G1 pair (stays on the
curve) or the G3 pair, whose readout prints `joins G3 (moved N px)`; the page says
`joins G3 (exact)` where it is true with no choice at all. Register row 78's neighbour in the handoff carries the question.

## 5. "Where the swell sits" was a number with no name (2026-11-28)

A 0.1–0.9 slider nobody could read. It is now a select of three named positions
(the operator: "a drop down to change from widest at middle, beginning or end").
