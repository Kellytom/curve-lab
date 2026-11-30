---
description: Name an area to sharpen — Dev measures it, improves it, and proves the gain
agent: build
---

`/sharpen` adds one area to `state/DEV-SHARPEN-int.md`, in the operator's own
words, and makes Dev run it before anything else in the queue.

The operator's form is a word and a target: `sharpen:septic math`,
`sharpen:quintic loops`, `sharpen:photo naming`. `$ARGUMENTS` is the part after
the colon; a slash command cannot read a colon-separated prefix, so the area is
the whole argument.

Work in `/Users/thomaskelly/developer/curve-lab`.

## 1. Write the row

```sh
cd /Users/thomaskelly/developer/curve-lab
.venv/bin/python scripts/dev.py sharpen "<$ARGUMENTS>"
```

That writes the id, the area as said, and leaves the measure and the proof empty,
because inventing them would be guessing. Print the id.

## 2. Find the measure, in this session

A sharpen row without a number cannot be sharpened, only discussed. Before the
session ends, fill the measure:

- Read the code that already computes something about the area, and use its own
  numbers. For "septic math" that is `curve_lab/features.py` and the degree-7
  rows of `workbench/curve-registry.json`.
- Prefer a number the operator already asked for: loops, cusps, crossings, grid,
  bend, minimum radius.
- Write the number as it will be measured, with its unit: "cusps per degree-7
  curve, average", "crossing pairs", "minimum radius in grid units".

Fill it in the row, with the command that measures it.

## 3. Set the first step and the proof

The first step must be one action, doable this session. The proof is the check,
file or commit that shows the number moved. If you cannot name a proof, say so in
the reply and leave the row open with `measure` as its next step.

## 4. Say what changed

Three lines: the id, the measure, and whether the row is ready to run. If it is
ready, the next `/dev` picks it. Do not run the sharpen now unless the operator
asked for both in one message.
