# PROCEDURE — following the variety-curve specs (2026-12-17)

**Primary requirement (operator, 2026-12-17):** "The main essential goal is to
fit one actual catastrophe/chaos formula over the whole path for each example."
This is the first line of `state/SPEC-variety-turtle-int.md` §1 and outranks any
convenience fit; a piecewise graph in `x` is not an actual catastrophe/chaos
formula over the whole path.

**Why this exists.** The solver drifted into invented piecewise graphs in `x`
(`catastrophe-cliff`, then `convex-cliff`), away from the project's catastrophe
normal forms with the state variable `z` and one parametric formula over the
whole curve. The operator: "we are specifically using catastrophic formulae
with z axis... isnt there a spec to follow or do we have to repeat this again
and again?" This file is the procedure used before touching the solver or the
gallery again.

## Sources of truth, read first, in this order

1. `state/SPEC-variety-curves-int.md` §5 (A2–A5 potentials, equilibrium
   equations, one fixed rational viewpoint/path, state variable `z`),
   §8 (complex/rational camera) and §10 (sign convention, open items).
2. `state/SPEC-variety-solver-int.md` (what a variety curve means; current
   families; where a new family must be stated before it is coded).
3. `state/SPEC-variety-turtle-int.md` and
   `state/PROBLEMS-variety-turtle-int.md` (turtle curve, companion law,
   formula-below-curve rule, fixed faults).
4. `AGENTS.md` "Reason from the formula" and "Variety curves — the settled
   term".

When two sources disagree, the spec wins; when the spec leaves a choice open
(§10 CONFIRM list), **stop and ask one short question** instead of choosing an
easier formula. A new family is proposed in the spec first, then coded.

## Non-negotiable checklist — each item has a check

| #   | rule                                                                                                                                                                                                                                                                                     | check / evidence                                                                                                                                |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | **One parametric formula for the whole curve:** `x(t), y(t)` (or every coordinate of a 3D curve `(x(t), y(t), z(t))` followed by one declared rational projection).                                                                                                                      | Test that the formula family exposes `x(t)` and `y(t)` over one parameter domain; no piecewise `x = u` wall/rise/fall tables.                   |
| 2   | **Catastrophe/method basis with the z-axis:** A2–A5 potential `V(z)` and/or its equilibrium equation `dV/dz = 0` (or the named bifurcation/chaos formula), state coordinate `z`. Sign convention stated once: A3 is `z³ − a z − b = 0`; potentials use the table in §5.                  | Test/formula string names the normal form, parameters, and sign convention; no invented shape families.                                         |
| 3   | **Easy to rotate and manipulate:** formula is in parameter coordinates before any view transform; parameters are exposed; a rational camera/rotation moves the whole curve with unchanged shape.                                                                                         | Test applies a rational rotation/projection to the sampled formula and checks the shape is the same rotated; formula text shows `(x(t), y(t))`. |
| 4   | **Simple formulas first:** prefer the fewest terms and parameters. If a simpler formula is needed, add a **separate candidate card** (`22b`, `23b`, …) beside the original, with its own substituted formula, parameters, residual and explanation; never silently replace the original. | Side-by-side cards; test checks both scripts/formulas; residual printed below each curve.                                                       |
| 5   | **Formula visibly below every curve:** main desk and every gallery card print the fitted formula with substituted parameters, residual, steepest slope and a plain-English explanation.                                                                                                  | Browser check finds the formula text below the SVG and verifies the text for 0022/0023 (and 22b/23b when added).                                |
| 6   | **Exact-first and honest:** rational coordinates where geometry is arithmetic; no `Math.sin`/`cos`/`tan`, no RNG; residuals measured in the normalised unit box; a poor fit is reported, never hidden.                                                                                   | Source scan, rational tests, normalised-box residual assertions.                                                                                |
| 7   | **Verify before reporting:** run the focused unit test, browser check, page check and TypeScript check; inspect the rendered figure.                                                                                                                                                     | Commands and results listed in the commit.                                                                                                      |
| 8   | **No line segments; cubic Béziers at minimum.** Every plotted curve, surface grid, boundary, connector and sampled figure uses cubic Bézier chains (`C`), never `L` / `<line>` / `<polyline>` unless the operator explicitly demands straight segments. Display widths: side curves at least 1px, main curves at least 2px; a grey variety curve shown alone is the main curve. | Source/SVG scan for `L`/`<line>`/`<polyline>`; rendered check of stroke widths and figure size. |

## Standard workflow (requirements traceability + acceptance tests)

This combines a requirements traceability matrix (ISO/IEC/IEEE 29148 style)
with acceptance-test-driven verification; each requirement is mapped to one
verification method: **inspection, analysis, demonstration, or test**.

1. **Read and quote the spec.** Write the exact rules for the action as a
   short checklist with section numbers (no summarising from memory).
2. **Write the acceptance tests first.** For a new family: a test that the
   formula is a single parametric pair/triple over `t`, uses the named
   catastrophe normal form with `z`, rotates with a rational camera, is
   simple (parameter/term budget), and prints its formula below the curve.
3. **Prototype as a separate gallery candidate.** Add `22b`/`23b` (same
   turtle script as the original) with the new parametric z-axis formula;
   keep 0022/0023 untouched for comparison; fit, print formula + residual
   below the curve, and look at the rendered figure.
4. **Compare and decide.** If the simple formula is close enough, it becomes
   the promoted family in the spec and code. If it is not, show the gap and
   change the turtle base curve only in a new candidate card, labelled as
   such. Do not patch the formula with extra ad-hoc segments to hide a gap.
5. **Record and commit.** Update `state/SPEC-variety-solver-int.md` (family
   formula, parameters, domain, projection), `state/PROBLEMS-variety-turtle-int.md`
   for a fixed fault, and the twin HTML; commit only the action's paths;
   run the checks above; report the residual, commands and commit hash.

## Stop rules

- If a requested change conflicts with the spec or the spec leaves a choice
  open, ask a specific question and wait.
- If a formula is about to be written as `x = u` with multiple segments, stop:
  that is the exact failure this procedure prevents. Reparameterise as
  `x(t), y(t)` (or 3D catastrophe curve with `z`) first.
- Never call a new shape family a variety curve unless it is in the spec's
  catastrophe/chaos table and passes the z-axis/parametric/rotation checks.
