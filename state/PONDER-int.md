# PONDER-int — one question, reasoned to a clear solution

**Id:** P-20261130-best-way-find-interesting-curves-3
**Question:** what is the best way to find interesting curves
**Asked:** 2026-11-30 17:06
**Round:** 2
**Status:** clear
**Solution:** Rank by the operator's words at each degree and let degree be the first term: run the finder at DEGREE = 2 (quintic) and DEGREE = 3 (septic), score cusps and loops with tightness beside easiness, and publish a top twelve for each degree rather than one mixed list.

## Rounds


### Round 1 — 2026-11-30 17:06

- compare with the previous answer (P-20261130-best-way-find-interesting-curves-2): it scored the finder's own output and never touched degree. That is the wheel-spinning the operator named. The backbone is degree: scripts/ph_finder.py builds its curve as the integral of u^2-v^2 and 2uv, so the position degree is 2*DEGREE+1. DEGREE = 2 (line 42) is a quintic, DEGREE = 3 is a septic. The finder has only ever run at 2, so it cannot produce a septic, and the operator's 'most complicated quintic curves possible' is a degree statement before it is a ranking statement.


### Round 2 — 2026-11-30 17:06

- what exists at each degree: the quintic gallery holds 48 PH quintics on a 1/5 grid (workbench/ph-quintic-gallery.html, built by ph_quintic_gallery.py); the septic sandbox is workbench/ph-septic-sandbox.html and is the operator's sharpened area SH-01, whose measure is still 'not yet measured'. So the honest comparison is per degree, not old-top-12 against new-top-12: run the same ranked search at DEGREE = 2 and DEGREE = 3 and publish a top twelve for each, with cusps, loops, minimum radius and grid. A quintic cannot beat a septic on cusp count if the septic is searched at all, so the 412-curve registry comparison was comparing curves of mixed degree without saying so.

## Evidence

## Closed — 2026-11-30 17:06

- **Solution:** Rank by the operator's words at each degree and let degree be the first term: run the finder at DEGREE = 2 (quintic) and DEGREE = 3 (septic), score cusps and loops with tightness beside easiness, and publish a top twelve for each degree rather than one mixed list.
- **Falsifier:** the DEGREE = 3 run yields no curve with more cusps or loops than the best DEGREE = 2 curve, or it finds fewer than a handful of candidates at all — then this finder cannot reach the septic backbone and the septic sandbox, not the ranking, is the next lever
