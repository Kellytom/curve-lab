# PONDER-ARCHIVE-int — questions set aside or answered before

# PONDER-int — one question, reasoned to a clear solution

**Id:** P-20261130-best-way-find-interesting-curves
**Question:** the best way to find interesting curves
**Asked:** 2026-11-30 16:39
**Round:** 1
**Status:** parked
**Solution:** —

## Rounds


### Round 1 — 2026-11-30 16:39

- memory: the finder measures cusps and discards them in the sort key

## Evidence

## Parked — 2026-11-30 16:48

- operator turned to a lookup instead — 'what is the project in one paragraph plain english'; resume this question after that closes

---

# PONDER-int — one question, reasoned to a clear solution

**Id:** P-20261130-project-paragraph-plain-english
**Question:** what is the project in one paragraph plain english
**Asked:** 2026-11-30 16:48
**Round:** 1
**Status:** clear
**Solution:** quote project.md §draft A word for word: it is the one paragraph, and nothing is missing from it

## Rounds


### Round 1 — 2026-11-30 16:48

- memory: app/src/content/docs/docs/project.md §draft A answers it outright — a workshop for curves that can be built exactly, aimed at the classic and archetypal curves, found by searching higher-order rational parametric polynomials; exactness is the means, not the end

## Evidence

## Closed — 2026-11-30 16:48

- **Solution:** quote project.md §draft A word for word: it is the one paragraph, and nothing is missing from it
- **Falsifier:** a later decision contradicts draft A, or the operator says that paragraph is not the answer

---

# PONDER-int — one question, reasoned to a clear solution

**Id:** P-20261130-best-way-find-interesting-curves-2
**Question:** what is the best way to find interesting curves
**Asked:** 2026-11-30 16:59
**Round:** 2
**Status:** clear
**Solution:** Score the finder by the operator's words before widening the box: rank curves by cusps plus loops, with tightness beside easiness (minimum radius small while the curve stays simple), and stop rejecting candidates with fewer than two crossings so symmetric arches can enter; then compare the new top twelve against the old top twelve by eye.

## Rounds


### Round 1 — 2026-11-30 16:59

- memory holds three findings and one definition. (1) The finder rejects any candidate with fewer than two self-crossings (scripts/ph_finder.py:154-157) and its sort key is crossings, then symmetric, then grid (lines 162-164) — cusps are measured but never ranked. (2) Symmetry-first is a different box: of 220 speed polynomials, 187 are symmetric within 0.5 % of size, so the finder's own 56 are 0 % symmetric by construction (state/DESIGN-int.md §2026-11-30). (3) 'Tight' has no number yet; Q-03 would measure the minimum radius. The definition: 'the most loops, the most cusps, and the most tight curves combines with easy curves' (state/DESIGN-int.md §2026-11-29 20:31).


### Round 2 — 2026-11-30 16:59

- the uncertainty is not the search box, it is the score. Three levers, in order of cost. (a) Rank cusps and tightness and stop rejecting zero-crossing curves: one function in ph_finder.py, minutes, and it can be compared old-top-12 against new-top-12 the same hour. (b) A separate symmetry-first search: explores 187 curves the finder cannot see, but it is a new box and a bigger build. (c) Replace counts with a measured tight-beside-easy ratio: the honest reading of the definition, but it needs the radius first, so it cannot be tested today. 'Best way' therefore splits: which box, then which ranking. The ranking is measurable now and the box is not, so test the ranking first on a population that already contains cusps — the 412 registry curves — before widening the search.

## Evidence

## Closed — 2026-11-30 16:59

- **Solution:** Score the finder by the operator's words before widening the box: rank curves by cusps plus loops, with tightness beside easiness (minimum radius small while the curve stays simple), and stop rejecting candidates with fewer than two crossings so symmetric arches can enter; then compare the new top twelve against the old top twelve by eye.
- **Falsifier:** the new top twelve are not judged more interesting than the old twelve, or ten or more of them are the same curves — then the ranking is not the lever and the gate (or the search box) is

---

# PONDER-int — one question, reasoned to a clear solution

**Id:** P-20261130-best-way-find-interesting-curves-3
**Question:** the best way to find interesting curves
**Asked:** 2026-11-30 17:36
**Round:** 1
**Status:** parked
**Solution:** —

## Rounds


### Round 1 — 2026-11-30 17:36

- memory: the ranking measures cusps and discards them

## Evidence

## Parked — 2026-11-30 17:36

- the operator turned to a lookup

---

# PONDER-int — one question, reasoned to a clear solution

**Id:** P-20261130-best-way-find-interesting-curves-4
**Question:** the best way to find interesting curves
**Asked:** 2026-11-30 17:51
**Round:** 1
**Status:** parked
**Solution:** —

## Rounds


### Round 1 — 2026-11-30 17:51

- memory: the ranking measures cusps and discards them

## Evidence

## Parked — 2026-11-30 17:51

- the operator turned to a lookup

---

# PONDER-int — one question, reasoned to a clear solution

**Id:** P-20261130-best-way-find-interesting-curves-5
**Question:** the best way to find interesting curves
**Asked:** 2026-11-30 17:57
**Round:** 1
**Status:** parked
**Solution:** —

## Rounds


### Round 1 — 2026-11-30 17:57

- memory: the ranking measures cusps and discards them

## Evidence

## Parked — 2026-11-30 17:57

- the operator turned to a lookup

---

# PONDER-int — one question, reasoned to a clear solution

**Id:** P-20261130-best-way-find-interesting-curves-6
**Question:** the best way to find interesting curves
**Asked:** 2026-11-30 18:12
**Round:** 1
**Status:** parked
**Solution:** —

## Rounds


### Round 1 — 2026-11-30 18:12

- memory: the ranking measures cusps and discards them

## Evidence

## Parked — 2026-11-30 18:12

- the operator turned to a lookup

---

# PONDER-int — one question, reasoned to a clear solution

**Id:** P-20261130-best-way-find-interesting-curves-7
**Question:** the best way to find interesting curves
**Asked:** 2026-11-30 22:08
**Round:** 1
**Status:** parked
**Solution:** —

## Rounds


### Round 1 — 2026-11-30 22:08

- memory: the ranking measures cusps and discards them

## Evidence

## Parked — 2026-11-30 22:08

- the operator turned to a lookup

---

# PONDER-int — one question, reasoned to a clear solution

**Id:** P-20261130-best-way-find-interesting-curves-8
**Question:** the best way to find interesting curves
**Asked:** 2026-11-30 22:17
**Round:** 1
**Status:** parked
**Solution:** —

## Rounds


### Round 1 — 2026-11-30 22:17

- memory: the ranking measures cusps and discards them

## Evidence

## Parked — 2026-11-30 22:17

- the operator turned to a lookup

---

# PONDER-int — one question, reasoned to a clear solution

**Id:** P-20261130-best-way-find-interesting-curves-9
**Question:** the best way to find interesting curves
**Asked:** 2026-11-30 22:18
**Round:** 1
**Status:** parked
**Solution:** —

## Rounds


### Round 1 — 2026-11-30 22:18

- memory: the ranking measures cusps and discards them

## Evidence

## Parked — 2026-11-30 22:18

- the operator turned to a lookup

---

# PONDER-int — one question, reasoned to a clear solution

**Id:** P-20261130-best-way-find-interesting-curves-10
**Question:** the best way to find interesting curves
**Asked:** 2026-11-30 22:19
**Round:** 1
**Status:** parked
**Solution:** —

## Rounds


### Round 1 — 2026-11-30 22:19

- memory: the ranking measures cusps and discards them

## Evidence

## Parked — 2026-11-30 22:19

- the operator turned to a lookup

---

# PONDER-int — one question, reasoned to a clear solution

**Id:** P-20261130-best-way-find-interesting-curves-11
**Question:** the best way to find interesting curves
**Asked:** 2026-11-30 22:20
**Round:** 1
**Status:** parked
**Solution:** —

## Rounds


### Round 1 — 2026-11-30 22:20

- memory: the ranking measures cusps and discards them

## Evidence

## Parked — 2026-11-30 22:20

- the operator turned to a lookup

---

# PONDER-int — one question, reasoned to a clear solution

**Id:** P-20261130-best-way-find-interesting-curves-12
**Question:** the best way to find interesting curves
**Asked:** 2026-11-30 22:47
**Round:** 1
**Status:** parked
**Solution:** —

## Rounds


### Round 1 — 2026-11-30 22:47

- memory: the ranking measures cusps and discards them

## Evidence

## Parked — 2026-11-30 22:47

- the operator turned to a lookup

---

# PONDER-int — one question, reasoned to a clear solution

**Id:** P-20261130-best-way-find-interesting-curves-13
**Question:** the best way to find interesting curves
**Asked:** 2026-11-30 22:54
**Round:** 1
**Status:** parked
**Solution:** —

## Rounds


### Round 1 — 2026-11-30 22:54

- memory: the ranking measures cusps and discards them

## Evidence

## Parked — 2026-11-30 22:54

- the operator turned to a lookup

---

# PONDER-int — one question, reasoned to a clear solution

**Id:** P-20261201-best-way-find-interesting-curves
**Question:** the best way to find interesting curves
**Asked:** 2026-12-01 07:38
**Round:** 1
**Status:** parked
**Solution:** —

## Rounds


### Round 1 — 2026-12-01 07:38

- memory: the ranking measures cusps and discards them

## Evidence

## Parked — 2026-12-01 07:38

- the operator turned to a lookup

---

# PONDER-int — one question, reasoned to a clear solution

**Id:** P-20261201-best-way-find-interesting-curves-2
**Question:** the best way to find interesting curves
**Asked:** 2026-12-01 07:39
**Round:** 1
**Status:** parked
**Solution:** —

## Rounds


### Round 1 — 2026-12-01 07:39

- memory: the ranking measures cusps and discards them

## Evidence

## Parked — 2026-12-01 07:39

- the operator turned to a lookup

---

# PONDER-int — one question, reasoned to a clear solution

**Id:** P-20261201-best-way-find-interesting-curves-3
**Question:** the best way to find interesting curves
**Asked:** 2026-12-01 16:58
**Round:** 1
**Status:** parked
**Solution:** —

## Rounds


### Round 1 — 2026-12-01 16:58

- memory: the ranking measures cusps and discards them

## Evidence

## Parked — 2026-12-01 16:58

- the operator turned to a lookup

---

# PONDER-int — one question, reasoned to a clear solution

**Id:** P-20261201-best-way-find-interesting-curves-4
**Question:** the best way to find interesting curves
**Asked:** 2026-12-01 16:58
**Round:** 1
**Status:** parked
**Solution:** —

## Rounds


### Round 1 — 2026-12-01 16:58

- memory: the ranking measures cusps and discards them

## Evidence

## Parked — 2026-12-01 16:58

- the operator turned to a lookup

---

# PONDER-int — one question, reasoned to a clear solution

**Id:** P-20261201-best-way-find-interesting-curves-5
**Question:** the best way to find interesting curves
**Asked:** 2026-12-01 17:00
**Round:** 1
**Status:** parked
**Solution:** —

## Rounds


### Round 1 — 2026-12-01 17:00

- memory: the ranking measures cusps and discards them

## Evidence

## Parked — 2026-12-01 17:00

- the operator turned to a lookup

---

# PONDER-int — one question, reasoned to a clear solution

**Id:** P-20261201-best-way-find-interesting-curves-6
**Question:** the best way to find interesting curves
**Asked:** 2026-12-01 17:00
**Round:** 1
**Status:** parked
**Solution:** —

## Rounds


### Round 1 — 2026-12-01 17:00

- memory: the ranking measures cusps and discards them

## Evidence

## Parked — 2026-12-01 17:00

- the operator turned to a lookup

---

# PONDER-int — one question, reasoned to a clear solution

**Id:** P-20261201-best-way-find-interesting-curves-7
**Question:** the best way to find interesting curves
**Asked:** 2026-12-01 17:00
**Round:** 1
**Status:** parked
**Solution:** —

## Rounds


### Round 1 — 2026-12-01 17:00

- memory: the ranking measures cusps and discards them

## Evidence

## Parked — 2026-12-01 17:00

- the operator turned to a lookup

---

# PONDER-int — one question, reasoned to a clear solution

**Id:** P-20261201-best-way-find-interesting-curves-8
**Question:** the best way to find interesting curves
**Asked:** 2026-12-01 17:01
**Round:** 1
**Status:** parked
**Solution:** —

## Rounds


### Round 1 — 2026-12-01 17:01

- memory: the ranking measures cusps and discards them

## Evidence

## Parked — 2026-12-01 17:01

- the operator turned to a lookup

---

# PONDER-int — one question, reasoned to a clear solution

**Id:** P-20261203-best-way-find-interesting-curves
**Question:** the best way to find interesting curves
**Asked:** 2026-12-03 20:24
**Round:** 1
**Status:** parked
**Solution:** —

## Rounds


### Round 1 — 2026-12-03 20:24

- memory: the ranking measures cusps and discards them

## Evidence

## Parked — 2026-12-03 20:24

- the operator turned to a lookup

---

# PONDER-int — one question, reasoned to a clear solution

**Id:** P-20261203-best-way-find-interesting-curves-2
**Question:** the best way to find interesting curves
**Asked:** 2026-12-03 20:24
**Round:** 1
**Status:** parked
**Solution:** —

## Rounds


### Round 1 — 2026-12-03 20:24

- memory: the ranking measures cusps and discards them

## Evidence

## Parked — 2026-12-03 20:24

- the operator turned to a lookup

---

# PONDER-int — one question, reasoned to a clear solution

**Id:** P-20261203-best-way-find-interesting-curves-3
**Question:** the best way to find interesting curves
**Asked:** 2026-12-03 20:24
**Round:** 1
**Status:** parked
**Solution:** —

## Rounds


### Round 1 — 2026-12-03 20:24

- memory: the ranking measures cusps and discards them

## Evidence

## Parked — 2026-12-03 20:24

- the operator turned to a lookup

---

# PONDER-int — one question, reasoned to a clear solution

**Id:** P-20261203-best-way-find-interesting-curves-4
**Question:** the best way to find interesting curves
**Asked:** 2026-12-03 20:25
**Round:** 1
**Status:** parked
**Solution:** —

## Rounds


### Round 1 — 2026-12-03 20:25

- memory: the ranking measures cusps and discards them

## Evidence

## Parked — 2026-12-03 20:25

- the operator turned to a lookup

---

# PONDER-int — one question, reasoned to a clear solution

**Id:** P-20261203-best-way-find-interesting-curves-5
**Question:** the best way to find interesting curves
**Asked:** 2026-12-03 20:25
**Round:** 1
**Status:** parked
**Solution:** —

## Rounds


### Round 1 — 2026-12-03 20:25

- memory: the ranking measures cusps and discards them

## Evidence

## Parked — 2026-12-03 20:25

- the operator turned to a lookup

---

# PONDER-int — one question, reasoned to a clear solution

**Id:** P-20261203-best-way-find-interesting-curves-6
**Question:** the best way to find interesting curves
**Asked:** 2026-12-03 20:26
**Round:** 1
**Status:** parked
**Solution:** —

## Rounds


### Round 1 — 2026-12-03 20:26

- memory: the ranking measures cusps and discards them

## Evidence

## Parked — 2026-12-03 20:26

- the operator turned to a lookup

---

# PONDER-int — one question, reasoned to a clear solution

**Id:** P-20261203-best-way-find-interesting-curves-7
**Question:** the best way to find interesting curves
**Asked:** 2026-12-03 20:26
**Round:** 1
**Status:** parked
**Solution:** —

## Rounds


### Round 1 — 2026-12-03 20:26

- memory: the ranking measures cusps and discards them

## Evidence

## Parked — 2026-12-03 20:26

- the operator turned to a lookup

---

# PONDER-int — one question, reasoned to a clear solution

**Id:** P-20261203-best-way-find-interesting-curves-8
**Question:** the best way to find interesting curves
**Asked:** 2026-12-03 20:26
**Round:** 1
**Status:** parked
**Solution:** —

## Rounds


### Round 1 — 2026-12-03 20:26

- memory: the ranking measures cusps and discards them

## Evidence

## Parked — 2026-12-03 20:26

- the operator turned to a lookup

---

# PONDER-int — one question, reasoned to a clear solution

**Id:** P-20261203-best-way-find-interesting-curves-9
**Question:** the best way to find interesting curves
**Asked:** 2026-12-03 20:26
**Round:** 1
**Status:** parked
**Solution:** —

## Rounds


### Round 1 — 2026-12-03 20:26

- memory: the ranking measures cusps and discards them

## Evidence

## Parked — 2026-12-03 20:26

- the operator turned to a lookup

---

# PONDER-int — one question, reasoned to a clear solution

**Id:** P-20261203-best-way-find-interesting-curves-10
**Question:** the best way to find interesting curves
**Asked:** 2026-12-03 22:56
**Round:** 1
**Status:** parked
**Solution:** —

## Rounds


### Round 1 — 2026-12-03 22:56

- memory: the ranking measures cusps and discards them

## Evidence

## Parked — 2026-12-03 22:56

- the operator turned to a lookup

---

# PONDER-int — one question, reasoned to a clear solution

**Id:** P-20261203-best-way-find-interesting-curves-11
**Question:** the best way to find interesting curves
**Asked:** 2026-12-03 22:56
**Round:** 1
**Status:** parked
**Solution:** —

## Rounds


### Round 1 — 2026-12-03 22:56

- memory: the ranking measures cusps and discards them

## Evidence

## Parked — 2026-12-03 22:56

- the operator turned to a lookup

---

# PONDER-int — one question, reasoned to a clear solution

**Id:** P-20261203-best-way-find-interesting-curves-12
**Question:** the best way to find interesting curves
**Asked:** 2026-12-03 22:57
**Round:** 1
**Status:** parked
**Solution:** —

## Rounds


### Round 1 — 2026-12-03 22:57

- memory: the ranking measures cusps and discards them

## Evidence

## Parked — 2026-12-03 22:57

- the operator turned to a lookup

---

# PONDER-int — one question, reasoned to a clear solution

**Id:** P-20261203-best-way-find-interesting-curves-13
**Question:** the best way to find interesting curves
**Asked:** 2026-12-03 22:58
**Round:** 1
**Status:** parked
**Solution:** —

## Rounds


### Round 1 — 2026-12-03 22:58

- memory: the ranking measures cusps and discards them

## Evidence

## Parked — 2026-12-03 22:58

- the operator turned to a lookup

---

# PONDER-int — one question, reasoned to a clear solution

**Id:** P-20261203-best-way-find-interesting-curves-14
**Question:** the best way to find interesting curves
**Asked:** 2026-12-03 23:24
**Round:** 1
**Status:** parked
**Solution:** —

## Rounds


### Round 1 — 2026-12-03 23:24

- memory: the ranking measures cusps and discards them

## Evidence

## Parked — 2026-12-03 23:24

- the operator turned to a lookup

---

# PONDER-int — one question, reasoned to a clear solution

**Id:** P-20261207-best-way-find-interesting-curves
**Question:** the best way to find interesting curves
**Asked:** 2026-12-07 11:24
**Round:** 1
**Status:** parked
**Solution:** —

## Rounds


### Round 1 — 2026-12-07 11:24

- memory: the ranking measures cusps and discards them

## Evidence

## Parked — 2026-12-07 11:24

- the operator turned to a lookup

---

# PONDER-int — one question, reasoned to a clear solution

**Id:** P-20261207-best-way-find-interesting-curves-2
**Question:** the best way to find interesting curves
**Asked:** 2026-12-07 11:25
**Round:** 1
**Status:** parked
**Solution:** —

## Rounds


### Round 1 — 2026-12-07 11:25

- memory: the ranking measures cusps and discards them

## Evidence

## Parked — 2026-12-07 11:25

- the operator turned to a lookup

---

# PONDER-int — one question, reasoned to a clear solution

**Id:** P-20261207-best-way-find-interesting-curves-3
**Question:** the best way to find interesting curves
**Asked:** 2026-12-07 11:26
**Round:** 1
**Status:** parked
**Solution:** —

## Rounds


### Round 1 — 2026-12-07 11:26

- memory: the ranking measures cusps and discards them

## Evidence

## Parked — 2026-12-07 11:26

- the operator turned to a lookup

---

# PONDER-int — one question, reasoned to a clear solution

**Id:** P-20261207-best-way-find-interesting-curves-4
**Question:** the best way to find interesting curves
**Asked:** 2026-12-07 11:26
**Round:** 1
**Status:** parked
**Solution:** —

## Rounds


### Round 1 — 2026-12-07 11:26

- memory: the ranking measures cusps and discards them

## Evidence

## Parked — 2026-12-07 11:26

- the operator turned to a lookup

---

# PONDER-int — one question, reasoned to a clear solution

**Id:** P-20261207-best-way-find-interesting-curves-5
**Question:** the best way to find interesting curves
**Asked:** 2026-12-07 11:26
**Round:** 1
**Status:** parked
**Solution:** —

## Rounds


### Round 1 — 2026-12-07 11:26

- memory: the ranking measures cusps and discards them

## Evidence

## Parked — 2026-12-07 11:26

- the operator turned to a lookup

---

# PONDER-int — one question, reasoned to a clear solution

**Id:** P-20261208-best-way-find-interesting-curves
**Question:** the best way to find interesting curves
**Asked:** 2026-12-08 10:11
**Round:** 1
**Status:** parked
**Solution:** —

## Rounds


### Round 1 — 2026-12-08 10:11

- memory: the ranking measures cusps and discards them

## Evidence

## Parked — 2026-12-08 10:11

- the operator turned to a lookup

---

# PONDER-int — one question, reasoned to a clear solution

**Id:** P-20261208-best-way-find-interesting-curves-2
**Question:** the best way to find interesting curves
**Asked:** 2026-12-08 10:11
**Round:** 1
**Status:** parked
**Solution:** —

## Rounds


### Round 1 — 2026-12-08 10:11

- memory: the ranking measures cusps and discards them

## Evidence

## Parked — 2026-12-08 10:11

- the operator turned to a lookup

---

# PONDER-int — one question, reasoned to a clear solution

**Id:** P-20261208-best-way-find-interesting-curves-3
**Question:** the best way to find interesting curves
**Asked:** 2026-12-08 11:52
**Round:** 1
**Status:** parked
**Solution:** —

## Rounds


### Round 1 — 2026-12-08 11:52

- memory: the ranking measures cusps and discards them

## Evidence

## Parked — 2026-12-08 11:52

- the operator turned to a lookup

---

# PONDER-int — one question, reasoned to a clear solution

**Id:** P-20261208-best-way-find-interesting-curves-4
**Question:** the best way to find interesting curves
**Asked:** 2026-12-08 11:55
**Round:** 1
**Status:** parked
**Solution:** —

## Rounds


### Round 1 — 2026-12-08 11:55

- memory: the ranking measures cusps and discards them

## Evidence

## Parked — 2026-12-08 11:55

- the operator turned to a lookup

---

# PONDER-int — one question, reasoned to a clear solution

**Id:** P-20261208-best-way-find-interesting-curves-5
**Question:** the best way to find interesting curves
**Asked:** 2026-12-08 11:55
**Round:** 1
**Status:** parked
**Solution:** —

## Rounds


### Round 1 — 2026-12-08 11:55

- memory: the ranking measures cusps and discards them

## Evidence

## Parked — 2026-12-08 11:55

- the operator turned to a lookup

---

# PONDER-int — one question, reasoned to a clear solution

**Id:** P-20261208-best-way-find-interesting-curves-6
**Question:** the best way to find interesting curves
**Asked:** 2026-12-08 18:31
**Round:** 1
**Status:** parked
**Solution:** —

## Rounds


### Round 1 — 2026-12-08 18:31

- memory: the ranking measures cusps and discards them

## Evidence

## Parked — 2026-12-08 18:31

- the operator turned to a lookup

---

# PONDER-int — one question, reasoned to a clear solution

**Id:** P-20261208-best-way-find-interesting-curves-7
**Question:** the best way to find interesting curves
**Asked:** 2026-12-08 18:33
**Round:** 1
**Status:** parked
**Solution:** —

## Rounds


### Round 1 — 2026-12-08 18:33

- memory: the ranking measures cusps and discards them

## Evidence

## Parked — 2026-12-08 18:33

- the operator turned to a lookup

---

# PONDER-int — one question, reasoned to a clear solution

**Id:** P-20261208-best-way-find-interesting-curves-8
**Question:** the best way to find interesting curves
**Asked:** 2026-12-08 18:33
**Round:** 1
**Status:** parked
**Solution:** —

## Rounds


### Round 1 — 2026-12-08 18:33

- memory: the ranking measures cusps and discards them

## Evidence

## Parked — 2026-12-08 18:33

- the operator turned to a lookup
