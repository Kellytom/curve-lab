# DEV-SHARPEN-int — the areas the operator asked to sharpen

The operator, 2026-11-30: "Things to add as we go along, sharpen will sharpen
memory, reflection and thinking... eg `sharpen:septic math`".

A row is one area, in the operator's words. Two columns must be filled before the
area can be sharpened:

- **measure** — the number that would show it improved, with its unit and the
  command that produces it. "Not yet measured" is honest and allowed; it makes
  finding the measure the first action.
- **proof** — the check, file or commit that shows the number moved. No proof
  line means the row cannot be ticked.

`scripts/dev.py sharpen "<area>"` writes the row. `dev.py next` runs an open
sharpen row before the queue, because it is the operator naming the target.

| id | area | measure | next step | proof | status |
|---|---|---|---|---|---|
| SH-01 | septic math | not yet measured | count cusps, crossings and grid for every degree-7 curve in `workbench/curve-registry.json` | a measured count in the measure column, from `curve_lab/features.py` | open |
