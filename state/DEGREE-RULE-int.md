# DEGREE-RULE-int — at most power + 1 cubic spans, and what that costs

The operator, 2026-12-09:

> "i would say our rule should be no more than the highest power+1 for the number of beziers.
> if there are x^7, then 8 beziers. try that"

and, when the error is big:

> "you can show the old curve as 50% gray behind the new curve black"

and:

> "add a button to accept the simplification [simple]"

## The rule

A chain has **no more spans than the highest position power plus one**: a curve whose `x(t)` or
`y(t)` reaches `t^n` takes at most `n + 1` four-point cubics. A degree-7 curve takes 8. It is a
cap, not a target: a chain already shorter is left alone.

The exporter applies it in `scripts/export_cubic_chain.ts`: when a chain is longer, it is re-fit at
exactly `degree + 1` spans (Chebyshev breaks, the cubic through each span's ends and end tangents),
and the error is measured at 64 points per span against the exact Bézier, as a share of the piece's
short side. The old 0.1% gate applies only where the rule does not bind.

## What it costs — measured 2026-12-09

The exports record their own `spanRule` (degree, target, previous spans and error, new error), and
`scripts/degree_rule.ts` reads them into `workbench/degree-rule.json`. 114 single-piece polynomial
chains carry the rule; 50 have none (rational, sampled or drawing curves, whose formula is not a
position polynomial); 9 are multi-piece.

| at `degree + 1` spans | chains |
|---|---|
| under 0.1% of the short side | 7 |
| under 0.5% | 29 |
| under 1% | 53 |
| under 2% | 98 |
| 2% or more | 16 |

The worst: `half-p-rot` 4.375% (10 spans for degree 9), `blend-odd-y-1` 4.322%, `blend-even-x-1`
4.269%, the Fig. 36 window 4.150%, `t47` 3.533%, `pasted-x5` 3.414%, `fig50` 3.107%. The blue
previous chain is drawn on **107** of the 114; only the 7 that stay under 0.1% show one path.

Three worked cases:

| curve | rule | before | error at the rule |
|---|---|---|---|
| `c-0002` euler-hook | 12 spans (degree 11) | 13 spans | 0.062% |
| `composed-t6-g-t7-c-1-2` | 23 spans (degree 22) | 28 spans | 0.160% |
| `blend-even-x-1` | 9 spans (degree 8) | 28 spans | 4.269% |

## The two drawings, and the acceptance

- When the rule's error is **0.1% or more**, the previous 0.1% chain is written into the same SVG
  first, at `stroke="#0000ff" stroke-opacity="0.5"` with `class="chain-underlay"`, and the rule's
  chain is black on top. The card says which chain is which and the exact percentage.
- **`[simple]` accepts** the black chain for that card: it hides the blue path. It is a view
  choice, remembered in the browser (`cubic-accepted-simple`); both chains stay in the SVG and the
  JSON, so it is reversible and nothing is lost. It is not a database record — that would be a
  `FigureNote` schema change, and is a separate decision.
- A curve with no underlay (rule error under 0.1%) has no `[simple]` button: there is nothing to
  choose.

## Why my first report was wrong, and the fix

The first measurement fitted each curve from `bezierControls` and reported `c-0058a` at 7.62%. The
exporter reports **2.000%**. The controls in the JSON are the **untrimmed** curve, while a trim is
cut at its own `t` range before the spans are fitted; the report measured the wrong curve. The
report now reads the exporter's own `spanRule`, and fits nothing itself. The lesson is the repo's
own: measure the object the record holds, not a nearby one.

## Reproduce

```sh
node scripts/export_cubic_chain.ts --every --out-dir out/chebyshev-simple   # apply the rule to its own set
node scripts/degree_rule.ts                    # read the rule's own numbers; writes workbench/degree-rule.json
node --test tests/js/cubic-exports.test.ts      # the rule and the blue chain
```

The rule set lives in `out/chebyshev-simple/`, separate from the plain ledger's `out/chebyshev/`.
The page and the button: `/cubic-chains-simple/`; the script is
`app/src/scripts/chain-accept.ts`.
