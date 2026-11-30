# DEV-QUEUE-int — the actions Dev has ranked but not done

A row is one action. `proof` is a commit, a file or a command that can show the
action was done. `scripts/dev.py next` takes the first `open` row and writes it to
`state/DEV-NEXT-int.md`; `scripts/dev.py tick <id> "<proof>"` closes it.

The queue is not a wish list: an action with no proof line is not a row.

| id | action | proof | source | status |
|---|---|---|---|---|
| Q-01 | Invert the finder's two conditions — require a mirror instead of two self-crossings — and count what arrives | a count of symmetric curves the inverted box finds, written in `state/DESIGN-int.md` | `mem-refl-think/002` addendum | open |
| Q-02 | Reduce the finder's 56 curves with the reduction solver and count the distinct simplest forms | a number: 56 curves to N forms, in `state/DESIGN-int.md` | `mem-refl-think/002` §2 | open |
| Q-03 | Measure the minimum radius of the five starred curves and turn "tight" into a number | a radius in grid units, in `state/DESIGN-int.md` | `mem-refl-think/002` §3 | open |
| Q-04 | Run scripts/ph_finder.py at DEGREE = 3 (septic) and DEGREE = 2 (quintic), ranking cusps and loops with tightness, and publish a top twelve for each degree | two tables of twelve in state/DESIGN-int.md with cusps, loops, minimum radius and grid, and the commit that produced them | ponder | open |
| Q-05 | Build curve_lab/cusp_family.py: cusps as shared zeros of the speeds (x' = g*a, y' = g*b with g over the chosen rational stations), integrate in Fraction, and reproduce wave-1of6-1of4-1 exactly before generating anything new | the catalogue curve's stored speeds recovered to the last coefficient, plus three new 3-cusp degree-7 curves listed with their stations | operator | open |
