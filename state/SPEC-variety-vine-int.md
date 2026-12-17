# SPEC — the variety-vine page (`/variety-vine/`)

**Status, 2026-12-17 — saved from `/variety-curves/`.** This route preserves the
vine version of the variety-curves work exactly as it stood before the route
split:

- source page: `app/src/pages/variety-vine.astro` (title and heading "Variety
  vine"), wired by `app/src/scripts/variety-curves-desk.ts`;
- top desk: exact four-phase rational elevation profile, exact-rational circular
  arc weave following the invisible cubic guide, smooth dark-blue cubic Bézier
  chain, frame-limit sliders, leaf decorations, annotated educational
  reproduction below the horizontal rule;
- above the horizontal rule: nine study card vines (`study.vineSvg`) that follow
  each method's hidden base guide — the logistic tree and single-orbit sweep
  guides rotated -90° on screen so their vines grow upward — with the standard
  clean method drawings (`study.svg`) copied below the rule;
- selector `#variety-method` defaults to `desk`, offers all nine studies, shows
  the selected study's vine and formula/readout, and reset returns to the desk
  curve.

**Inherited invariants:** half-inch viewport margin from the shared shell (no
page-declared margin), positive model y with one SVG flip, exact-rational
stations and circle arcs, sampled methods labelled, no random number generator,
page carries no rules, TypeScript modules under `app/src/lib/` and
`app/src/scripts/`.

**Guards:** `tests/js/variety-curves.test.ts` (10 tests, including the study
vine/guide/leaf checks), `app/scripts/check-variety-vine.mjs` (pastel arcs,
smooth cubic chain, centres/angles, frame sliders, controls, nine vine cards and
nine standard cards), and `app/scripts/check-pages.mjs /variety-vine/`.

**Fault history:** the arc-weave page's earlier faults remain recorded in
`state/PROBLEMS-variety-curves-int.md` (rows 1–3) and the shared register
`state/REGRESSIONS-int.md`.
